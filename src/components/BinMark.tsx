import Svg, { Rect } from 'react-native-svg';

/** Binny's bin mark, drawn from assets/brand/binny-mark.svg (viewBox 431.95 x 479.77). */
const RECTS: [number, number, number, number][] = [
  [0, 95.86, 431.95, 47.93],
  [95.97, 0, 240.02, 47.93],
  [95.97, 47.93, 47.93, 47.93],
  [288.06, 47.93, 47.93, 47.93],
  [48.04, 143.79, 47.93, 288.05],
  [335.98, 143.79, 47.93, 288.05],
  [143.9, 214.56, 47.93, 146.5],
  [239.94, 214.56, 47.93, 146.5],
  [95.97, 431.84, 240.02, 47.93],
];

export function BinMark({ height = 100, color = '#303030' }: { height?: number; color?: string }) {
  const width = (height * 431.95) / 479.77;
  return (
    <Svg width={width} height={height} viewBox="0 0 431.95 479.77">
      {RECTS.map(([x, y, w, h], i) => (
        <Rect key={i} x={x} y={y} width={w} height={h} fill={color} />
      ))}
    </Svg>
  );
}
