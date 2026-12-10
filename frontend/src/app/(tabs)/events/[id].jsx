import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { LegendeSections, styleSection } from '@/components/legende-sections';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { io } from 'socket.io-client';

import { API_URL, SOCKET_URL } from '@/constants/api';
import { groupSiegesParRangee, lettreRangee } from '@/utils/salle';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { formatMontant } from '@/utils/tarif';

// Seul message d'expiration (#169) : le plafond de 2 minutes est désormais la seule limite de temps.
function messagePlafond(nombreSieges) {
  return nombreSieges === 1
    ? 'Les 2 minutes pour confirmer sont écoulées : votre siège a été libéré. Sélectionnez-le à nouveau pour réserver.'
    : 'Les 2 minutes pour confirmer sont écoulées : vos sièges ont été libérés. Sélectionnez-les à nouveau pour réserver.';
}

// Temps restant affiché en minutes et secondes, ex. « 1:05 ».
function formatTempsRestant(secondes) {
  return `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`;
}

// Phrase sous le titre du plan (#145). Le nombre me compte : à 1, je suis seul sur le plan.
function texteConsultations(nombre) {
  if (nombre <= 1) return 'Vous êtes la seule personne à consulter ce plan en ce moment.';
  return `${nombre} personnes consultent ce plan en ce moment, vous compris.`;
}

// Ce qu'il reste au spectateur sur l'événement (#176) : au plus 8 billets (réservés et sélectionnés, tous
// onglets confondus) et 3 réservations confirmées. Les nombres viennent du serveur, qui fait foi.
function texteQuota({ billetsRestants, transactionsRestantes, maxBillets, maxTransactions }) {
  if (transactionsRestantes === 0) {
    return `Vous avez fait vos ${maxTransactions} réservations pour cet événement : vous ne pouvez plus en faire d’autre.`;
  }
  const billets =
    billetsRestants === 0
      ? `Vous avez atteint vos ${maxBillets} billets`
      : `Il vous reste ${billetsRestants} ${billetsRestants === 1 ? 'billet' : 'billets'} sur ${maxBillets}`;
  const reservations = `${transactionsRestantes} ${transactionsRestantes === 1 ? 'réservation' : 'réservations'} sur ${maxTransactions}`;
  return `${billets} et ${reservations} pour cet événement.`;
}

export default function EventSeatMapScreen() {
  const { id } = useLocalSearchParams();
  const { token, user } = useAuth();
  const theme = useTheme();
  const [plan, setPlan] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [selection, setSelection] = useState(new Set());
  const [enConfirmation, setEnConfirmation] = useState(false);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [erreurReservation, setErreurReservation] = useState('');
  const [succes, setSucces] = useState(false);
  // Sièges en cours de sélection par d'autres spectateurs, diffusés en temps réel (#8).
  const [selectionsAutres, setSelectionsAutres] = useState(new Set());
  // Sièges que le spectateur avait choisis mais qui ont été pris pendant sa confirmation (#39) : on les
  // signale sur le plan et dans le message, jusqu'à sa prochaine action.
  const [siegesPerdus, setSiegesPerdus] = useState(new Set());
  // Connexion temps réel perdue (#40) : le plan affiché peut être obsolète, on bloque les actions
  // jusqu'à ce qu'elle soit rétablie et le plan resynchronisé.
  const [connecte, setConnecte] = useState(true);
  // Confirmation explicite du retour de connexion (#40), distincte du simple retrait du message
  // « Connexion perdue » : reste affichée jusqu'à la coupure suivante.
  const [connexionRetablie, setConnexionRetablie] = useState(false);
  // Échéance du plafond de 2 minutes (#169), fournie par le serveur : un seul compte à rebours pour tous
  // les sièges choisis, qui part du premier siège et n'est pas relancé par les suivants.
  const [echeance, setEcheance] = useState(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  // Nombre de personnes sur ce plan en ce moment, moi compris (#145) ; null tant que le serveur n'a rien dit.
  const [consultations, setConsultations] = useState(null);
  // Billets et réservations qu'il me reste sur cet événement (#176) ; null tant que le serveur n'a rien dit.
  const [quota, setQuota] = useState(null);
  const socketRef = useRef(null);
  // Vrai tant que l'écran du plan est affiché (#145) : un onglet de l'application gardé en arrière-plan
  // ne doit plus compter comme une personne qui consulte le plan.
  const surLePlanRef = useRef(false);
  // Copie de la sélection lisible depuis les écouteurs du socket et après un `await`.
  const selectionRef = useRef(selection);
  useEffect(() => {
    selectionRef.current = selection;
  }, [selection]);

  const peutReserver = user?.role === 'spectateur';

  // Renvoie le plan fraîchement chargé (ou null en cas d'erreur), pour que l'appelant puisse purger la
  // sélection des sièges qui viennent de changer d'état sans dépendre du re-render de `plan`.
  // `enArrierePlan` : rechargement d'un plan déjà affiché ; un échec ne doit pas remplacer toute la page
  // par un message d'erreur, le spectateur garde le dernier plan connu.
  function chargerPlan({ enArrierePlan = false } = {}) {
    setChargement(true);
    return fetch(`${API_URL}/evenements/${id}/plan`)
      .then((res) => {
        if (!res.ok) throw new Error('Erreur réseau');
        return res.json();
      })
      .then((json) => {
        setPlan(json.data);
        return json.data;
      })
      .catch((err) => {
        if (!enArrierePlan) setErreur(err.message);
        return null;
      })
      .finally(() => setChargement(false));
  }

  // Un siège sélectionné peut être pris par quelqu'un d'autre avant qu'on ait confirmé : il n'est alors
  // plus cliquable (donc plus moyen de le désélectionner à la main), on le retire donc nous-mêmes dès
  // que le plan est rafraîchi.
  function purgerSelectionIndisponible(planFrais) {
    if (!planFrais) return;
    const siegesLibres = new Set(planFrais.sieges.filter((s) => s.etat === 'libre').map((s) => s.id));
    retirerSiegesPerdus([...selectionRef.current].filter((id) => !siegesLibres.has(id)));
  }

  // Retire de ma sélection les sièges qu'un autre a pris, et les garde en mémoire pour les signaler.
  function retirerSiegesPerdus(ids) {
    const perdus = ids.filter((id) => selectionRef.current.has(id));
    if (perdus.length === 0) return;
    selectionRef.current = new Set([...selectionRef.current].filter((id) => !perdus.includes(id)));
    setSelection((p) => new Set([...p].filter((id) => !perdus.includes(id))));
    setSiegesPerdus((p) => new Set([...p, ...perdus]));
    // Plus rien à compter : le compte à rebours disparaît avec la dernière sélection (#37).
    if (selectionRef.current.size === 0) setEcheance(null);
  }

  useEffect(() => {
    // Remet le chargement à true à chaque changement d'id (pas seulement au montage), pour que le
    // spinner réapparaisse en cas de navigation directe d'un événement à un autre.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelection(new Set());
    setPlan(null);
    chargerPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Fait avancer le compte à rebours (#37) toutes les secondes, seulement pendant qu'il y a une
  // échéance à afficher : inutile de faire tourner un minuteur sans sélection.
  useEffect(() => {
    if (echeance === null) return undefined;
    const minuterie = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(minuterie);
  }, [echeance]);

  // La déconnexion (départ de la page) libère côté serveur les sièges qu'on tenait encore.
  useEffect(() => {
    const evenementId = Number(id);
    const socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket'] });
    socketRef.current = socket;
    const retirer = (ensemble, ids) => new Set([...ensemble].filter((s) => !ids.includes(s)));
    // Faux au premier connect (page qui s'ouvre, pas une perte) : seule une reconnexion doit
    // recharger le plan, qui a pu changer pendant la coupure.
    let reconnexion = false;

    socket.on('connect', () => {
      // Pas une personne qui consulte le plan si l'onglet est en arrière-plan (#145).
      if (surLePlanRef.current) socket.emit('plan:rejoindre', evenementId);
      if (!reconnexion) {
        reconnexion = true;
        return;
      }
      // Resynchronisation (#40) : le plan peut être obsolète après la coupure, donc les actions restent
      // bloquées jusqu'à son rechargement. Le serveur a aussi libéré les sièges qu'on tenait encore à la
      // déconnexion (comme pour n'importe quel client parti) : la sélection locale ne reflète alors plus
      // rien côté serveur, on la vide avec un message plutôt que de laisser confirmer dans le vide.
      chargerPlan({ enArrierePlan: true }).finally(() => {
        if (selectionRef.current.size > 0) {
          selectionRef.current = new Set();
          setSelection(new Set());
          setEcheance(null);
          setEnConfirmation(false);
          setErreurReservation('Connexion rétablie : votre sélection a été perdue pendant la coupure, sélectionnez à nouveau.');
        }
        setConnexionRetablie(true);
        setConnecte(true);
      });
    });
    socket.on('disconnect', () => {
      setConnecte(false);
      setConnexionRetablie(false);
    });
    // Liste complète des sièges tenus par les autres : envoyée en rejoignant le plan, et de nouveau
    // après un échec de confirmation (#39). Un siège qu'un autre tient ne peut plus être dans ma sélection.
    socket.on('plan:selections', ({ siegeIds }) => {
      setSelectionsAutres(new Set(siegeIds));
      retirerSiegesPerdus(siegeIds);
    });
    socket.on('siege:selectionne', ({ siegeId }) => setSelectionsAutres((p) => new Set(p).add(siegeId)));
    // Un siège qu'un autre spectateur vient de libérer (ou que j'ai moi-même désélectionné : l'écho de
    // ma propre action, déjà appliquée localement, ne fait alors rien ici).
    socket.on('siege:libere', ({ siegeId }) => setSelectionsAutres((p) => retirer(p, [siegeId])));
    // Plafond de 2 minutes atteint (#163, #169) : le serveur libère toute ma sélection d'un coup. Il
    // l'annonce avant les `siege:libere`, pour qu'on explique pourquoi au lieu de vider la sélection sans un mot.
    socket.on('selection:plafond', ({ siegeIds = [] } = {}) => {
      selectionRef.current = new Set();
      setSelection(new Set());
      setEnConfirmation(false);
      // Plus aucun siège : le compte à rebours disparaît avec la sélection.
      setEcheance(null);
      setErreurReservation(messagePlafond(siegeIds.length));
    });
    // Le serveur n'envoie que le nombre, jamais qui consulte (#145). Il compte une seule fois un compte
    // ouvert dans plusieurs onglets, et diffuse à chaque arrivée ou départ : rien à recharger ici.
    socket.on('plan:consultations', ({ evenementId: concerne, nombre }) => {
      if (concerne === evenementId) setConsultations(nombre);
    });
    // Envoyé à tous mes onglets à chaque sélection, libération, réservation ou annulation (#176) : un siège
    // choisi dans un autre onglet ou sur un autre appareil diminue aussi ce qui me reste ici.
    socket.on('quota:maj', ({ evenementId: concerne, ...restant }) => {
      if (concerne === evenementId) setQuota(restant);
    });
    socket.on('sieges:reserves', ({ siegeIds }) => {
      setSelectionsAutres((p) => retirer(p, siegeIds));
      setPlan((p) => p && { ...p, sieges: p.sieges.map((s) => (siegeIds.includes(s.id) ? { ...s, etat: 'reserve' } : s)) });
    });
    // Réservation annulée (par le spectateur ou l'organisateur) : le siège redevient libre pour tous, sans
    // attendre un rechargement de la page.
    socket.on('sieges:annules', ({ siegeIds }) => {
      setPlan((p) => p && { ...p, sieges: p.sieges.map((s) => (siegeIds.includes(s.id) ? { ...s, etat: 'libre' } : s)) });
    });

    // Sur le web, quitter la page (autre site, lien externe) peut la garder en mémoire avec sa connexion
    // ouverte : elle compterait encore (#145). On coupe en partant, et on se reconnecte si elle est restaurée.
    const surWeb = typeof window !== 'undefined' && typeof window.addEventListener === 'function';
    const enPartant = () => socket.disconnect();
    const auRetour = (e) => {
      if (e.persisted) socket.connect();
    };
    if (surWeb) {
      window.addEventListener('pagehide', enPartant);
      window.addEventListener('pageshow', auRetour);
    }

    return () => {
      // `off()` avant `disconnect()` (#40) : sinon `disconnect()` déclenche localement l'écouteur
      // `'disconnect'` encore attaché sur CE socket abandonné, qui ferait setConnecte(false) sur le
      // composant actuel sans qu'aucune reconnexion ne vienne jamais le remettre à true (ex. au premier
      // chargement, l'effet se relance dès que `token` se résout depuis le stockage).
      socket.off();
      if (surWeb) {
        window.removeEventListener('pagehide', enPartant);
        window.removeEventListener('pageshow', auRetour);
      }
      socket.disconnect();
      setSelectionsAutres(new Set());
      setConsultations(null);
      setQuota(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token]);

  // Passer à un autre onglet de l'application garde cet écran monté, socket compris : on sort du plan en
  // perdant le focus et on y rentre en le retrouvant (#145). Le serveur renvoie alors les sièges en
  // sélection et le nombre de personnes, à jour.
  // Hors du plan, on ne reçoit plus ses diffusions : une réservation annulée entre-temps (depuis « Mes
  // réservations », par exemple) resterait affichée « réservée ». Au retour, on recharge donc le plan ; pas à
  // la première ouverture, où l'effet sur `id` le charge déjà.
  const dernierFocusRef = useRef(null);
  useFocusEffect(
    useCallback(() => {
      const evenementId = Number(id);
      surLePlanRef.current = true;
      if (socketRef.current?.connected) socketRef.current.emit('plan:rejoindre', evenementId);
      if (dernierFocusRef.current === id) {
        chargerPlan({ enArrierePlan: true }).then(purgerSelectionIndisponible);
      }
      dernierFocusRef.current = id;
      return () => {
        surLePlanRef.current = false;
        socketRef.current?.emit('plan:quitter', evenementId);
        setConsultations(null);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]),
  );

  function basculerSelection(siege) {
    if (siege.etat !== 'libre') return;
    // Sans ce message, cliquer sur un siège déjà en cours de sélection par quelqu'un d'autre ne faisait
    // rien du tout (#16/#17) : on le laisse jaune/bloqué, mais on explique pourquoi au lieu de rester muet.
    if (selectionsAutres.has(siege.id)) {
      setErreurReservation("Ce siège est en cours de sélection par quelqu'un d'autre.");
      return;
    }
    setSiegesPerdus(new Set());
    const evenementId = Number(id);
    if (selection.has(siege.id)) {
      socketRef.current?.emit('siege:deselectionner', { evenementId, siegeId: siege.id });
      // Plus rien à compter si c'était le dernier (#37) ; sinon l'échéance commune des autres ne bouge pas.
      if (selection.size === 1) setEcheance(null);
      setSelection((p) => {
        const suivante = new Set(p);
        suivante.delete(siege.id);
        return suivante;
      });
      return;
    }
    // Le serveur arbitre : si quelqu'un l'a pris une fraction de seconde avant nous, il refuse (#31).
    socketRef.current?.emit('siege:selectionner', { evenementId, siegeId: siege.id }, (reponse) => {
      if (!reponse?.ok) {
        setErreurReservation(reponse?.error || 'Ce siège ne peut pas être sélectionné.');
        return;
      }
      setErreurReservation('');
      setSelection((p) => new Set(p).add(siege.id));
      // delaiMs vient du serveur (#37, #169) : le temps qui reste avant le plafond, le même pour toute la
      // sélection. Absent (vieux client/serveur désynchronisés) : pas de compte à rebours affiché plutôt
      // que d'en inventer un.
      if (reponse.delaiMs) {
        setMaintenant(Date.now());
        setEcheance(Date.now() + reponse.delaiMs);
      }
    });
  }

  // « Réserver » n'enregistre rien : il ouvre le récapitulatif. C'est « Confirmer » qui écrit la réservation.
  function demanderConfirmation() {
    if (selection.size === 0) return;
    setErreurReservation('');
    setSiegesPerdus(new Set());
    setSucces(false);
    setEnConfirmation(true);
  }

  async function handleConfirmer() {
    if (selection.size === 0 || envoiEnCours) return;
    setEnvoiEnCours(true);
    setErreurReservation('');
    setSucces(false);
    try {
      const res = await fetch(`${API_URL}/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ evenementId: Number(id), siegeIds: Array.from(selection) }),
      });
      const json = await res.json();
      if (res.status === 403) {
        // Limite de billets ou de réservations atteinte (#176), par exemple depuis un autre onglet : ces
        // sièges ne pourront pas être confirmés, on les rend tout de suite aux autres spectateurs.
        [...selectionRef.current].forEach((siegeId) =>
          socketRef.current?.emit('siege:deselectionner', { evenementId: Number(id), siegeId }),
        );
        selectionRef.current = new Set();
        setSelection(new Set());
        setEcheance(null);
        setErreurReservation(json.error || 'Vous avez atteint la limite de réservations pour cet événement.');
        return;
      }
      if (res.status === 410) {
        // Le délai (ou le plafond) a expiré juste avant que le serveur reçoive la confirmation (#164) :
        // toute la sélection envoyée n'est plus valable, comme pour une expiration détectée par le socket.
        selectionRef.current = new Set();
        setSelection(new Set());
        setEcheance(null);
        setErreurReservation(json.error || 'Le délai de sélection est écoulé : veuillez resélectionner vos sièges.');
        return;
      }
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Échec de la réservation.');
      }
      setSelection(new Set());
      setEcheance(null);
      setSucces(true);
      await chargerPlan({ enArrierePlan: true });
    } catch (err) {
      // fetch lui-même échoue (TypeError) quand le serveur est injoignable : son message est technique.
      setErreurReservation(
        err instanceof TypeError
          ? 'Connexion au serveur impossible : votre réservation n’a pas été enregistrée. Réessayez.'
          : err.message || 'Échec de la réservation.',
      );
      // Un ou plusieurs sièges visés ont été pris entretemps (#39) : on remet le plan à jour sans que le
      // spectateur recharge la page, et on retire de la sélection ceux qui ne sont plus libres (les autres
      // restent sélectionnés pour une nouvelle tentative immédiate). Les sièges tenus par un autre ne
      // figurent pas dans le plan : on redemande aussi leur liste au serveur temps réel.
      socketRef.current?.emit('plan:rejoindre', Number(id));
      purgerSelectionIndisponible(await chargerPlan({ enArrierePlan: true }));
    } finally {
      setEnvoiEnCours(false);
      setEnConfirmation(false);
    }
  }

  // Sélection vidée pendant le récapitulatif (plafond de 2 minutes atteint) : plus rien à confirmer.
  if (enConfirmation && selection.size === 0 && !envoiEnCours) setEnConfirmation(false);

  // Le spinner ne remplace le plan qu'au premier chargement. Un rechargement (après « Confirmer »)
  // garde le plan affiché : la page ne remonte pas en haut et le spectateur voit le message du résultat,
  // sous le plan, là où il vient de cliquer.
  if (chargement && !plan) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  if (erreur) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText themeColor="textSecondary">Erreur : {erreur}</ThemedText>
      </ThemedView>
    );
  }

  // Un événement passé n'apparaît plus dans la liste, mais reste joignable par un lien direct (#82).
  const estTermine = Boolean(plan.dateHeure) && new Date(plan.dateHeure) <= new Date();
  const reservationOuverte = peutReserver && !estTermine;

  const { rangees, numerosRangees } = groupSiegesParRangee(plan.sieges);
  const siegesChoisis = plan.sieges
    .filter((s) => selection.has(s.id))
    .sort((a, b) => a.rangee - b.rangee || a.colonne - b.colonne);
  // Prix de chaque siège : celui de sa section, ou le tarif de l'événement (#11). null si inconnu.
  const prixConnus = siegesChoisis.every((s) => s.prix !== null && s.prix !== undefined);
  const nomSiege = (s) => `rangée ${lettreRangee(s.rangee)}, siège ${s.colonne}`;
  const nomsPerdus = plan.sieges
    .filter((s) => siegesPerdus.has(s.id))
    .sort((a, b) => a.rangee - b.rangee || a.colonne - b.colonne)
    .map(nomSiege);
  const total = siegesChoisis.reduce((somme, s) => somme + (s.prix ?? 0), 0);

  // Temps restant avant le plafond (#37, #169) : une seule échéance pour toute la sélection.
  const secondesRestantes = echeance !== null ? Math.max(0, Math.ceil((echeance - maintenant) / 1000)) : null;

  function styleSiege(siege) {
    if (siege.etat === 'reserve') return styles.occupe;
    if (selection.has(siege.id)) return styles.selectionne;
    if (selectionsAutres.has(siege.id)) return styles.enSelection;
    return styles.dispo;
  }

  // Le plan d'une grande salle dépasse l'écran : la page défile verticalement, et la grille seule
  // horizontalement quand elle est plus large que l'écran.
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator
    >
      <ThemedText type="title">{plan.salle.nom}</ThemedText>
      {consultations !== null && (
        <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
          {texteConsultations(consultations)}
        </ThemedText>
      )}

      {!connecte && (
        <ThemedText testID="connexion-perdue" type="small" style={styles.erreurTexte}>
          Connexion perdue : resynchronisation en cours, actions bloquées…
        </ThemedText>
      )}

      {connecte && connexionRetablie && (
        <ThemedText testID="connexion-retablie" type="small" style={styles.succesTexte}>
          Connexion rétablie.
        </ThemedText>
      )}

      <ScrollView
        testID="grille-sieges"
        horizontal
        showsHorizontalScrollIndicator
        style={styles.grilleDefilement}
        contentContainerStyle={styles.grille}
      >
        {numerosRangees.map((rangee) => (
          <View key={rangee} style={styles.rangee}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.lettreRangee}>
              {lettreRangee(rangee)}
            </ThemedText>
            {rangees[rangee].map((s) => (
              <Pressable
                key={s.id}
                testID={`siege-${s.id}`}
                onPress={() => basculerSelection(s)}
                disabled={!reservationOuverte || s.etat !== 'libre' || enConfirmation || !connecte}
                accessibilityLabel={siegesPerdus.has(s.id) ? `${nomSiege(s)}, pris par quelqu'un d'autre` : undefined}
                style={[
                  styles.siege,
                  styleSiege(s),
                  styleSection(s, plan.sections),
                  siegesPerdus.has(s.id) && [styles.perdu, { borderColor: theme.text }],
                ]}
              >
                <ThemedText type="small" style={styles.siegeTexte}>
                  {s.colonne}
                </ThemedText>
              </Pressable>
            ))}
            <ThemedText type="small" themeColor="textSecondary" style={styles.lettreRangee}>
              {lettreRangee(rangee)}
            </ThemedText>
          </View>
        ))}
      </ScrollView>

      <View style={styles.legende}>
        <View style={styles.legendeItem}>
          <View style={[styles.pastille, styles.dispo]} />
          <ThemedText type="small" themeColor="textSecondary">Dispo.</ThemedText>
        </View>
        <View style={styles.legendeItem}>
          <View style={[styles.pastille, styles.occupe]} />
          <ThemedText type="small" themeColor="textSecondary">Occupé</ThemedText>
        </View>
        <View style={styles.legendeItem}>
          <View style={[styles.pastille, styles.selectionne]} />
          <ThemedText type="small" themeColor="textSecondary">Ma sélection</ThemedText>
        </View>
        <View style={styles.legendeItem}>
          <View style={[styles.pastille, styles.enSelection]} />
          <ThemedText type="small" themeColor="textSecondary">En sélection par un autre</ThemedText>
        </View>
      </View>
      <LegendeSections sections={plan.sections} />

      {estTermine && (
        <ThemedText type="smallBold" style={styles.erreurTexte}>
          Événement terminé : il n'est plus possible de réserver.
        </ThemedText>
      )}

      {!user && !estTermine && (
        <ThemedText type="small" themeColor="textSecondary">
          Connectez-vous en tant que spectateur pour réserver des sièges.
        </ThemedText>
      )}

      {user && !peutReserver && (
        <ThemedText type="small" themeColor="textSecondary">
          Plan en consultation seulement : la réservation est réservée aux spectateurs.
        </ThemedText>
      )}

      {erreurReservation.length > 0 && (
        <ThemedText type="small" style={styles.erreurTexte}>
          {erreurReservation}
        </ThemedText>
      )}

      {nomsPerdus.length > 0 && (
        <View testID="sieges-perdus" style={styles.perdus}>
          <ThemedText type="small" style={styles.erreurTexte}>
            {nomsPerdus.length === 1 ? 'Ce siège a été pris' : 'Ces sièges ont été pris'} par quelqu'un d'autre
            pendant votre confirmation : {nomsPerdus.join(' ; ')}. {nomsPerdus.length === 1 ? 'Il est encadré' : 'Ils sont encadrés'} sur le plan.
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {selection.size === 0
              ? 'Choisissez d’autres sièges libres.'
              : selection.size === 1
                ? 'Votre autre siège reste sélectionné : vous pouvez confirmer à nouveau.'
                : `Vos ${selection.size} autres sièges restent sélectionnés : vous pouvez confirmer à nouveau.`}
          </ThemedText>
        </View>
      )}

      {succes && selection.size === 0 && !erreurReservation && (
        <ThemedText type="small" style={styles.succesTexte}>
          Réservation confirmée !
        </ThemedText>
      )}

      {reservationOuverte && quota && (
        <ThemedText testID="quota" type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
          {texteQuota(quota)}
        </ThemedText>
      )}

      {reservationOuverte && secondesRestantes !== null && (
        <ThemedText type="small" themeColor="textSecondary">
          Temps restant pour confirmer : {formatTempsRestant(secondesRestantes)}
        </ThemedText>
      )}

      {reservationOuverte && enConfirmation && (
        <View
          style={[styles.recapitulatif, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}
        >
          <ThemedText type="smallBold">Confirmer votre réservation</ThemedText>
          {siegesChoisis.map((s) => (
            <View key={s.id} style={styles.ligneRecap}>
              <ThemedText type="small" themeColor="textSecondary">
                Rangée {lettreRangee(s.rangee)}, siège {s.colonne}
              </ThemedText>
              {s.prix !== null && s.prix !== undefined && (
                <ThemedText type="small" themeColor="textSecondary">
                  {formatMontant(s.prix)}
                </ThemedText>
              )}
            </View>
          ))}
          {prixConnus && siegesChoisis.length > 0 && (
            <View style={styles.ligneRecap}>
              <ThemedText type="smallBold">Total</ThemedText>
              <ThemedText type="smallBold">{formatMontant(total)}</ThemedText>
            </View>
          )}
          <Pressable
            onPress={handleConfirmer}
            disabled={envoiEnCours || !connecte}
            style={[styles.bouton, { backgroundColor: theme.primary, opacity: envoiEnCours || !connecte ? 0.5 : 1 }]}
          >
            <ThemedText type="smallBold" style={styles.boutonTexte}>
              {envoiEnCours ? 'Confirmation…' : 'Confirmer'}
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => setEnConfirmation(false)}
            disabled={envoiEnCours}
            style={[styles.bouton, styles.boutonSecondaire, { borderColor: theme.border }]}
          >
            <ThemedText type="smallBold">Modifier ma sélection</ThemedText>
          </Pressable>
        </View>
      )}

      {reservationOuverte && !enConfirmation && (
        <Pressable
          onPress={demanderConfirmation}
          disabled={selection.size === 0 || !connecte}
          style={[styles.bouton, { backgroundColor: theme.primary, opacity: selection.size === 0 || !connecte ? 0.5 : 1 }]}
        >
          <ThemedText type="smallBold" style={styles.boutonTexte}>
            {`Réserver ${selection.size > 0 ? `(${selection.size})` : ''}`.trim()}
          </ThemedText>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ligneRecap: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  container: { flexGrow: 1, padding: Spacing.four, gap: Spacing.four },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // Sans flexGrow: 0, le ScrollView horizontal s'étire en hauteur et laisse un grand vide sous une
  // petite salle, avant la légende.
  grilleDefilement: { flexGrow: 0 },
  grille: { flexDirection: 'column', gap: Spacing.two },
  rangee: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  lettreRangee: { width: 16, textAlign: 'center' },
  siege: { width: 32, height: 32, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  siegeTexte: { color: '#ffffff' },
  dispo: { backgroundColor: '#22c55e' },
  occupe: { backgroundColor: '#ef4444' },
  selectionne: { backgroundColor: '#2563eb' },
  enSelection: { backgroundColor: '#eab308' },
  perdu: { borderWidth: 3 },
  perdus: { gap: Spacing.one },
  legende: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, marginTop: Spacing.two },
  legendeItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  pastille: { width: 12, height: 12, borderRadius: 3 },
  bouton: { borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  boutonSecondaire: { borderWidth: 1 },
  recapitulatif: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: Spacing.two },
  boutonTexte: { color: '#ffffff' },
  erreurTexte: { color: '#DC2626' },
  succesTexte: { color: '#16a34a' },
});
