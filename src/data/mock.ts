/**
 * SAMPLE DATA for phase 1 (no backend yet). Every person and post here is fictional.
 * Voice clips are real audio files made with a speech synthesizer, so the player,
 * waveform and progress are genuine; only the voices are synthetic.
 */
import meta from './voice-meta.json';
import type { Post, User, Voice } from './types';

const M = meta as Record<string, { duration: number; peaks: number[] }>;
const clips: Record<string, number> = {
  v1: require('../../assets/audio/v1.mp3'),
  v2: require('../../assets/audio/v2.mp3'),
  v3: require('../../assets/audio/v3.mp3'),
  v4: require('../../assets/audio/v4.mp3'),
  v5: require('../../assets/audio/v5.mp3'),
  v6: require('../../assets/audio/v6.mp3'),
  v7: require('../../assets/audio/v7.mp3'),
  v8: require('../../assets/audio/v8.mp3'),
};
const voice = (id: keyof typeof clips, transcript: string): Voice => ({ src: clips[id], duration: M[id].duration, peaks: M[id].peaks, transcript });

export const users: Record<string, User> = {
  me: { id: 'me', name: 'Toi', handle: 'toi', tint: ['#FFB23F', '#FF3D8B'] },
  matthis: { id: 'matthis', name: 'Matthis D.', handle: 'matthis.btp', tint: ['#FF7A1A', '#8B5CF6'], verified: true, city: 'Rennes' },
  lea: { id: 'lea', name: 'Léa R.', handle: 'lea.r', tint: ['#FF3D8B', '#FFB23F'], city: 'Nantes' },
  kevin: { id: 'kevin', name: 'Kevin M.', handle: 'kev.moto', tint: ['#5B8CFF', '#8B5CF6'], city: 'Le Mans' },
  eva: { id: 'eva', name: 'Eva L.', handle: 'eva.run', tint: ['#3DDC97', '#5B8CFF'], city: 'Rennes' },
  tom: { id: 'tom', name: 'Tom B.', handle: 'tom.peche', tint: ['#FFB23F', '#3DDC97'], city: 'Vannes' },
  ines: { id: 'ines', name: 'Inès K.', handle: 'ines.k', tint: ['#C04CFD', '#FF3D8B'], city: 'Rennes' },
  sami: { id: 'sami', name: 'Sami A.', handle: 'sami.cuisine', tint: ['#FF5E3A', '#FFB23F'], city: 'Brest' },
};
const u = users;

export const stories = [u.matthis, u.lea, u.kevin, u.eva, u.tom, u.ines, u.sami];

export const posts: Post[] = [
  {
    id: 'p1',
    author: u.matthis,
    minutesAgo: 120,
    place: 'Rennes',
    community: 'BTP & Chantier',
    text: 'Session chantier du jour. Le chantier avance bien !',
    media: ['chantier'],
    voice: voice('v1', "Session chantier du jour. On a coulé la dalle ce matin, et franchement l'équipe a assuré. Demain on attaque les murs."),
    stats: { flames: 128, comments: 37, listens: 24 },
    feeds: ['foryou', 'following', 'nearby', 'passions'],
  },
  {
    id: 'p2',
    author: u.ines,
    minutesAgo: 35,
    text: 'Question du jour',
    question: { prompt: "C'est quoi la chose la plus utile que tu as apprise cette année ?", answers: 214, voices: 96 },
    voice: voice('v5', "Question du jour : c'est quoi la chose la plus utile que vous avez apprise cette année ?"),
    stats: { flames: 342, comments: 214, listens: 610 },
    feeds: ['foryou', 'following'],
  },
  {
    id: 'p3',
    author: u.tom,
    minutesAgo: 58,
    place: 'Lac de Guerlédan',
    community: 'Pêche',
    media: ['lac'],
    voice: voice('v4', 'Ce matin, coucher de soleil sur le lac, pas un bruit, juste les poissons qui sautent. Trois brochets en une heure.'),
    stats: { flames: 89, comments: 12, listens: 47 },
    feeds: ['foryou', 'passions'],
  },
  {
    id: 'p4',
    author: u.kevin,
    minutesAgo: 8,
    community: 'Moto & GP',
    live: { title: 'Debrief du GP : qui gagne le titre ?', listeners: 342, speakers: [u.kevin, u.lea, u.tom] },
    stats: { flames: 51, comments: 88, listens: 342 },
    feeds: ['foryou', 'following', 'passions'],
  },
  {
    id: 'p5',
    author: u.eva,
    minutesAgo: 75,
    place: 'Rennes',
    community: 'Sport & Fitness',
    text: 'Défi 7 jours, jour 1. Qui me rejoint demain matin ?',
    media: ['run', 'atelier'],
    stats: { flames: 64, comments: 9, listens: 0 },
    feeds: ['foryou', 'nearby', 'passions'],
  },
  {
    id: 'p6',
    author: u.sami,
    minutesAgo: 140,
    community: 'Cuisine',
    poll: {
      question: 'Ce soir je cuisine quoi pour 6 ?',
      options: [
        { label: 'Galettes complètes', votes: 48 },
        { label: 'Curry de légumes', votes: 31 },
        { label: 'Pizza maison', votes: 63 },
      ],
    },
    stats: { flames: 22, comments: 17, listens: 0 },
    feeds: ['foryou', 'following'],
  },
  {
    id: 'p7',
    author: u.lea,
    minutesAgo: 200,
    ephemeralHoursLeft: 4,
    text: 'Petite astuce de chantier entendue ce matin, je la garde pour moi 24 h seulement',
    voice: voice('v3', 'Petite astuce : mouillez bien le béton les premiers jours, sinon il fissure.'),
    stats: { flames: 40, comments: 6, listens: 120 },
    feeds: ['foryou', 'following', 'nearby'],
  },
  {
    id: 'p8',
    author: u.kevin,
    minutesAgo: 300,
    community: 'Moto & GP',
    text: "Premier roulage sur circuit de la saison. J'ai encore les mains qui tremblent.",
    media: ['moto'],
    stats: { flames: 211, comments: 41, listens: 0 },
    feeds: ['foryou', 'passions'],
  },
];

export const extraVoices = {
  bio: voice('v7', 'Premier jour du défi course. Cinq kilomètres, je suis mort, mais je lâche rien.'),
};
