/**
 * Per-device ECDSA P-256 keys (WebCrypto). Every online message is signed,
 * so nobody in a room can impersonate the host or another player, even
 * though realtime broadcast channels themselves are open to anyone with
 * the room code.
 */

const ALG = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;

export interface PublicJwk {
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
}

export interface Identity {
  privateKey: CryptoKey;
  publicJwk: PublicJwk;
}

const enc = new TextEncoder();

function b64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function createIdentity(): Promise<Identity> {
  const pair = await crypto.subtle.generateKey(ALG, false, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  return {
    privateKey: pair.privateKey,
    publicJwk: { kty: 'EC', crv: 'P-256', x: jwk.x!, y: jwk.y! },
  };
}

export function isPublicJwk(v: unknown): v is PublicJwk {
  if (typeof v !== 'object' || v === null) return false;
  const j = v as Record<string, unknown>;
  const part = (s: unknown) => typeof s === 'string' && /^[A-Za-z0-9_-]{43}$/.test(s);
  return j.kty === 'EC' && j.crv === 'P-256' && part(j.x) && part(j.y);
}

const keyCache = new Map<string, Promise<CryptoKey>>();

function importPublic(jwk: PublicJwk): Promise<CryptoKey> {
  const id = jwk.x + jwk.y;
  let k = keyCache.get(id);
  if (!k) {
    k = crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, ext: true }, ALG, false, ['verify']);
    keyCache.set(id, k);
  }
  return k;
}

export async function sign(id: Identity, body: string): Promise<string> {
  const sig = await crypto.subtle.sign(SIGN, id.privateKey, enc.encode(body));
  return b64url(sig);
}

export async function verify(jwk: PublicJwk, body: string, sig: string): Promise<boolean> {
  try {
    const key = await importPublic(jwk);
    return await crypto.subtle.verify(SIGN, key, fromB64url(sig), enc.encode(body));
  } catch {
    return false;
  }
}

/** Short fingerprint of a public key, used in invite links to pin the host. */
export async function fingerprint(jwk: PublicJwk): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${jwk.x}.${jwk.y}`));
  return b64url(new Uint8Array(digest).slice(0, 12));
}

export const sameKey = (a: PublicJwk, b: PublicJwk) => a.x === b.x && a.y === b.y;

/* ------------------------------------------------------------------ */
/* Private messages: ECDH (P-256) key agreement + AES-GCM encryption. */
/* Used for secret game data (e.g. Børsen tips and portfolios) that   */
/* only one player may read, even though the channel is broadcast.    */
/* ------------------------------------------------------------------ */

const DH = { name: 'ECDH', namedCurve: 'P-256' } as const;

export interface DhIdentity {
  privateKey: CryptoKey;
  publicJwk: PublicJwk;
}

export async function createDh(): Promise<DhIdentity> {
  const pair = await crypto.subtle.generateKey(DH, false, ['deriveKey']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  return { privateKey: pair.privateKey, publicJwk: { kty: 'EC', crv: 'P-256', x: jwk.x!, y: jwk.y! } };
}

const sharedCache = new Map<string, Promise<CryptoKey>>();

/** AES-GCM key shared between my DH private key and a peer's DH public key. */
export function sharedKey(mine: DhIdentity, peer: PublicJwk): Promise<CryptoKey> {
  const id = `${mine.publicJwk.x}|${peer.x}${peer.y}`;
  let k = sharedCache.get(id);
  if (!k) {
    k = (async () => {
      const pub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: peer.x, y: peer.y, ext: true }, DH, false, []);
      return crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, mine.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    })();
    sharedCache.set(id, k);
  }
  return k;
}

export async function seal(key: CryptoKey, data: unknown, aad: string): Promise<{ iv: string; ct: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad) }, key, enc.encode(JSON.stringify(data)));
  return { iv: b64url(iv), ct: b64url(ct) };
}

export async function open(key: CryptoKey, box: { iv: string; ct: string }, aad: string): Promise<unknown> {
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64url(box.iv), additionalData: enc.encode(aad) }, key, fromB64url(box.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch {
    return null;
  }
}
