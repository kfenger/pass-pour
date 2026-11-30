import { describe, expect, it } from 'vitest';
import { cleanText } from '../src/sanitize';
import { validState } from '../src/online/room';
import { createIdentity, fingerprint, sign, verify } from '../src/online/signing';

describe('sanitize', () => {
  it('strips control and bidi-override characters and caps length', () => {
    expect(cleanText('  Kari‮\u0000  ', 20)).toBe('Kari');
    expect(cleanText('a'.repeat(50), 20)).toHaveLength(20);
    expect(cleanText({ evil: true }, 20)).toBe('');
    expect(cleanText('<img src=x onerror=alert(1)>', 200)).toBe('<img src=x onerror=alert(1)>'); // rendered as text by React, never as HTML
  });
});

describe('signing', () => {
  it('verifies genuine messages and rejects tampered ones', async () => {
    const id = await createIdentity();
    const other = await createIdentity();
    const body = JSON.stringify({ t: 'vote', choice: 'a' });
    const sig = await sign(id, body);
    expect(await verify(id.publicJwk, body, sig)).toBe(true);
    expect(await verify(id.publicJwk, body.replace('"a"', '"b"'), sig)).toBe(false);
    expect(await verify(other.publicJwk, body, sig)).toBe(false);
    expect(await verify(id.publicJwk, body, 'garbage')).toBe(false);
    expect(await fingerprint(id.publicJwk)).toMatch(/^[A-Za-z0-9_-]{16}$/);
  });
});

describe('room state validation', () => {
  const good = async () => ({
    v: 1, seq: 3, code: 'ABCDEF', hostId: 'h', hostKey: (await createIdentity()).publicJwk,
    phase: 'playing', locked: false, mode: 'mix', level: 2, drink: 'sips', lang: 'en',
    players: [{ id: 'h', name: 'Host', color: 1 }], card: { kind: 'challenge', text: 'hi' }, cardNo: 1,
    turnId: null, votes: {}, revealed: false, scores: { h: 2 }, customCount: 0, rules: [],
  });

  it('accepts a well-formed state', async () => {
    expect(validState(await good(), 'ABCDEF')).not.toBeNull();
  });

  it('rejects states for another room, unknown modes, oversize rooms or bad cards', async () => {
    expect(validState(await good(), 'ZZZZZZ')).toBeNull();
    expect(validState({ ...(await good()), mode: 'hack' }, 'ABCDEF')).toBeNull();
    expect(validState({ ...(await good()), players: Array.from({ length: 40 }, (_, i) => ({ id: `${i}`, name: 'x', color: 0 })) }, 'ABCDEF')).toBeNull();
    expect(validState({ ...(await good()), card: { kind: 'script', text: 'x' } }, 'ABCDEF')).toBeNull();
    expect(validState({ ...(await good()), hostKey: { kty: 'EC' } }, 'ABCDEF')).toBeNull();
  });

  it('cleans player names coming from the network', async () => {
    const s = validState({ ...(await good()), players: [{ id: 'h', name: '  Bob‮  ', color: 99 }] }, 'ABCDEF');
    expect(s?.players[0]).toEqual({ id: 'h', name: 'Bob', color: 99 % 10 });
  });
});
