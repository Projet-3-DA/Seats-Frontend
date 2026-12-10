const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ router: { replace: (...args) => mockReplace(...args) } }));
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';

import { API_URL } from '@/constants/api';
import { RETOUR_MOBILE } from '@/constants/fournisseurs';
import { BoutonsConnexionExterne } from './boutons-connexion-externe';

// Affiche les boutons avec la liste des fournisseurs configurés renvoyée par le backend.
async function afficher(reponse) {
  global.fetch = jest.fn().mockImplementation(reponse);
  await render(<BoutonsConnexionExterne />);
  await act(async () => {});
}

const configures = (data) => async () => ({ json: async () => ({ success: true, data }) });

describe('BoutonsConnexionExterne', () => {
  // Jest tourne en environnement mobile : le bouton ouvre une fenêtre de connexion dans l'app
  // (sur le web, window.location).
  beforeEach(() => {
    jest.clearAllMocks();
    WebBrowser.openAuthSessionAsync.mockResolvedValue({ type: 'cancel' });
  });

  it('affiche un bouton par fournisseur', async () => {
    await afficher(configures(['github']));

    for (const nom of ['GitHub', 'Google', 'Microsoft']) {
      expect(screen.getByText(`Continuer avec ${nom}`)).toBeTruthy();
    }
    expect(global.fetch).toHaveBeenCalledWith(`${API_URL}/auth/fournisseurs`);
  });

  it.each(['github', 'google'])('envoie vers la route « %s » du backend quand il est configuré', async (id) => {
    await afficher(configures(['github', 'google']));

    fireEvent.press(screen.getByTestId(`connexion-${id}`));

    expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalledWith(`${API_URL}/auth/${id}?mobile=1`, RETOUR_MOBILE);
  });

  it('désactive et annonce « Bientôt » les fournisseurs non configurés', async () => {
    await afficher(configures(['github', 'google']));

    const bouton = screen.getByTestId('connexion-microsoft');
    expect(bouton.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(bouton);
    expect(WebBrowser.openAuthSessionAsync).not.toHaveBeenCalled();
    expect(screen.getAllByText('Bientôt')).toHaveLength(1);
  });

  it('désactive tous les boutons si le backend est injoignable', async () => {
    await afficher(async () => {
      throw new Error('réseau');
    });

    expect(screen.getAllByText('Bientôt')).toHaveLength(3);
  });
});

describe('BoutonsConnexionExterne avec un rôle (page d\'inscription)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    WebBrowser.openAuthSessionAsync.mockResolvedValue({ type: 'cancel' });
  });

  it('ajoute le rôle à la route du backend', async () => {
    global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ success: true, data: ['google'] }) });
    await render(<BoutonsConnexionExterne role="organisateur" />);
    await act(async () => {});

    fireEvent.press(screen.getByTestId('connexion-google'));

    expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalledWith(
      `${API_URL}/auth/google?role=organisateur&mobile=1`,
      RETOUR_MOBILE,
    );
  });
});

describe("BoutonsConnexionExterne : retour dans l'app mobile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ success: true, data: ['github'] }) });
  });

  async function connecter(resultat) {
    WebBrowser.openAuthSessionAsync.mockResolvedValue(resultat);
    await render(<BoutonsConnexionExterne />);
    await act(async () => {});
    await act(async () => {
      fireEvent.press(screen.getByTestId('connexion-github'));
    });
  }

  it('passe le token reçu à l\'écran de connexion externe', async () => {
    await connecter({ type: 'success', url: `${RETOUR_MOBILE}?token=jwt-abc` });

    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/connexion-externe', params: { token: 'jwt-abc' } });
  });

  it('passe l\'erreur renvoyée par le backend', async () => {
    await connecter({ type: 'success', url: `${RETOUR_MOBILE}?erreur=${encodeURIComponent('Connexion GitHub annulée.')}` });

    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/connexion-externe',
      params: { erreur: 'Connexion GitHub annulée.' },
    });
  });

  it('reste sur la page si l\'utilisateur ferme la fenêtre', async () => {
    await connecter({ type: 'cancel' });

    expect(mockReplace).not.toHaveBeenCalled();
  });
});
