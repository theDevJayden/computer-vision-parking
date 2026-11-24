import { useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import type { CameraView } from 'expo-camera';
import { CameraFeed } from './src/components/CameraFeed';
import { AlertBanner } from './src/components/AlertBanner';
import { DataPanel } from './src/components/DataPanel';
import { SignMode } from './src/components/SignMode';
import { config } from './src/config';
import { useDetectionLoop } from './src/hooks/useDetectionLoop';
import { useLotAlerts } from './src/hooks/useLotAlerts';
import { useOccupancyHistory } from './src/hooks/useOccupancyHistory';
import { useSpotTimers } from './src/hooks/useSpotTimers';
import { createDetectionService } from './src/services';
import { colors, fontSources } from './src/theme';

const WIDE_BREAKPOINT = 768;
const service = createDetectionService();

export default function App() {
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  // Sign-style font (DESIGN.md). Not awaited: text shows in the system font until it loads.
  useFonts(fontSources);

  const cameraRef = useRef<CameraView | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [signMode, setSignMode] = useState(false);
  const { result, frameSize, lastUpdated, lastError, connection, isStale, now } = useDetectionLoop({
    service,
    cameraRef,
    enabled: cameraReady,
  });
  const history = useOccupancyHistory(result, lastUpdated, config.useMock);
  const since = useSpotTimers(result?.spots, lastUpdated);
  const alert = useLotAlerts(result);

  return (
    <View style={[styles.root, { flexDirection: isWide ? 'row' : 'column' }]}>
      <StatusBar style="light" />
      <View style={isWide ? styles.feedWide : styles.feedNarrow}>
        <CameraFeed
          cameraRef={cameraRef}
          onReadyChange={setCameraReady}
          spots={result?.spots}
          frameSize={frameSize}
          stale={isStale}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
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
        />
      </View>
      <AlertBanner alert={alert} />
      {signMode && <SignMode result={result} stale={isStale} onClose={() => setSignMode(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.asphalt },
  feedWide: { flex: 3, backgroundColor: colors.asphalt },
  panelWide: { flex: 1, minWidth: 300, borderLeftWidth: 1, borderLeftColor: colors.line },
  feedNarrow: { flex: 1, minHeight: 220, backgroundColor: colors.asphalt },
  panelNarrow: { flex: 1, minHeight: 320 },
});
