import assert from "assert";
import { AgentBackupGuardian } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

/**
 * End-to-end smoke test for kite-agent-backup-guardian.
 *
 * Covers the primary lifecycle:
 * 1. Initializing an {@link AgentBackupGuardian} with a testnet config.
 * 2. Processing an unverified operation (expects `PENDING`).
 * 3. Generating and verifying an x402 payment receipt.
 * 4. Processing a paid operation with a verified receipt (expects `VERIFIED`).
 * 5. Checking aggregated engine stats reflect both operations.
 */
function runTests() {
  console.log("Running test suite for kite-agent-backup-guardian...");

  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  const engine = new AgentBackupGuardian(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing
  // An operation without a payment receipt should be recorded as PENDING
  // and assigned a generated `op_`-prefixed identifier.
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  assert.strictEqual(op.status, "PENDING");
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification
  // Build a payment requirement for the test account and confirm the
  // generated receipt binds to the configured payer and verifies cleanly.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  assert.strictEqual(receipt.payer, config.accountAddress);
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Test 2b: Boundary validation for expired requirements
  // A receipt that is otherwise well-formed must not verify once the
  // requirement's expiry window has elapsed.
  const expiredRequirement: X402PaymentRequirement = {
    ...requirement,
    nonce: "nonce-expired-0001",
    expiry: Date.now() - 1000,
  };
  const expiredReceipt = handler.generateReceipt(expiredRequirement);
  assert.strictEqual(
    handler.verifyReceipt(expiredReceipt, expiredRequirement),
    false,
    "expected expired requirement to fail verification",
  );

  // Test 3: Verified operation processing
  // Supplying a valid receipt should promote the operation to VERIFIED.
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");
  assert.ok(verifiedOp.id.startsWith("op_"));
  assert.notStrictEqual(verifiedOp.id, op.id);
  assert.strictEqual(verifiedOp.receipt, receipt);

  // Stats should reflect both recorded operations, with exactly one verified.
  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  console.log("✅ All kite-agent-backup-guardian test assertions passed successfully!");
}

runTests();
