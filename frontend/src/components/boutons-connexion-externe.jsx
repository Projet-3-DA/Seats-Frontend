import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { API_URL } from '@/constants/api';
import { FOURNISSEURS, RETOUR_MOBILE, urlConnexion } from '@/constants/fournisseurs';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Sur le web, on quitte la page dans le même onglet : le backend nous renverra sur /connexion-externe.
// Sur iOS/Android, la connexion s'ouvre dans une fenêtre de l'app (ASWebAuthenticationSession sur iOS,
// Custom Tab sur Android), qui se ferme d'elle-même quand le backend redirige vers RETOUR_MOBILE. On
// passe alors le token (ou l'erreur) à l'écran /connexion-externe. Fenêtre fermée par l'utilisateur :
// on reste sur la page.
async function ouvrir(fournisseur, role) {
  if (Platform.OS === 'web') {
    window.location.assign(urlConnexion(fournisseur, role));
    return;
  }
  const resultat = await WebBrowser.openAuthSessionAsync(urlConnexion(fournisseur, role, true), RETOUR_MOBILE);
  if (resultat.type !== 'success') return;
  const params = new URLSearchParams(resultat.url.split('?')[1]?.split('#')[0] ?? '');
  const token = params.get('token');
  const erreur = params.get('erreur');
  router.replace({
    pathname: '/connexion-externe',
    params: token ? { token } : { erreur: erreur || 'Connexion impossible, veuillez réessayer.' },
  });
}

// `role` : transmis par la page d'inscription ; absent sur la page de connexion (rôle par défaut).
export function BoutonsConnexionExterne({ role } = {}) {
  const theme = useTheme();
  // Tant que le backend n'a pas répondu (ou s'il est injoignable), aucun bouton n'est actif.
  const [disponibles, setDisponibles] = useState([]);

  useEffect(() => {
    fetch(`${API_URL}/auth/fournisseurs`)
      .then((res) => res.json())
      .then((json) => setDisponibles(json.data ?? []))
      .catch(() => setDisponibles([]));
  }, []);

  return (
    <View style={styles.liste}>
      {FOURNISSEURS.map(({ id, nom, icone }) => {
        const disponible = disponibles.includes(id);
        return (
          <Pressable
            key={id}
            testID={`connexion-${id}`}
            accessibilityRole="button"
            accessibilityState={{ disabled: !disponible }}
            disabled={!disponible}
            onPress={() => ouvrir(id, role).catch((err) => console.error('[Connexion externe]:', err))}
            style={[
              styles.bouton,
              {
                borderColor: theme.backgroundSelected,
                opacity: disponible ? 1 : 0.5,
              },
            ]}
          >
            <Ionicons name={icone} size={20} color={theme.text} />
            <ThemedText style={styles.texte}>Continuer avec {nom}</ThemedText>
            {!disponible && (
              <ThemedText type="small" themeColor="textSecondary">
                Bientôt
              </ThemedText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  liste: { gap: Spacing.two },
  bouton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  texte: { flex: 1, fontWeight: '600' },
});
