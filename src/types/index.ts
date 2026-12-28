/**
 * Core Type Definitions for kite-agent-backup-guardian
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 *
 * These types describe the payment requirements, receipts, agent configuration,
 * and execution records exchanged between backup guardians and the KiteAI
 * settlement layer. All numeric timestamps are Unix epoch values in seconds
 * unless a field name explicitly states otherwise.
 */

/**
 * A payment requirement issued by a payee that a payer must satisfy before a
 * backup or recovery operation is accepted.
 */
export interface X402PaymentRequirement {
  /** Payment scheme identifier; always `"x402"` for this protocol. */
  scheme: "x402";
  /** Target Kite network the requirement applies to. */
  network: "kite-testnet" | "kite-mainnet";
  /** EIP-155 chain ID; `2368` for Kite Testnet. */
  chainId: number; // 2368 for Kite Testnet
  /** Address that will receive the settlement amount. */
  payee: string;
  /** Amount owed, in the smallest unit of `tokenAddress`. */
  amount: bigint;
  /** Contract address of the settlement token. */
  tokenAddress: string;
  /** Unique nonce preventing replay of the same requirement. */
  nonce: string;
  /**
   * Unix epoch timestamp (seconds) after which the requirement is no longer valid.
   * Consumers should reject requirements where `expiry <= now`.
   */
  expiry: number;
}

/**
 * Proof of an on-chain settlement produced by a payer and verified by a payee.
 */
export interface X402Receipt {
  /** Unique identifier for this receipt. */
  receiptId: string;
  /** Address that sent the settlement. */
  payer: string;
  /** Address that received the settlement. */
  payee: string;
  /** Settled amount in the smallest unit of the settlement token. */
  amount: bigint;
  /** Signature authorizing the settlement, verifiable against `payer`. */
  signature: string;
  /** Unix epoch timestamp (seconds) when the receipt was created. */
  timestamp: number;
  /** Block in which the settlement was mined; absent until confirmed on-chain. */
  blockNumber?: number;
}

/**
 * Runtime configuration for a single backup guardian agent.
 */
export interface AgentConfig {
  /** Stable identifier for this agent instance. */
  agentId: string;
  /** On-chain account address used to sign and settle payments. */
  accountAddress: string;
  /** JSON-RPC endpoint used to read chain state and submit settlements. */
  rpcEndpoint: string;
  /** Minimum accumulated amount (in token base units) that triggers a settlement. */
  settlementThreshold: bigint;
  /** Per-operation timeout in milliseconds. */
  timeoutMs: number;
}

/**
 * Audit record describing a single guarded execution attempt.
 */
export interface ExecutionRecord {
  /** Unique identifier for this execution. */
  id: string;
  /** Lifecycle state of the execution. */
  status: "PENDING" | "VERIFIED" | "FAILED";
  /** Unix epoch timestamp (seconds) when the execution was recorded. */
  timestamp: number;
  /** Digest of the payload that was guarded, used for integrity checks. */
  payloadDigest: string;
  /** Settlement receipt, present once payment has been verified. */
  receipt?: X402Receipt;
}

// Compile-time assertions guarding protocol-critical field types.
// These fail the build if a refactor accidentally widens or narrows a field
// that downstream expiry checks or settlement math depend on.
type Assert<T extends true> = T;
type IsExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

// Expiry must remain a numeric timestamp so downstream window checks stay sound.
type _ExpiryIsNumber = Assert<IsExact<X402PaymentRequirement["expiry"], number>>;
// Chain ID must stay numeric so EIP-155 validation and network routing remain sound.
type _ChainIdIsNumber = Assert<IsExact<X402PaymentRequirement["chainId"], number>>;
// Requirement amount must stay a bigint to avoid precision loss on large settlements.
type _RequirementAmountIsBigint = Assert<IsExact<X402PaymentRequirement["amount"], bigint>>;
// Receipts must carry a bigint amount to avoid precision loss on large settlements.
type _ReceiptAmountIsBigint = Assert<IsExact<X402Receipt["amount"], bigint>>;
// Receipt timestamps must remain numeric so ordering and expiry checks stay sound.
type _ReceiptTimestampIsNumber = Assert<IsExact<X402Receipt["timestamp"], number>>;
// blockNumber is optional until the receipt is mined/settled.
type _ReceiptBlockNumberOptional = Assert<IsExact<X402Receipt["blockNumber"], number | undefined>>;
// Timeout must stay numeric so per-operation deadline math stays sound.
type _TimeoutMsIsNumber = Assert<IsExact<AgentConfig["timeoutMs"], number>>;
// Execution timestamps must remain numeric so audit ordering stays sound.
type _ExecutionTimestampIsNumber = Assert<IsExact<ExecutionRecord["timestamp"], number>>;
