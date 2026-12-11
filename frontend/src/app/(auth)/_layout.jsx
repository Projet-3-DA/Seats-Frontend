import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

export default function AuthLayout() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  // Sans en-tête, les zones sûres doivent être ajoutées à la main : en haut (encoche, barre d'état)
  // et en bas (barre d'accueil iOS, barre de navigation Android), sinon le lien
  // « Créer un compte » reste caché sous la barre même en fin de défilement.
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          backgroundColor: theme.background,
        },
      }}
    />
  );
}
