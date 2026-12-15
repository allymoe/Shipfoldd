import type { Currency } from "../money";
import type { Order, Payment } from "@/db/schema";

export type ProviderId = "stripe" | "paypal" | "mpesa" | "paystack";

export type StartResult =
  | { type: "redirect"; url: string; providerRef: string; raw?: Record<string, unknown> }
  | { type: "pending"; providerRef: string; message: string; raw?: Record<string, unknown> };

export type VerifyResult = {
  status: "succeeded" | "pending" | "failed";
  amount?: number; // minor units
  currency?: Currency;
  captureRef?: string;
  reason?: string;
  raw?: Record<string, unknown>;
};

export interface PaymentProvider {
  id: ProviderId;
  label: string;
  description: string;
  /** Currencies this gateway can charge in; the first is the fallback. */
  currencies: Currency[];
  isConfigured(): boolean;
  start(order: Order, ctx: { itemsLabel: string; phone?: string; attempt: number }): Promise<StartResult>;
  /** Ask the gateway (server-to-server) for the authoritative status of a payment. */
  verify(payment: Payment): Promise<VerifyResult>;
  refund?(payment: Payment, amount: number): Promise<{ ref: string; status: "succeeded" | "pending" }>;
}

export class PaymentError extends Error {
  constructor(message: string, public userMessage = "The payment couldn't be started. Please try again or choose another method.") {
    super(message);
  }
}

export const toMajor = (minor: number) => (minor / 100).toFixed(2);
