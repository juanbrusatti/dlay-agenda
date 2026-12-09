/**
 * Encrypts the Google refresh token before it reaches the database, and
 * decrypts it back. AES-GCM with a key that lives only in the environment
 * (GOOGLE_TOKEN_KEY): a copy of the database alone can't use the token.
 *
 * Format: base64 of 12 bytes of IV followed by the ciphertext. The Supabase
 * function that writes the events (supabase/functions/_shared/google.ts) reads
 * the same format; keep both in step.
 *
 * Pure Web Crypto, so it runs the same on the server and in tests.
 */

function bytes(b64: string): Uint8Array<ArrayBuffer> {
  const b = Buffer.from(b64, "base64");
  const out = new Uint8Array(new ArrayBuffer(b.length));
  out.set(b);
  return out;
}

async function clave(claveB64: string): Promise<CryptoKey> {
  const raw = bytes(claveB64);
  if (raw.length !== 32) {
    throw new Error("GOOGLE_TOKEN_KEY tiene que ser de 32 bytes en base64.");
  }
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function cifrar(texto: string, claveB64: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await clave(claveB64), new TextEncoder().encode(texto)),
  );
  const todo = new Uint8Array(iv.length + cifrado.length);
  todo.set(iv);
  todo.set(cifrado, iv.length);
  return Buffer.from(todo).toString("base64");
}

export async function descifrar(b64: string, claveB64: string): Promise<string> {
  const todo = bytes(b64);
  const claro = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: todo.slice(0, 12) },
    await clave(claveB64),
    todo.slice(12),
  );
  return new TextDecoder().decode(claro);
}
