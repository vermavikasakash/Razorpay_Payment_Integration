import { useState } from "react";
import "./App.css";

function App() {
  const [amount, setAmount] = useState(100);
  const [status, setStatus] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  const loadRazorpayScript = () => {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () =>
        reject(new Error("Razorpay checkout failed to load"));
      document.body.appendChild(script);
    });
  };

  const startPayment = async () => {
    try {
      setIsPaying(true);
      setStatus("Creating order...");
      await loadRazorpayScript();

      const [keyResponse, orderResponse] = await Promise.all([
        fetch("/api/payment/key"),
        fetch("/api/payment/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: Number(amount) }),
        }),
      ]);

      const keyData = await keyResponse.json();
      const order = await orderResponse.json();

      if (!keyResponse.ok) throw new Error(keyData.error || "Key not found");
      if (!orderResponse.ok)
        throw new Error(order.error || "Order creation failed");

      const checkout = new window.Razorpay({
        key: keyData.key,
        amount: order.amount,
        currency: order.currency,
        name: "Test Store",
        description: "Test payment",
        order_id: order.id,
        handler: async (response) => {

          console.log("RAZORPAY RESPONSE", response);

          setStatus("Verifying payment...");

          const verifyResponse = await fetch("/api/payment/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const verifyData = await verifyResponse.json();

          if (!verifyResponse.ok) {
            throw new Error(verifyData.error || "Payment verification failed");
          }
          console.log("VERIFY RESPONSE", verifyData);
          setStatus(`Payment verified: ${verifyData.paymentId}`);
        },
        theme: { color: "#2563eb" },
      });

      checkout.on("payment.failed", (response) => {
        setStatus(response.error.description || "Payment failed");
      });

      checkout.open();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <main className="checkout">
      <h1>Razorpay Payment</h1>
      <label htmlFor="amount">Amount (INR)</label>
      <input
        id="amount"
        min="1"
        onChange={(event) => setAmount(event.target.value)}
        type="number"
        value={amount}
      />
      <button disabled={isPaying} onClick={startPayment} type="button">
        {isPaying ? "Please wait..." : "Pay Now"}
      </button>
      <p className="status">{status}</p>
    </main>
  );
}

export default App;
