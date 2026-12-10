import { useEffect, useRef, useState } from 'react';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Platform, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { lireEtEffacerFragment } from '@/utils/fragment-url';

// Retour d'une connexion externe. Web : le backend redirige ici avec #token=<JWT> ou #erreur=<message> ;
// le fragment (#) n'est jamais envoyé à un serveur et il est effacé de l'URL dès qu'il est lu.
// iOS/Android : token ou erreur arrivent en paramètres de la route (bouton de connexion, ou lien
// seats://connexion-externe?token=… ouvert par le système).
export default function ConnexionExterneScreen() {
  const theme = useTheme();
  const { loginAvecToken } = useAuth();
  const paramsRoute = useLocalSearchParams();
  const [erreur, setErreur] = useState(null);

  // Le fragment est effacé dès sa lecture : une deuxième exécution de l'effet ne trouverait plus le token.
  const dejaLu = useRef(false);

  useEffect(() => {
    if (dejaLu.current) return;
    dejaLu.current = true;

    const params =
      Platform.OS === 'web'
        ? lireEtEffacerFragment()
        : new URLSearchParams(Object.entries(paramsRoute).filter(([, v]) => typeof v === 'string'));
    const token = params.get('token');
    const connexion = token
      ? loginAvecToken(token)
      : Promise.reject(new Error(params.get('erreur') || 'Connexion impossible, veuillez réessayer.'));
    connexion.then(() => router.replace('/(tabs)/events')).catch((err) => setErreur(err.message));
  }, [loginAvecToken, paramsRoute]);

  return (
    <ThemedView style={styles.container}>
      {erreur ? (
        <>
          <ThemedText style={styles.erreur}>{erreur}</ThemedText>
          <Link href="/(auth)/login">
            <ThemedText type="linkPrimary" style={{ color: theme.primary }}>
              Retour à la connexion
            </ThemedText>
          </Link>
        </>
      ) : (
        <>
          <ActivityIndicator color={theme.primary} />
          <ThemedText themeColor="textSecondary">Connexion en cours…</ThemedText>
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two, padding: Spacing.four },
  erreur: { color: '#ef4444', textAlign: 'center' },
});
