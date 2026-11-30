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
