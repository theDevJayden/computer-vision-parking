import { useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { BlurTargetView } from 'expo-blur';
import { colors, rounded, spacing, type } from '../theme';
import type { Spot } from '../services/DetectionService';
import { DEMO_IMAGE } from '../utils/captureFrame';
import type { FrameSource } from '../utils/frameSource';
import { Button } from './Button';
import { Glass, GlassTargetContext } from './Glass';
import { Icon } from './Icon';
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
      <Glass style={styles.toggle}>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: showBoxes }}
          accessibilityLabel="Show spot boxes"
          onPress={() => setShowBoxes((v) => !v)}
          style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
        >
          <Icon name={showBoxes ? 'eye-off' : 'eye'} size={15} color={colors.onMedia} />
          <Text style={styles.chipText}>{showBoxes ? 'Hide boxes' : 'Show boxes'}</Text>
        </Pressable>
      </Glass>
    </>
  );
}

/** Photo mode: a chosen photo (or the bundled demo photo) stands in for the camera. */
function PhotoFeed({ source, onChoosePhoto, onUseDemo, cameraRef: _cameraRef, onReadyChange: _ready, ...overlay }: Props) {
  const photo = source.kind === 'photo' ? source.photo : null;
  const glassTarget = useContext(GlassTargetContext);

  if (!photo) {
    return (
      <View style={styles.center}>
        <View style={styles.heroIcon}>
          <Icon name="image" size={22} color={colors.onAccent} />
        </View>
        <Text style={styles.title}>Choose a photo of the lot</Text>
        <Text style={styles.body}>
          The photo is checked once. Take it from the same spot as the demo photo.
        </Text>
        <View style={styles.buttons}>
          <Button label="Choose photo" icon="upload" tone="dark" onPress={onChoosePhoto} />
          <Button label="Use demo photo" icon="star" variant="accent" tone="dark" onPress={onUseDemo} />
        </View>
      </View>
    );
  }

  const demo = photo.kind === 'demo';
  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Android blurs the glass controls from this view (expo-blur BlurTargetView). */}
      <BlurTargetView ref={glassTarget?.ref} style={StyleSheet.absoluteFill}>
        <Image
          source={demo ? DEMO_IMAGE : { uri: photo.uri }}
          style={styles.photo}
          // Picked photos are shown whole so every box stays visible; the demo photo keeps its original crop.
          resizeMode={demo ? 'cover' : 'contain'}
          accessibilityLabel={demo ? 'Demo photo of the parking lot' : 'Chosen photo of the parking lot'}
        />
      </BlurTargetView>
      <Overlays {...overlay} fit={demo ? 'cover' : 'contain'} />
      <Glass style={styles.badge}>
        <View style={styles.chip}>
          <Icon name="image" size={14} color={colors.onMedia} />
          <Text style={styles.chipText}>{demo ? 'Demo photo' : 'Photo'}</Text>
        </View>
      </Glass>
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
        <ActivityIndicator color={colors.onMedia} />
        <Text style={styles.body}>Checking camera access…</Text>
      </View>
    );
  }

  if (!granted) {
    return (
      <View style={styles.center}>
        <View style={styles.heroIcon}>
          <Icon name="camera" size={22} color={colors.onAccent} />
        </View>
        <Text style={styles.title}>Camera access is needed</Text>
        <Text style={styles.body}>
          {Platform.OS === 'web'
            ? 'Allow camera access using the camera icon in your browser address bar, then press Try Again. The page must be served over HTTPS or localhost.'
            : 'Enable camera access for this app in your device Settings, then press Try Again.'}
        </Text>
        <View style={styles.buttons}>
          <Button label="Try Again" icon="rotate-ccw" tone="dark" onPress={tryAgain} />
          {Platform.OS !== 'web' && (
            <Button label="Open Settings" icon="settings" variant="accent" tone="dark" onPress={() => Linking.openSettings()} />
          )}
        </View>
      </View>
    );
  }

  if (noCamera || mountError) {
    return (
      <View style={styles.center}>
        <View style={styles.heroIcon}>
          <Icon name="camera-off" size={22} color={colors.onAccent} />
        </View>
        <Text style={styles.title}>{noCamera ? 'No camera found' : 'Camera unavailable'}</Text>
        <Text style={styles.body}>
          {noCamera
            ? 'This device has no camera we can use. Connect a camera and press Try Again.'
            : `The camera could not start. It may be in use by another app. (${mountError})`}
        </Text>
        <Button label="Try Again" icon="rotate-ccw" tone="dark" onPress={tryAgain} />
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
  // Bottom padding keeps the buttons clear of the source switch at the bottom of the card.
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, paddingBottom: 64, gap: spacing.md },
  title: { ...type.title, fontSize: 20, lineHeight: 26, color: colors.onMedia, textAlign: 'center' },
  body: { ...type.body, color: colors.onMediaMuted, textAlign: 'center', maxWidth: 420 },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md, marginTop: spacing.sm },
  unmirror: { transform: [{ scaleX: -1 }] },
  toggle: { position: 'absolute', top: spacing.md, right: spacing.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { ...type.label, color: colors.onMedia },
  pressed: { opacity: 0.7 },
  // Explicit size: with only absoluteFill, react-native-web sizes the image to the photo's own pixel size.
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  badge: { position: 'absolute', top: spacing.md, left: spacing.md },
});
