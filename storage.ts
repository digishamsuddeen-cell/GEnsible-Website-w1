import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const LOCAL_DIR = path.join(process.cwd(), "storage");
export const hostedStorage = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Re-encodes every upload, which strips metadata and rejects anything that is not really an image. */
export async function saveImage(input: Buffer) {
  const { data, info } = await sharp(input, { limitInputPixels: 60_000_000 })
    .rotate().resize({ width: 2400, height: 3000, fit: "inside", withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 95 })
    .toBuffer({ resolveWithObject: true });
  const name = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;
  if (hostedStorage()) {
    const base = process.env.SUPABASE_URL!.replace(/\/$/, ""), bucket = process.env.SUPABASE_BUCKET || "media", key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const res = await fetch(`${base}/storage/v1/object/${bucket}/${name}`, {
      method: "POST", headers: { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": "image/webp", "Cache-Control": "max-age=31536000" }, body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`Image storage refused the upload (${res.status}). Check the Supabase bucket and key.`);
    return { url: `${base}/storage/v1/object/public/${bucket}/${name}`, width: info.width, height: info.height };
  }
  if (process.env.VERCEL) throw new Error("Image storage is not set up. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  const file = path.join(LOCAL_DIR, name);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  return { url: `/media/${name}`, width: info.width, height: info.height };
}
