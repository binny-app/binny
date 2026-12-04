import { StyleSheet, Text, View, type TextStyle, type StyleProp } from 'react-native';
import Animated, { Easing, LayoutAnimationConfig, withDelay, withTiming } from 'react-native-reanimated';

const MS = 300;
const EASE = Easing.out(Easing.cubic);

/** New character drops in from above. */
function rollIn(dist: number, delay: number) {
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: -dist }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration: MS, easing: EASE })),
        transform: [{ translateY: withDelay(delay, withTiming(0, { duration: MS, easing: EASE })) }],
      },
    };
  };
}

/** Old character drops out below. */
function rollOut(dist: number, delay: number) {
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
      animations: {
        opacity: withDelay(delay, withTiming(0, { duration: MS * 0.8, easing: EASE })),
        transform: [{ translateY: withDelay(delay, withTiming(dist, { duration: MS, easing: EASE })) }],
      },
    };
  };
}

/**
 * Joi-style text change: only the characters that differ roll (old one drops
 * out below, new one drops in from above), a little staggered left to right.
 */
export function RollingText({ text, style, distance = 18 }: {
  text: string;
  style: StyleProp<TextStyle>;
  /** How far characters travel, in points. */
  distance?: number;
}) {
  return (
    <LayoutAnimationConfig skipEntering>
      <View style={styles.row}>
        {[...text].map((ch, i) => (
          <Animated.View key={`${i}-${ch}`} entering={rollIn(distance, i * 14)} exiting={rollOut(distance, i * 14)}>
            <Text style={style}>{ch === ' ' ? ' ' : ch}</Text>
          </Animated.View>
        ))}
      </View>
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
});
