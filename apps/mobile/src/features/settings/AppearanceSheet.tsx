/** Sheet for theme choice, AMOLED on dark themes, and haptics; writes to the settings store. */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { Sheet } from '@/components/ui/Sheet';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { useSettingsStore } from '@/stores/settings/settings.store';
import { themeLabels } from '@/theme/tokens/colors.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

export interface AppearanceSheetProps {
  visible: boolean;
  onClose: () => void;
}

interface ToggleRowProps {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  testID: string;
}

function ToggleRow({
  label,
  description,
  value,
  onValueChange,
  testID,
}: ToggleRowProps) {
  return (
    <View style={[styles.toggleRow, { gap: spacing[4] }]}>
      <View style={[styles.toggleCopy, { gap: spacing[1] }]}>
        <AppText variant="titleSmall">{label}</AppText>
        <AppText variant="bodySmall" color="onSurfaceVariant">
          {description}
        </AppText>
      </View>
      <ToggleSwitch
        testID={testID}
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
      />
    </View>
  );
}

export function AppearanceSheet({
  visible,
  onClose,
}: AppearanceSheetProps) {
  const theme = useTheme();
  const amoled = useSettingsStore((state) => state.amoled);
  const setAmoled = useSettingsStore((state) => state.setAmoled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const setHapticsEnabled = useSettingsStore(
    (state) => state.setHapticsEnabled,
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Appearance"
      testID="appearance.sheet"
    >
      <View style={{ gap: spacing[3] }}>
        <View style={{ gap: spacing[1] }}>
          <AppText variant="titleMedium">Theme</AppText>
          <AppText variant="bodySmall" color="onSurfaceVariant">
            Pick a palette. Until you choose, Rheoson follows your device light
            or dark setting.
          </AppText>
        </View>
        <View style={[styles.chipGrid, { gap: spacing[2] }]}>
          {theme.themeNames.map((name) => (
            <Chip
              key={name}
              testID={`appearance.theme.${name}`}
              label={themeLabels[name]}
              selected={theme.name === name}
              onPress={() => theme.setTheme(name)}
            />
          ))}
        </View>
      </View>

      <View style={[styles.section, { gap: spacing[2], marginTop: spacing[4] }]}>
        <AppText variant="titleMedium">Display and touch</AppText>
        {theme.isDark ? (
          <ToggleRow
            testID="appearance.amoledSwitch"
            label="AMOLED black"
            description="Use pure black surfaces on dark themes."
            value={amoled}
            onValueChange={setAmoled}
          />
        ) : null}
        <ToggleRow
          testID="appearance.hapticsSwitch"
          label="Haptic feedback"
          description="A light tick on buttons and tabs."
          value={hapticsEnabled}
          onValueChange={setHapticsEnabled}
        />
      </View>

    </Sheet>
  );
}

const styles = StyleSheet.create({
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  section: {
    width: '100%',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
  },
  toggleCopy: {
    flex: 1,
  },
});
