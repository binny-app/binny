import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BigButton, Link, StepScreen } from '../src/components/ui';
import { AddressPicker, type AddressChoice } from '../src/components/AddressPicker';
import { CustomPickupForm, isCompleteCustom } from '../src/components/CustomPickupForm';
import { CUSTOM_ID, type CustomPickup } from '../src/data/custom';
import { addBins, useSlots } from '../src/store/useSlots';
import { ensurePermission } from '../src/services/reminders';
import { useTheme } from '../src/theme';

/** The + panel: add an address; Binny works out the bins (or your own pickup day). */
export default function AddAddress() {
  const t = useTheme();
  const router = useRouter();
  const setCustom = useSlots((s) => s.setCustom);
  const [address, setAddress] = useState<AddressChoice | null>(null);
  const [custom, setCustomDraft] = useState<Partial<CustomPickup>>(useSlots.getState().custom ?? {});

  const selfHaul = address?.service === 'selfhaul';
  const ready = !!address && (!selfHaul || isCompleteCustom(custom));

  async function save() {
    if (!address) return;
    const before = useSlots.getState().slots.filter(Boolean).length;
    if (address.service === 'automatic') {
      addBins([address.zones.garbageId, address.zones.recyclingId].filter(Boolean) as string[]);
    } else if (isCompleteCustom(custom)) {
      setCustom(custom);
      addBins([CUSTOM_ID]);
    }
    const after = useSlots.getState().slots.filter(Boolean).length;
    if (after === before && address.service === 'automatic') {
      Alert.alert('Already added', 'Those bins are already on your calendar.');
    }
    await ensurePermission();
    router.back();
  }

  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StepScreen
        onBack={() => router.back()}
        backIcon="close"
        sheet
        title={<Text>{selfHaul ? 'Set your own pickup day' : 'Add an address'}</Text>}
        button={<BigButton label="Add to calendar" onPress={save} disabled={!ready} />}
      >
        <AddressPicker value={address} onChange={setAddress} />
        {selfHaul && <CustomPickupForm value={custom} onChange={setCustomDraft} />}
        {!address && <Link label="View available areas" onPress={() => router.push('/areas')} />}
      </StepScreen>
    </>
  );
}
