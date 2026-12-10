const mockReplace = jest.fn();
const mockParams = jest.fn(() => ({}));
jest.mock('expo-router', () => ({
  Link: ({ children }) => children,
  router: { replace: (...args) => mockReplace(...args) },
  useLocalSearchParams: () => mockParams(),
}));
jest.mock('@/lib/auth-context', () => ({ useAuth: jest.fn() }));
jest.mock('@/utils/fragment-url', () => ({ lireEtEffacerFragment: jest.fn() }));

import { act, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { useAuth } from '@/lib/auth-context';
import { lireEtEffacerFragment } from '@/utils/fragment-url';
import ConnexionExterneScreen from '../connexion-externe';

// Le fragment (#) n'existe que sur le web : ces tests simulent Platform.OS === 'web'.
async function afficherAvecFragment(fragment) {
  Platform.OS = 'web';
  lireEtEffacerFragment.mockReturnValue(new URLSearchParams(fragment.slice(1)));
  await render(<ConnexionExterneScreen />);
  await act(async () => {});
}

const OS_INITIAL = Platform.OS;

describe('ConnexionExterneScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    Platform.OS = OS_INITIAL;
  });

  it('connecte avec le token reçu et redirige vers les événements', async () => {
    const loginAvecToken = jest.fn().mockResolvedValue();
    useAuth.mockReturnValue({ loginAvecToken });

    await afficherAvecFragment('#token=jwt-abc');

    expect(loginAvecToken).toHaveBeenCalledWith('jwt-abc');
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/events');
  });

  it('affiche l\'erreur renvoyée par le backend', async () => {
    const loginAvecToken = jest.fn();
    useAuth.mockReturnValue({ loginAvecToken });

    await afficherAvecFragment(`#erreur=${encodeURIComponent('Connexion GitHub annulée.')}`);

    expect(loginAvecToken).not.toHaveBeenCalled();
    expect(screen.getByText('Connexion GitHub annulée.')).toBeTruthy();
    expect(screen.getByText('Retour à la connexion')).toBeTruthy();
  });

  it('affiche une erreur si le token est refusé', async () => {
    useAuth.mockReturnValue({ loginAvecToken: jest.fn().mockRejectedValue(new Error('Token invalide')) });

    await afficherAvecFragment('#token=mauvais');

    expect(screen.getByText('Token invalide')).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

describe('ConnexionExterneScreen sur iOS/Android', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'ios';
  });

  afterEach(() => {
    Platform.OS = OS_INITIAL;
  });

  it('connecte avec le token passé en paramètre de route', async () => {
    const loginAvecToken = jest.fn().mockResolvedValue();
    useAuth.mockReturnValue({ loginAvecToken });
    mockParams.mockReturnValue({ token: 'jwt-mobile' });

    await render(<ConnexionExterneScreen />);
    await act(async () => {});

    expect(lireEtEffacerFragment).not.toHaveBeenCalled();
    expect(loginAvecToken).toHaveBeenCalledWith('jwt-mobile');
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/events');
  });

  it('affiche l\'erreur passée en paramètre de route', async () => {
    useAuth.mockReturnValue({ loginAvecToken: jest.fn() });
    mockParams.mockReturnValue({ erreur: 'Connexion annulée.' });

    await render(<ConnexionExterneScreen />);
    await act(async () => {});

    expect(screen.getByText('Connexion annulée.')).toBeTruthy();
  });
});
