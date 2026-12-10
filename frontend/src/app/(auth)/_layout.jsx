import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

export default function AuthLayout() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  // Sans en-tête, la zone sûre du haut (encoche, barre d'état) doit être ajoutée à la main.
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { paddingTop: insets.top, backgroundColor: theme.background },
      }}
    />
  );
}
