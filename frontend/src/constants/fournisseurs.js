import { API_URL } from '@/constants/api';

// Fournisseurs de connexion externe affichés sur la page de connexion. Le backend indique lesquels sont
// configurés (GET /auth/fournisseurs) ; les autres restent visibles mais désactivés (« Bientôt »).
// GitHub : OAuth 2 (#101). Google, Microsoft : OpenID Connect (#114).
export const FOURNISSEURS = [
  { id: 'github', nom: 'GitHub', icone: 'logo-github' },
  { id: 'google', nom: 'Google', icone: 'logo-google' },
  { id: 'microsoft', nom: 'Microsoft', icone: 'logo-microsoft' },
];

// Adresse de retour dans l'app mobile après la connexion. Doit correspondre au `scheme` de app.json et
// à APP_SCHEME du backend (défaut : seats).
export const RETOUR_MOBILE = 'seats://connexion-externe';

// Le backend redirige vers le fournisseur, puis revient sur /connexion-externe avec le token.
// `role` (page d'inscription) : rôle d'un compte créé à cette connexion ; un compte existant garde le sien.
// `mobile` : le backend renvoie alors vers l'app (RETOUR_MOBILE) au lieu du site web.
export function urlConnexion(fournisseur, role, mobile = false) {
  const params = new URLSearchParams();
  if (role) params.set('role', role);
  if (mobile) params.set('mobile', '1');
  const query = params.toString();
  return `${API_URL}/auth/${fournisseur}${query ? `?${query}` : ''}`;
}
