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

## Où en est-on

- Phase 1 (fait) : design system sombre, navigation flottante, fil d'actualité, lecteur audio global.
- Phase 2 (en cours) : comptes, publication photo / vocal / texte, flammes, commentaires écrits et vocaux.
- Base de données : tables `pulse_*` (voir `supabase/migrations`). Phase de test hébergée à côté d'une autre app ;
  à déplacer dans un projet Supabase dédié avant l'ouverture publique.

Les contenus de `src/data/mock.ts` sont des exemples ; les voix des fichiers `assets/audio` sont synthétiques.
