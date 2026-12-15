# Payment integration guide

Shipfold talks to each gateway server-to-server. Card numbers, PayPal logins and M-Pesa PINs are entered on the gateway's own page or phone — they never touch your server. A payment method appears at checkout only when its credentials are set **and** it's switched on in **Admin → Settings → Payment methods**. The Settings page also shows which variables are missing and the exact webhook URL to register.

| Method | Module | Currencies | Customer experience | Refunds from admin |
|---|---|---|---|---|
| Card — Visa, Mastercard, Amex, Apple Pay, Google Pay | `src/lib/payments/stripe.ts` (Stripe Checkout) | USD, KES | Redirect to Stripe's hosted page | Automatic |
| PayPal | `src/lib/payments/paypal.ts` (Orders v2) | USD | Redirect to PayPal, approve, captured on return | Automatic |
| M-Pesa | `src/lib/payments/mpesa.ts` (Daraja STK Push) | KES | PIN prompt on the phone; page updates itself | Recorded as manual — reverse from the M-Pesa portal |
| Paystack (cards, M-Pesa, bank) | `src/lib/payments/paystack.ts` | KES, USD | Redirect to Paystack | Automatic (queued by Paystack) |

If the shopper browses in KES and picks PayPal, the order is re-priced and charged in USD (PayPal doesn't support KES); the checkout says so next to the method.

---

## Stripe (cards)

> Stripe only onboards businesses registered in [supported countries](https://stripe.com/global) — check that list for your company before relying on it. If your business can't open a Stripe account, switch Stripe off and take cards through Paystack instead.

1. Dashboard → **Developers → API keys** → copy the secret key into `STRIPE_SECRET_KEY`.
2. **Developers → Webhooks → Add endpoint**: URL `https://YOUR-DOMAIN/api/webhooks/stripe`, events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. To charge in KES, make sure KES is enabled for your account's payment methods.
4. Test mode: use `sk_test_…` keys and card `4242 4242 4242 4242`. For local development run
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and use the `whsec_…` it prints.

## PayPal

1. developer.paypal.com → **Apps & Credentials** → create a REST app (Sandbox first). Copy Client ID / Secret into `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET`.
2. In the app, **Add webhook**: `https://YOUR-DOMAIN/api/webhooks/paypal`, events `CHECKOUT.ORDER.APPROVED` and `PAYMENT.CAPTURE.COMPLETED`. Copy the webhook ID into `PAYPAL_WEBHOOK_ID` (webhooks are verified with PayPal's verify-signature API).
3. `PAYPAL_API_BASE=https://api-m.sandbox.paypal.com` for testing; switch to `https://api-m.paypal.com` with live credentials.
4. Test with a sandbox *personal* account from **Sandbox → Accounts**.

## M-Pesa (Safaricom Daraja, Lipa na M-Pesa Online / STK Push)

1. developer.safaricom.co.ke → create an app with **M-Pesa Express (Lipa Na M-Pesa Sandbox)**. Copy Consumer Key / Secret.
2. Sandbox values: shortcode **174379** and the sandbox **passkey** shown on the portal's M-Pesa Express simulator page. Set `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_API_BASE=https://sandbox.safaricom.co.ke`.
3. Set `MPESA_CALLBACK_SECRET` to a long random string (`openssl rand -hex 24`). The callback URL becomes `https://YOUR-DOMAIN/api/webhooks/mpesa/<secret>` — it is sent with every STK request, so nothing has to be registered.
4. The callback must reach you over public HTTPS. For local testing run a tunnel (e.g. `cloudflared tunnel --url http://localhost:3000`) and set `MPESA_CALLBACK_BASE_URL` to the tunnel URL.
5. **Go live**: apply on the Daraja portal with your Paybill or Till number. For a Till (Buy Goods) set `MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline`, `MPESA_SHORTCODE` to the store/head-office number that owns the passkey and `MPESA_PARTY_B` to the Till number. Switch `MPESA_API_BASE` to `https://api.safaricom.co.ke`.

Security: Daraja callbacks aren't signed, so the callback body is only a hint. Before fulfilling, Shipfold calls the **STK Push Query API** for that `CheckoutRequestID`; only a `ResultCode 0` from Safaricom unlocks the download. The amount is the one the server itself requested.

Refunds: M-Pesa reversals need separate initiator credentials. When you refund an M-Pesa order in the admin, access is revoked and the refund is recorded as *manual* — send the money back from the M-Pesa business portal (or extend `mpesaProvider` with the Reversal API).

## Paystack (optional)

1. Dashboard → **Settings → API Keys & Webhooks**: copy the secret key into `PAYSTACK_SECRET_KEY`, and set the webhook URL to `https://YOUR-DOMAIN/api/webhooks/paystack` (verified with the `x-paystack-signature` HMAC-SHA512).
2. Turn it on in **Admin → Settings**. Paystack Kenya accepts cards and M-Pesa in KES.

## Adding another gateway

Create `src/lib/payments/<name>.ts` that implements `PaymentProvider` (`start`, `verify`, optional `refund`), register it in `src/lib/payments/index.ts`, add a webhook route under `src/app/api/webhooks/<name>/route.ts` that verifies the signature, records the event with `recordEvent()` and calls `confirmPayment()`, and add the id to the settings toggles. Flutterwave, Pesapal or Lemon Squeezy fit the same shape.

## Before going live — checklist

- [ ] Live keys set; test keys removed. `APP_URL` is the real HTTPS domain.
- [ ] Each webhook registered with the live account and shows successful deliveries.
- [ ] One real low-value purchase per method, then a refund from **Admin → Orders**.
- [ ] `EMAIL_DRIVER` is `resend` or `smtp` and receipts arrive (check spam; set SPF/DKIM).
- [ ] KES rate in **Admin → Settings** is current.
- [ ] Tax: decide how you'll handle VAT / digital-services tax for your customers' countries (see docs/OUTSTANDING.md).
