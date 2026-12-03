import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { common } from '../styles/common';

export function ScreenHeader({
  title,
  onBack,
  icon = 'chevron-back',
}: {
  title: string;
  onBack: () => void;
  icon?: 'chevron-back' | 'arrow-back' | 'close';
}) {
  return (
    <View style={common.header}>
      <TouchableOpacity onPress={onBack} hitSlop={12}>
        <Ionicons name={icon} size={24} color="#000" />
      </TouchableOpacity>
      <Text style={common.headerTitle}>{title}</Text>
      <View style={{ width: 24 }} />
    </View>
  );
}
