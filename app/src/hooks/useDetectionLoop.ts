import { useEffect, useState, type RefObject } from 'react';
import { AppState } from 'react-native';
import type { CameraView } from 'expo-camera';
import { config } from '../config';
import { captureFrame, photoFrame, type CapturedFrame } from '../utils/captureFrame';
import { sourceKey, type FrameSource } from '../utils/frameSource';
import type { DetectionResult, DetectionService } from '../services/DetectionService';
import { HttpError } from '../services/postFrame';

export type ConnectionStatus = 'live' | 'reconnecting' | 'offline';

interface Options {
  service: DetectionService;
  cameraRef: RefObject<CameraView | null>;
  /** Live camera, or a still photo. Switching restarts the loop and clears the old result. */
  source: FrameSource;
  /** True when the source can give frames: camera ready, or a photo chosen. */
  enabled: boolean;
}

/** Rejects after `ms`, so a hung camera or request cannot stall the loop forever. */
function withTimeout<T>(promise: Promise<T>, ms: number, onTimeout: () => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      onTimeout();
      reject(new Error(`Timed out after ${Math.round(ms / 1000)}s`));
    }, ms);
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        resolve();
      },
      { once: true },
    );
  });
}

/**
 * Capture frame -> detect -> wait interval -> repeat.
 * Strictly sequential (one request in flight, no queue). Pauses while the app is
 * backgrounded (on web, react-native-web maps AppState to tab visibility).
 */
export function useDetectionLoop({ service, cameraRef, source, enabled }: Options) {
  const key = sourceKey(source);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [frameSize, setFrameSize] = useState<{ width: number; height: number } | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [connection, setConnection] = useState<ConnectionStatus>('offline');
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAppActive(s === 'active'));
    return () => sub.remove();
  }, []);

  // 1s ticker for "updated Ns ago" and stale detection (not needed while backgrounded).
  useEffect(() => {
    if (!appActive) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [appActive]);

  // A new source means old numbers and boxes no longer describe what is shown.
  useEffect(() => {
    setResult(null);
    setFrameSize(null);
    setLastUpdated(null);
    setLastError(null);
  }, [key]);

  useEffect(() => {
    if (!enabled || !appActive) {
      // No camera, or app backgrounded: loop is paused, so we are not live.
      setConnection('offline');
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    let failures = 0;
    setConnection((c) => (c === 'live' ? c : 'reconnecting'));

    (async () => {
      while (!cancelled) {
        let wait = config.frameIntervalMs;
        let frame: CapturedFrame | null = null;
        const request = new AbortController();
        const abortRequest = () => request.abort();
        controller.signal.addEventListener('abort', abortRequest, { once: true });
        try {
          const camera = cameraRef.current;
          if (source.kind === 'camera' && !camera) throw new Error('Camera not ready');
          if (source.kind === 'photo' && !source.photo) throw new Error('No photo chosen');
          const next = await withTimeout(
            (async () => {
              const f = source.kind === 'camera' ? await captureFrame(camera!) : await photoFrame(source.photo!);
              frame = f;
              // Timed out while the camera was busy: the outer cleanup already ran, so free this frame here.
              if (request.signal.aborted) {
                f.dispose();
                throw new Error('Aborted');
              }
              const detected = await service.detect(f, request.signal);
              return { result: detected, size: { width: f.width, height: f.height } };
            })(),
            config.requestTimeoutMs,
            abortRequest,
          );
          if (cancelled) break;
          failures = 0;
          setResult(next.result);
          setFrameSize(next.size);
          setLastUpdated(Date.now());
          setNow(Date.now());
          setLastError(null);
          setConnection('live');
          // A still photo gives the same answer every time, and each detection costs the server
          // seconds of CPU (a free cloud plan has a monthly CPU budget). One good result is enough.
          if (source.kind === 'photo') break;
        } catch (e) {
          if (cancelled) break;
          failures += 1;
          setLastError(e instanceof Error ? e.message : String(e));
          setConnection(failures >= config.offlineAfterFailures ? 'offline' : 'reconnecting');
          // The server rejected this photo itself (e.g. 422 "angle not recognised"): resending it cannot help.
          if (source.kind === 'photo' && e instanceof HttpError && e.status >= 400 && e.status < 500) {
            setConnection('offline');
            break;
          }
          wait = Math.min(config.backoffMaxMs, config.backoffBaseMs * 2 ** (failures - 1));
        } finally {
          controller.signal.removeEventListener('abort', abortRequest);
          (frame as CapturedFrame | null)?.dispose();
        }
        await sleep(wait, controller.signal);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [enabled, appActive, service, cameraRef, key]);

  // A still photo is detected once and does not go out of date; only the live camera can.
  const isStale = source.kind === 'camera' && lastUpdated !== null && now - lastUpdated > config.staleTimeoutMs;

  return { result, frameSize, lastUpdated, lastError, connection, isStale, now };
}
