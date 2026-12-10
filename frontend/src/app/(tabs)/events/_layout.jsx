import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

export default function EventsStackLayout() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  // La liste n'a pas d'en-tête (l'onglet porte déjà le nom et l'écran son titre) : elle reçoit la zone sûre
  // du haut (encoche, barre d'état). Le plan de salle a un en-tête, avec le bouton retour, qui la gère déjà.
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
          contentStyle: { paddingTop: insets.top, backgroundColor: theme.background },
        }}
      />
      <Stack.Screen name="[id]" options={{ title: 'Plan de salle' }} />
    </Stack>
  );
}
