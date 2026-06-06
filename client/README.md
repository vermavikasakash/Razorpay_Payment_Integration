# Payment Flow 
User Clicks Pay
      ↓
Load Razorpay SDK
      ↓
Get Public Key
      ↓
Create Order
      ↓
Open Checkout
      ↓
User Pays
      ↓
Razorpay Returns Payment Details
      ↓
Backend Verifies Signature
      ↓
Activate Subscription

# Overall
The frontend loads the Razorpay SDK, fetches the public key and creates an order through the backend. The order acts as a payment intent and contains the amount and currency. Razorpay opens the checkout for that order. After payment, Razorpay invokes the handler callback and returns the order id, payment id and signature. The frontend sends these details to the backend, where I verify the HMAC signature using the Razorpay secret key. Only after successful verification do I mark the payment as successful and activate the subscription.