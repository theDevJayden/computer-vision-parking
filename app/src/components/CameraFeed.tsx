import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors, rounded } from '../theme';
import type { Spot } from '../services/DetectionService';
import { DEMO_IMAGE } from '../utils/captureFrame';
import type { FrameSource } from '../utils/frameSource';
import { SpotOverlay } from './SpotOverlay';

interface Props {
  /** What the feed shows: the live camera or a still photo. */
  source: FrameSource;
  onChoosePhoto: () => void;
  onUseDemo: () => void;
  cameraRef: RefObject<CameraView | null>;
  /** Reports whether the camera preview is mounted and ready to capture. */
  onReadyChange: (ready: boolean) => void;
  /** Boxes from the latest result, drawn over the feed when present. */
  spots?: Spot[];
  frameSize?: { width: number; height: number } | null;
  /** Dim the boxes when the data is stale. */
  stale?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
}

/**
 * expo-camera mirrors the web preview when the browser does not report a facing mode,
 * which is the case for most desktop webcams. Captured frames are not mirrored, so the
 * preview would not match what the model sees. Returns true if the preview is mirrored.
 */
function isWebPreviewMirrored(container: unknown): boolean {
  if (Platform.OS !== 'web' || !container || typeof (container as Element).querySelector !== 'function') return false;
  const video = (container as Element).querySelector('video');
  if (!video) return false;
  const transform = window.getComputedStyle(video).transform;
  return transform.startsWith('matrix(-1') || transform.includes('scaleX(-1)');
}

export function CameraFeed(props: Props) {
  return props.source.kind === 'photo' ? <PhotoFeed {...props} /> : <LiveFeed {...props} />;
}

type OverlayProps = Pick<Props, 'spots' | 'frameSize' | 'stale' | 'selectedId' | 'onSelect'> & { fit?: 'cover' | 'contain' };

/** Spot boxes plus the Hide/Show boxes toggle, drawn over either feed. */
function Overlays({ spots, frameSize, stale = false, fit, selectedId = null, onSelect = () => {} }: OverlayProps) {
  const [showBoxes, setShowBoxes] = useState(true);
  if (!spots || spots.length === 0) return null;
  return (
    <>
      {showBoxes && frameSize && (
        <SpotOverlay spots={spots} frameSize={frameSize} dimmed={stale} fit={fit} selectedId={selectedId} onSelect={onSelect} />
      )}
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: showBoxes }}
        accessibilityLabel="Show spot boxes"
        onPress={() => setShowBoxes((v) => !v)}
        style={styles.toggle}
      >
        <Text style={styles.toggleText}>{showBoxes ? 'Hide boxes' : 'Show boxes'}</Text>
      </Pressable>
    </>
  );
}

/** Photo mode: a chosen photo (or the bundled demo photo) stands in for the camera. */
function PhotoFeed({ source, onChoosePhoto, onUseDemo, cameraRef: _cameraRef, onReadyChange: _ready, ...overlay }: Props) {
  const photo = source.kind === 'photo' ? source.photo : null;

  if (!photo) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Choose a photo of the lot</Text>
        <Text style={styles.body}>
          The photo is checked once per second, like the camera. The model only knows the lot views in its reference photos.
        </Text>
        <Pressable accessibilityRole="button" style={styles.button} onPress={onChoosePhoto}>
          <Text style={styles.buttonText}>Choose photo</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.buttonSecondary} onPress={onUseDemo}>
          <Text style={styles.buttonText}>Use demo photo</Text>
        </Pressable>
      </View>
    );
  }

  const demo = photo.kind === 'demo';
  return (
    <View style={StyleSheet.absoluteFill}>
      <Image
        source={demo ? DEMO_IMAGE : { uri: photo.uri }}
        style={styles.photo}
        // Picked photos are shown whole so every box stays visible; the demo photo keeps its original crop.
        resizeMode={demo ? 'cover' : 'contain'}
        accessibilityLabel={demo ? 'Demo photo of the parking lot' : 'Chosen photo of the parking lot'}
      />
      <Overlays {...overlay} fit={demo ? 'cover' : 'contain'} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{demo ? 'DEMO PHOTO' : 'PHOTO'}</Text>
      </View>
    </View>
  );
}

function LiveFeed({ cameraRef, onReadyChange, source: _source, onChoosePhoto: _a, onUseDemo: _b, ...overlay }: Props) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [mountError, setMountError] = useState<string | null>(null);
  const [noCamera, setNoCamera] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0); // bumping remounts CameraView
  const [unmirror, setUnmirror] = useState(false);
  const containerRef = useRef<ComponentRef<typeof View>>(null);

  // Request on load (only when the OS/browser will still show a prompt).
  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain && permission.status === 'undetermined') {
      requestPermission();
    }
  }, [permission, requestPermission]);

  // Detect "no camera at all" up front so we can show a clear message.
  useEffect(() => {
    let cancelled = false;
    CameraView.isAvailableAsync()
      .then((ok) => !cancelled && setNoCamera(!ok))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const granted = !!permission?.granted;
  const usable = granted && !mountError && !noCamera;

  useEffect(() => {
    onReadyChange(usable && ready);
  }, [usable, ready, onReadyChange]);

  const tryAgain = useCallback(async () => {
    setMountError(null);
    setReady(false);
    setUnmirror(false);
    setAttempt((a) => a + 1);
    if (permission?.canAskAgain !== false) await requestPermission();
    else await getPermission();
  }, [permission, requestPermission, getPermission]);

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.text} />
        <Text style={styles.body}>Checking camera access…</Text>
      </View>
    );
  }

  if (!granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Camera access is needed</Text>
        <Text style={styles.body}>
          {Platform.OS === 'web'
            ? 'Allow camera access using the camera icon in your browser address bar, then press Try Again. The page must be served over HTTPS or localhost.'
            : 'Enable camera access for this app in your device Settings, then press Try Again.'}
        </Text>
        <Pressable accessibilityRole="button" style={styles.button} onPress={tryAgain}>
          <Text style={styles.buttonText}>Try Again</Text>
        </Pressable>
        {Platform.OS !== 'web' && (
          <Pressable accessibilityRole="button" style={styles.buttonSecondary} onPress={() => Linking.openSettings()}>
            <Text style={styles.buttonText}>Open Settings</Text>
          </Pressable>
        )}
      </View>
    );
  }

  if (noCamera || mountError) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>{noCamera ? 'No camera found' : 'Camera unavailable'}</Text>
        <Text style={styles.body}>
          {noCamera
            ? 'This device has no camera we can use. Connect a camera and press Try Again.'
            : `The camera could not start. It may be in use by another app. (${mountError})`}
        </Text>
        <Pressable accessibilityRole="button" style={styles.button} onPress={tryAgain}>
          <Text style={styles.buttonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <View ref={containerRef} style={[StyleSheet.absoluteFill, unmirror && styles.unmirror]}>
        <CameraView
          key={attempt}
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          animateShutter={false}
          onCameraReady={() => {
            setReady(true);
            setUnmirror(isWebPreviewMirrored(containerRef.current));
          }}
          onMountError={(e) => {
            setReady(false);
            setMountError(e.message || 'Unknown error');
          }}
        />
      </View>
      <Overlays {...overlay} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  body: { color: colors.textMuted, fontSize: 15, textAlign: 'center', maxWidth: 420 },
  button: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: rounded.sm },
  buttonSecondary: { backgroundColor: colors.surfaceRaised, paddingHorizontal: 24, paddingVertical: 12, borderRadius: rounded.sm },
  buttonText: { color: colors.onPrimary, fontWeight: '600', fontSize: 16 },
  unmirror: { transform: [{ scaleX: -1 }] },
  toggle: { position: 'absolute', top: 12, right: 12, backgroundColor: colors.overlayScrim, borderRadius: rounded.sm, paddingHorizontal: 10, paddingVertical: 6 },
  // Explicit size: with only absoluteFill, react-native-web sizes the image to the photo's own pixel size.
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 12, left: 12, backgroundColor: colors.marking, borderRadius: rounded.none, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: colors.onMarking, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  toggleText: { color: colors.text, fontSize: 13, fontWeight: '600' },
});
