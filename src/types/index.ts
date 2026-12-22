/**
 * Core Type Definitions for kite-agent-backup-guardian
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  /**
   * Unix epoch timestamp (seconds) after which the requirement is no longer valid.
   * Consumers should reject requirements where `expiry <= now`.
   */
  expiry: number;
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}

// Compile-time assertions guarding protocol-critical field types.
type Assert<T extends true> = T;
type IsExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

// Expiry must remain a numeric timestamp so downstream window checks stay sound.
type _ExpiryIsNumber = Assert<IsExact<X402PaymentRequirement["expiry"], number>>;
// Receipts must carry a bigint amount to avoid precision loss on large settlements.
type _ReceiptAmountIsBigint = Assert<IsExact<X402Receipt["amount"], bigint>>;
// blockNumber is optional until the receipt is mined/settled.
type _ReceiptBlockNumberOptional = Assert<IsExact<X402Receipt["blockNumber"], number | undefined>>;
