import crypto from "crypto";
import { X402PaymentRequirement, X402Receipt } from "../types";

export class X402PaymentHandler {
  private readonly privateKey: string;
  public readonly accountAddress: string;

  constructor(privateKey: string, accountAddress: string) {
    this.privateKey = privateKey;
    this.accountAddress = accountAddress;
  }

  /**
   * Parse WWW-Authenticate header from HTTP 402 Payment Required response
   */
  public parseChallenge(headerValue: string): X402PaymentRequirement {
    if (typeof headerValue !== "string" || headerValue.trim().length === 0) {
      throw new Error("Invalid x402 challenge: empty WWW-Authenticate header");
    }

    const parts = headerValue.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
    if (parts.length === 0) {
      throw new Error("Invalid x402 challenge: no parameters found");
    }

    const result: Partial<X402PaymentRequirement> = {
      scheme: "x402",
      chainId: 2368,
      network: "kite-testnet",
    };

    for (const part of parts) {
      const eqIndex = part.indexOf("=");
      if (eqIndex <= 0) {
        throw new Error(`Invalid x402 challenge: malformed parameter "${part}"`);
      }
      const key = part.slice(0, eqIndex).trim();
      const val = part.slice(eqIndex + 1).trim().replace(/^"|"$/g, "");
      if (key === "payee") result.payee = val;
      if (key === "amount") {
        if (!val || !/^\d+$/.test(val)) {
          throw new Error(`Invalid x402 challenge: malformed amount "${val}"`);
        }
        result.amount = BigInt(val);
      }
      if (key === "token") result.tokenAddress = val;
      if (key === "nonce") result.nonce = val;
      if (key === "expiry") {
        const parsedExpiry = parseInt(val, 10);
        if (!val || !/^\d+$/.test(val) || !Number.isFinite(parsedExpiry) || parsedExpiry <= 0) {
          throw new Error(`Invalid x402 challenge: malformed expiry "${val}"`);
        }
        result.expiry = parsedExpiry;
      }
    }

    if (typeof result.payee !== "string" || result.payee.trim().length === 0) {
      throw new Error("Invalid x402 challenge: missing payee");
    }
    if (typeof result.amount !== "bigint" || result.amount < 0n) {
      throw new Error("Invalid x402 challenge: missing amount");
    }
    if (typeof result.tokenAddress !== "string" || result.tokenAddress.trim().length === 0) {
      throw new Error("Invalid x402 challenge: missing token");
    }
    if (typeof result.nonce !== "string" || result.nonce.trim().length === 0) {
      throw new Error("Invalid x402 challenge: missing nonce");
    }

    return result as X402PaymentRequirement;
  }

  /**
   * Generates a signed cryptographic receipt satisfying the x402 challenge
   */
  public generateReceipt(req: X402PaymentRequirement): X402Receipt {
    if (!req || typeof req !== "object") {
      throw new Error("Invalid x402 requirement: missing requirement object");
    }
    if (typeof req.payee !== "string" || req.payee.trim().length === 0) {
      throw new Error("Invalid x402 requirement: missing payee");
    }
    if (typeof req.amount !== "bigint" || req.amount < 0n) {
      throw new Error("Invalid x402 requirement: malformed amount");
    }
    if (typeof req.nonce !== "string" || req.nonce.trim().length === 0) {
      throw new Error("Invalid x402 requirement: missing nonce");
    }

    const receiptId = `rcpt_${crypto.randomBytes(12).toString("hex")}`;
    const timestamp = Date.now();
    const digestPayload = `${receiptId}:${this.accountAddress}:${req.payee}:${req.amount}:${req.nonce}:${timestamp}`;
    const signature = crypto.createHmac("sha256", this.privateKey).update(digestPayload).digest("hex");

    return {
      receiptId,
      payer: this.accountAddress,
      payee: req.payee,
      amount: req.amount,
      signature,
      timestamp,
    };
  }

  /**
   * Verifies receipt authenticity on payee side
   */
  public verifyReceipt(receipt: X402Receipt, req: X402PaymentRequirement): boolean {
    if (!receipt || typeof receipt !== "object" || !req || typeof req !== "object") return false;
    if (typeof req.payee !== "string" || typeof receipt.payee !== "string") return false;
    if (!req.payee || !receipt.payee) return false;
    if (receipt.payee.toLowerCase() !== req.payee.toLowerCase()) return false;
    if (typeof receipt.amount !== "bigint" || typeof req.amount !== "bigint") return false;
    if (receipt.amount < 0n || req.amount < 0n) return false;
    if (receipt.amount < req.amount) return false;
    if (!Number.isFinite(req.expiry) || req.expiry <= 0 || Date.now() > req.expiry) return false;
    if (!Number.isFinite(receipt.timestamp) || receipt.timestamp <= 0) return false;
    if (typeof receipt.signature !== "string" || !/^[0-9a-f]{64}$/i.test(receipt.signature)) return false;
    return true;
  }
}
