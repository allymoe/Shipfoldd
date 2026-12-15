import "server-only";

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable ${name}`);
  return v;
}
const opt = (name: string) => process.env[name] || undefined;

export const env = {
  get appUrl() { return (opt("APP_URL") ?? "http://localhost:3000").replace(/\/$/, ""); },
  get appSecret() {
    const s = req("APP_SECRET");
    if (s.length < 32) throw new Error("APP_SECRET must be at least 32 characters");
    return s;
  },
  get isProd() { return process.env.NODE_ENV === "production"; },
  get trustProxy() { return opt("TRUST_PROXY") === "true"; },
  storage: {
    get driver() { return (opt("STORAGE_DRIVER") ?? "local") as "local" | "s3"; },
    get localDir() { return opt("STORAGE_LOCAL_DIR") ?? "./storage"; },
    get bucket() { return req("S3_BUCKET"); },
    get region() { return opt("S3_REGION") ?? "auto"; },
    get endpoint() { return opt("S3_ENDPOINT"); },
    get accessKeyId() { return req("S3_ACCESS_KEY_ID"); },
    get secretAccessKey() { return req("S3_SECRET_ACCESS_KEY"); },
    get publicUrl() { return opt("S3_PUBLIC_URL"); }, // optional CDN base for public media
    get forcePathStyle() { return opt("S3_FORCE_PATH_STYLE") === "true"; },
  },
  email: {
    get driver() { return (opt("EMAIL_DRIVER") ?? "log") as "log" | "smtp" | "resend"; },
    get from() { return opt("EMAIL_FROM") ?? "Shipfold <no-reply@localhost>"; },
    get adminInbox() { return opt("ADMIN_NOTIFY_EMAIL"); },
    get smtpUrl() { return req("SMTP_URL"); },
    get resendKey() { return req("RESEND_API_KEY"); },
  },
  stripe: {
    get secretKey() { return opt("STRIPE_SECRET_KEY"); },
    get webhookSecret() { return opt("STRIPE_WEBHOOK_SECRET"); },
    get apiBase() { return opt("STRIPE_API_BASE"); }, // only for local emulators/tests
  },
  paypal: {
    get clientId() { return opt("PAYPAL_CLIENT_ID"); },
    get clientSecret() { return opt("PAYPAL_CLIENT_SECRET"); },
    get webhookId() { return opt("PAYPAL_WEBHOOK_ID"); },
    get apiBase() { return opt("PAYPAL_API_BASE") ?? "https://api-m.sandbox.paypal.com"; },
  },
  mpesa: {
    get consumerKey() { return opt("MPESA_CONSUMER_KEY"); },
    get consumerSecret() { return opt("MPESA_CONSUMER_SECRET"); },
    get shortcode() { return opt("MPESA_SHORTCODE"); },
    get passkey() { return opt("MPESA_PASSKEY"); },
    get partyB() { return opt("MPESA_PARTY_B") ?? opt("MPESA_SHORTCODE"); },
    get transactionType() { return opt("MPESA_TRANSACTION_TYPE") ?? "CustomerPayBillOnline"; },
    get apiBase() { return opt("MPESA_API_BASE") ?? "https://sandbox.safaricom.co.ke"; },
    get callbackSecret() { return opt("MPESA_CALLBACK_SECRET"); },
    get callbackBaseUrl() { return opt("MPESA_CALLBACK_BASE_URL"); },
  },
  paystack: {
    get secretKey() { return opt("PAYSTACK_SECRET_KEY"); },
    get apiBase() { return opt("PAYSTACK_API_BASE") ?? "https://api.paystack.co"; },
  },
};
