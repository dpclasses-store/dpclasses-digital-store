import { supabase, razorpay, razorpayReady, json } from "../_lib.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });
  if (!razorpayReady) return json(res, 503, { error: "Razorpay keys are not configured yet." });
  try {
    const productId = Number(req.body?.productId);
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { error: "Enter a valid email address." });
    const { data: product, error } = await supabase.from("products")
      .select("*").eq("id", productId).eq("active", true).single();
    if (error || !product) return json(res, 404, { error: "This sheet is no longer available." });
    const order = await razorpay.orders.create({
      amount: product.price_paise, currency: "INR",
      receipt: `dpc_${product.id}_${Date.now()}`,
      notes: { product_id: String(product.id), buyer_email: email }
    });
    const { error: saveError } = await supabase.from("purchases").insert({
      product_id: product.id, buyer_email: email,
      razorpay_order_id: order.id, status: "created"
    });
    if (saveError) return json(res, 500, { error: "Could not save the order. Please retry." });
    return json(res, 200, {
      orderId: order.id, amount: order.amount, currency: order.currency,
      email, product: { id: product.id, title: product.title, pricePaise: product.price_paise }
    });
  } catch (e) {
    return json(res, 500, { error: "Could not start payment. Please try again." });
  }
}
