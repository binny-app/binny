import type { ReactNode } from 'react';
import type { ComponentType } from 'react';
import { CaretLeft, X, type IconProps } from './icons';
import Animated, { Easing, SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight } from 'react-native-reanimated';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { PixelBin } from './PixelBin';


/** A line icon that sits inside a sentence, like "Set your ☀ wake-up". */
export function InlineIcon({ icon: Icon, size = 30 }: { icon: ComponentType<IconProps>; size?: number }) {
  const t = useTheme();
  return <Icon size={size} color={t.text} weight="regular" />;
}

/** Big pale (dark mode) / black (light mode) bottom button. */
export function BigButton({ label, onPress, muted, disabled }: {
  label: string; onPress: () => void; muted?: boolean; disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      style={[styles.bigButton, { backgroundColor: muted ? t.surface : t.buttonBg }, disabled && { opacity: 0.4 }]}
    >
      <Text style={[styles.bigButtonText, { color: muted ? t.textSecondary : t.buttonText }]}>{label}</Text>
    </TouchableOpacity>
  );
}

/** Outlined pill; filled when selected. */
export function Pill({ label, selected, onPress, disabled }: {
  label: string; selected?: boolean; onPress: () => void; disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <TouchableOpacity
      onPress={() => { Haptics.selectionAsync(); onPress(); }}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        styles.pill,
        { borderColor: selected ? t.buttonBg : t.outline, backgroundColor: selected ? t.buttonBg : 'transparent' },
        disabled && { opacity: 0.35 },
      ]}
    >
      <Text style={[styles.pillText, { color: selected ? t.buttonText : t.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function PillGroup({ children }: { children: ReactNode }) {
  return <View style={styles.pillGroup}>{children}</View>;
}

/** Rounded setting row with a value pill on the right ("Wake up  [09:00]"). */
export function ValueRow({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  const t = useTheme();
  return (
    <TouchableOpacity
      style={[styles.valueRow, { backgroundColor: t.surface }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.valueLabel, { color: t.text }]}>{label}</Text>
      <View style={[styles.valuePill, { backgroundColor: t.pill }]}>
        <Text style={[styles.valuePillText, { color: t.text }]}>{value}</Text>
      </View>
    </TouchableOpacity>
  );
}

/** "‹ Back" on the left, "Skip" on the right. */
export function TopBar({ onBack, onSkip, backLabel, backIcon = 'back' }: {
  onBack?: () => void; onSkip?: () => void; backLabel?: string; backIcon?: 'back' | 'close';
}) {
  const label = backLabel ?? (backIcon === 'close' ? 'Close' : 'Back');
  const t = useTheme();
  return (
    <View style={styles.topBar}>
      {onBack ? (
        <TouchableOpacity style={styles.back} onPress={onBack} hitSlop={12}>
          <View style={[styles.backCircle, { backgroundColor: t.pill }]}>
            {backIcon === 'close' ? <X size={13} weight="bold" color={t.textSecondary} /> : <CaretLeft size={13} weight="bold" color={t.textSecondary} />}
          </View>
          <Text style={[styles.topText, { color: t.textSecondary }]}>{label}</Text>
        </TouchableOpacity>
      ) : <View />}
      {onSkip ? (
        <TouchableOpacity onPress={onSkip} hitSlop={12}>
          <Text style={[styles.topText, { color: t.textTertiary }]}>Skip</Text>
        </TouchableOpacity>
      ) : <View />}
    </View>
  );
}

/**
 * Joi-style step: top bar, empty space, then a small "Step N" label and a big sentence
 * near the bottom, optional content under it, and one big button at the very bottom.
 */
const PAGE_MS = 320;
const pageEase = Easing.out(Easing.cubic);
/** Joi-style page change: the whole page slides sideways; the top bar stays put. */
const pageIn = (dir: 1 | -1) => (dir === 1 ? SlideInRight : SlideInLeft).duration(PAGE_MS).easing(pageEase);
const pageOut = (dir: 1 | -1) => (dir === 1 ? SlideOutLeft : SlideOutRight).duration(PAGE_MS).easing(pageEase);

export function StepScreen({ pageKey, direction = 1, header, step, title, children, button, onBack, onSkip, centered, backIcon, backLabel, sheet }: {
  /** Shown inside a slide-up panel: no status-bar spacing at the top. */
  sheet?: boolean;
  /** Changing this slides the old page out and the new one in. */
  pageKey?: string;
  /** 1 = forward (slide left), -1 = back (slide right). */
  direction?: 1 | -1;
  /** 'close' for slide-up panels. */
  backIcon?: 'back' | 'close';
  backLabel?: string;
  /** Shown above the title (e.g. the app mark). */
  header?: ReactNode;
  step?: string;
  title: ReactNode;
  children?: ReactNode;
  button: ReactNode;
  onBack?: () => void;
  onSkip?: () => void;
  /** Centre the text (welcome / all-set screens). */
  centered?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.flex, { backgroundColor: t.bg, paddingTop: sheet ? 8 : insets.top, paddingBottom: insets.bottom }]}>
      <TopBar onBack={onBack} onSkip={onSkip} backIcon={backIcon} backLabel={backLabel} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={[styles.flex, styles.clip]}>
        <Animated.View
          key={pageKey}
          entering={pageKey ? pageIn(direction) : undefined}
          exiting={pageKey ? pageOut(direction) : undefined}
          style={styles.page}
        >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.stepScroll, centered && styles.stepCentered]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {header}
          {!!step && <Text style={[styles.stepLabel, { color: t.text }]}>{step}</Text>}
          <Text style={[styles.stepTitle, { color: t.text }, centered && { textAlign: 'center' }]}>{title}</Text>
          {children}
        </ScrollView>
        <View style={[styles.stepButton, { marginBottom: 16 }]}>{button}</View>
        </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Centred, underlined blue text link. */
export function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <TouchableOpacity onPress={onPress} hitSlop={10} style={styles.linkWrap}>
      <Text style={[styles.link, { color: t.link }]}>{label}</Text>
    </TouchableOpacity>
  );
}

/** Binny's app mark: dark rounded square, green wordmark, pixel bin. */
export function AppMark({ size = 84, style }: { size?: number; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.mark,
        { width: size, height: size, borderRadius: size * 0.24, borderColor: t.dark ? '#333' : '#1A1A1A' },
        style,
      ]}
    >
      <Text style={[styles.markWord, { color: t.accent, fontSize: size * 0.2 }]}>binny</Text>
      <PixelBin pixelSize={Math.round(size / 15)} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bigButton: { height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  bigButtonText: { fontSize: 19, fontWeight: '600' },
  pill: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, borderWidth: 1.5 },
  pillText: { fontSize: 17, fontWeight: '500' },
  pillGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 24 },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginTop: 8,
  },
  valueLabel: { fontSize: 17, fontWeight: '500' },
  valuePill: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  valuePillText: { fontSize: 16, fontWeight: '500' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, height: 52 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backCircle: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  topText: { fontSize: 17, fontWeight: '500' },
  stepScroll: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 30, paddingBottom: 20 },
  stepCentered: { justifyContent: 'center', alignItems: 'center' },
  stepLabel: { fontSize: 16, fontWeight: '600', marginBottom: 10 },
  stepTitle: { fontSize: 32, fontWeight: '700', lineHeight: 40, letterSpacing: -0.4 },
  stepButton: { paddingHorizontal: 30 },
  clip: { overflow: 'hidden' },
  page: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  linkWrap: { alignSelf: 'center', marginTop: 22 },
  link: { fontSize: 16, fontWeight: '500', textDecorationLine: 'underline' },
  mark: { backgroundColor: '#1A1A1A', borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  markWord: { fontWeight: '800', letterSpacing: -0.3 },
});
