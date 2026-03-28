import { DrinkIfQuestion } from '@/types/game';
import { Language } from './translations';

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

const DRINK_IF_QUESTIONS_EN: DrinkIfQuestion[] = [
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

const MOST_LIKELY_QUESTIONS_EN: MostLikelyQuestion[] = [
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

const NEVER_HAVE_I_QUESTIONS_EN: NeverHaveIQuestion[] = [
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

const WOULD_YOU_RATHER_QUESTIONS_EN: WouldYouRatherQuestion[] = [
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

const DRINK_IF_QUESTIONS_NO: DrinkIfQuestion[] = [
  { id: '1', text: 'Drikk hvis du noensinne har sendt en melding til feil person', category: 'everyone' },
  { id: '2', text: 'Drikk hvis du har stalket crushen din på sosiale medier', category: 'everyone' },
  { id: '3', text: 'Drikk hvis du har latt som du er syk for å slippe jobb eller skole', category: 'friends' },
  { id: '4', text: 'Drikk hvis du har hatt en crush på noen i dette rommet', category: 'wild' },
  { id: '5', text: 'Drikk hvis du noensinne har grått under en film', category: 'everyone' },
  { id: '6', text: 'Drikk hvis du har løyet om alderen din', category: 'friends' },
  { id: '7', text: 'Drikk hvis du har kysset noen i kveld', category: 'wild' },
  { id: '8', text: 'Drikk hvis du har ghostet noen', category: 'friends' },
  { id: '9', text: 'Drikk hvis du angrer på noe du gjorde forrige helg', category: 'mixed' },
  { id: '10', text: 'Drikk hvis du har brukket et ben', category: 'everyone' },
  { id: '11', text: 'Drikk hvis du tror på sjelevenn', category: 'deep' },
  { id: '12', text: 'Drikk hvis du har vært forelsket', category: 'deep' },
  { id: '13', text: 'Drikk hvis du har feket en orgasme', category: 'wild' },
  { id: '14', text: 'Drikk hvis du har fått en tatovering du angrer på', category: 'friends' },
  { id: '15', text: 'Drikk hvis du har sklidd inn i noens DM-er', category: 'friends' },
  { id: '16', text: 'Drikk hvis du har brukt en dating-app', category: 'everyone' },
  { id: '17', text: 'Drikk hvis du har klinnet med noen på fest', category: 'wild' },
  { id: '18', text: 'Drikk hvis du har hatt en one-night stand', category: 'wild' },
  { id: '19', text: 'Drikk hvis du har stjålet noe', category: 'friends' },
  { id: '20', text: 'Drikk hvis du snakker med deg selv', category: 'everyone' },
  { id: '21', text: 'Drikk hvis du tror på spøkelser', category: 'mixed' },
  { id: '22', text: 'Drikk hvis du har badet naken', category: 'wild' },
  { id: '23', text: 'Drikk hvis du har meldt deg syk når du ikke var det', category: 'friends' },
  { id: '24', text: 'Drikk hvis du har en hemmelighet du aldri har fortalt noen', category: 'deep' },
  { id: '25', text: 'Drikk hvis du har sovnet under en date', category: 'friends' },
  { id: '26', text: 'Drikk hvis du fortsatt har følelser for en eks', category: 'deep' },
  { id: '27', text: 'Drikk hvis du har jukset på en prøve', category: 'everyone' },
  { id: '28', text: 'Drikk hvis du noensinne har blitt arrestert', category: 'wild' },
  { id: '29', text: 'Drikk hvis du har tisset i bassenget', category: 'everyone' },
  { id: '30', text: 'Drikk hvis du synger i dusjen', category: 'everyone' },
];

const MOST_LIKELY_QUESTIONS_NO: MostLikelyQuestion[] = [
  { id: '1', text: 'Mest sannsynlig til å bli berømt', category: 'everyone' },
  { id: '2', text: 'Mest sannsynlig til å bli arrestert', category: 'wild' },
  { id: '3', text: 'Mest sannsynlig til å vinne lotto og miste alt', category: 'friends' },
  { id: '4', text: 'Mest sannsynlig til å gifte seg med en kjendis', category: 'everyone' },
  { id: '5', text: 'Mest sannsynlig til å sove gjennom en viktig hendelse', category: 'friends' },
  { id: '6', text: 'Mest sannsynlig til å bli millionær', category: 'everyone' },
  { id: '7', text: 'Mest sannsynlig til å få 10+ barn', category: 'friends' },
  { id: '8', text: 'Mest sannsynlig til å fake sin egen død', category: 'wild' },
  { id: '9', text: 'Mest sannsynlig til å bli viral på sosiale medier', category: 'everyone' },
  { id: '10', text: 'Mest sannsynlig til å overleve en zombie-apokalypse', category: 'mixed' },
  { id: '11', text: 'Mest sannsynlig til å bli politiker', category: 'friends' },
  { id: '12', text: 'Mest sannsynlig til å få en tatovering de angrer på', category: 'friends' },
  { id: '13', text: 'Mest sannsynlig til å date noen halve sin alder', category: 'wild' },
  { id: '14', text: 'Mest sannsynlig til å gråte under en trist film', category: 'everyone' },
  { id: '15', text: 'Mest sannsynlig til å bli en reality-TV-stjerne', category: 'friends' },
  { id: '16', text: 'Mest sannsynlig til å glemme sin egen bursdag', category: 'friends' },
  { id: '17', text: 'Mest sannsynlig til å reise verden rundt', category: 'everyone' },
  { id: '18', text: 'Mest sannsynlig til å bli en eremitt', category: 'mixed' },
  { id: '19', text: 'Mest sannsynlig til å vinne en dansekonkurranse', category: 'everyone' },
  { id: '20', text: 'Mest sannsynlig til å starte sin egen bedrift', category: 'friends' },
];

const NEVER_HAVE_I_QUESTIONS_NO: NeverHaveIQuestion[] = [
  { id: '1', text: 'Jeg har aldri løyet til min beste venn', category: 'friends' },
  { id: '2', text: 'Jeg har aldri vært forelsket', category: 'deep' },
  { id: '3', text: 'Jeg har aldri brutt loven', category: 'wild' },
  { id: '4', text: 'Jeg har aldri sendt en risikabel melding', category: 'wild' },
  { id: '5', text: 'Jeg har aldri grått offentlig', category: 'everyone' },
  { id: '6', text: 'Jeg har aldri hatt en crush på en lærer', category: 'friends' },
  { id: '7', text: 'Jeg har aldri stjålet noe', category: 'wild' },
  { id: '8', text: 'Jeg har aldri kysset en fremmed', category: 'wild' },
  { id: '9', text: 'Jeg har aldri blitt tatt i å lyve', category: 'friends' },
  { id: '10', text: 'Jeg har aldri angret på en hookup', category: 'wild' },
  { id: '11', text: 'Jeg har aldri blitt kastet ut av en bar', category: 'wild' },
  { id: '12', text: 'Jeg har aldri hatt en venner med fordeler-situasjon', category: 'wild' },
  { id: '13', text: 'Jeg har aldri stalket noen på nettet', category: 'friends' },
  { id: '14', text: 'Jeg har aldri feket at jeg er syk', category: 'everyone' },
  { id: '15', text: 'Jeg har aldri blitt sparket fra en jobb', category: 'friends' },
  { id: '16', text: 'Jeg har aldri vært utro', category: 'wild' },
  { id: '17', text: 'Jeg har aldri hatt en one night stand', category: 'wild' },
  { id: '18', text: 'Jeg har aldri badet naken', category: 'wild' },
  { id: '19', text: 'Jeg har aldri løyet om alderen min', category: 'friends' },
  { id: '20', text: 'Jeg har aldri hatt følelser for en venn', category: 'deep' },
];

const WOULD_YOU_RATHER_QUESTIONS_NO: WouldYouRatherQuestion[] = [
  { id: '1', optionA: 'Kunne fly', optionB: 'Være usynlig', category: 'everyone' },
  { id: '2', optionA: 'Vite hvordan du dør', optionB: 'Vite når du dør', category: 'deep' },
  { id: '3', optionA: 'Aldri bruke sosiale medier igjen', optionB: 'Aldri se TV/filmer igjen', category: 'everyone' },
  { id: '4', optionA: 'Være berømt', optionB: 'Være rik men ukjent', category: 'friends' },
  { id: '5', optionA: 'Leve i fortiden', optionB: 'Leve i fremtiden', category: 'mixed' },
  { id: '6', optionA: 'Ha ubegrensede penger', optionB: 'Ha ubegrenset tid', category: 'deep' },
  { id: '7', optionA: 'Lese tanker', optionB: 'Se fremtiden', category: 'mixed' },
  { id: '8', optionA: 'Aldri spise pizza igjen', optionB: 'Aldri spise taco igjen', category: 'everyone' },
  { id: '9', optionA: 'Være fast på en øy alene', optionB: 'Være fast på en øy med noen du hater', category: 'friends' },
  { id: '10', optionA: 'Ha en spole tilbake-knapp', optionB: 'Ha en pause-knapp', category: 'mixed' },
  { id: '11', optionA: 'Alltid være 10 minutter for sent', optionB: 'Alltid være 20 minutter for tidlig', category: 'everyone' },
  { id: '12', optionA: 'Miste alle pengene dine', optionB: 'Miste alle bildene dine', category: 'deep' },
  { id: '13', optionA: 'Ha ingen telefon i en måned', optionB: 'Ha ingen venner i en måned', category: 'friends' },
  { id: '14', optionA: 'Være for varm', optionB: 'Være for kald', category: 'everyone' },
  { id: '15', optionA: 'Kjempe mot 100 andestørrelse hester', optionB: 'Kjempe mot 1 hestestørrelse and', category: 'mixed' },
  { id: '16', optionA: 'Aldri kunne lyve', optionB: 'Aldri kunne si sannheten', category: 'wild' },
  { id: '17', optionA: 'Kunne snakke alle språk', optionB: 'Kunne spille alle instrumenter', category: 'everyone' },
  { id: '18', optionA: 'Leve uten musikk', optionB: 'Leve uten filmer', category: 'mixed' },
  { id: '19', optionA: 'Ha fotografisk minne', optionB: 'Ha perfekt fysisk helse', category: 'deep' },
  { id: '20', optionA: 'Være elsket', optionB: 'Være fryktet', category: 'wild' },
];

export const DRINK_IF_QUESTIONS: Record<Language, DrinkIfQuestion[]> = {
  en: DRINK_IF_QUESTIONS_EN,
  no: DRINK_IF_QUESTIONS_NO,
  es: DRINK_IF_QUESTIONS_EN,
  fr: DRINK_IF_QUESTIONS_EN,
  de: DRINK_IF_QUESTIONS_EN,
};

export const MOST_LIKELY_QUESTIONS: Record<Language, MostLikelyQuestion[]> = {
  en: MOST_LIKELY_QUESTIONS_EN,
  no: MOST_LIKELY_QUESTIONS_NO,
  es: MOST_LIKELY_QUESTIONS_EN,
  fr: MOST_LIKELY_QUESTIONS_EN,
  de: MOST_LIKELY_QUESTIONS_EN,
};

export const NEVER_HAVE_I_QUESTIONS: Record<Language, NeverHaveIQuestion[]> = {
  en: NEVER_HAVE_I_QUESTIONS_EN,
  no: NEVER_HAVE_I_QUESTIONS_NO,
  es: NEVER_HAVE_I_QUESTIONS_EN,
  fr: NEVER_HAVE_I_QUESTIONS_EN,
  de: NEVER_HAVE_I_QUESTIONS_EN,
};

export const WOULD_YOU_RATHER_QUESTIONS: Record<Language, WouldYouRatherQuestion[]> = {
  en: WOULD_YOU_RATHER_QUESTIONS_EN,
  no: WOULD_YOU_RATHER_QUESTIONS_NO,
  es: WOULD_YOU_RATHER_QUESTIONS_EN,
  fr: WOULD_YOU_RATHER_QUESTIONS_EN,
  de: WOULD_YOU_RATHER_QUESTIONS_EN,
};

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
