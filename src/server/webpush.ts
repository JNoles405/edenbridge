// Web Push by hand: the message is encrypted for one browser (RFC 8291, the
// aes128gcm coding of RFC 8188) and the request signed with this game's own
// key pair (VAPID, RFC 8292). Node's crypto does all of it, so no package.

import { createCipheriv, createECDH, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from "node:crypto";

export interface PushKeys { publicKey: string; privateKey: string }
export interface PushTarget { endpoint: string; p256dh: string; auth: string }

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64url");
const un = (s: string) => Buffer.from(s, "base64url");

/** A new key pair: the public one is the 65-byte point browsers want. */
export function makeKeys(): PushKeys {
  const { d, x, y } = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ format: "jwk" });
  return { publicKey: b64(Buffer.concat([Buffer.from([4]), un(x!), un(y!)])), privateKey: d! };
}

/** The push services browsers use. The address comes from the player's browser, so nothing else is ever called. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)*push\.apple\.com$/, /^([a-z0-9-]+\.)*notify\.windows\.com$/];
export function pushTarget(v: unknown): PushTarget | null {
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  if (!s || typeof s !== "object" || typeof s.endpoint !== "string" || s.endpoint.length > 1000 || typeof s.keys?.p256dh !== "string" || typeof s.keys.auth !== "string") return null;
  let url: URL;
  try { url = new URL(s.endpoint); } catch { return null; }
  if (url.protocol !== "https:" || url.port || url.username || url.password || !HOSTS.some((h) => h.test(url.hostname))) return null;
  if (un(s.keys.p256dh).length !== 65 || un(s.keys.p256dh)[0] !== 4 || un(s.keys.auth).length !== 16) return null;
  return { endpoint: url.href, p256dh: s.keys.p256dh, auth: s.keys.auth };
}

/** Encrypt `text` for one browser. The salt and one-time key are given only by the test. */
export function encrypt(text: string, to: Pick<PushTarget, "p256dh" | "auth">, salt: Buffer = randomBytes(16), once?: Buffer): Buffer {
  const ecdh = createECDH("prime256v1");
  if (once) ecdh.setPrivateKey(once); else ecdh.generateKeys();
  const theirs = un(to.p256dh), ours = ecdh.getPublicKey(), hkdf = (ikm: Uint8Array, s: Uint8Array, info: Uint8Array, n: number) => Buffer.from(hkdfSync("sha256", ikm, s, info, n));
  const ikm = hkdf(ecdh.computeSecret(theirs), un(to.auth), Buffer.concat([Buffer.from("WebPush: info\0"), theirs, ours]), 32);
  const cipher = createCipheriv("aes-128-gcm", hkdf(ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16), hkdf(ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([ours.length]), ours, cipher.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
}

/** The signed pass a push service asks for: who is sending, to which service, until when. */
export function pass(endpoint: string, keys: PushKeys, site: string, now: number): string {
  const p = un(keys.publicKey), key = createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", d: keys.privateKey, x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)) } });
  const part = (o: object) => b64(Buffer.from(JSON.stringify(o)));
  const head = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: site })}`;
  return `vapid t=${head}.${b64(sign("sha256", Buffer.from(head), { key, dsaEncoding: "ieee-p1363" }))}, k=${keys.publicKey}`;
}

/** Send one message. "gone" means that browser no longer wants any. */
export async function push(to: PushTarget, message: object, keys: PushKeys, site: string, now: number, urgent = false): Promise<"sent" | "gone" | "failed"> {
  try {
    const res = await fetch(to.endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(10_000),
      headers: { authorization: pass(to.endpoint, keys, site, now), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "3600", urgency: urgent ? "high" : "normal" },
      body: new Uint8Array(encrypt(JSON.stringify(message), to)),
    });
    if (res.status === 404 || res.status === 410) {
      console.warn("A browser's alert address is dead:", new URL(to.endpoint).hostname, res.status);
      return "gone";
    }
    if (!res.ok) console.error("A push service refused an alert:", new URL(to.endpoint).hostname, res.status);
    return res.ok ? "sent" : "failed";
  } catch (e) {
    console.error("An alert could not be sent:", e instanceof Error ? e.name : "unknown");
    return "failed";
  }
}
