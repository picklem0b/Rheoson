import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { spacing } from '@/theme/spacing.tokens';
import type { TypographyVariant } from '@/theme/typography.tokens';

interface TypeSample {
  variant: TypographyVariant;
  label: string;
  text: string;
  tabular?: boolean;
}

const SAMPLES: readonly TypeSample[] = [
  { variant: 'displayLarge', label: 'displayLarge · 44/56', text: 'Wrapped' },
  {
    variant: 'displayMedium',
    label: 'displayMedium · 36/46',
    text: '12,480',
    tabular: true,
  },
  {
    variant: 'displaySmall',
    label: 'displaySmall · 30/39',
    text: 'Your year in sound',
  },
  {
    variant: 'headlineLarge',
    label: 'headlineLarge · 26/33',
    text: 'Recently played',
  },
  {
    variant: 'headlineMedium',
    label: 'headlineMedium · 22/28',
    text: 'Good evening, Sam',
  },
  {
    variant: 'headlineSmall',
    label: 'headlineSmall · 20/26',
    text: 'Midnight City',
  },
  { variant: 'titleLarge', label: 'titleLarge · 19/24', text: 'Made for you' },
  { variant: 'titleMedium', label: 'titleMedium · 15/20', text: 'Card title' },
  { variant: 'titleSmall', label: 'titleSmall · 13/18', text: 'Small heading' },
  {
    variant: 'bodyLarge',
    label: 'bodyLarge · 15/21',
    text: 'Body text for longer reading.',
  },
  {
    variant: 'bodyMedium',
    label: 'bodyMedium · 14/20',
    text: 'Card info and descriptions.',
  },
  {
    variant: 'bodySmall',
    label: 'bodySmall · 12/17',
    text: 'Subtitles and metadata.',
  },
  { variant: 'labelLarge', label: 'labelLarge · 13/18', text: 'Button label' },
  { variant: 'labelMedium', label: 'labelMedium · 12/16', text: 'Small label' },
  { variant: 'labelSmall', label: 'labelSmall · 11/14', text: 'Caption text' },
];

export function TypographySpecimen() {
  return (
    <View style={{ gap: spacing[4] }}>
      {SAMPLES.map((sample) => (
        <View key={sample.variant} style={{ gap: spacing[1] }}>
          <AppText variant="labelSmall" color="onSurfaceVariant">
            {sample.label}
          </AppText>
          <AppText
            variant={sample.variant}
            tabular={sample.tabular}
            numberOfLines={1}
          >
            {sample.text}
          </AppText>
        </View>
      ))}
    </View>
  );
}
