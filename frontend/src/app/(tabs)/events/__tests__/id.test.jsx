// useFocusEffect : l'écran a le focus dès son affichage. `globalThis.perdreFocus` simule le passage à un
// autre onglet de l'application (#145), `globalThis.reprendreFocus` le retour sur le plan.
jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return {
    useLocalSearchParams: () => ({ id: '1' }),
    useFocusEffect: (effet) =>
      useEffect(() => {
        const quitter = effet();
        globalThis.perdreFocus = quitter;
        globalThis.reprendreFocus = () => {
          globalThis.perdreFocus = effet();
        };
        return quitter;
      }, [effet]),
  };
});
jest.mock('@/lib/auth-context', () => ({ useAuth: jest.fn() }));
// Faux socket : le serveur accepte toute sélection, et `socketTest.recevoir` simule un événement diffusé.
jest.mock('socket.io-client', () => {
  const ecouteurs = {};
  const socket = {
    on: (evt, fn) => (ecouteurs[evt] = fn),
    off: jest.fn(() => {
      for (const evt of Object.keys(ecouteurs)) delete ecouteurs[evt];
    }),
    emit: jest.fn((evt, data, ack) => ack?.(globalThis.reponseSelection ?? { ok: true, delaiMs: 120_000 })),
    // Comme le vrai socket.io-client : disconnect() déclenche localement l'écouteur 'disconnect' encore
    // attaché (#40), pour pouvoir reproduire le bug d'un socket abandonné qui agit encore sur le composant.
    disconnect: jest.fn(() => ecouteurs.disconnect?.()),
    connect: jest.fn(),
    connected: false,
  };
  globalThis.socketTest = { socket, recevoir: (evt, data) => ecouteurs[evt]?.(data) };
  return { io: () => socket };
});

import { render, screen, fireEvent, act } from '@testing-library/react-native';

import { useAuth } from '@/lib/auth-context';
import EventSeatMapScreen from '../[id]';

function reponse(json, ok = true, status = ok ? 200 : 400) {
  return { ok, status, json: async () => json };
}

const plan = {
  evenementId: 1,
  salle: { id: 19, nom: 'Salle A' },
  sieges: [
    { id: 101, rangee: 1, colonne: 1, etat: 'libre' },
    { id: 103, rangee: 1, colonne: 3, etat: 'reserve' },
  ],
};

// ponytail: même limitation que events/index.test.jsx — `findByText` ne se résout jamais avec le
// test-renderer de ce projet, on sonde donc nous-mêmes en vrai temps.
async function attendreQue(predicat, { limiteMs = 5000, intervalleMs = 25 } = {}) {
  const debut = Date.now();
  for (;;) {
    let atteint = false;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, intervalleMs));
      atteint = predicat();
    });
    if (atteint) return;
    if (Date.now() - debut > limiteMs) {
      throw new Error(`attendreQue : condition jamais atteinte après ${limiteMs} ms`);
    }
  }
}

describe('EventSeatMapScreen', () => {
  const fetchOriginal = global.fetch;

  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  it('affiche le plan de salle avec les sièges libres et réservés', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.getByTestId('siege-101')).toBeTruthy();
    expect(screen.getByTestId('siege-103')).toBeTruthy();
  });

  it("n'affiche pas le bouton Réserver pour un utilisateur non spectateur", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'organisateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.queryByText('Réserver')).toBeNull();
    expect(
      screen.getByText('Plan en consultation seulement : la réservation est réservée aux spectateurs.'),
    ).toBeTruthy();
    expect(screen.queryByText('Connectez-vous en tant que spectateur pour réserver des sièges.')).toBeNull();
  });

  it('invite un visiteur non connecté à se connecter pour réserver (#87)', async () => {
    useAuth.mockReturnValue({ token: null, user: null });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.queryByText('Réserver')).toBeNull();
    expect(screen.getByText('Connectez-vous en tant que spectateur pour réserver des sièges.')).toBeTruthy();
  });

  it('signale un événement terminé et ne permet pas de réserver (#82)', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    const planPasse = { ...plan, dateHeure: new Date(Date.now() - 86_400_000).toISOString() };
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planPasse }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.getByText("Événement terminé : il n'est plus possible de réserver.")).toBeTruthy();
    expect(screen.queryByText('Réserver')).toBeNull();
    await fireEvent.press(screen.getByTestId('siege-101'));
    expect(screen.queryByText('Réserver (1)')).toBeNull();
  });

  it('ignore un clic sur un siège occupé', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-103'));

    expect(screen.queryByText('Réserver (1)')).toBeNull();
    expect(screen.getByText('Réserver')).toBeTruthy(); // aucune sélection : le bouton reste vide/désactivé
  });

  it('sélectionne des sièges libres et réserve avec succès', async () => {
    useAuth.mockReturnValue({ token: 'jeton-valide', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(reponse({ success: true, data: [{ id: 1, siegeId: 101, statut: 'en_selection' }] }))
      .mockResolvedValueOnce(reponse({ success: true, data: plan }));
    await fireEvent.press(screen.getByText('Réserver (1)'));
    await fireEvent.press(screen.getByText('Confirmer'));

    await attendreQue(() => screen.queryByText('Réservation confirmée !') !== null);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/reservations'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer jeton-valide' }),
        body: JSON.stringify({ evenementId: 1, siegeIds: [101] }),
      }),
    );
  });

  it("affiche l'erreur et rafraîchit le plan si un siège vient d'être pris (409)", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);

    const planApresConflit = {
      ...plan,
      sieges: [{ ...plan.sieges[0], etat: 'reserve' }, plan.sieges[1]],
    };
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(reponse({ success: false, error: 'Ce siège vient d\'être pris.' }, false))
      .mockResolvedValueOnce(reponse({ success: true, data: planApresConflit }));

    await fireEvent.press(screen.getByText('Réserver (1)'));
    await fireEvent.press(screen.getByText('Confirmer'));

    await attendreQue(() => screen.queryByText('Ce siège vient d\'être pris.') !== null);

    // Le siège pris entretemps n'est plus dans la sélection : impossible de rester bloqué dessus.
    expect(screen.queryByText('Réserver (1)')).toBeNull();
    expect(screen.getByText('Réserver')).toBeTruthy();
  });

  it('retire de la sélection uniquement les sièges pris entretemps, garde les autres sélectionnés', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    const planDeuxLibres = {
      ...plan,
      sieges: [plan.sieges[0], { id: 104, rangee: 1, colonne: 4, etat: 'libre' }, plan.sieges[1]],
    };
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    await fireEvent.press(screen.getByTestId('siege-104'));
    await attendreQue(() => screen.queryByText('Réserver (2)') !== null);

    // Le siège 101 vient d'être pris par quelqu'un d'autre ; le 104 est toujours libre.
    const planApresConflit = {
      ...planDeuxLibres,
      sieges: [{ ...planDeuxLibres.sieges[0], etat: 'reserve' }, planDeuxLibres.sieges[1], planDeuxLibres.sieges[2]],
    };
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(reponse({ success: false, error: 'Ce siège vient d\'être pris.' }, false))
      .mockResolvedValueOnce(reponse({ success: true, data: planApresConflit }));

    await fireEvent.press(screen.getByText('Réserver (2)'));
    await fireEvent.press(screen.getByText('Confirmer'));

    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    expect(screen.getByTestId('siege-101').props.accessibilityState?.disabled).toBe(true);
  });

  it("affiche la lettre de chaque rangée de part et d'autre du plan", async () => {
    useAuth.mockReturnValue({ token: null, user: null });
    const planDeuxRangees = { ...plan, sieges: [...plan.sieges, { id: 201, rangee: 2, colonne: 1, etat: 'libre' }] };
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxRangees }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.getAllByText('A')).toHaveLength(2);
    expect(screen.getAllByText('B')).toHaveLength(2);
  });

  it("n'enregistre rien avant « Confirmer » : « Réserver » n'ouvre que le récapitulatif", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    await fireEvent.press(screen.getByText('Réserver (1)'));

    expect(screen.getByText('Confirmer votre réservation')).toBeTruthy();
    expect(screen.getByText('Rangée A, siège 1')).toBeTruthy();
    expect(global.fetch).toHaveBeenCalledTimes(1); // seulement le chargement du plan, aucun POST
    expect(global.fetch.mock.calls.some(([, options]) => options?.method === 'POST')).toBe(false);
  });

  it('« Modifier ma sélection » revient à la sélection sans rien envoyer et garde les sièges choisis', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    await fireEvent.press(screen.getByText('Réserver (1)'));
    await fireEvent.press(screen.getByText('Modifier ma sélection'));

    expect(screen.queryByText('Confirmer votre réservation')).toBeNull();
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("affiche en jaune et bloque un siège en sélection par un autre, puis le rend dès qu'il est libéré (#8, #31, #32)", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    expect(screen.getByText('En sélection par un autre')).toBeTruthy();
    expect(screen.getByText('Ma sélection')).toBeTruthy();

    await act(async () => globalThis.socketTest.recevoir('siege:selectionne', { siegeId: 101 }));
    expect(screen.getByTestId('siege-101')).toHaveStyle({ backgroundColor: '#eab308' });
    // Au lieu de ne rien faire, le clic explique pourquoi ce siège reste bloqué (#16/#17).
    await fireEvent.press(screen.getByTestId('siege-101'));
    expect(screen.queryByText('Réserver (1)')).toBeNull();
    expect(screen.getByText("Ce siège est en cours de sélection par quelqu'un d'autre.")).toBeTruthy();

    await act(async () => globalThis.socketTest.recevoir('siege:libere', { siegeId: 101 }));
    await fireEvent.press(screen.getByTestId('siege-101'));
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
    expect(screen.getByTestId('siege-101')).toHaveStyle({ backgroundColor: '#2563eb' });

    // Plafond de 2 minutes atteint côté serveur (#169) : notre propre sélection est annulée.
    await act(async () => globalThis.socketTest.recevoir('selection:plafond', { evenementId: 1, siegeIds: [101] }));
    expect(screen.getByText('Réserver')).toBeTruthy();
  });

  it('ferme le récapitulatif quand le plafond de la sélection est atteint', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await fireEvent.press(screen.getByText('Réserver (1)'));
    expect(screen.getByText('Confirmer')).toBeTruthy();

    await act(async () => globalThis.socketTest.recevoir('selection:plafond', { evenementId: 1, siegeIds: [101] }));
    await act(async () => globalThis.socketTest.recevoir('siege:libere', { siegeId: 101 }));
    expect(screen.queryByText('Confirmer')).toBeNull();
    expect(screen.getByText('Réserver')).toBeTruthy();
    expect(screen.getByTestId('siege-101').props.accessibilityState?.disabled).toBe(false);
  });

  it("affiche le refus du serveur si le siège vient d'être sélectionné par un autre", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    globalThis.reponseSelection = { ok: false, error: "Ce siège est en cours de sélection par quelqu'un d'autre." };

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));

    expect(screen.getByText("Ce siège est en cours de sélection par quelqu'un d'autre.")).toBeTruthy();
    expect(screen.queryByText('Réserver (1)')).toBeNull();
    globalThis.reponseSelection = undefined;
  });
});

describe('EventSeatMapScreen : compte à rebours du plafond de 2 minutes (#37, #169)', () => {
  const fetchOriginal = global.fetch;

  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('affiche le temps restant dès qu’un siège est sélectionné', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.queryByText(/Temps restant pour confirmer/)).toBeNull();
    await fireEvent.press(screen.getByTestId('siege-101'));

    await attendreQue(() => screen.queryByText('Temps restant pour confirmer : 2:00') !== null);
  });

  it('fait diminuer le compte à rebours chaque seconde', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Temps restant pour confirmer : 2:00') !== null);

    await act(async () => {
      jest.useFakeTimers({ advanceTimers: true });
      jest.advanceTimersByTime(5000);
    });

    await attendreQue(() => screen.queryByText('Temps restant pour confirmer : 1:55') !== null);
  });

  it('un nouveau siège ne relance pas le compte à rebours : il affiche le temps restant donné par le serveur', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    const planDeuxLibres = {
      ...plan,
      sieges: [plan.sieges[0], { id: 104, rangee: 1, colonne: 4, etat: 'libre' }, plan.sieges[1]],
    };
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Temps restant pour confirmer : 2:00') !== null);

    await act(async () => {
      jest.useFakeTimers({ advanceTimers: true });
      jest.advanceTimersByTime(5000);
    });
    await attendreQue(() => screen.queryByText('Temps restant pour confirmer : 1:55') !== null);

    // Le 104 est choisi 5 s plus tard : le serveur répond qu'il reste 1:55 pour toute la sélection.
    globalThis.reponseSelection = { ok: true, delaiMs: 115_000 };
    await fireEvent.press(screen.getByTestId('siege-104'));
    globalThis.reponseSelection = undefined;
    await attendreQue(() => screen.queryByText('Réserver (2)') !== null);
    expect(screen.getByText('Temps restant pour confirmer : 1:55')).toBeTruthy();
    expect(screen.queryByText('Temps restant pour confirmer : 2:00')).toBeNull();
  });

  it('efface le compte à rebours en désélectionnant le dernier siège choisi', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Temps restant pour confirmer : 2:00') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    expect(screen.queryByText(/Temps restant pour confirmer/)).toBeNull();
  });
});

describe('EventSeatMapScreen : plafond de 2 minutes sur la sélection (#163, #169)', () => {
  const fetchOriginal = global.fetch;
  const MESSAGE_PLAFOND =
    'Les 2 minutes pour confirmer sont écoulées : vos sièges ont été libérés. Sélectionnez-les à nouveau pour réserver.';
  const MESSAGE_PLAFOND_UN_SIEGE =
    'Les 2 minutes pour confirmer sont écoulées : votre siège a été libéré. Sélectionnez-le à nouveau pour réserver.';
  const planDeuxLibres = {
    ...plan,
    sieges: [plan.sieges[0], { id: 102, rangee: 1, colonne: 2, etat: 'libre' }, plan.sieges[1]],
  };

  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  it('vide toute la sélection, ferme le récapitulatif et affiche le message du plafond', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await fireEvent.press(screen.getByTestId('siege-102'));
    await fireEvent.press(screen.getByText('Réserver (2)'));
    expect(screen.getByText('Confirmer')).toBeTruthy();

    // Le serveur annonce le plafond avant de libérer les sièges un à un.
    await act(async () => globalThis.socketTest.recevoir('selection:plafond', { evenementId: 1, siegeIds: [101, 102] }));

    expect(screen.getByText(MESSAGE_PLAFOND)).toBeTruthy();
    expect(screen.queryByText('Confirmer')).toBeNull();
    expect(screen.getByText('Réserver')).toBeTruthy();
    // Plus aucun siège : le compte à rebours disparaît lui aussi.
    expect(screen.queryByText(/Temps restant pour confirmer/)).toBeNull();
    expect(screen.getByTestId('siege-101')).not.toHaveStyle({ backgroundColor: '#2563eb' });
    expect(screen.getByTestId('siege-102')).not.toHaveStyle({ backgroundColor: '#2563eb' });

    // Les `siege:libere` qui suivent ne changent plus rien et le message reste affiché.
    await act(async () => globalThis.socketTest.recevoir('siege:libere', { siegeId: 101 }));
    await act(async () => globalThis.socketTest.recevoir('siege:libere', { siegeId: 102 }));
    expect(screen.getByText(MESSAGE_PLAFOND)).toBeTruthy();
  });

  it('retire le message dès que le spectateur sélectionne de nouveau un siège', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await act(async () => globalThis.socketTest.recevoir('selection:plafond', { evenementId: 1, siegeIds: [101] }));
    await act(async () => globalThis.socketTest.recevoir('siege:libere', { siegeId: 101 }));
    // Un seul siège libéré : le message est au singulier.
    expect(screen.getByText(MESSAGE_PLAFOND_UN_SIEGE)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('siege-102'));

    expect(screen.queryByText(MESSAGE_PLAFOND_UN_SIEGE)).toBeNull();
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
  });
});

describe('EventSeatMapScreen : prix par section dans le récapitulatif (#11)', () => {
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it('affiche le prix de chaque siège choisi et le total', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    const planAvecPrix = {
      ...plan,
      sieges: [
        { id: 101, rangee: 1, colonne: 1, etat: 'libre', sectionId: 10, prix: 40 },
        { id: 102, rangee: 1, colonne: 2, etat: 'libre', sectionId: null, prix: 25 },
      ],
    };
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planAvecPrix }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await fireEvent.press(screen.getByTestId('siege-102'));
    await fireEvent.press(screen.getByText('Réserver (2)'));

    expect(screen.getByText(/^40,00/)).toBeTruthy();
    expect(screen.getByText(/^25,00/)).toBeTruthy();
    expect(screen.getByText('Total')).toBeTruthy();
    expect(screen.getByText(/^65,00/)).toBeTruthy();
  });
});

describe('EventSeatMapScreen : sections par couleur sur le plan (#34)', () => {
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it('encadre chaque siège de la couleur de sa section et les liste dans la légende', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    const planAvecSections = {
      ...plan,
      sections: [{ id: 10, nom: 'Balcon', prix: 40, couleur: '#9333ea' }],
      sieges: [
        { id: 101, rangee: 1, colonne: 1, etat: 'libre', sectionId: 10, prix: 40 },
        { id: 102, rangee: 1, colonne: 2, etat: 'libre', sectionId: null, prix: 25 },
      ],
    };
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planAvecSections }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.getByTestId('siege-101')).toHaveStyle({ borderColor: '#9333ea', backgroundColor: '#22c55e' });
    expect(screen.getByTestId('siege-102')).not.toHaveStyle({ borderWidth: 3 });
    expect(screen.getByText(/^Balcon · 40,00/)).toBeTruthy();
  });

  it("n'affiche aucune légende de section pour une salle au tarif unique", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: { ...plan, sections: [] } }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.queryByText(/ · /)).toBeNull();
  });
});

describe('EventSeatMapScreen : plan qui dépasse l’écran', () => {
  const fetchOriginal = global.fetch;

  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  it('la grille ne s’étire pas en hauteur : pas de vide entre une petite salle et la légende', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    expect(screen.getByTestId('grille-sieges').props.style).toEqual(expect.objectContaining({ flexGrow: 0 }));
  });

  it('garde le plan affiché pendant le rechargement après « Confirmer », avec le message du résultat', async () => {
    useAuth.mockReturnValue({ token: 'jeton-valide', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);

    // Le rechargement du plan reste en cours tant qu'on ne le libère pas : on regarde l'écran pendant ce temps.
    let terminerRechargement;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(reponse({ success: true, data: [{ id: 1, siegeId: 101, statut: 'confirmee' }] }))
      .mockReturnValueOnce(new Promise((resolve) => (terminerRechargement = resolve)));
    await fireEvent.press(screen.getByText('Réserver (1)'));
    // L'appui reste en cours tant que le rechargement n'est pas libéré : on ne l'attend qu'à la fin, et on
    // laisse passer le temps sans act() pour ne pas chevaucher le sien.
    const appui = fireEvent.press(screen.getByText('Confirmer'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(global.fetch).toHaveBeenCalledTimes(2);

    // Le plan n'a pas été remplacé par le spinner : la page ne remonte pas en haut.
    expect(screen.getByTestId('siege-101')).toBeTruthy();
    expect(screen.getByText('Salle A')).toBeTruthy();
    expect(screen.getByText('Réservation confirmée !')).toBeTruthy();

    terminerRechargement(reponse({ success: true, data: plan }));
    await appui;
  });

  it("garde aussi le plan affiché avec le message d'erreur quand la réservation échoue", async () => {
    useAuth.mockReturnValue({ token: 'jeton-valide', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));

    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);

    let terminerRechargement;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(reponse({ success: false, error: 'Un siège vient d’être pris.' }, false))
      .mockReturnValueOnce(new Promise((resolve) => (terminerRechargement = resolve)));
    await fireEvent.press(screen.getByText('Réserver (1)'));
    // L'appui reste en cours tant que le rechargement n'est pas libéré : on ne l'attend qu'à la fin, et on
    // laisse passer le temps sans act() pour ne pas chevaucher le sien.
    const appui = fireEvent.press(screen.getByText('Confirmer'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(global.fetch).toHaveBeenCalledTimes(2);

    expect(screen.getByTestId('siege-101')).toBeTruthy();
    expect(screen.getByText('Un siège vient d’être pris.')).toBeTruthy();

    terminerRechargement(reponse({ success: true, data: plan }));
    await appui;
  });
});

describe('EventSeatMapScreen : resynchroniser après une confirmation qui échoue (#39)', () => {
  const fetchOriginal = global.fetch;
  const planDeuxLibres = {
    ...plan,
    sieges: [plan.sieges[0], { id: 104, rangee: 1, colonne: 4, etat: 'libre' }, plan.sieges[1]],
  };

  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  async function choisirEtConfirmer(ids, reponsesApres) {
    for (const siegeId of ids) await fireEvent.press(screen.getByTestId(`siege-${siegeId}`));
    await attendreQue(() => screen.queryByText(`Réserver (${ids.length})`) !== null);
    global.fetch = jest.fn();
    for (const r of reponsesApres) global.fetch.mockResolvedValueOnce(r);
    await fireEvent.press(screen.getByText(`Réserver (${ids.length})`));
    await fireEvent.press(screen.getByText('Confirmer'));
  }

  it('nomme le siège pris, l’encadre sur le plan et dit que les autres restent sélectionnés', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    const planApresConflit = {
      ...planDeuxLibres,
      sieges: [{ ...planDeuxLibres.sieges[0], etat: 'reserve' }, planDeuxLibres.sieges[1], planDeuxLibres.sieges[2]],
    };
    await choisirEtConfirmer(
      [101, 104],
      [reponse({ success: false, error: 'Un ou plusieurs sièges viennent d’être pris.' }, false), reponse({ success: true, data: planApresConflit })],
    );

    await attendreQue(() => screen.queryByTestId('sieges-perdus') !== null);
    const message = screen.getByTestId('sieges-perdus');
    expect(message).toHaveTextContent(/Ce siège a été pris.*rangée A, siège 1/);
    expect(message).toHaveTextContent(/Votre autre siège reste sélectionné/);
    expect(screen.getByLabelText("rangée A, siège 1, pris par quelqu'un d'autre")).toBeTruthy();
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
    // Le plan a été rechargé sans action du spectateur, et le serveur temps réel réinterrogé.
    expect(global.fetch).toHaveBeenLastCalledWith(expect.stringContaining('/evenements/1/plan'));
    expect(globalThis.socketTest.socket.emit).toHaveBeenCalledWith('plan:rejoindre', 1);
  });

  it('retire aussi un siège que le serveur dit tenu par un autre, absent du plan rechargé', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    // Le plan rechargé montre encore les deux sièges libres : seule la liste temps réel dit que le 104 est tenu.
    await choisirEtConfirmer(
      [101, 104],
      [reponse({ success: false, error: "Un ou plusieurs sièges sont en cours de sélection par quelqu'un d'autre." }, false), reponse({ success: true, data: planDeuxLibres })],
    );
    await attendreQue(() => screen.queryByText('Réserver (2)') !== null);
    await act(async () => globalThis.socketTest.recevoir('plan:selections', { siegeIds: [104] }));

    expect(screen.getByTestId('sieges-perdus')).toHaveTextContent(/rangée A, siège 4/);
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
    // Pas désactivé : un clic doit expliquer pourquoi au lieu de rester muet (#17), au lieu de bloquer le Pressable.
    expect(screen.getByTestId('siege-104').props.accessibilityState?.disabled).toBe(false);
  });

  it('efface le signalement dès que le spectateur choisit un autre siège', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    const planApresConflit = {
      ...planDeuxLibres,
      sieges: [{ ...planDeuxLibres.sieges[0], etat: 'reserve' }, planDeuxLibres.sieges[1], planDeuxLibres.sieges[2]],
    };
    await choisirEtConfirmer(
      [101],
      [reponse({ success: false, error: 'Un ou plusieurs sièges viennent d’être pris.' }, false), reponse({ success: true, data: planApresConflit })],
    );
    await attendreQue(() => screen.queryByTestId('sieges-perdus') !== null);
    expect(screen.getByTestId('sieges-perdus')).toHaveTextContent(/Choisissez d’autres sièges libres/);

    await fireEvent.press(screen.getByTestId('siege-104'));
    expect(screen.queryByTestId('sieges-perdus')).toBeNull();
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
  });

  it('serveur injoignable : message clair, plan et sélection gardés au lieu d’une page d’erreur', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await fireEvent.press(screen.getByText('Réserver (1)'));
    await fireEvent.press(screen.getByText('Confirmer'));

    await attendreQue(() => screen.queryByText(/Connexion au serveur impossible/) !== null);
    expect(screen.queryByText(/Erreur :/)).toBeNull();
    expect(screen.getByText('Salle A')).toBeTruthy();
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
    expect(screen.queryByTestId('sieges-perdus')).toBeNull();
  });
});

describe('EventSeatMapScreen : indicateur de connexion perdue/rétablie (#40)', () => {
  const fetchOriginal = global.fetch;

  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  it('affiche un message et bloque la sélection tant que la connexion est perdue', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    expect(screen.queryByTestId('connexion-perdue')).toBeNull();

    await act(async () => globalThis.socketTest.recevoir('disconnect'));

    expect(screen.getByTestId('connexion-perdue')).toBeTruthy();
    expect(screen.getByTestId('siege-101').props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('siege-101'));
    expect(screen.queryByText('Réserver (1)')).toBeNull();
  });

  it("reste bloqué pendant toute la resynchronisation après une reconnexion, pas juste à l'instant du connect", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    // Connexion initiale du socket (une vraie reconnexion doit en suivre une première).
    await act(async () => globalThis.socketTest.recevoir('connect'));
    await act(async () => globalThis.socketTest.recevoir('disconnect'));

    // Le rechargement du plan après reconnexion ne se termine pas tout de suite.
    let resoudrePlan;
    global.fetch = jest.fn(() => new Promise((resolve) => { resoudrePlan = resolve; }));
    await act(async () => globalThis.socketTest.recevoir('connect'));

    expect(screen.getByTestId('connexion-perdue')).toBeTruthy();
    expect(screen.getByTestId('siege-101').props.accessibilityState?.disabled).toBe(true);

    await act(async () => resoudrePlan(reponse({ success: true, data: plan })));

    expect(screen.queryByTestId('connexion-perdue')).toBeNull();
    expect(screen.getByTestId('siege-101').props.accessibilityState?.disabled).toBe(false);
  });

  it('recharge le plan à la reconnexion, pas seulement au montage', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await act(async () => globalThis.socketTest.recevoir('connect'));

    await act(async () => globalThis.socketTest.recevoir('disconnect'));
    await act(async () => globalThis.socketTest.recevoir('connect'));
    await attendreQue(() => screen.queryByTestId('connexion-perdue') === null);

    const appelsPlan = global.fetch.mock.calls.filter(([url]) => url.includes('/evenements/1/plan'));
    expect(appelsPlan).toHaveLength(2); // montage + reconnexion, pas juste le premier
  });

  it('désactive Réserver et Confirmer tant que la connexion est perdue', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await act(async () => globalThis.socketTest.recevoir('connect'));
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    await fireEvent.press(screen.getByText('Réserver (1)'));
    expect(screen.getByText('Confirmer votre réservation')).toBeTruthy();

    // Récapitulatif déjà ouvert : une coupure doit bloquer Confirmer.
    await act(async () => globalThis.socketTest.recevoir('disconnect'));
    global.fetch = jest.fn();
    await fireEvent.press(screen.getByText('Confirmer'));
    expect(global.fetch).not.toHaveBeenCalled();

    // Et bloquer aussi Réserver si on revient en arrière puis réessaie pendant la coupure.
    await fireEvent.press(screen.getByText('Modifier ma sélection'));
    await fireEvent.press(screen.getByText('Réserver (1)'));
    expect(screen.queryByText('Confirmer votre réservation')).toBeNull();
  });

  it('vide une sélection perdue pendant la coupure, avec un message, à la reconnexion', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    await act(async () => globalThis.socketTest.recevoir('connect'));

    // À la déconnexion, le serveur libère nos sièges : la sélection locale ne reflète plus rien.
    await act(async () => globalThis.socketTest.recevoir('disconnect'));
    await act(async () => globalThis.socketTest.recevoir('connect'));
    await attendreQue(() => screen.queryByTestId('connexion-perdue') === null);

    expect(
      screen.getByText('Connexion rétablie : votre sélection a été perdue pendant la coupure, sélectionnez à nouveau.'),
    ).toBeTruthy();
    expect(screen.getByText('Réserver')).toBeTruthy();
    expect(screen.getByTestId('siege-101')).not.toHaveStyle({ backgroundColor: '#2563eb' });
  });

  it("affiche « Connexion rétablie » à la reconnexion même sans sélection en cours", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    expect(screen.queryByTestId('connexion-retablie')).toBeNull();
    await act(async () => globalThis.socketTest.recevoir('connect'));

    await act(async () => globalThis.socketTest.recevoir('disconnect'));
    await act(async () => globalThis.socketTest.recevoir('connect'));
    await attendreQue(() => screen.queryByTestId('connexion-perdue') === null);

    expect(screen.getByTestId('connexion-retablie')).toBeTruthy();

    await act(async () => globalThis.socketTest.recevoir('disconnect'));
    expect(screen.queryByTestId('connexion-retablie')).toBeNull();
  });

  it("ne reste pas bloqué sur « Connexion perdue » quand l'effet socket se relance sans vraie coupure (ex. token résolu après le montage, rechargement direct de la page)", async () => {
    useAuth.mockReturnValue({ token: null, user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    const { rerender } = await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    expect(screen.queryByTestId('connexion-perdue')).toBeNull();

    // Le token se résout : l'effet socket (dépendances [id, token]) se relance. Son nettoyage doit
    // retirer les écouteurs de l'ancien socket avant de le déconnecter, sinon `disconnect()` déclenche
    // ici l'écouteur 'disconnect' encore attaché, sans qu'il y ait eu de vraie coupure.
    useAuth.mockReturnValue({ token: 'jeton-reel', user: { id: 5, role: 'spectateur' } });
    await act(async () => rerender(<EventSeatMapScreen />));
    // Premier connect du nouveau socket : jamais traité comme une reconnexion, donc ne rétablirait pas
    // `connecte` si jamais il avait été mis à `false` par erreur.
    await act(async () => globalThis.socketTest.recevoir('connect'));

    expect(screen.queryByTestId('connexion-perdue')).toBeNull();

    await act(async () => globalThis.socketTest.recevoir('disconnect'));

    expect(screen.getByTestId('connexion-perdue')).toBeTruthy();
    expect(screen.getByTestId('siege-101').props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('siege-101'));
    expect(screen.queryByText('Réserver (1)')).toBeNull();
  });

});

describe('EventSeatMapScreen : confirmation refusée après l’expiration de la sélection (#164)', () => {
  const fetchOriginal = global.fetch;

  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  it('vide la sélection et affiche le message du serveur (410), sans recharger le plan', async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    global.fetch = jest.fn().mockResolvedValueOnce(
      reponse({ success: false, error: 'Le délai de sélection est écoulé : veuillez resélectionner vos sièges.' }, false, 410),
    );
    await fireEvent.press(screen.getByText('Réserver (1)'));
    await fireEvent.press(screen.getByText('Confirmer'));

    await attendreQue(() => screen.queryByText(/Le délai de sélection est écoulé/) !== null);
    expect(screen.getByText('Réserver')).toBeTruthy();
    expect(screen.queryByText(/Confirmer votre réservation/)).toBeNull();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});

describe('EventSeatMapScreen : limite de 8 billets et 3 réservations par événement (#176)', () => {
  const fetchOriginal = global.fetch;
  const planDeuxLibres = {
    ...plan,
    sieges: [
      { id: 101, rangee: 1, colonne: 1, etat: 'libre' },
      { id: 102, rangee: 1, colonne: 2, etat: 'libre' },
      { id: 103, rangee: 1, colonne: 3, etat: 'reserve' },
    ],
  };
  const quota = (billetsRestants, transactionsRestantes) => ({
    evenementId: 1,
    billetsRestants,
    transactionsRestantes,
    maxBillets: 8,
    maxTransactions: 3,
  });
  const recevoirQuota = (data) => act(async () => globalThis.socketTest.recevoir('quota:maj', data));

  beforeEach(() => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: planDeuxLibres }));
  });
  afterEach(() => {
    global.fetch = fetchOriginal;
    globalThis.reponseSelection = undefined;
    jest.clearAllMocks();
  });

  async function afficherPlan() {
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
  }

  it("n'affiche rien tant que le serveur n'a pas envoyé le quota, puis ce qu'il reste", async () => {
    await afficherPlan();
    expect(screen.queryByTestId('quota')).toBeNull();

    await recevoirQuota(quota(8, 3));
    expect(screen.getByText('Il vous reste 8 billets sur 8 et 3 réservations sur 3 pour cet événement.')).toBeTruthy();
  });

  it('se met à jour quand un siège est choisi dans un autre onglet, sans recharger', async () => {
    await afficherPlan();
    await recevoirQuota(quota(3, 2));
    await recevoirQuota(quota(1, 1));

    expect(screen.getByText('Il vous reste 1 billet sur 8 et 1 réservation sur 3 pour cet événement.')).toBeTruthy();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("ignore le quota d'un autre événement", async () => {
    await afficherPlan();
    await recevoirQuota(quota(5, 2));
    await recevoirQuota({ ...quota(0, 0), evenementId: 99 });

    expect(screen.getByText('Il vous reste 5 billets sur 8 et 2 réservations sur 3 pour cet événement.')).toBeTruthy();
  });

  it('accepte le 8e siège, puis affiche le refus du serveur pour le 9e sans le sélectionner', async () => {
    await afficherPlan();
    await recevoirQuota(quota(1, 3));

    await fireEvent.press(screen.getByTestId('siege-101')); // 8e billet
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    await recevoirQuota(quota(0, 3));
    expect(screen.getByText('Vous avez atteint vos 8 billets et 3 réservations sur 3 pour cet événement.')).toBeTruthy();

    const refus = 'Vous avez atteint la limite de 8 billets pour cet événement (sièges réservés et sélectionnés compris).';
    globalThis.reponseSelection = { ok: false, error: refus };
    await fireEvent.press(screen.getByTestId('siege-102')); // 9e billet
    await attendreQue(() => screen.queryByText(refus) !== null);
    expect(screen.getByText('Réserver (1)')).toBeTruthy();
  });

  it('dit au spectateur qu’il a fait ses 3 réservations', async () => {
    await afficherPlan();
    await recevoirQuota(quota(4, 0));

    expect(
      screen.getByText('Vous avez fait vos 3 réservations pour cet événement : vous ne pouvez plus en faire d’autre.'),
    ).toBeTruthy();
  });

  it('4e réservation refusée (403) : message du serveur, sélection vidée et rendue aux autres', async () => {
    await afficherPlan();
    await fireEvent.press(screen.getByTestId('siege-101'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    const refus = 'Vous avez atteint la limite de 3 réservations confirmées pour cet événement.';
    global.fetch = jest.fn().mockResolvedValueOnce(reponse({ success: false, error: refus }, false, 403));

    await fireEvent.press(screen.getByText('Réserver (1)'));
    await fireEvent.press(screen.getByText('Confirmer'));

    await attendreQue(() => screen.queryByText(refus) !== null);
    expect(screen.getByText('Réserver')).toBeTruthy();
    expect(screen.queryByText(/Confirmer votre réservation/)).toBeNull();
    expect(screen.queryByText(/Temps restant/)).toBeNull();
    expect(globalThis.socketTest.socket.emit).toHaveBeenCalledWith('siege:deselectionner', { evenementId: 1, siegeId: 101 });
  });

  it("ne l'affiche pas à un organisateur", async () => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'organisateur' } });
    await afficherPlan();
    await recevoirQuota(quota(8, 3));

    expect(screen.queryByTestId('quota')).toBeNull();
  });
});

describe('EventSeatMapScreen : personnes qui consultent le plan (#145)', () => {
  const fetchOriginal = global.fetch;

  beforeEach(() => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
  });
  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  async function afficherPlan() {
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
  }
  const recevoir = (data) => act(async () => globalThis.socketTest.recevoir('plan:consultations', data));

  it("rejoint le plan de l'événement à la connexion, et n'affiche rien tant que le serveur n'a pas compté", async () => {
    await afficherPlan();
    await act(async () => globalThis.socketTest.recevoir('connect'));

    expect(globalThis.socketTest.socket.emit).toHaveBeenCalledWith('plan:rejoindre', 1);
    expect(screen.queryByText(/consulte/)).toBeNull();
  });

  it('affiche le nombre reçu et le met à jour à chaque arrivée ou départ, sans recharger', async () => {
    await afficherPlan();

    await recevoir({ evenementId: 1, nombre: 1 });
    expect(screen.getByText('Vous êtes la seule personne à consulter ce plan en ce moment.')).toBeTruthy();

    await recevoir({ evenementId: 1, nombre: 3 });
    expect(screen.getByText('3 personnes consultent ce plan en ce moment, vous compris.')).toBeTruthy();

    await recevoir({ evenementId: 1, nombre: 2 });
    expect(screen.getByText('2 personnes consultent ce plan en ce moment, vous compris.')).toBeTruthy();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("ignore le nombre d'un autre événement", async () => {
    await afficherPlan();

    await recevoir({ evenementId: 1, nombre: 2 });
    await recevoir({ evenementId: 99, nombre: 40 });

    expect(screen.getByText('2 personnes consultent ce plan en ce moment, vous compris.')).toBeTruthy();
    expect(screen.queryByText(/40 personnes/)).toBeNull();
  });

  it("l'affiche aussi à un visiteur qui n'est pas connecté", async () => {
    useAuth.mockReturnValue({ token: null, user: null });
    await afficherPlan();

    await recevoir({ evenementId: 1, nombre: 4 });
    expect(screen.getByText('4 personnes consultent ce plan en ce moment, vous compris.')).toBeTruthy();
  });
});

describe('EventSeatMapScreen : ne plus compter qui a quitté le plan (#145)', () => {
  const fetchOriginal = global.fetch;

  beforeEach(() => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
  });
  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  it("sort du plan en passant à un autre onglet de l'application, et n'affiche plus le nombre", async () => {
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    await act(async () => globalThis.socketTest.recevoir('plan:consultations', { evenementId: 1, nombre: 2 }));

    await act(async () => globalThis.perdreFocus());

    expect(globalThis.socketTest.socket.emit).toHaveBeenCalledWith('plan:quitter', 1);
    expect(screen.queryByText(/consultent ce plan/)).toBeNull();
  });

  it('sur le web, coupe la connexion quand on quitte la page, et la rétablit si la page est restaurée', async () => {
    // L'environnement de test est celui de React Native, sans écouteurs sur window : on simule ceux d'un navigateur.
    const ecouteurs = {};
    const ajouterOriginal = window.addEventListener;
    const retirerOriginal = window.removeEventListener;
    window.addEventListener = (evt, fn) => (ecouteurs[evt] = fn);
    window.removeEventListener = jest.fn();
    try {
      await render(<EventSeatMapScreen />);
      await attendreQue(() => screen.queryByText('Salle A') !== null);
      const { socket } = globalThis.socketTest;

      await act(async () => ecouteurs.pagehide());
      expect(socket.disconnect).toHaveBeenCalled();

      // Page simplement rechargée (pas restaurée depuis le cache) : rien à faire, elle se reconnecte seule.
      await act(async () => ecouteurs.pageshow({ persisted: false }));
      expect(socket.connect).not.toHaveBeenCalled();
      await act(async () => ecouteurs.pageshow({ persisted: true }));
      expect(socket.connect).toHaveBeenCalled();

      // En quittant l'écran, les écouteurs sont retirés.
      await act(async () => screen.unmount());
      expect(window.removeEventListener).toHaveBeenCalledWith('pagehide', ecouteurs.pagehide);
    } finally {
      window.addEventListener = ajouterOriginal;
      window.removeEventListener = retirerOriginal;
    }
  });
});

describe('EventSeatMapScreen : siège libéré par une annulation, sans recharger la page', () => {
  const fetchOriginal = global.fetch;
  const appelsPlan = () => global.fetch.mock.calls.filter(([url]) => url.includes('/evenements/1/plan'));

  beforeEach(() => {
    useAuth.mockReturnValue({ token: 'jeton', user: { id: 5, role: 'spectateur' } });
    global.fetch = jest.fn().mockResolvedValue(reponse({ success: true, data: plan }));
  });
  afterEach(() => {
    global.fetch = fetchOriginal;
    jest.clearAllMocks();
  });

  it('rend le siège annulé de nouveau libre dès que le serveur l’annonce', async () => {
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);

    await act(async () => globalThis.socketTest.recevoir('sieges:annules', { siegeIds: [103] }));
    await fireEvent.press(screen.getByTestId('siege-103'));

    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
    expect(appelsPlan()).toHaveLength(1); // mis à jour sans recharger le plan
  });

  it('recharge le plan au retour sur l’onglet : une annulation faite ailleurs entre-temps apparaît', async () => {
    await render(<EventSeatMapScreen />);
    await attendreQue(() => screen.queryByText('Salle A') !== null);
    expect(appelsPlan()).toHaveLength(1); // pas de double chargement à la première ouverture

    // Pendant qu'on est sur « Mes réservations », la réservation du siège 103 est annulée.
    await act(async () => globalThis.perdreFocus());
    global.fetch.mockResolvedValue(
      reponse({ success: true, data: { ...plan, sieges: plan.sieges.map((s) => ({ ...s, etat: 'libre' })) } }),
    );
    await act(async () => globalThis.reprendreFocus());

    await attendreQue(() => appelsPlan().length === 2);
    await fireEvent.press(screen.getByTestId('siege-103'));
    await attendreQue(() => screen.queryByText('Réserver (1)') !== null);
  });
});
