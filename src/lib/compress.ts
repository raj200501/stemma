// Compress a JSON payload into a URL-safe string (deflate + base64url) so a whole
// summary fits in a link or QR code. Uses the browser's built-in CompressionStream.

import { fromB64Url, toB64Url } from "./crypto";

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** JSON → deflated bytes (the plaintext that encrypted links carry). */
export async function deflateJson(obj: unknown): Promise<Uint8Array> {
  return pipe(new TextEncoder().encode(JSON.stringify(obj)), new CompressionStream("deflate-raw"));
}

/** Deflated bytes → JSON, or null if they aren't. */
export async function inflateJson<T>(bytes: Uint8Array): Promise<T | null> {
  try {
    return JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream("deflate-raw")))) as T;
  } catch {
    return null;
  }
}

export async function packJson(obj: unknown): Promise<string> {
  return toB64Url(await deflateJson(obj));
}

export async function unpackJson<T>(s: string): Promise<T | null> {
  try {
    return inflateJson<T>(fromB64Url(s));
  } catch {
    return null;
  }
}
