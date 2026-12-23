import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 2 ** 16, r = 8, p = 1, LEN = 32;
const derive = (password: string, salt: Buffer, n = N) =>
  new Promise<Buffer>((ok, fail) =>
    scrypt(password.normalize("NFKC"), salt, LEN, { N: n, r, p, maxmem: 256 * n * r }, (e, k) => (e ? fail(e) : ok(k))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt$${N}$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [, n, salt, key] = stored.split("$");
  const want = Buffer.from(key, "base64");
  const got = await derive(password, Buffer.from(salt, "base64"), Number(n));
  return want.length === got.length && timingSafeEqual(want, got);
}
