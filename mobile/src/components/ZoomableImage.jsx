import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, text } from '../theme';
import Button from './Button';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

// Giữ mép ảnh không trôi quá mép khung.
function clamp(value, size, scale) {
  'worklet';
  const limit = (size * (scale - 1)) / 2;
  return Math.min(limit, Math.max(-limit, value));
}

/**
 * Ảnh phóng to được: chụm hai ngón, chạm hai lần, kéo khi đang phóng to.
 * onZoomChange(true) để màn hình khóa việc vuốt sang ảnh khác.
 */
export default function ZoomableImage({ url, label, width, height, onZoomChange }) {
  const [zoomed, setZoomed] = useState(false);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  function changeZoomed(value) {
    setZoomed(value);
    onZoomChange(value);
  }

  // Đổi tỉ lệ và giữ nguyên điểm (focalX, focalY) tại chỗ. Tọa độ tính từ góc trên trái của khung.
  function zoomTo(next, focalX, focalY, animated) {
    'worklet';
    const target = Math.min(MAX_SCALE, Math.max(1, next));
    const ratio = target / scale.value;
    const fromCenterX = focalX - width / 2;
    const fromCenterY = focalY - height / 2;
    const targetX = clamp(fromCenterX - (fromCenterX - x.value) * ratio, width, target);
    const targetY = clamp(fromCenterY - (fromCenterY - y.value) * ratio, height, target);
    scale.value = animated ? withTiming(target) : target;
    x.value = animated ? withTiming(targetX) : targetX;
    y.value = animated ? withTiming(targetY) : targetY;
    return target;
  }

  const pinch = usePinchGesture({
    onUpdate: (event) => {
      'worklet';
      zoomTo(scale.value * event.scaleChange, event.focalX, event.focalY, false);
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(changeZoomed, scale.value > 1.01);
    },
  });
  const pan = usePanGesture({
    enabled: zoomed,
    onUpdate: (event) => {
      'worklet';
      x.value = clamp(x.value + event.changeX, width, scale.value);
      y.value = clamp(y.value + event.changeY, height, scale.value);
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (event) => {
      'worklet';
      const target = zoomTo(scale.value > 1.01 ? 1 : DOUBLE_TAP_SCALE, event.x, event.y, true);
      scheduleOnRN(changeZoomed, target > 1);
    },
  });
  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={[styles.frame, { width, height }]}>
        <Animated.View style={[styles.fill, style]}><LargeImage key={url} url={url} label={label} /></Animated.View>
      </View>
    </GestureDetector>
  );
}

function LargeImage({ url, label }) {
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  if (status === 'error') {
    return (
      <View style={styles.center}>
        <Text style={[text.body, styles.message]}>Không tải được ảnh</Text>
        <Button variant="secondary" onPress={() => { setStatus('loading'); setAttempt(attempt + 1); }}>Thử lại</Button>
      </View>
    );
  }
  return (
    <>
      <Image key={attempt} source={url} contentFit="contain" style={styles.fill} accessibilityLabel={label}
        onLoad={() => setStatus('ready')} onError={() => setStatus('error')} />
      {status === 'loading' && <ActivityIndicator color={colors.surface} size="large" style={StyleSheet.absoluteFill} />}
    </>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  message: { color: colors.surface },
});
