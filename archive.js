import { supabase, adminOnly, json } from "../_lib.js";
export default async function handler(req, res) {
  if (!adminOnly(req, res)) return;
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });
  const id = Number(req.body?.id);
  if (!Number.isSafeInteger(id)) return json(res, 400, { error: "Invalid product ID." });
  const { error } = await supabase.from("products").update({ active: false }).eq("id", id);
  if (error) return json(res, 500, { error: "Could not remove product." });
  return json(res, 200, { ok: true });
}
