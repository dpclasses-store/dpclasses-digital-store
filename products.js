import crypto from "node:crypto";
import { supabase, bucket, adminOnly, json } from "../_lib.js";
import Busboy from "busboy";

export const config = { api: { bodyParser: false } };

function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const bb = Busboy({ headers: req.headers, limits: { fileSize: 25 * 1024 * 1024, files: 1 } });
    const fields = {};
    let fileBuffer = null, originalName = "";
    bb.on("field", (name, value) => { fields[name] = value; });
    bb.on("file", (_name, stream, info) => {
      originalName = info.filename || "study-sheet.pdf";
      const chunks = [];
      stream.on("data", d => chunks.push(d));
      stream.on("limit", () => reject(new Error("PDF exceeds 25 MB limit.")));
      stream.on("end", () => { fileBuffer = Buffer.concat(chunks); });
    });
    bb.on("error", reject);
    bb.on("finish", () => resolve({ fields, fileBuffer, originalName }));
    req.pipe(bb);
  });
}

export default async function handler(req, res) {
  if (!adminOnly(req, res)) return;
  if (req.method === "GET") {
    const { data, error } = await supabase.from("products")
      .select("id,title,description,price_paise,created_at,active")
      .order("created_at", { ascending: false });
    if (error) return json(res, 500, { error: "Could not load products." });
    return json(res, 200, data || []);
  }
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });
  try {
    const { fields, fileBuffer, originalName } = await parseMultipart(req);
    const title = String(fields.title || "").trim().slice(0, 120);
    const description = String(fields.description || "").trim().slice(0, 500);
    const price = Number(fields.price);
    if (!title || !Number.isFinite(price) || price < 1 || price > 50000 || !fileBuffer?.length) {
      return json(res, 400, { error: "Enter a title, valid price and choose a PDF." });
    }
    if (!originalName.toLowerCase().endsWith(".pdf")) return json(res, 400, { error: "Only PDF files are accepted." });
    const storagePath = `${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await supabase.storage.from(bucket)
      .upload(storagePath, fileBuffer, { contentType: "application/pdf", upsert: false });
    if (uploadError) return json(res, 500, { error: "PDF upload failed. Check the Supabase storage bucket." });
    const { data, error } = await supabase.from("products").insert({
      title, description, price_paise: Math.round(price * 100),
      storage_path: storagePath, original_name: originalName, active: true
    }).select("id").single();
    if (error) {
      await supabase.storage.from(bucket).remove([storagePath]);
      return json(res, 500, { error: "Could not save this product." });
    }
    return json(res, 200, { ok: true, id: data.id });
  } catch (e) {
    return json(res, 400, { error: e.message || "Upload failed." });
  }
}
