import { StyleSheet } from 'react-native';

export const common = StyleSheet.create({
  // Layout
  safe: { flex: 1, backgroundColor: '#FFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Sub-screen navigation header (back icon + title + spacer)
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5E5',
  },
  headerTitle: { fontSize: 17, fontWeight: '600', color: '#000' },

  // Primary button (black, full-width)
  btn: {
    height: 52,
    backgroundColor: '#000',
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  btnDisabled: { opacity: 0.35 },

  // Secondary button (outlined)
  btnSecondary: {
    height: 52,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondaryText: { fontSize: 16, color: '#000' },

  // Option picker rows (Nudge's nudge-type rows)
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    borderRadius: 12,
  },
  optionRowActive: { borderColor: '#000' },
  optionEmoji: { fontSize: 24, marginRight: 14 },
  optionLabel: { flex: 1, fontSize: 15, color: '#000' },
  optionLabelActive: { fontWeight: '500' },



  // Success / confirmation screens
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  successTitle: { fontSize: 20, fontWeight: '700', color: '#000', marginBottom: 8 },
  successSub: { fontSize: 15, color: '#9E9E9E', textAlign: 'center', lineHeight: 22, marginBottom: 40 },

  // Inline error
  error: { fontSize: 13, color: '#D32F2F', marginBottom: 8 },
});
