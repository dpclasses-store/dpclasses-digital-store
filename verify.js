import { supabase, razorpay, razorpayReady, verifyRazorpaySignature, json } from "../_lib.js";
import crypto from "node:crypto";
export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });
  if (!razorpayReady) return json(res, 503, { error: "Razorpay is not configured." });
  try {
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
    if (!orderId || !paymentId || !signature || !verifyRazorpaySignature(orderId, paymentId, signature))
      return json(res, 400, { error: "Payment verification failed." });
    const { data: purchase, error } = await supabase.from("purchases")
      .select("*").eq("razorpay_order_id", orderId).single();
    if (error || !purchase) return json(res, 404, { error: "Order not found." });
    const payment = await razorpay.payments.fetch(paymentId);
    if (payment.order_id !== orderId || payment.status !== "captured")
      return json(res, 409, { error: "Payment is not captured yet. If money was deducted, contact support." });
    const { data: product, error: productError } = await supabase.from("products")
      .select("id,storage_path,original_name").eq("id", purchase.product_id).single();
    if (productError || !product) return json(res, 404, { error: "Purchased file could not be found." });
    const { data: signed, error: signedError } = await supabase.storage.from(process.env.SUPABASE_BUCKET || "study-pdfs")
      .createSignedUrl(product.storage_path, 60 * 10, { download: product.original_name || "dpclasses-sheet.pdf" });
    if (signedError || !signed?.signedUrl) return json(res, 500, { error: "Could not prepare download. Contact support." });
    await supabase.from("purchases").update({
      status: "paid", razorpay_payment_id: paymentId
    }).eq("id", purchase.id);
    return json(res, 200, { ok: true, downloadUrl: signed.signedUrl });
  } catch (e) {
    return json(res, 500, { error: "Could not verify payment. Contact dpCLASSES with your payment ID." });
  }
}
