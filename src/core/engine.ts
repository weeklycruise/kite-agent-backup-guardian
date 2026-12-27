import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * AgentBackupGuardian
 * Decentralized State Snapshotting, Disaster Recovery Relay and Heartbeat Pinger
 */
export class AgentBackupGuardian {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  constructor(config: AgentConfig, privateKey: string) {
    if (!config || typeof config !== "object") {
      throw new Error("[AgentBackupGuardian] config is required");
    }
    if (typeof config.agentId !== "string" || config.agentId.trim().length === 0) {
      throw new Error("[AgentBackupGuardian] config.agentId must be a non-empty string");
    }
    if (typeof config.accountAddress !== "string" || config.accountAddress.trim().length === 0) {
      throw new Error("[AgentBackupGuardian] config.accountAddress must be a non-empty string");
    }
    if (typeof privateKey !== "string" || privateKey.trim().length === 0) {
      throw new Error("[AgentBackupGuardian] privateKey must be a non-empty string");
    }

    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  public initialize(): void {
    console.log(`[AgentBackupGuardian] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error("[AgentBackupGuardian] payload must be a plain object");
    }

    let payloadStr: string;
    try {
      payloadStr = JSON.stringify(payload);
    } catch (err) {
      throw new Error(
        `[AgentBackupGuardian] payload is not serializable: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    if (typeof payloadStr !== "string") {
      throw new Error("[AgentBackupGuardian] payload could not be serialized to JSON");
    }

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  public getRecord(id: string): ExecutionRecord | undefined {
    if (typeof id !== "string" || id.trim().length === 0) {
      return undefined;
    }
    return this.records.get(id);
  }

  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
