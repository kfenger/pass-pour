import { describe, expect, it } from 'vitest';
import { applyBoard, BOARD, BOARD_GOAL, BOARD_H, BOARD_W, boardFresh, boardTurn, squarePos, validBoardPub, type BoardPub } from '../src/game/board';
import { validAction, validMiniPub } from '../src/game/minigames';
import type { Player } from '../src/game/types';

const players: Player[] = [
  { id: 'a', name: 'Ada', color: 0 },
  { id: 'b', name: 'Bo', color: 1 },
  { id: 'c', name: 'Cy', color: 2 },
];
/** an rng that always rolls `n` */
const roll = (n: number) => () => (n - 1) / 6 + 0.01;
const host = (n: number) => ({ host: true, override: false, rng: roll(n) });
const start = (over: Partial<BoardPub> = {}): BoardPub => ({ ...boardFresh(players, roll(1)), turn: 0, ...over });

describe('board game', () => {
  it('the board is laid out sanely', () => {
    expect(BOARD).toHaveLength(BOARD_GOAL + 1);
    expect(BOARD[0].k).toBe('start');
    expect(BOARD[BOARD_GOAL].k).toBe('goal');
    for (const [i, s] of BOARD.entries()) {
      if (s.k === 'ladder') expect(s.to!).toBeGreaterThan(i);
      if (s.k === 'slide') expect(s.to!).toBeLessThan(i);
    }
    expect(BOARD.some((s) => (s.k as string) === 'water')).toBe(false);
    // the winding track fits the box and no two squares overlap
    const pts = BOARD.map((_, i) => squarePos(i));
    for (const p of pts) {
      expect(p.x).toBeGreaterThan(5);
      expect(p.x).toBeLessThan(BOARD_W - 5);
      expect(p.y).toBeGreaterThan(5);
      expect(p.y).toBeLessThan(BOARD_H - 5);
    }
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) expect(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)).toBeGreaterThan(12.6);
    // start bottom left, goal top right
    expect(pts[0].y).toBeGreaterThan(pts[BOARD_GOAL].y);
    expect(pts[0].x).toBeLessThan(pts[BOARD_GOAL].x);
  });

  it('only the player whose turn it is may roll', () => {
    expect(applyBoard(start(), { a: 'boardRoll' }, 'b', players, host(1))).toBeNull();
    expect(applyBoard(start(), { a: 'boardRoll' }, 'b', players, { ...host(1), override: true })).not.toBeNull();
  });

  it('hops square by square and does what the square says', () => {
    const r = applyBoard(start(), { a: 'boardRoll' }, 'a', players, host(1))!;
    expect(r.pub.hops).toEqual([1]);
    expect(r.pub.pos.a).toBe(1); // drink 2
    expect(r.drinks).toEqual([{ id: 'a', n: 2 }]);
    expect(boardTurn(r.pub, players)!.id).toBe('b');
  });

  it('takes shortcuts and slides', () => {
    const up = applyBoard(start(), { a: 'boardRoll' }, 'a', players, host(3))!;
    expect(up.pub.jump).toBe(11);
    expect(up.pub.pos.a).toBe(11);
    const down = applyBoard(start({ pos: { a: 4, b: 0, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(5))!;
    expect(down.pub.pos.a).toBe(4);
    expect(down.drinks).toContainEqual({ id: 'a', n: 1 });
  });

  it('bounces back from the goal and wins on an exact roll', () => {
    const over = applyBoard(start({ pos: { a: 33, b: 0, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(4))!;
    expect(over.pub.hops).toEqual([34, 35, 34, 33]);
    const win = applyBoard(start({ pos: { a: 33, b: 0, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(2))!;
    expect(win.pub.phase).toBe('done');
    expect(win.pub.winner).toBe('a');
    expect(win.drinks).toEqual([{ id: 'b', n: 2 }, { id: 'c', n: 2 }]);
    expect(applyBoard(win.pub, { a: 'boardRoll' }, 'b', players, host(1))).toBeNull();
    expect(applyBoard(win.pub, { a: 'boardNew' }, 'b', players, { ...host(1), host: false })).toBeNull();
    expect(applyBoard(win.pub, { a: 'boardNew' }, 'a', players, host(1))!.pub.phase).toBe('roll');
  });

  it('give is said out loud and swap is automatic: no buttons', () => {
    const g = applyBoard(start(), { a: 'boardRoll' }, 'a', players, host(4))!; // square 4: give
    expect(g.pub.phase).toBe('roll');
    expect(g.drinks).toEqual([]);
    expect(boardTurn(g.pub, players)!.id).toBe('b');
    // 14: swap with the leader (b on 20)
    const s1 = applyBoard(start({ pos: { a: 13, b: 20, c: 5 } }), { a: 'boardRoll' }, 'a', players, host(1))!;
    expect(s1.pub.pos).toMatchObject({ a: 20, b: 14, c: 5 });
    // leading already: swap with whoever is last
    const s2 = applyBoard(start({ pos: { a: 13, b: 2, c: 5 } }), { a: 'boardRoll' }, 'a', players, host(1))!;
    expect(s2.pub.pos).toMatchObject({ a: 2, b: 14, c: 5 });
  });

  it('drinking buddies are picked and drink along for the rest of the game', () => {
    const b = applyBoard(start({ pos: { a: 10, b: 0, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(1))!; // 11: buddy
    expect(b.pub.phase).toBe('pick');
    expect(applyBoard(b.pub, { a: 'boardPick', id: 'a' }, 'a', players, host(1))).toBeNull();
    expect(applyBoard(b.pub, { a: 'boardPick', id: 'c' }, 'b', players, host(1))).toBeNull();
    const p = applyBoard(b.pub, { a: 'boardPick', id: 'c' }, 'a', players, host(1))!;
    expect(p.pub.buddies).toEqual({ a: 'c', c: 'a' });
    expect(p.drinks).toEqual([{ id: 'a', n: 1 }, { id: 'c', n: 1 }]);
    expect(boardTurn(p.pub, players)!.id).toBe('b');
    // later: a drinks 2 on square 1, and buddy c drinks along
    const d = applyBoard({ ...p.pub, turn: 0, pos: { a: 0, b: 0, c: 0 } }, { a: 'boardRoll' }, 'a', players, host(1))!;
    expect(d.drinks).toEqual([{ id: 'a', n: 2 }, { id: 'c', n: 2 }]);
    expect(d.pub.events.at(-1)).toMatchObject({ k: 'along', ids: ['c'] });
    // a new buddy replaces the old one
    const b2 = applyBoard({ ...d.pub, turn: 1, pos: { a: 0, b: 10, c: 0 } }, { a: 'boardRoll' }, 'b', players, host(1))!;
    const p2 = applyBoard(b2.pub, { a: 'boardPick', id: 'a' }, 'b', players, host(1))!;
    expect(p2.pub.buddies).toEqual({ a: 'b', b: 'a' });
  });

  it('category squares name a category and move on', () => {
    const c = applyBoard(start({ pos: { a: 7, b: 0, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(1))!; // 8
    expect(c.pub.events[0]).toMatchObject({ k: 'category' });
    expect(c.pub.events[0].ch).toBeGreaterThanOrEqual(0);
    expect(c.pub.phase).toBe('roll');
  });

  it('challenges need no answer: the game moves on', () => {
    const c = applyBoard(start({ pos: { a: 5, b: 0, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(2))!; // 7
    expect(c.pub.events[0]).toMatchObject({ k: 'challenge' });
    expect(c.pub.phase).toBe('roll');
    expect(c.drinks).toEqual([]);
    expect(boardTurn(c.pub, players)!.id).toBe('b');
  });

  it('"two of you drink" goes round the whole group before anyone is picked twice', () => {
    const seen: string[] = [];
    let pub = start({ pos: { a: 1, b: 0, c: 0 } });
    for (let i = 0; i < 3; i++) {
      // a lands on square 2 (duo) every time
      const r = applyBoard({ ...pub, turn: 0, pos: { a: 1, b: 0, c: 0 }, phase: 'roll' }, { a: 'boardRoll' }, 'a', players, host(1))!;
      expect(r.pub.pos.a).toBe(2);
      const ids = r.pub.events[0].ids!;
      expect(ids).toHaveLength(2);
      expect(new Set(ids).size).toBe(2);
      expect(r.drinks).toEqual(ids.map((id) => ({ id, n: 2 })));
      seen.push(...ids);
      pub = r.pub;
    }
    // draws 1–3 of 6: the first three picks are all different players
    expect(new Set(seen.slice(0, 3)).size).toBe(3);
    expect(new Set(seen.slice(3, 6)).size).toBe(3);
  });

  it('skip squares make you sit out one turn', () => {
    const s = applyBoard(start({ pos: { a: 17, b: 0, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(1))!; // 18
    expect(s.pub.skip).toEqual(['a']);
    let pub = s.pub;
    pub = applyBoard(pub, { a: 'boardRoll' }, 'b', players, host(6))!.pub; // b → 6 water
    pub = applyBoard(pub, { a: 'boardRoll' }, 'c', players, host(6))!.pub; // c → 6 water
    expect(boardTurn(pub, players)!.id).toBe('b');
    expect(pub.skip).toEqual([]);
  });

  it('landing on someone makes them drink', () => {
    const r = applyBoard(start({ pos: { a: 0, b: 1, c: 0 } }), { a: 'boardRoll' }, 'a', players, host(1))!;
    expect(r.drinks).toContainEqual({ id: 'b', n: 1 });
  });

  it('validates what travels over the network', () => {
    const r = applyBoard(start(), { a: 'boardRoll' }, 'a', players, host(4))!;
    const wire = JSON.parse(JSON.stringify(r.pub));
    expect(validBoardPub(wire)).toEqual(r.pub);
    expect(validMiniPub(wire)).toEqual(r.pub);
    expect(validBoardPub({ ...wire, pos: { a: 99 } })).toBeNull();
    expect(validBoardPub({ ...wire, die: 7 })).toBeNull();
    expect(validAction({ a: 'boardPick', id: 'b' })).toBeTruthy();
    expect(validAction({ a: 'boardPick', id: 5 })).toBeFalsy();
  });
});
