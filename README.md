

🔐 TrustLedger AI

 Intelligent Payment Logging & Audit Infrastructure for Agentic Payments on Algorand

# 1. Introduction

As AI agents become capable of making autonomous payments for APIs, AI models, datasets, cloud resources, GPU services, and other digital services, enterprises face a new challenge: **how to reliably audit autonomous financial actions.**

Payment systems can prove that a payment occurred, while application databases can store API responses and business decisions. However, enterprises still need a trusted way to connect these events.

TrustLedger AI addresses this problem by creating a blockchain-backed audit infrastructure that connects:

```text
AI Agent
   ↓
API Request
   ↓
x402 Payment
   ↓
Payment Transaction
   ↓
AI Decision
   ↓
API Response
   ↓
SHA-256 Hash
   ↓
Algorand Audit Record


The system allows enterprises to answer:

* Which payment paid for this API response?
* What did the AI agent receive?
* Was the response modified?
* Was the payment approved or blocked?
* What was the risk score?
* Why was the decision made?
* Can the record be independently verified later?

## Problem Statement — PS0405

**Payment Logging & Audit Infrastructure**

The project creates a tamper-evident audit trail linking API responses with blockchain payment receipts.

The system handles x402 payments, hashes API responses using SHA-256, connects the response hash with the corresponding payment transaction, and records the audit evidence on Algorand.


# 2. Short Solution

TrustLedger AI combines **x402 + AI Decision Engine + SHA-256 + Algorand** into a single audit lifecycle.

                       AI AGENT
                           │
                           ▼
                      API REQUEST
                           │
                           ▼
                     x402 PAYMENT
                           │
                           ▼
                      PAYMENT TxID
                           │
                 ┌─────────┴─────────┐
                 │                   │
                 ▼                   ▼
          AI DECISION ENGINE     API RESPONSE
                 │                   │
                 │                   ▼
                 │                SHA-256
                 │                   │
                 └─────────┬─────────┘
                           ▼
                     AUDIT RECORD
                           │
                           ▼
                    ALGORAND TESTNET
                           │
                           ▼
                       AUDIT TxID
                           │
                           ▼


 Our Innovation

The original problem focuses on **recording what happened after payment**.

TrustLedger goes further by recording **why the payment was approved or blocked**.

Therefore:

Traditional Audit
       ↓
What happened?

TrustLedger AI
       ↓
What happened?
       +
Why did it happen?


# 3. Technology Stack

| Layer            | Technology          | Version          | Why We Use It                                       |
| ---------------- | ------------------- | ---------------- | --------------------------------------------------- |
| Frontend         | React               | Project version  | Enterprise dashboard and visualization              |
| Backend          | Node.js             | 22.21.1          | Main application runtime                            |
| Backend Language | TypeScript          | Project version  | Type-safe backend development                       |
| API Server       | Hono                | Project version  | Lightweight HTTP server and middleware              |
| Payment Protocol | x402                | Project version  | Autonomous machine-to-machine payments              |
| Blockchain       | Algorand            | Testnet          | Immutable and independently verifiable audit layer  |
| Blockchain API   | FastAPI             | Project version  | Dedicated blockchain service                        |
| Blockchain SDK   | Algorand Python SDK | Project version  | Transaction creation and blockchain interaction     |
| Blockchain Node  | Algod               | Algorand Testnet | Create, submit and confirm transactions             |
| Blockchain Query | Algorand Indexer    | Algorand Testnet | Retrieve confirmed historical transactions          |
| Hashing          | SHA-256             | Standard         | API response integrity                              |
| AI Layer         | Decision Engine     | Custom           | Risk score, approval/block decision and explanation |

### Why Algorand?

Algorand is used as the independent audit layer because the project requires:

* Fast transaction confirmation
* Low-cost blockchain operations
* Cryptographic transaction integrity
* Publicly verifiable records
* Reliable testnet infrastructure

### Why SHA-256?

The complete API response does not need to be stored on-chain.

Instead:

API Response
     ↓
SHA-256
     ↓
Response Hash
     ↓
Blockchain


If the response changes:

Original Response → Hash A

Modified Response → Hash B

Hash A ≠ Hash B


The modification can therefore be detected.



# 4. Architecture
<img width="1536" height="1024" alt="image" src="https://github.com/user-attachments/assets/485b4ea6-b633-45a0-879a-d5c321933611" />**TrustLedger AI**


## 🔗 Blockchain File Flow

The blockchain implementation is divided into small reusable modules.

```text
x402.ts
   │
   │ onAfterSettle()
   ▼
blockchainAudit.ts
   │
   │ POST /audit
   ▼
blockchain_routes.py
   │
   ▼
blockchain_service.py
   │
   ▼
audit_storage.py
   │
   ▼
transaction.py
   │
   ├── Create Transaction
   ├── Sign Transaction
   ├── Broadcast Transaction
   └── Wait for Confirmation
   │
   ▼
client.py
   │
   ▼
Algorand Testnet
   │
   ▼
Audit TxID
   │
   ▼
Backend
```

### Main Blockchain Files

| File                    | Responsibility                                       |
| ----------------------- | ---------------------------------------------------- |
| `blockchain_routes.py`  | Blockchain API endpoints                             |
| `blockchain_service.py` | Coordinates blockchain operations                    |
| `audit_storage.py`      | Creates and stores audit records                     |
| `transaction.py`        | Creates, signs, broadcasts and confirms transactions |
| `client.py`             | Connects to Algorand through Algod                   |
| `verification.py`       | Retrieves and verifies blockchain records            |
| `wallet.py`             | Wallet creation and balance                          |
| `explorer.py`           | Generates blockchain explorer links                  |



## 🔄 Blockchain Write Cycle

After the x402 payment is settled:

```text
1. x402 settlement completes
             ↓
2. Backend receives Payment TxID
             ↓
3. Response is hashed using SHA-256
             ↓
4. AI decision is attached
             ↓
5. Backend sends audit data to FastAPI
             ↓
6. Audit record is created
             ↓
7. Record is encoded into transaction note
             ↓
8. Algorand PaymentTxn is created
             ↓
9. Transaction is signed
             ↓
10. Transaction is broadcast
             ↓
11. Algorand confirms transaction
             ↓
12. Audit TxID is returned to backend


### What comes back to the server?

The blockchain service returns information such as:

{
  "success": true,
  "audit_txid": "ALGOTXID...",
  "confirmed_round": 123456
}

The backend can then associate the **Audit TxID** with the original request and payment.

## 🔍 Blockchain Verification Cycle

Verification follows the reverse direction:

```text
Frontend
   │
   │ GET /verify/{txid}
   ▼
blockchain_routes.py
   ▼
blockchain_service.py
   ▼
verification.py
   ▼
Algorand Indexer
   ▼
Confirmed Transaction
   ▼
Transaction Note
   ▼
Decode JSON
   ▼
Validate Audit Fields
   ▼
Verification Result
   ▼
Frontend
```

### Algod vs Indexer


ALGOD
  ↓
Used to interact with Algorand
Create / Send / Confirm

INDEXER
  ↓
Used to retrieve historical data
Search / Read / Verify



## ⛓️ What is Stored on Algorand?

The current implementation uses **Algorand transaction notes** for audit anchoring.

The audit transaction is a zero-ALGO self-payment with the audit record encoded inside its transaction note.


## 💳 x402 + Facilitator

The payment layer works conceptually as:

```text
AI Agent
    ↓
Protected API
    ↓
402 Payment Required
    ↓
x402
    ↓
Facilitator
    ↓
Verify / Settle Payment
    ↓
Algorand
    ↓
Payment TxID


The responsibilities are separated:

x402
   ↓
Payment Protocol

Facilitator
   ↓
Payment Verification + Settlement

TrustLedger
   ↓
Audit Record

Algorand
   ↓
Immutable Audit Evidence


# 5. Application

## 🖥️ Enterprise Audit Dashboard

TrustLedger provides an enterprise dashboard to monitor autonomous payment activity.

The application brings together:

* Payment history
* Payment transaction IDs
* Audit transaction IDs
* AI decisions
* Risk scores
* Decision reasons
* Response hashes
* Blockchain verification
* Explorer links
* Audit analytics

## 🤖 Intelligent Payment Decision

Every payment/request can be evaluated by the decision engine.

Example:

Payment Request
      ↓
Risk Evaluation
      ↓
┌────────────────────┐
│ Risk Score: 20     │
│ Decision: APPROVE  │
│ Reason: Trusted    │
└────────────────────┘

For a risky request:

Payment Request
      ↓
Risk Evaluation
      ↓
┌────────────────────┐
│ Risk Score: 87     │
│ Decision: BLOCK    │
│ Reason: Anomaly    │
└────────────────────┘

This is what makes TrustLedger different from a simple payment logger.


## 🔐 API Response Integrity

When the API response is generated:


API Response
     ↓
SHA-256
     ↓
Response Hash


The hash is linked with the payment transaction and stored as part of the blockchain audit record.

This creates:

Payment TxID
     │
     ├── Request ID
     ├── Response Hash
     ├── Decision
     ├── Risk Score
     └── Decision Reason
             │
             ▼
         Audit TxID
             │
             ▼
          Algorand


## 🔎 Verification

An auditor can provide the Audit TxID.

TrustLedger retrieves the confirmed transaction through the Algorand Indexer and validates the audit record.

Example result:

{
  "verified": true,
  "txid": "AUDIT_TX_ID",
  "confirmed_round": 123456,
  "audit_record": {
    "request_id": "REQ001",
    "response_hash": "a3f1c8...",
    "payment_txid": "PAY123...",
    "decision": "APPROVED",
    "risk_score": 20,
    "reason": "Trusted provider"
  }
}


This provides an independently verifiable audit trail.


## 💰 USDC / Algorand Asset Support

The project also includes supporting scripts for Algorand asset operations:

opt_in_usdc.py
        ↓
Opt agent wallet into USDC asset

fund_payer_usdc.py
        ↓
Fund payer wallet with Testnet USDC

check_wallet_asset.py
        ↓
Check ALGO and asset balances


The intended payment architecture can support:

AI Agent
   ↓
x402
   ↓
USDC Payment
   ↓
Algorand
   ↓
Payment TxID
   ↓
TrustLedger Audit


The blockchain audit layer itself currently uses an Algorand transaction note for audit anchoring.


## 📁 Project Structure

TrustLedger/
│
├── backend/
│   └── src/
│       ├── integrations/
│       │   └── x402.ts
│       ├── services/
│       │   ├── blockchainAudit.ts
│       │   ├── decisionEngine.ts
│       │   ├── hashing.ts
│       │   └── audit.ts
│       ├── x402/
│       │   ├── x402Payment.ts
│       │   └── x402.ts
│       └── server.ts
│
├── app/
│   ├── api/
│   │   └── blockchain_routes.py
│   ├── services/
│   │   └── blockchain_service.py
│   └── blockchain/
│       ├── client.py
│       ├── wallet.py
│       ├── transaction.py
│       ├── audit_storage.py
│       ├── verification.py
│       └── explorer.py
│
├── frontend/
│   └── src/
│       └── api/
│           └── client.js
│
├── scripts/
│   ├── opt_in_usdc.py
│   ├── fund_payer_usdc.py
│   └── check_wallet_asset.py
│
├── package.json
├── requirements.txt
├── .env.example
└── README.md


## 🌍 Real-World Applications

### FinTech

Audit autonomous AI-driven financial transactions.

### AI Marketplaces

Connect AI service payments with the service actually consumed.

### Cloud & GPU Services

Track autonomous purchases of compute resources.

### Enterprise AI

Provide evidence for AI governance, compliance, and accountability.

### Premium APIs

Connect:

Payment
+
API Request
+
API Response
+
AI Decision
+
Blockchain Proof

into one auditable lifecycle.

## 🔒 Security

TrustLedger uses multiple security layers:

* **SHA-256** for API response integrity
* **Algorand transactions** for immutable audit anchoring
* **Digital signatures** for blockchain transactions
* **Transaction confirmation** before accepting audit success
* **Indexer verification** for historical transaction validation
* **Environment variables** for sensitive credentials

Sensitive information such as:

Private Keys
Mnemonics
API Keys
Access Tokens
Database Credentials


must never be committed to the repository.


## 🚀 Current Status

| Feature                        | Status          |
| ------------------------------ | --------------- |
| x402 Integration               | ✅               |
| AI Decision Engine             | ✅               |
| SHA-256 Response Hashing       | ✅               |
| Algorand Testnet               | ✅               |
| Algod Integration              | ✅               |
| Transaction Creation           | ✅               |
| Transaction Signing            | ✅               |
| Transaction Broadcasting       | ✅               |
| Transaction Confirmation       | ✅               |
| Transaction Note Audit Storage | ✅               |
| Audit TxID                     | ✅               |
| Indexer Verification           | ✅               |
| Blockchain Explorer            | ✅               |
| Frontend Dashboard             | ✅               |
| USDC Asset Support Scripts     | ✅               |
| Production Mainnet Deployment  | 🔄 Future Scope |

---

## 🔮 Future Scope

### Production USDC Settlement

Move toward production-ready USDC settlement through x402 on Algorand.

### Merkle-Based Audit Batching

Batch multiple audit records into a Merkle tree and anchor a single Merkle root on-chain.

### Enterprise Key Management

Integrate KMS/HSM or hardware-backed keys for production wallet security.

### Advanced AI Risk Detection

Add:

* Behavioral anomaly detection
* Fraud detection
* Historical payment analysis
* Agent reputation
* Adaptive risk scoring
* Dynamic payment policies

### Algorand Mainnet

Move from:

Testnet
   ↓
Security Testing
   ↓
Load Testing
   ↓
Production Key Management
   ↓
Mainnet




