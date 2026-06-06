require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const razorpay = require("./config/razorpay");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get("/api/payment/key", (req, res) => {
  if (!process.env.RAZORPAY_KEY_ID) {
    return res.status(500).json({ error: "Razorpay key id is not configured" });
  }

  res.json({ key: process.env.RAZORPAY_KEY_ID });
});

app.post("/api/payment/order", async (req, res) => {
  try {
    const amount = Number(req.body.amount);

    if (!Number.isFinite(amount) || amount < 1) {
      return res.status(400).json({ error: "Amount must be at least INR 1" });
    }

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });
    console.log("ORDER CREATED with order", order);
    console.log("ORDER CREATED with order id", order.id);
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({
      error: "Failed to create Razorpay order",
      details: error.message,
    });
  }
});

app.post("/api/payment/verify", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    req.body;
  console.log("VERIFY BODY", req.body);

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res
      .status(400)
      .json({ error: "Missing payment verification fields" });
  }

  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    return res
      .status(400)
      .json({ verified: false, error: "Invalid payment signature" });
  }

  res.json({
    verified: true,
    paymentId: razorpay_payment_id,
    orderId: razorpay_order_id,
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
console.log("After listen");
