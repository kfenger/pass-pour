import { describe, expect, it } from 'vitest';
import { advance, drawCard, fill, goBack, newDeck, newSession, resolveTruthOrDare, tier, type DrawCtx } from '../src/game/engine';
import { seeded, roomCode, ROOM_CODE_RE } from '../src/game/random';
import { PACKS } from '../src/i18n';
import type { ContentPack } from '../src/content/types';

const players = [
  { id: 'a', name: 'Kari', color: 0 },
  { id: 'b', name: 'Ola', color: 1 },
  { id: 'c', name: 'Mia', color: 2 },
];

const ctx = (over: Partial<DrawCtx> = {}): DrawCtx => ({
  pack: en,
  level: 3,
  players,
  custom: [],
  penalty: (n) => `${n} sips`,
  someone: 'someone',
  rng: seeded(42),
  ...over,
});

const en = PACKS.en;
const no = PACKS.no;

describe('content packs', () => {
  const shape = (p: ContentPack) => ({
    drinkIf: [p.drinkIf[1].length, p.drinkIf[2].length, p.drinkIf[3].length],
    who: [p.who[1].length, p.who[2].length, p.who[3].length],
    neverHaveI: [p.neverHaveI[1].length, p.neverHaveI[2].length, p.neverHaveI[3].length],
    mostLikely: [p.mostLikely[1].length, p.mostLikely[2].length, p.mostLikely[3].length],
    wouldYouRather: [p.wouldYouRather[1].length, p.wouldYouRather[2].length, p.wouldYouRather[3].length],
    truth: [p.truth[1].length, p.truth[2].length, p.truth[3].length],
    dare: [p.dare[1].length, p.dare[2].length, p.dare[3].length],
    challenges: [p.challenges[1].length, p.challenges[2].length, p.challenges[3].length],
    hotSeat: p.hotSeat.length,
    categories: p.categories.length,
    rules: p.rules.length,
    kings: Object.keys(p.kings).length,
  });

  it('Norwegian has the same amount of content as English', () => {
    expect(shape(no)).toEqual(shape(en));
  });

  it('every Would You Rather card has exactly two options', () => {
    for (const pack of [en, no]) for (const s of tier(pack.wouldYouRather, 3)) expect(s.split(' | ')).toHaveLength(2);
  });

  it('only uses known placeholders', () => {
    for (const pack of [en, no]) {
      const all = [...tier(pack.challenges, 3), ...tier(pack.dare, 3), ...pack.rules, ...tier(pack.truth, 3)];
      for (const s of all) for (const m of s.match(/\{[^}]*\}/g) ?? []) expect(['{p}', '{p2}', '{n1}', '{n2}', '{n3}']).toContain(m);
    }
  });
});

describe('engine', () => {
  it('respects the intensity level', () => {
    const chill = new Set(en.drinkIf[1]);
    const deck = newDeck();
    for (let i = 0; i < 40; i++) {
      const c = drawCard('drink-if', deck, ctx({ level: 1 }));
      expect(c.kind === 'drink-if' && chill.has(c.text)).toBe(true);
    }
  });

  it('does not repeat a card until the pool is used up', () => {
    const deck = newDeck();
    const pool = tier(en.neverHaveI, 2);
    const seen = new Set<string>();
    const c = ctx({ level: 2 });
    for (let i = 0; i < pool.length; i++) {
      const card = drawCard('never', deck, c);
      if (card.kind !== 'never') throw new Error();
      expect(seen.has(card.text)).toBe(false);
      seen.add(card.text);
    }
    expect(seen.size).toBe(pool.length);
  });

  it('fills placeholders and never leaves {…} in party mix cards', () => {
    const deck = newDeck();
    const c = ctx();
    for (let i = 0; i < 300; i++) {
      const card = drawCard('mix', deck, c);
      expect(JSON.stringify(card)).not.toMatch(/\{(p|p2|n\d)\}/);
    }
  });

  it('uses a fallback name when there are no players', () => {
    expect(fill('{p} gives {p2} {n2}', { penalty: (n) => `${n} sips`, someone: 'someone' }, null, null)).toBe('someone gives someone 2 sips');
  });

  it('rotates turns through players for truth or dare', () => {
    const deck = newDeck();
    const names = Array.from({ length: 6 }, () => {
      const c = drawCard('truth-dare', deck, ctx());
      return c.kind === 'td-turn' ? c.player : '';
    });
    expect(names).toEqual(['Kari', 'Ola', 'Mia', 'Kari', 'Ola', 'Mia']);
  });

  it('resolves a truth-or-dare turn', () => {
    const card = resolveTruthOrDare('dare', 'Kari', newDeck(), ctx());
    expect(card.kind).toBe('dare');
    if (card.kind === 'dare') expect(card.text).not.toContain('{p2}');
  });

  it('inserts water breaks and supports going back', () => {
    let s = newSession('drink-if', players);
    const c = ctx();
    for (let i = 0; i < 6; i++) s = advance(s, c, 3);
    expect(s.history.map((h) => h.kind)).toEqual(['drink-if', 'drink-if', 'drink-if', 'water', 'drink-if', 'drink-if']);
    const back = goBack(goBack(s));
    expect(back.pos).toBe(3);
    const fwd = advance(back, c, 3);
    expect(fwd.pos).toBe(4);
    expect(fwd.history).toHaveLength(6); // re-shows, does not draw
  });

  it('keeps the saved history bounded', () => {
    let s = newSession('never', players);
    const c = ctx();
    for (let i = 0; i < 100; i++) s = advance(s, c, 0);
    expect(s.history.length).toBeLessThanOrEqual(60);
    expect(s.pos).toBe(s.history.length - 1);
  });

  it('room codes are 6 chars from an unambiguous alphabet', () => {
    for (let i = 0; i < 200; i++) expect(roomCode()).toMatch(ROOM_CODE_RE);
  });
});

describe('new games', () => {
  it('Snusboksen numbers questions and inserts a toast every 10th', () => {
    let s = newSession('snus', players);
    const c = ctx();
    for (let i = 0; i < 23; i++) s = advance(s, c, 15);
    const kinds = s.history.map((h) => (h.kind === 'snus' ? `q${h.n}` : h.kind === 'toast' ? `t${h.n}` : h.kind));
    expect(kinds.slice(8, 13)).toEqual(['q9', 'q10', 't1', 'q11', 'q12']);
    expect(kinds).toContain('t2');
    expect(kinds).not.toContain('water');
  });

  it('back to back rotates pairs every 4 questions', () => {
    let s = newSession('b2b', players);
    const c = ctx();
    for (let i = 0; i < 8; i++) s = advance(s, c, 0);
    const pairs = s.history.map((h) => (h.kind === 'b2b' ? `${h.a}+${h.b}` : ''));
    expect(new Set(pairs.slice(0, 4)).size).toBe(1);
    expect(pairs[4]).not.toBe(pairs[0]);
    for (const p of pairs) expect(p.split('+')[0]).not.toBe(p.split('+')[1]);
  });

  it('every mode has rules in both languages', async () => {
    const { RULES } = await import('../src/content/rules');
    const { MODES } = await import('../src/game/modes');
    for (const lang of ['en', 'no'] as const) for (const m of MODES) expect(RULES[lang][m.id].steps.length).toBeGreaterThan(0);
  });
});

describe('table games', async () => {
  const { applyMini, initMini, HOST, validMiniPub, validAction, turnPlayer } = await import('../src/game/minigames');
  const rng = seeded(7);
  const o = { rng };

  it('a random player starts, and nobody else can act (not even the host) without override', () => {
    const starts = new Set<number>();
    for (let i = 0; i < 40; i++) starts.add((initMini('dice', players, seeded(i)).pub as { roller: number }).roller);
    expect(starts.size).toBeGreaterThan(1);
    const st = initMini('dice', players, rng);
    const turn = turnPlayer(st.pub, players)!;
    const other = players.find((p) => p.id !== turn.id)!;
    expect(applyMini(st, { a: 'roll' }, other.id, players, { rng, host: true })).toBeNull();
    expect(applyMini(st, { a: 'roll' }, turn.id, players, o)).not.toBeNull();
    expect(applyMini(st, { a: 'roll' }, HOST, players, o)).not.toBeNull(); // host override
  });

  it('Three Man: a 7 makes the left player drink', () => {
    let st = initMini('dice', players, rng);
    for (let i = 0; i < 200; i++) {
      const res = applyMini(st, { a: 'roll' }, HOST, players, o)!;
      const pub = res.st.pub as { d: number[]; roller: number };
      if (pub.d[0] + pub.d[1] === 7) expect(res.drinks).toContainEqual({ id: players[(pub.roller + 1) % 3].id, n: 1, why: 'seven' });
      st = res.st;
    }
  });

  it('Ride the Bus: everyone draws, the lowest card rides; face cards bust', () => {
    let st = initMini('bus', players, rng);
    expect((st.pub as { phase: string }).phase).toBe('pick');
    expect(applyMini(st, { a: 'pick' }, 'a', players, o)!.st.pub).toHaveProperty('picks.a');
    expect(applyMini(st, { a: 'flip', r: 0, i: 0 }, HOST, players, o)).toBeNull(); // no flipping before someone rides
    for (let guard = 0; guard < 20 && (st.pub as { phase: string }).phase === 'pick'; guard++) {
      const pub = st.pub as { contenders: string[]; picks: Record<string, unknown> };
      const next = pub.contenders.find((c) => !pub.picks[c])!;
      st = applyMini(st, { a: 'pick' }, next, players, o)!.st;
    }
    const pub = st.pub as { phase: string; rider: number; picks: Record<string, { rank: string }> };
    expect(pub.phase).toBe('ride');
    expect(JSON.stringify(st.pub.kind === 'bus' ? st.pub.up : [])).not.toMatch(/rank/); // pyramid still hidden
    const rider = players[pub.rider];
    const other = players.find((p) => p.id !== rider.id)!;
    expect(applyMini(st, { a: 'flip', r: 0, i: 0 }, other.id, players, o)).toBeNull();
    let busts = 0;
    for (let i = 0; i < 60; i++) {
      const p = st.pub as { status: string; row: number; phase: string };
      if (p.phase !== 'ride') break;
      const res = p.status === 'bust' ? applyMini(st, { a: 'retry' }, rider.id, players, o) : p.status === 'off' ? applyMini(st, { a: 'newRound' }, rider.id, players, o) : applyMini(st, { a: 'flip', r: p.row, i: 0 }, rider.id, players, o);
      if (!res) break;
      if (res.drinks.length) busts++;
      st = res.st;
    }
    expect(busts).toBeGreaterThan(0);
  });

  it('Higher or Lower: a wrong guess ends the round and passes the turn', () => {
    let st = initMini('hl', players, rng);
    for (let i = 0; i < 50; i++) {
      const turn = turnPlayer(st.pub, players)!;
      const res = applyMini(st, { a: 'guess', dir: 'up' }, turn.id, players, o)!;
      st = res.st;
      const pub = st.pub as { over: boolean; result: string; round: unknown[] };
      if (pub.result === 'wrong') {
        expect(pub.over).toBe(true);
        expect(turnPlayer(st.pub, players)!.id).not.toBe(turn.id);
        expect(applyMini(st, { a: 'guess', dir: 'up' }, turnPlayer(st.pub, players)!.id, players, o)).toBeNull(); // must start a new round first
        const fresh = applyMini(st, { a: 'newRound' }, turnPlayer(st.pub, players)!.id, players, o)!;
        expect((fresh.st.pub as { round: unknown[] }).round).toHaveLength(1);
        return;
      }
      expect(pub.round.length).toBeGreaterThan(1);
    }
  });

  it('Horse Race: guests can only bet for themselves; the host runs the race', () => {
    let st = initMini('horse', players, rng);
    st = applyMini(st, { a: 'bet', suit: 3 }, 'b', players, o)!.st;
    expect((st.pub as { bets: Record<string, number> }).bets.b).toBe(3);
    expect(applyMini(st, { a: 'start' }, 'b', players, o)).toBeNull();
    st = applyMini(st, { a: 'start' }, 'a', players, { rng, host: true })!.st;
    let drinks: unknown[] = [];
    for (let i = 0; i < 60 && (st.pub as { phase: string }).phase === 'race'; i++) {
      const res = applyMini(st, { a: 'tick' }, HOST, players, o)!;
      st = res.st;
      drinks = res.drinks;
    }
    expect((st.pub as { phase: string }).phase).toBe('done');
    expect(drinks.length).toBeGreaterThan(0);
    expect(validMiniPub(JSON.parse(JSON.stringify(st.pub)))).not.toBeNull();
  });

  it('Ring of Fire: you draw the card you tap, it lands on the pile; breaking the ring = drink the cup', () => {
    let st = initMini('kings', players, rng);
    const turn = turnPlayer(st.pub, players)!;
    st = applyMini(st, { a: 'draw', slot: 10 }, turn.id, players, o)!.st;
    const pub = st.pub as { ring: string; pile: { s: number }[] };
    expect(pub.ring[10]).toBe('0');
    expect(pub.pile[0].s).toBe(10);
    expect(applyMini(st, { a: 'draw', slot: 10 }, HOST, players, o)).toBeNull(); // already taken
    const res = applyMini(st, { a: 'broke' }, 'c', players, o)!;
    expect(res.drinks).toEqual([{ id: 'c', n: 1, chug: true, why: 'ring' }]);
    expect(validMiniPub(JSON.parse(JSON.stringify(st.pub)))).not.toBeNull();
  });

  it('rejects host-only or malformed actions from guests', () => {
    expect(validAction({ a: 'start' })).toBeNull();
    expect(validAction({ a: 'tick' })).toBeNull();
    expect(validAction({ a: 'flip', r: 9, i: 0 })).toBeNull();
    expect(validAction({ a: 'draw', slot: 99 })).toBeNull();
    expect(validAction({ a: 'bet', suit: 2 })).toEqual({ a: 'bet', suit: 2 });
    expect(validMiniPub({ kind: 'bus', up: [] })).toBeNull();
  });
});
