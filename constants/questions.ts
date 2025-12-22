import { DrinkIfQuestion } from '@/types/game';

export interface MostLikelyQuestion {
  id: string;
  text: string;
  category: 'mixed' | 'everyone' | 'friends' | 'wild' | 'deep';
}

export interface NeverHaveIQuestion {
  id: string;
  text: string;
  category: 'mixed' | 'everyone' | 'friends' | 'wild' | 'deep';
}

export interface WouldYouRatherQuestion {
  id: string;
  optionA: string;
  optionB: string;
  category: 'mixed' | 'everyone' | 'friends' | 'wild' | 'deep';
}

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

export const MOST_LIKELY_QUESTIONS: MostLikelyQuestion[] = [
  { id: '1', text: 'Most likely to become famous', category: 'everyone' },
  { id: '2', text: 'Most likely to get arrested', category: 'wild' },
  { id: '3', text: 'Most likely to win the lottery and lose it all', category: 'friends' },
  { id: '4', text: 'Most likely to marry a celebrity', category: 'everyone' },
  { id: '5', text: 'Most likely to sleep through an important event', category: 'friends' },
  { id: '6', text: 'Most likely to become a millionaire', category: 'everyone' },
  { id: '7', text: 'Most likely to have 10+ kids', category: 'friends' },
  { id: '8', text: 'Most likely to fake their own death', category: 'wild' },
  { id: '9', text: 'Most likely to go viral on social media', category: 'everyone' },
  { id: '10', text: 'Most likely to survive a zombie apocalypse', category: 'mixed' },
  { id: '11', text: 'Most likely to become a politician', category: 'friends' },
  { id: '12', text: 'Most likely to get a tattoo they regret', category: 'friends' },
  { id: '13', text: 'Most likely to date someone half their age', category: 'wild' },
  { id: '14', text: 'Most likely to cry during a sad movie', category: 'everyone' },
  { id: '15', text: 'Most likely to become a reality TV star', category: 'friends' },
  { id: '16', text: 'Most likely to forget their own birthday', category: 'friends' },
  { id: '17', text: 'Most likely to travel the world', category: 'everyone' },
  { id: '18', text: 'Most likely to become a hermit', category: 'mixed' },
  { id: '19', text: 'Most likely to win a dance competition', category: 'everyone' },
  { id: '20', text: 'Most likely to start their own business', category: 'friends' },
];

export const NEVER_HAVE_I_QUESTIONS: NeverHaveIQuestion[] = [
  { id: '1', text: 'Never have I ever lied to my best friend', category: 'friends' },
  { id: '2', text: 'Never have I ever been in love', category: 'deep' },
  { id: '3', text: 'Never have I ever broken the law', category: 'wild' },
  { id: '4', text: 'Never have I ever sent a risky text', category: 'wild' },
  { id: '5', text: 'Never have I ever cried in public', category: 'everyone' },
  { id: '6', text: 'Never have I ever had a crush on a teacher', category: 'friends' },
  { id: '7', text: 'Never have I ever stolen something', category: 'wild' },
  { id: '8', text: 'Never have I ever kissed a stranger', category: 'wild' },
  { id: '9', text: 'Never have I ever been caught lying', category: 'friends' },
  { id: '10', text: 'Never have I ever regretted a hookup', category: 'wild' },
  { id: '11', text: 'Never have I ever been kicked out of a bar', category: 'wild' },
  { id: '12', text: 'Never have I ever had a friends with benefits situation', category: 'wild' },
  { id: '13', text: 'Never have I ever stalked someone online', category: 'friends' },
  { id: '14', text: 'Never have I ever faked being sick', category: 'everyone' },
  { id: '15', text: 'Never have I ever been fired from a job', category: 'friends' },
  { id: '16', text: 'Never have I ever cheated on someone', category: 'wild' },
  { id: '17', text: 'Never have I ever had a one night stand', category: 'wild' },
  { id: '18', text: 'Never have I ever gone skinny dipping', category: 'wild' },
  { id: '19', text: 'Never have I ever lied about my age', category: 'friends' },
  { id: '20', text: 'Never have I ever had feelings for a friend', category: 'deep' },
];

export const WOULD_YOU_RATHER_QUESTIONS: WouldYouRatherQuestion[] = [
  { id: '1', optionA: 'Be able to fly', optionB: 'Be invisible', category: 'everyone' },
  { id: '2', optionA: 'Know how you die', optionB: 'Know when you die', category: 'deep' },
  { id: '3', optionA: 'Never use social media again', optionB: 'Never watch TV/movies again', category: 'everyone' },
  { id: '4', optionA: 'Be famous', optionB: 'Be rich but unknown', category: 'friends' },
  { id: '5', optionA: 'Live in the past', optionB: 'Live in the future', category: 'mixed' },
  { id: '6', optionA: 'Have unlimited money', optionB: 'Have unlimited time', category: 'deep' },
  { id: '7', optionA: 'Read minds', optionB: 'See the future', category: 'mixed' },
  { id: '8', optionA: 'Never eat pizza again', optionB: 'Never eat tacos again', category: 'everyone' },
  { id: '9', optionA: 'Be stuck on an island alone', optionB: 'Be stuck on an island with someone you hate', category: 'friends' },
  { id: '10', optionA: 'Have a rewind button', optionB: 'Have a pause button', category: 'mixed' },
  { id: '11', optionA: 'Always be 10 minutes late', optionB: 'Always be 20 minutes early', category: 'everyone' },
  { id: '12', optionA: 'Lose all your money', optionB: 'Lose all your photos', category: 'deep' },
  { id: '13', optionA: 'Have no phone for a month', optionB: 'Have no friends for a month', category: 'friends' },
  { id: '14', optionA: 'Be too hot', optionB: 'Be too cold', category: 'everyone' },
  { id: '15', optionA: 'Fight 100 duck-sized horses', optionB: 'Fight 1 horse-sized duck', category: 'mixed' },
  { id: '16', optionA: 'Never be able to lie', optionB: 'Never be able to tell the truth', category: 'wild' },
  { id: '17', optionA: 'Be able to speak every language', optionB: 'Be able to play every instrument', category: 'everyone' },
  { id: '18', optionA: 'Live without music', optionB: 'Live without movies', category: 'mixed' },
  { id: '19', optionA: 'Have a photographic memory', optionB: 'Have perfect physical health', category: 'deep' },
  { id: '20', optionA: 'Be loved', optionB: 'Be feared', category: 'wild' },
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
