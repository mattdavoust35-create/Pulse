# Pulse

Le réseau social qui se parle : publications vocales, photo + vocal, commentaires écrits et vocaux,
communautés par passions, espaces vocaux.

App Expo (iOS, Android, web) · données Supabase.

## Lancer

```bash
npm install
npx expo start          # puis scanner le QR code avec Expo Go
npx expo export -p web  # version web dans dist/
node tools/make-portable.mjs  # version web servable depuis n'importe quel dossier
```

## Où en est-on (version web, testée)

- Socle : comptes, profils (photo, bio, bio vocale, passions), profils publics, abonnements, invitations, fil paginé.
- Publication : texte, photos, vocal au micro, sondage (votes réels), 24 h, chaîne vocale, dans une communauté.
- Voix : commentaires écrits/vocaux en arbre, échos, question du jour, mode radio, vitesse de lecture.
- Social : notifications en direct, messages privés écrits/vocaux entre abonnés mutuels.
- Découverte : communautés (publiques, privées avec code, création), recherche, univers en constellation, défis.
- Sécurité : RLS partout, médias privés (URLs signées), âge 15+, signalement, blocage, anti-spam, suppression du profil.
- Pas encore : salons vocaux en direct (serveur temps réel à chiffrer), carte, IA, apps natives.
- Base de données : tables `pulse_*` (voir `supabase/migrations`). Phase de test hébergée à côté d'une autre app ;
  à déplacer dans un projet Supabase dédié avant l'ouverture publique.

Les contenus de `src/data/mock.ts` sont des exemples ; les voix des fichiers `assets/audio` sont synthétiques.
