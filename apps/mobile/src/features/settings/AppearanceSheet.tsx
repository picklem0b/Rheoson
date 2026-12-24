import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { PillButton } from '@/components/ui/PillButton';
import { Sheet } from '@/components/ui/Sheet';
import { useSettingsStore } from '@/stores/settings.store';
import { themeLabels } from '@/theme/colors.tokens';
import { spacing } from '@/theme/spacing.tokens';
import { useTheme } from '@/theme/useTheme';

export interface AppearanceSheetProps {
  visible: boolean;
  onClose: () => void;
  onOpenGallery?: () => void;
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
  const theme = useTheme();

  return (
    <View style={[styles.toggleRow, { gap: spacing[4] }]}>
      <View style={[styles.toggleCopy, { gap: spacing[1] }]}>
        <AppText variant="titleSmall">{label}</AppText>
        <AppText variant="bodySmall" color="onSurfaceVariant">
          {description}
        </AppText>
      </View>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        trackColor={{
          false: theme.colors.surfaceContainerHighest,
          true: theme.colors.primary,
        }}
        thumbColor={value ? theme.colors.onPrimary : theme.colors.outline}
        ios_backgroundColor={theme.colors.surfaceContainerHighest}
      />
    </View>
  );
}

export function AppearanceSheet({
  visible,
  onClose,
  onOpenGallery,
}: AppearanceSheetProps) {
  const theme = useTheme();
  const amoled = useSettingsStore((state) => state.amoled);
  const setAmoled = useSettingsStore((state) => state.setAmoled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const setHapticsEnabled = useSettingsStore(
    (state) => state.setHapticsEnabled,
  );

  const handleOpenGallery = () => {
    onClose();
    onOpenGallery?.();
  };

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

      {onOpenGallery ? (
        <View style={{ marginTop: spacing[4] }}>
          <PillButton
            testID="appearance.galleryButton"
            label="Open design gallery"
            icon="palette"
            variant="tonal"
            onPress={handleOpenGallery}
          />
        </View>
      ) : null}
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
