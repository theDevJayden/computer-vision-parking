import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import type { CameraView } from 'expo-camera';
import { CameraFeed } from './src/components/CameraFeed';
import { AlertBanner } from './src/components/AlertBanner';
import { DataPanel } from './src/components/DataPanel';
import { GlassTargetContext } from './src/components/Glass';
import { SignMode } from './src/components/SignMode';
import { SourceSwitch } from './src/components/SourceSwitch';
import { config } from './src/config';
import { useDetectionLoop } from './src/hooks/useDetectionLoop';
import { useLotAlerts } from './src/hooks/useLotAlerts';
import { useOccupancyHistory } from './src/hooks/useOccupancyHistory';
import { useSpotTimers } from './src/hooks/useSpotTimers';
import { createDetectionService } from './src/services';
import { colors, fontSources, rounded, spacing } from './src/theme';
import type { FrameSource, Photo } from './src/utils/frameSource';
import { pickPhoto } from './src/utils/pickPhoto';

const WIDE_BREAKPOINT = 768;
const service = createDetectionService();

export default function App() {
  return (
    <SafeAreaProvider>
      <Monitor />
    </SafeAreaProvider>
  );
}

function Monitor() {
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const insets = useSafeAreaInsets();
  // Plus Jakarta Sans (DESIGN.md). Not awaited: text shows in the system font until it loads.
  useFonts(fontSources);
  // The photo view that the glass controls blur on Android (DESIGN.md: Glass controls).
  const glassTargetRef = useRef<ComponentRef<typeof View> | null>(null);

  const cameraRef = useRef<CameraView | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [signMode, setSignMode] = useState(false);

  // Frame source: the live camera, or a still photo (EXPO_PUBLIC_DEMO_IMAGE=true starts on the demo photo).
  const [mode, setMode] = useState<'camera' | 'photo'>(config.demoImage ? 'photo' : 'camera');
  const [photo, setPhoto] = useState<Photo | null>(config.demoImage ? { kind: 'demo' } : null);
  const source = useMemo<FrameSource>(() => (mode === 'camera' ? { kind: 'camera' } : { kind: 'photo', photo }), [mode, photo]);
  const choosePhoto = useCallback(async () => {
    const picked = await pickPhoto();
    if (picked) {
      setPhoto(picked);
      setMode('photo');
      setSelectedId(null);
    }
  }, []);
  const useDemoPhoto = useCallback(() => setPhoto({ kind: 'demo' }), []);
  const changeMode = useCallback(
    (next: 'camera' | 'photo') => {
      setSelectedId(null);
      if (next === 'camera') setCameraReady(false); // the camera view starts fresh and reports when it is ready
      setMode(next);
      // First time in photo mode with nothing chosen: open the picker straight away.
      if (next === 'photo' && !photo) void choosePhoto();
    },
    [photo, choosePhoto],
  );
  const { result, frameSize, lastUpdated, lastError, connection, isStale, now } = useDetectionLoop({
    service,
    cameraRef,
    source,
    enabled: mode === 'camera' ? cameraReady : photo !== null,
  });
  // A test photo should not count towards today's history or raise "lot is full" banners.
  const live = mode === 'camera';
  const history = useOccupancyHistory(live ? result : null, live ? lastUpdated : null, config.useMock);
  const since = useSpotTimers(result?.spots, lastUpdated);
  const alert = useLotAlerts(live ? result : null);
  const glassTarget = useMemo(() => ({ ref: glassTargetRef, active: mode === 'photo' && photo !== null }), [mode, photo]);

  const edge = isWide ? spacing.lg : spacing.md;
  const safe = {
    paddingTop: insets.top + edge,
    paddingLeft: insets.left + edge,
    paddingRight: insets.right + edge,
  };

  return (
    <GlassTargetContext.Provider value={glassTarget}>
      <View style={[styles.root, isWide ? [styles.rootWide, safe, { paddingBottom: insets.bottom + edge }] : { paddingTop: safe.paddingTop }]}>
        <StatusBar style="dark" />
        <View style={isWide ? styles.feedWide : [styles.feedNarrow, { marginLeft: safe.paddingLeft, marginRight: safe.paddingRight }]}>
          <CameraFeed
            source={source}
            onChoosePhoto={choosePhoto}
            onUseDemo={useDemoPhoto}
            cameraRef={cameraRef}
            onReadyChange={setCameraReady}
            spots={result?.spots}
            frameSize={frameSize}
            stale={isStale}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          <SourceSwitch mode={mode} onModeChange={changeMode} canChangePhoto={photo !== null} onChoosePhoto={choosePhoto} />
        </View>
        <View style={isWide ? styles.panelWide : styles.panelNarrow}>
          <DataPanel
            result={result}
            connection={connection}
            lastUpdated={lastUpdated}
            now={now}
            isStale={isStale}
            error={lastError}
            history={history}
            historyIsDemo={config.useMock}
            since={since}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onOpenSign={() => setSignMode(true)}
            contentStyle={
              isWide
                ? { paddingBottom: spacing.xs }
                : { paddingTop: spacing.md, paddingLeft: safe.paddingLeft, paddingRight: safe.paddingRight, paddingBottom: insets.bottom + spacing.lg }
            }
          />
        </View>
        <AlertBanner alert={alert} top={insets.top + 56} />
        {signMode && <SignMode result={result} stale={isStale} onClose={() => setSignMode(false)} />}
      </View>
    </GlassTargetContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  rootWide: { flexDirection: 'row', gap: spacing.lg },
  // The photo or camera sits in its own dark rounded card (DESIGN.md: media-card).
  feedWide: { flex: 3, backgroundColor: colors.media, borderRadius: rounded.lg, overflow: 'hidden' },
  panelWide: { flex: 1, minWidth: 320, maxWidth: 400 },
  feedNarrow: { flex: 1, minHeight: 220, backgroundColor: colors.media, borderRadius: rounded.lg, overflow: 'hidden' },
  panelNarrow: { flex: 1.25, minHeight: 320 },
});
