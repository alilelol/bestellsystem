"use server";
import { guard } from "@/lib/admin/guard";
import { db } from "@/lib/data/supabase-client";

const BUCKET = "bilder";
const MAX_BYTES = 4 * 1024 * 1024; // keep below the 4.5 MB request limit
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Uploads a logo, cover or dish photo to Supabase Storage and returns its public URL. */
export async function uploadImage(rid: string, formData: FormData): Promise<{ url?: string; error?: string }> {
  try {
    await guard(rid);
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return { error: "Keine Datei ausgewählt." };
    if (file.size > MAX_BYTES) return { error: "Bild ist zu groß (max. 4 MB)." };
    const ext = TYPES[file.type];
    if (!ext) return { error: "Nur JPG, PNG oder WebP." };

    const storage = db().storage;
    const { error: bucketError } = await storage.getBucket(BUCKET);
    if (bucketError) {
      const { error } = await storage.createBucket(BUCKET, { public: true, fileSizeLimit: MAX_BYTES, allowedMimeTypes: Object.keys(TYPES) });
      if (error && !/already exists/i.test(error.message)) return { error: `Speicher nicht verfügbar: ${error.message}` };
    }
    const path = `${rid}/${crypto.randomUUID()}.${ext}`;
    const { error } = await storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (error) return { error: `Hochladen fehlgeschlagen: ${error.message}` };
    return { url: storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    return { error: "Hochladen fehlgeschlagen." };
  }
}
