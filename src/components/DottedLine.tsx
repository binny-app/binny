import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

/** Joi-style dotted row separator. */
export function DottedLine({ color }: { color: string }) {
  const [w, setW] = useState(0);
  return (
    <View style={{ height: 2 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={2}>
          <Line x1={1} y1={1} x2={w - 1} y2={1} stroke={color} strokeWidth={2} strokeDasharray="0.1 7" strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
}
