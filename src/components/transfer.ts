// Transfer codes: a whole town as one line of text, for moving it to another
// device without a file (paste it into a message to yourself). The save JSON is
// gzipped and base64url-encoded behind a short prefix, so a typical town is a
// third of its file size. Browser and Node 18+ both have CompressionStream.

export const CODE_PREFIX = "EDEN1.";

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

export function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** The town's save JSON as a transfer code. */
export async function encodeSave(json: string): Promise<string> {
  return CODE_PREFIX + toBase64Url(await pipe(new TextEncoder().encode(json), new CompressionStream("gzip")));
}

/** A transfer code back to the save JSON, or a plain-words error. Spaces and line breaks (from messaging apps) are ignored. */
export async function decodeSave(code: string): Promise<{ ok: true; json: string } | { ok: false; error: string }> {
  const text = code.replace(/\s+/g, "");
  if (!text) return { ok: false, error: "Paste a transfer code first" };
  if (!text.startsWith(CODE_PREFIX)) return { ok: false, error: "That is not an Edenbridge transfer code (they start with EDEN1.)" };
  try {
    const json = new TextDecoder().decode(await pipe(fromBase64Url(text.slice(CODE_PREFIX.length)), new DecompressionStream("gzip")));
    return { ok: true, json };
  } catch {
    return { ok: false, error: "The code is damaged or cut short: copy all of it" };
  }
}
