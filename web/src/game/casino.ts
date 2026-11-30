/**
 * Casino mode: virtual chips only (never real money). Pure logic, so it can
 * be unit-tested and later moved online like the table games.
 */
import type { Player } from './types';
import { fullDeck, isRed, type PlayingCard } from './engine';
import { udValue } from './minigames';
import { cryptoRng, randInt, type Rng } from './random';

export type CasinoGame = 'updown' | 'redblack' | 'oddeven' | 'highcard';
export const START_CHIPS = 1000;
export const BETS = [10, 25, 50, 100, 250] as const;
export const ANTE = 50;

export type CasinoEvent = 'jackpot' | 'doubleDown' | 'luckySeven' | 'bust' | 'houseRule';
export type HouseRule = 'pays3' | 'tieWins' | 'min50';

export interface CasinoState {
  game: CasinoGame;
  chips: Record<string, number>;
  turn: number;
  phase: 'bet' | 'guess' | 'won' | 'lost' | 'done' | 'deal';
  bet: number;
  /** winnings waiting to be collected (stake + profit) */
  pending: number;
  /** Up/Down: the card to beat */
  card: PlayingCard | null;
  /** the card / dice just revealed */
  revealed: PlayingCard | null;
  dice: [number, number] | null;
  event: CasinoEvent | null;
  rule: HouseRule | null;
  /** Double or Nothing rounds played on this win */
  doubles: number;
  /** High Card: everyone's card and the pot */
  hands: Record<string, PlayingCard>;
  pot: number;
  winners: string[];
  /** chips just collected by the player */
  collected: number;
  round: number;
  deck: PlayingCard[];
}

export type CasinoAction =
  | { a: 'bet'; amount: number }
  | { a: 'guess'; choice: 'up' | 'down' | 'red' | 'black' | 'odd' | 'even' }
  | { a: 'collect' }
  | { a: 'double' }
  | { a: 'next' }
  | { a: 'deal' };

function draw(st: CasinoState, rng: Rng): PlayingCard {
  if (!st.deck.length) st.deck = fullDeck(rng);
  return st.deck.pop()!;
}

export function initCasino(game: CasinoGame, players: Player[], rng: Rng = cryptoRng): CasinoState {
  const st: CasinoState = {
    game, chips: Object.fromEntries(players.map((p) => [p.id, START_CHIPS])), turn: players.length ? randInt(rng, players.length) : 0,
    phase: game === 'highcard' ? 'deal' : 'bet', bet: 0, pending: 0, card: null, revealed: null, dice: null, event: null, rule: null,
    doubles: 0, hands: {}, pot: 0, winners: [], collected: 0, round: 1, deck: fullDeck(rng),
  };
  if (game === 'updown') st.card = draw(st, rng);
  return st;
}

/** Turn games: advance to the next player who still has chips. */
function nextTurn(st: CasinoState, players: Player[]): number {
  for (let k = 1; k <= players.length; k++) {
    const i = (st.turn + k) % players.length;
    if ((st.chips[players[i].id] ?? 0) > 0) return i;
  }
  return st.turn;
}

export function minBet(st: CasinoState): number {
  return st.rule === 'min50' ? 50 : BETS[0];
}

export function casinoAct(prev: CasinoState, act: CasinoAction, players: Player[], rng: Rng = cryptoRng): CasinoState | null {
  const st: CasinoState = { ...prev, chips: { ...prev.chips }, deck: prev.deck.slice(), hands: { ...prev.hands } };
  const me = players[st.turn % Math.max(1, players.length)];
  if (!me) return null;
  const myChips = st.chips[me.id] ?? 0;

  if (st.game === 'highcard') {
    if (act.a !== 'deal') return null;
    // everyone with chips pays the ante, gets a card, highest takes the pot
    const inPlay = players.filter((p) => (st.chips[p.id] ?? 0) > 0);
    if (inPlay.length < 2) return null;
    st.hands = {};
    st.pot = 0;
    for (const p of inPlay) {
      const pay = Math.min(ANTE, st.chips[p.id]);
      st.chips[p.id] -= pay;
      st.pot += pay;
      st.hands[p.id] = draw(st, rng);
    }
    const best = Math.max(...inPlay.map((p) => udValue(st.hands[p.id])));
    st.winners = inPlay.filter((p) => udValue(st.hands[p.id]) === best).map((p) => p.id);
    const share = Math.floor(st.pot / st.winners.length);
    for (const w of st.winners) st.chips[w] += share;
    st.round += 1;
    return st;
  }

  switch (act.a) {
    case 'bet': {
      if (st.phase !== 'bet' || myChips <= 0) return null;
      let amount = Math.min(Math.max(Math.floor(act.amount), minBet(st)), myChips);
      // random casino events (about one turn in six)
      const roll = rng();
      st.event = roll < 0.035 ? 'jackpot' : roll < 0.07 ? 'doubleDown' : roll < 0.105 ? 'luckySeven' : roll < 0.13 ? 'bust' : roll < 0.17 ? 'houseRule' : null;
      st.rule = st.event === 'houseRule' ? (['pays3', 'tieWins', 'min50'] as HouseRule[])[randInt(rng, 3)] : null;
      if (st.event === 'jackpot') st.chips[me.id] += 300;
      if (st.event === 'doubleDown') amount = Math.min(amount * 2, st.chips[me.id]);
      st.bet = amount;
      st.chips[me.id] -= amount;
      if (st.event === 'bust') {
        // Bust: the wager is lost straight away
        st.phase = 'lost';
        st.pending = 0;
        return st;
      }
      st.phase = 'guess';
      st.doubles = 0;
      return st;
    }
    case 'guess': {
      if (st.phase !== 'guess') return null;
      let win = false;
      let mult = 2;
      if (st.game === 'updown') {
        if (act.choice !== 'up' && act.choice !== 'down') return null;
        const next = draw(st, rng);
        const diff = udValue(next) - udValue(st.card!);
        win = diff === 0 ? st.rule === 'tieWins' : diff > 0 === (act.choice === 'up');
        st.revealed = next;
        st.card = next;
      } else if (st.game === 'redblack') {
        if (act.choice !== 'red' && act.choice !== 'black') return null;
        const next = draw(st, rng);
        win = isRed(next) === (act.choice === 'red');
        st.revealed = next;
      } else {
        if (act.choice !== 'odd' && act.choice !== 'even') return null;
        const d: [number, number] = [1 + randInt(rng, 6), 1 + randInt(rng, 6)];
        st.dice = d;
        const sum = d[0] + d[1];
        win = (sum % 2 === 1) === (act.choice === 'odd');
        if (win && sum === 7) mult = 3; // Lucky Seven
      }
      if (st.event === 'luckySeven' || st.rule === 'pays3') mult = Math.max(mult, 3);
      st.pending = win ? st.bet * mult : 0;
      st.phase = win ? 'won' : 'lost';
      return st;
    }
    case 'double': {
      // Double or Nothing: one card, red doubles the winnings, black loses them
      if (st.phase !== 'won' || st.pending <= 0) return null;
      const next = draw(st, rng);
      st.revealed = next;
      st.dice = null;
      st.doubles += 1;
      if (isRed(next)) st.pending *= 2;
      else {
        st.pending = 0;
        st.phase = 'lost';
      }
      return st;
    }
    case 'collect': {
      if (st.phase !== 'won') return null;
      st.chips[me.id] += st.pending;
      st.collected = st.pending;
      st.pending = 0;
      st.phase = 'done';
      st.winners = [me.id];
      return st;
    }
    case 'next': {
      if (st.phase !== 'lost' && st.phase !== 'done') return null;
      st.turn = nextTurn(st, players);
      st.phase = 'bet';
      st.bet = 0;
      st.pending = 0;
      st.revealed = null;
      st.dice = null;
      st.event = null;
      st.rule = null;
      st.winners = [];
      st.collected = 0;
      st.round += 1;
      if (st.game === 'updown' && !st.card) st.card = draw(st, rng);
      return st;
    }
    default:
      return null;
  }
}
