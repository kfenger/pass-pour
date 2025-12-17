import { DrinkIfQuestion } from '@/types/game';

export const DRINK_IF_QUESTIONS: DrinkIfQuestion[] = [
  { id: '1', text: 'Drink if you\'ve ever sent a text to the wrong person', category: 'everyone' },
  { id: '2', text: 'Drink if you\'ve stalked your crush on social media', category: 'everyone' },
  { id: '3', text: 'Drink if you\'ve pretended to be sick to skip work or school', category: 'friends' },
  { id: '4', text: 'Drink if you\'ve had a crush on someone in this room', category: 'wild' },
  { id: '5', text: 'Drink if you\'ve ever cried during a movie', category: 'everyone' },
  { id: '6', text: 'Drink if you\'ve lied about your age', category: 'friends' },
  { id: '7', text: 'Drink if you\'ve kissed someone tonight', category: 'wild' },
  { id: '8', text: 'Drink if you\'ve ghosted someone', category: 'friends' },
  { id: '9', text: 'Drink if you regret something you did last weekend', category: 'mixed' },
  { id: '10', text: 'Drink if you\'ve broken a bone', category: 'everyone' },
  { id: '11', text: 'Drink if you believe in soulmates', category: 'deep' },
  { id: '12', text: 'Drink if you\'ve been in love', category: 'deep' },
  { id: '13', text: 'Drink if you\'ve faked an orgasm', category: 'wild' },
  { id: '14', text: 'Drink if you\'ve gotten a tattoo you regret', category: 'friends' },
  { id: '15', text: 'Drink if you\'ve slid into someone\'s DMs', category: 'friends' },
  { id: '16', text: 'Drink if you\'ve used a dating app', category: 'everyone' },
  { id: '17', text: 'Drink if you\'ve made out with someone at a party', category: 'wild' },
  { id: '18', text: 'Drink if you\'ve had a one-night stand', category: 'wild' },
  { id: '19', text: 'Drink if you\'ve stolen something', category: 'friends' },
  { id: '20', text: 'Drink if you talk to yourself', category: 'everyone' },
  { id: '21', text: 'Drink if you believe in ghosts', category: 'mixed' },
  { id: '22', text: 'Drink if you\'ve been skinny dipping', category: 'wild' },
  { id: '23', text: 'Drink if you\'ve called in sick when you weren\'t', category: 'friends' },
  { id: '24', text: 'Drink if you\'ve had a secret you never told anyone', category: 'deep' },
  { id: '25', text: 'Drink if you\'ve fallen asleep during a date', category: 'friends' },
  { id: '26', text: 'Drink if you still have feelings for an ex', category: 'deep' },
  { id: '27', text: 'Drink if you\'ve cheated on a test', category: 'everyone' },
  { id: '28', text: 'Drink if you\'ve ever been arrested', category: 'wild' },
  { id: '29', text: 'Drink if you\'ve peed in a pool', category: 'everyone' },
  { id: '30', text: 'Drink if you sing in the shower', category: 'everyone' },
];

export const DRINKING_MODE_INFO = {
  sips: {
    emoji: '🍺',
    label: 'Sips',
    description: 'Take a sip when you match!',
  },
  points: {
    emoji: '⭐',
    label: 'Points',
    description: 'Earn points instead of drinking',
  },
  dares: {
    emoji: '🎯',
    label: 'Dares',
    description: 'Complete dares when you match!',
  },
  none: {
    emoji: '💧',
    label: 'No Drink',
    description: 'Just tap to reveal who matches',
  },
} as const;
