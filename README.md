# kite-agent-backup-guardian

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Decentralized State Snapshotting, Disaster Recovery Relay and Heartbeat Pinger

---

## 🌟 Overview

**`kite-agent-backup-guardian`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ AgentBackupGuardian Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ AgentBackupGuardian Verified Execution & State Anchor ]
```

---

## 🔐 Verification Flow

The gateway validates payment receipts through a small, focused TypeScript helper (`isValidPaymentReceipt`) before any state anchor is produced:

1. **Challenge** — the gateway responds with `402 Payment Required` and an `x402` challenge when no receipt is present.
2. **Sign** — the client signs the challenge on Kite Chain and retries with the `X-Payment-Receipt` header.
3. **Verify** — the helper checks the header is a non-empty, well-formed signature before the operation is executed.

When the `X-Payment-Receipt` header is missing or malformed, the gateway rejects the request with a single, shared error message:

```
Missing or malformed X-Payment-Receipt header
```

This keeps error handling in one place so contributors can extend validation (expiry windows, replay protection) without duplicating messages across handlers.

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/weeklycruise/kite-agent-backup-guardian.git
cd kite-agent-backup-guardian

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { AgentBackupGuardian, X402PaymentHandler } from "@weeklycruise/kite-agent-backup-guardian";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
};

// 2. Initialize the Engine
const engine = new AgentBackupGuardian(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
