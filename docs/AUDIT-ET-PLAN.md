# Pulse — Audit, architecture et feuille de route

*Version du 29 novembre 2026, mise à jour le même jour : phases 0 à 3 réalisées en version web (voir le README). Rédigé à partir du cahier des charges « Pulse / Concept produit » (10 pages) et du code du dépôt à la date du commit `04960d0`.*

---

## 1. En une minute

- **Le socle tourne pour de vrai** : comptes, profils, fil, publication texte / photo / vocal avec le vrai micro, flammes, commentaires écrits et vocaux, invitations. Testé en ligne sur https://pulse-mu-lemon.vercel.app.
- **Le problème n°1 n'est pas une fonctionnalité, c'est l'infrastructure** : Pulse vit dans le projet Supabase de l'app de budget. C'est acceptable pour 10 testeurs, pas pour une ouverture publique. Il faut un projet dédié avant toute communication.
- **La différence de Pulse, c'est la voix.** La priorité produit est la « signature vocale » (échos, question du jour, arbres de conversation, chaînes vocales, mode radio), pas l'appartement virtuel ni les salons en direct, qui coûtent cher et dépendent de tout le reste.
- **Rien d'illustratif n'est présenté comme fonctionnel** : chaque écran encore dessiné porte une étiquette « Phase N » ou « exemple ».

---

## 2. Audit de l'existant

### 2.1 Stack réelle

| Couche | Choix actuel | Remarque |
|---|---|---|
| App | Expo SDK 58, React Native 0.88, Expo Router, Reanimated 4, expo-audio, expo-image | Un seul code pour iOS, Android et web |
| Données | Supabase (Postgres + RLS, Auth, Storage) | **Projet partagé avec l'app de budget** |
| Web | Export statique Expo déployé sur Vercel | Plan Vercel gratuit = usage non commercial uniquement |
| Code | GitHub `mattdavoust35-create/pulse` | 9 commits, ~3 800 lignes TypeScript |
| Design | Fichier Figma « Pulse — Maquettes » | Bibliothèque de composants + 2 écrans ; 3 écrans non construits (limite du plan Figma gratuit) |

### 2.2 Ce qui fonctionne réellement (testé)

| Fonction | Où | Preuve |
|---|---|---|
| Inscription, connexion e-mail + mot de passe, lien de connexion par e-mail | `src/app/auth.tsx` | Testé de bout en bout sur le site en ligne |
| Création et modification de profil (photo, humeur, bio, bio vocale, passions, couleurs) | `onboarding.tsx`, `profile-edit.tsx` | Testé avec un compte de test, supprimé ensuite |
| Fil « Pour toi », « Abonnements », « Mes passions » | `(tabs)/index.tsx`, `lib/api.ts` | Données réelles |
| Publication : texte, jusqu'à 4 photos, vocal enregistré au micro (niveaux en direct, réécoute, recommencer), sondage, mode 24 h, communauté | `compose.tsx`, `audio/recorder.ts` | Testé (texte) ; micro testé côté code, à valider sur appareils réels |
| Lecteur audio global (continue entre les onglets), onde réelle, avance au toucher, transcription si fournie | `audio/player.tsx` | |
| Flammes (réactions) | `setFlame` | |
| Commentaires écrits et vocaux, un niveau de réponses, filtre Tous / Vocaux / Texte, « écouter les vocaux à la suite » | `post/[id].tsx` | |
| Invitations : lien personnel, abonnement mutuel automatique | `lib/invite.ts`, fonction `pulse_accept_invite` | Testé |
| Suppression de ses propres posts | | |

### 2.3 Ce qui est dessiné mais pas construit

Stories, Découvrir (communautés), Espaces vocaux (salons), notifications, messages privés, vidéo, live, niveaux et badges, « À proximité », bouton « Répondre » de la question du jour, signalement (bouton présent, pas branché), connexion Apple sur le web (réglage Supabase manquant).

### 2.4 Base de données

Tables (toutes préfixées `pulse_`, RLS activée) : `profiles`, `posts`, `comments` (parent/enfant), `flames`, `follows`, `poll_votes`, `blocks`, `reports`, `invites`. Fonction `pulse_accept_invite`. Bucket de stockage `pulse-media`.

### 2.5 Sécurité — constats

| Gravité | Constat | Action |
|---|---|---|
| 🔴 Haute | **Projet Supabase partagé avec l'app de budget** : même liste d'utilisateurs, mêmes quotas, mêmes réglages e-mail. Un utilisateur de Pulse peut appeler les fonctions du budget (`creer_foyer`…) et créer des données dans ses tables. | Projet Supabase dédié avant ouverture publique (phase 0). |
| 🔴 Haute | Un mot de passe a été défini sur ton compte et écrit dans la conversation pour te débloquer. | Le changer dès que l'écran « changer de mot de passe » existe (phase 0). |
| 🟠 Moyenne | Bucket média **public** : quiconque a l'URL d'un fichier peut l'écouter ou le voir, même sans compte. Bloquant pour les cercles privés et les mineurs. | Bucket privé + URLs signées à durée courte. |
| 🟠 Moyenne | Aucune limite de débit sur les publications et commentaires (spam possible). | Limites côté base (fonction + trigger) ou Edge Function. |
| 🟠 Moyenne | Pas de politique d'âge ni de vérification à l'inscription. | Date de naissance à l'inscription ; règles mineurs (voir §5). |
| 🟠 Moyenne | Signalement et blocage : tables prêtes, interface et file de modération absentes. | Phase 0. |
| 🟡 Faible | E-mails envoyés par le SMTP par défaut de Supabase (2 à 3 par heure). | Brancher Brevo (300/jour gratuits). |
| 🟢 OK | RLS sur toutes les tables Pulse, écriture uniquement pour soi, blocages respectés dans la lecture, `anon` sans accès. | |

### 2.6 Performances — constats

- Requêtes : un fil = 2 requêtes, compteurs calculés à chaque lecture. Correct jusqu'à quelques milliers de posts ; au-delà, compteurs dénormalisés.
- Pas de pagination (50 posts max), pas de cache client.
- Supabase signale **12 clés étrangères Pulse sans index** (commentaires, flammes, réponses…), facile à corriger.
- Version web : ~2,7 Mo de JavaScript, lourd pour un site. Acceptable pour une bêta, à alléger.
- Audio : AAC à 48 kbit/s ≈ 0,36 Mo par minute. Les vocaux enregistrés sur ordinateur sont en WebM, que certains iPhone lisent mal : il faut un traitement serveur qui convertit tout en AAC.
- Aucun test automatisé.

---

## 3. Cartographie des fonctionnalités (cahier des charges → état)

Légende : ✅ fait · 🟡 partiel · 🎨 dessiné seulement · ⬜ à faire

| Domaine | Fonction | État | Phase |
|---|---|---|---|
| **Socle** | Comptes, profils | ✅ | — |
| | Apple natif, Google | ⬜ | 0 |
| | Notifications (in-app + push) | 🎨 | 1 |
| | Messages privés | 🎨 | 1 |
| | Signalement, blocage, modération | 🟡 (tables) | 0 |
| **Publications** | Texte, photo, carrousel, vocal, sondage, éphémère | ✅ (sondage : vote à brancher) | 1 |
| | Vidéo | ⬜ | 1 |
| | Question du jour | 🎨 | 2 |
| | Photos vivantes (photo + ambiance sonore) | 🟡 (photo + vocal existe) | 2 |
| | Capsules temporelles, publications mystères | ⬜ | 3 |
| | Histoires interactives (la communauté choisit la suite) | ⬜ | 3 |
| **Voix** | Commentaires vocaux | ✅ | — |
| | Échos (réaction vocale de quelques secondes) | 🟡 (marqués en base) | 2 |
| | Arbres de conversation (vue arborescente, zoom, liste) | 🟡 (un niveau) | 2 |
| | Miroir (deux posts reliés) | ⬜ | 2 |
| | Chaînes vocales collectives | ⬜ | 2 |
| | Mode radio (file, arrière-plan) | 🟡 (file dans un post) | 2 |
| | Vitesse de lecture, transcription facultative | ⬜ | 2 |
| | Face-à-face (débat à deux) | ⬜ | 3 |
| **Découverte** | Communautés par passion (rôles, fil, événements) | 🎨 | 3 |
| | Recherche | ⬜ | 3 |
| | Univers organique (constellation) | ⬜ | 3 |
| | Radar / battement du monde | ⬜ | 3 |
| | Carte sociale approximative | ⬜ | 3 |
| **Temps réel** | Salons vocaux en direct | 🎨 | 4 |
| | Présence | ⬜ | 4 |
| | Rencontre spontanée (adultes) | ⬜ | 4 |
| **Mon univers** | Profil vivant | ✅ (bannière animée, thèmes : à faire) | 1 |
| | Mon cercle (espace des proches) | ⬜ | 3 |
| | Mode humeur et affinités | ⬜ | 3 |
| | Appartement virtuel solo | ⬜ | 5 |
| | Visites multijoueurs | ⬜ | 5 |
| **Progression** | Défis, créations collectives | 🎨 | 3 |
| | Niveaux, badges, saisons | 🎨 | 5 |
| | Économie virtuelle (monnaie, inventaire) | ⬜ | 5 |
| **IA facultative** | Transcription, traduction, résumé, recherche, aide modération | ⬜ | 2 → 6 |

---

## 4. Architecture cible

```
            App Expo (iOS · Android · web)
   ┌──────────┬───────────┬───────────┬──────────┐
   │ Fil &    │ Voix      │ Découverte│ Univers  │   modules par domaine,
   │ publi.   │ (lecteur, │ (commu.,  │ (appart.,│   cache client (TanStack Query),
   │          │ radio)    │ constell.)│ éco.)    │   lecteur audio global
   └────┬─────┴─────┬─────┴─────┬─────┴────┬─────┘
        │ HTTPS     │ WebSocket │ WebRTC   │
┌───────▼───────────▼──────┐  ┌─▼──────────▼──────┐
│ Supabase (projet dédié)  │  │ LiveKit (SFU géré)│  salons en direct,
│ · Postgres + RLS         │  │  jetons signés par│  visites d'appartement
│ · Auth (Apple, Google,   │  │  une Edge Function│  avec voix
│   e-mail)                │  └───────────────────┘
│ · Storage privé + CDN    │
│ · Realtime (présence,    │  ┌───────────────────┐
│   chat, notifications)   │──▶ File de tâches    │  conversion audio,
│ · Edge Functions         │  │ (pgmq + workers)  │  ondes, miniatures,
│ · pg_cron                │  └─────────┬─────────┘  transcription
└──────────────────────────┘            │
                              ┌─────────▼─────────┐
                              │ Services externes │  transcription (à la
                              │ (à la demande)    │  demande), modération,
                              └───────────────────┘  e-mail (Brevo), push (Expo)
```

**Principes :**

1. **Supabase reste la colonne vertébrale.** Il couvre 90 % des besoins (données, droits, fichiers, temps réel léger) sans serveur à gérer. On ne sort de Supabase que pour l'audio en direct (LiveKit), qui demande un serveur spécialisé (SFU).
2. **Toute écriture sensible passe par le serveur** : monnaie virtuelle, récompenses, modération, limites de débit. Le client ne fait que demander.
3. **Les médias sont traités en arrière-plan** : à l'upload, une tâche convertit l'audio en AAC, calcule l'onde, fabrique les miniatures et vérifie le type et la taille. Le client n'attend pas.
4. **Compteurs dénormalisés** (flammes, commentaires, écoutes) mis à jour par triggers, pour que le fil reste rapide à grande échelle.
5. **Fichiers privés par défaut** : URLs signées courtes, servies par le CDN de Supabase Storage.

**Comment ça tient la charge :**

| Palier | Utilisateurs actifs / jour | Ce qui change |
|---|---|---|
| Bêta | < 1 000 | Supabase Pro, une instance |
| Croissance | 1 000 – 50 000 | Instance plus grosse, compteurs dénormalisés, fil précalculé pour les comptes très suivis, CDN média |
| Grande échelle | > 50 000 | Réplicas en lecture, recherche dédiée (Meilisearch ou Typesense), service de recommandation séparé, régions multiples |

**Choix techniques pour les modules à venir :**

- **Univers organique (constellation)** : graphe sujets ↔ conversations calculé côté serveur toutes les quelques minutes (vue matérialisée), dessiné côté app avec Skia. La taille des bulles mélange activité récente, diversité des participants et réponses, pas seulement la popularité (comme le demande le cahier des charges). Vue liste de secours pour l'accessibilité.
- **Arbres de conversation** : les commentaires ont déjà un `parent_id` ; on autorise la profondeur illimitée, avec une requête récursive limitée et une vue arbre zoomable plus une vue liste.
- **Mode radio** : file serveur « ma radio » (vocaux récents de mes abonnements et communautés, triés), lecture en arrière-plan. Ça demande l'app native, le web ne le permet pas de façon fiable.
- **Appartement virtuel** : grille isométrique 2D avec Skia, état de la pièce en JSON versionné, objets d'inventaire en base. Le multijoueur passe d'abord par Supabase Realtime (petits groupes), puis par un serveur de jeu dédié seulement si l'usage le justifie.
- **Économie** : grand livre en double écriture (`transactions` immuables, soldes calculés), écrit uniquement par des fonctions serveur, gains plafonnés par jour, aucun achat aléatoire payant.

---

## 5. Confiance, mineurs, modération

- **Âge** : date de naissance obligatoire à l'inscription. En France, la majorité numérique est à 15 ans : en dessous, il faut l'accord d'un parent, ce qui est lourd. **Proposition : Pulse est réservé aux 15 ans et plus au lancement.** Pour les 15-17 ans : pas de carte, pas de rencontre spontanée, pas de messages privés d'adultes qu'ils ne suivent pas, profil privé par défaut.
- **Signalement et blocage** depuis chaque contenu (post, commentaire, vocal, profil, salon). File de modération avec statut et recours.
- **Voix** : les vocaux signalés sont transcrits automatiquement pour accélérer la modération. Validation humaine pour toute sanction.
- **Salons en direct** : enregistrement désactivé par défaut, outils de modération (couper un micro, expulser), journal des actions.
- **RGPD** : export et suppression du compte depuis l'app, durée de conservation définie, consentement explicite pour le micro et la localisation (approximative, jamais publiée précisément).

---

## 6. Dépendances entre fonctionnalités

```
Projet dédié + sécurité (phase 0)
   └─▶ Socle complet : notifications, messages, abonnements, vidéo (phase 1)
          └─▶ Signature vocale : échos, question du jour, arbres, chaînes, radio (phase 2)
                 └─▶ Communautés + recherche (phase 3)
                        ├─▶ Univers / radar / carte (phase 3, besoin de sujets et d'activité)
                        ├─▶ Défis et créations collectives (phase 3)
                        └─▶ Salons en direct + présence (phase 4, besoin de modération)
                               └─▶ Appartement virtuel multijoueur (phase 5, besoin de temps réel + inventaire)
                                      └─▶ Économie + saisons (phase 5)
IA facultative : branchée au fil de l'eau (transcription dès la phase 2)
App native iOS/Android (EAS) : nécessaire dès la phase 2 (lecture en arrière-plan, Apple natif, notifications push)
```

---

## 7. Feuille de route

Chaque module est livré avec : schéma, migration, écrans, tests, critères d'acceptation, coûts et limites. Rien n'est annoncé fonctionnel sans avoir été testé.

### Phase 0 — Assainir (≈ 1 à 2 semaines)
- Projet Supabase **dédié** à Pulse (Pro), migration des tables `pulse_*`, du stockage et des comptes testeurs.
- Bucket privé + URLs signées ; index manquants ; limites de débit.
- Âge à l'inscription, signalement et blocage branchés, écran « changer de mot de passe », suppression de compte.
- Envoi d'e-mails via Brevo, code à 6 chiffres dans les mails.
- Premières versions natives : build EAS iOS (TestFlight) et Android, connexion Apple native.
- Tests automatisés des parcours clés (publier, commenter, bloquer, droits d'un groupe privé).
- **Critère** : les tests d'acceptation de la page 7 du cahier des charges passent.

### Phase 1 — Socle complet (≈ 2 à 3 semaines)
Abonnements depuis un profil, pages profil des autres, notifications (in-app + push), messages privés écrits et vocaux, vidéo courte, votes de sondage, pagination et cache, bannière et thèmes de profil.

### Phase 2 — Signature vocale ⭐ (≈ 3 à 4 semaines) — le cœur différenciant
Échos, question du jour (réponse vocale qui débloque celles des autres), arbres de conversation, miroir, chaînes vocales, **mode radio** natif avec lecture en arrière-plan, vitesse de lecture, transcription à la demande, photos vivantes, conversion audio côté serveur.

### Phase 3 — Communautés et découverte (≈ 4 semaines)
Communautés (publiques et privées, rôles, fil, événements), recherche, **univers organique**, radar, carte approximative facultative, Mon cercle, mode humeur, défis, capsules temporelles.

### Phase 4 — Temps réel (≈ 3 semaines, après validation du coût)
Salons vocaux LiveKit (intervenants, auditeurs, lever la main, modération), présence, rencontre spontanée réservée aux adultes, face-à-face.

### Phase 5 — Univers virtuel : **retiré** (décision du 29/11/2026)
L'appartement virtuel n'est plus au programme. Les cosmétiques et niveaux pourront revenir plus tard, sans appartement.

### Phase 6 — Lancement
IA facultative (traduction, résumé), accessibilité complète, tests de charge, bêta progressive, publication sur les stores, test du modèle économique.

---

## 8. Coûts à anticiper (ordres de grandeur, à revérifier sur les grilles tarifaires avant engagement)

| Poste | Gratuit jusqu'à | Ensuite |
|---|---|---|
| Supabase | Projet gratuit limité (pas fait pour la production) | **Pro ≈ 25 $/mois** : base 8 Go, stockage 100 Go, trafic 250 Go inclus, puis paiement à l'usage |
| Stockage audio | — | 1 min de vocal ≈ 0,36 Mo. 1 000 actifs × 5 min/jour ≈ 55 Go/mois de nouveaux fichiers |
| Trafic audio | — | 1 000 actifs × 30 min d'écoute/jour ≈ 320 Go/mois, quelques dollars au-delà de l'inclus |
| Audio en direct (LiveKit) | Petit quota gratuit | Facturé à la minute-participant : de quelques dizaines à plusieurs centaines d'euros par mois selon l'usage. **À chiffrer avant la phase 4.** |
| Transcription | — | Environ 0,2 à 0,6 € par heure d'audio selon le fournisseur ; **uniquement à la demande** |
| E-mails (Brevo) | 300/jour | Formules payantes au volume |
| Vercel (web) | Gratuit **pour un usage non commercial** | Pro ≈ 20 $/mois pour un produit commercial |
| Stores | — | Apple 99 $/an, Google 25 $ une fois |
| Builds natifs (EAS) | Quota gratuit mensuel | Formule payante si builds fréquents |

**Pour une bêta à 1 000 personnes : budget réaliste de 50 à 100 €/mois hors salons en direct.**

---

## 9. Nouvelles idées proposées (à valider)

- **Duo vocal** : un post enregistré à deux (le premier lance, le second répond), publié comme une seule pièce.
- **Relais** : une chaîne vocale à thème qui passe de main en main entre amis, avec une limite de temps par passage.
- **Constellation personnelle** : sur ton profil, la carte de tes conversations et communautés, à la place d'une grille de photos.
- **Ambiance de pièce** : ton appartement virtuel diffuse ta « radio » quand quelqu'un le visite.
- **Pulse du soir** : chaque soir, un résumé audio de 2 minutes de ce que tes proches ont partagé (avec l'IA facultative), puis c'est fini. Pas de fil infini.

---

## 10. Décisions à prendre par toi

1. **Créer le projet Supabase dédié en Pro (≈ 25 $/mois)** dès la phase 0 ?
2. **Âge minimum** : 15 ans (recommandé) ou 13 ans avec accord parental ?
3. **Nom** : Pulse ou Voxis (les deux apparaissent dans les maquettes) ?
4. **Builds natifs** : lancer TestFlight avec ton compte Apple Developer pour tester sur vrais iPhone ?
5. **Public de départ** : tes potes d'abord, ou une communauté cible (BTP, pêche…) ?
