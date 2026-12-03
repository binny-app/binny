import { View } from 'react-native';

const BIN = [
  [0, 0, 1, 1, 1, 0, 0],
  [1, 1, 1, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 1, 0],
  [0, 1, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 1, 0],
  [0, 1, 1, 1, 1, 1, 0],
];

interface Props {
  pixelSize?: number;
  color?: string;
}

export function PixelBin({ pixelSize = 8, color = '#000000' }: Props) {
  return (
    <View>
      {BIN.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row' }}>
          {row.map((on, ci) => (
            <View
              key={ci}
              style={{
                width: pixelSize,
                height: pixelSize,
                backgroundColor: on ? color : 'transparent',
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
