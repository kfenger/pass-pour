import type { Lang } from '../game/types';

/**
 * Spin the bottle: a party / bar task for the one the bottle points at.
 * `pen` is what you drink if you won't do it: a number of sips, or 'chug'.
 * {p} = the chosen player, {s} = the one who spun.
 */
export interface SpinTask {
  text: string;
  pen: number | 'chug';
}

const t = (text: string, pen: number | 'chug'): SpinTask => ({ text, pen });

const EN: SpinTask[] = [
  t('Take a shot — or finish what’s in your glass.', 'chug'),
  t('Sing the chorus of a song everyone knows. Loud.', 3),
  t('Toast with {s} and drink together, arms crossed.', 2),
  t('Order (or fetch) the next round for {s}.', 4),
  t('Do your best bartender impression and mix a drink for {s}.', 3),
  t('Down your drink without using your hands.', 4),
  t('Dance for 20 seconds — no music needed.', 3),
  t('Give a 30-second wedding speech for {s}.', 3),
  t('Tell the most embarrassing thing you’ve done on a night out.', 3),
  t('Swap drinks with {s} for the next round.', 3),
  t('Do 10 push-ups (or squats) right now.', 3),
  t('Let {s} write a word on your hand that you keep all night.', 4),
  t('Talk like a pirate until your next turn.', 2),
  t('Call (or text) the last person in your chat and say “cheers!”.', 4),
  t('Do your best karaoke pose and hold it for 10 seconds.', 2),
  t('Balance a glass (or bottle cap) on your head for 10 seconds.', 2),
  t('Show the last photo in your camera roll to everyone.', 3),
  t('Invent a toast and make everyone drink to it.', 2),
  t('Let {s} choose a song — you dance to the first 15 seconds.', 3),
  t('Do an impression of someone at the table. They guess who.', 3),
  t('Waterfall: start drinking, everyone follows; you stop last.', 'chug'),
  t('Say something nice about everyone at the table.', 2),
  t('Hold your drink with your weak hand until your next turn.', 2),
  t('Chug a glass of water. Hydration counts!', 2),
  t('Make up a 4-line rap about {s}.', 3),
  t('Be {s}’s butler until your next turn.', 4),
  t('Do the worm — or at least try.', 4),
  t('Speak only in questions until your next turn.', 2),
  t('Take a selfie with the whole table — everyone pulls their best face.', 2),
  t('Tell a joke. If nobody laughs, you drink anyway.', 3),
];

const NO: SpinTask[] = [
  t('Ta en shot — eller tøm det som er i glasset.', 'chug'),
  t('Syng refrenget på en sang alle kan. Høyt.', 3),
  t('Skål med {s} og drikk sammen med armene i kors.', 2),
  t('Hent (eller bestill) neste runde til {s}.', 4),
  t('Lek bartender og miks en drink til {s}.', 3),
  t('Drikk fra glasset ditt uten å bruke hendene.', 4),
  t('Dans i 20 sekunder — uten musikk.', 3),
  t('Hold en 30 sekunders bryllupstale for {s}.', 3),
  t('Fortell det pinligste du har gjort på byen.', 3),
  t('Bytt drikke med {s} neste runde.', 3),
  t('Ta 10 push-ups (eller knebøy) nå.', 3),
  t('La {s} skrive et ord på hånden din som du beholder hele kvelden.', 4),
  t('Snakk som en pirat til neste gang det er din tur.', 2),
  t('Ring (eller send melding til) den siste i chatten din og si «skål!».', 4),
  t('Ta din beste karaokepose og hold den i 10 sekunder.', 2),
  t('Balanser et glass (eller en kapsel) på hodet i 10 sekunder.', 2),
  t('Vis det siste bildet i kamerarullen til alle.', 3),
  t('Finn på en skål og få alle til å drikke på den.', 2),
  t('La {s} velge en sang — du danser de første 15 sekundene.', 3),
  t('Gjør en imitasjon av noen rundt bordet. De andre gjetter hvem.', 3),
  t('Fossefall: du begynner å drikke, alle følger etter — du stopper sist.', 'chug'),
  t('Si noe hyggelig om alle rundt bordet.', 2),
  t('Hold glasset med den svake hånden til neste gang det er din tur.', 2),
  t('Chug et glass vann. Hydrering teller!', 2),
  t('Lag en rap på fire linjer om {s}.', 3),
  t('Vær butleren til {s} til neste gang det er din tur.', 4),
  t('Gjør «the worm» — eller prøv i hvert fall.', 4),
  t('Snakk bare i spørsmål til neste gang det er din tur.', 2),
  t('Ta en selfie med hele bordet — alle gjør sin beste grimase.', 2),
  t('Fortell en vits. Ler ingen, drikker du uansett.', 3),
];

export const SPIN_TASKS: Record<Lang, SpinTask[]> = { en: EN, no: NO };
