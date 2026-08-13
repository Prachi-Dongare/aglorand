// Realistic mock data for TrustLedger AI — swap for live API/Algorand data later.

export const services = [
  {
    id: 'svc-market',
    name: 'Market Data API',
    provider: 'QuantFeed',
    description:
      'Real-time equities, FX and crypto pricing with millisecond latency.',
    price: 0.05,
    currency: 'USDC',
    category: 'Finance',
    calls: '18.2k',
  },

  {
    id: 'svc-weather',
    name: 'Premium Weather API',
    provider: 'AtmosCloud',
    description:
      'Hyperlocal forecasts and severe-weather alerts for autonomous logistics agents.',
    price: 0.02,
    currency: 'USDC',
    category: 'Data',
    calls: '9.4k',
  },

  {
    id: 'svc-llm',
    name: 'Frontier LLM API',
    provider: 'NeuralArc',
    description:
      'Pay-per-token access to a frontier reasoning model for sub-agent delegation.',
    price: 0.18,
    currency: 'USDC',
    category: 'AI / Compute',
    calls: '41.7k',
  },

  {
    id: 'svc-gpu',
    name: 'GPU Compute API',
    provider: 'Latticework',
    description:
      'On-demand H100 inference slices, billed per second of compute consumed.',
    price: 0.74,
    currency: 'USDC',
    category: 'AI / Compute',
    calls: '3.1k',
  },

  {
    id: 'svc-dataset',
    name: 'Dataset API',
    provider: 'OpenLedger Labs',
    description:
      'Licensed training datasets streamed on demand with per-row billing.',
    price: 0.11,
    currency: 'USDC',
    category: 'Data',
    calls: '6.8k',
  },

  {
    id: 'svc-image',
    name: 'Image Generation API',
    provider: 'PixelForge',
    description:
      'Diffusion-based image generation for agent-driven creative pipelines.',
    price: 0.09,
    currency: 'USDC',
    category: 'AI / Compute',
    calls: '2.3k',
  },

  {
    id: 'svc-translation',
    name: 'Translation API',
    provider: 'LinguaCore',
    description:
      'Low-latency multilingual translation for autonomous AI agents.',
    price: 0.03,
    currency: 'USDC',
    category: 'AI / Compute',
    calls: '12.6k',
  },

  {
    id: 'svc-identity',
    name: 'Identity Verification API',
    provider: 'VeriNode',
    description:
      'Machine-readable identity and document verification for agent workflows.',
    price: 0.12,
    currency: 'USDC',
    category: 'Security',
    calls: '5.7k',
  },

  {
    id: 'svc-fraud',
    name: 'Fraud Detection API',
    provider: 'SentinelAI',
    description:
      'Transaction anomaly analysis for autonomous payment and commerce agents.',
    price: 0.08,
    currency: 'USDC',
    category: 'Security',
    calls: '7.9k',
  },

  {
    id: 'svc-embedding',
    name: 'Embedding API',
    provider: 'VectorForge',
    description:
      'High-throughput text embeddings for semantic search and agent memory.',
    price: 0.04,
    currency: 'USDC',
    category: 'AI / Compute',
    calls: '23.4k',
  },
  {
  id: 'svc-enterprise-gpu',
  name: 'Enterprise GPU Batch API',
  provider: 'QuantumCompute',
  description:
    'Large-scale GPU inference workloads for autonomous AI agents and batch processing.',
  price: 75.00,
  currency: 'USDC',
  category: 'AI / Compute',
  calls: '1.2k',
},

{
  id: 'svc-premium-dataset',
  name: 'Premium Enterprise Dataset API',
  provider: 'DataVault AI',
  description:
    'High-value proprietary datasets for enterprise model training and research pipelines.',
  price: 60.00,
  currency: 'USDC',
  category: 'Data',
  calls: '890',
},
{
  id: 'svc-enterprise-gpu',
  name: 'Enterprise GPU Batch API',
  provider: 'QuantumCompute',
  description:
    'Large-scale GPU inference workloads for autonomous AI agents and batch processing.',
  price: 75.00,
  currency: 'USDC',
  category: 'AI / Compute',
  calls: '1.2k',
},

{
  id: 'svc-premium-dataset',
  name: 'Premium Enterprise Dataset API',
  provider: 'DataVault AI',
  description:
    'High-value proprietary datasets for enterprise model training and research pipelines.',
  price: 60.00,
  currency: 'USDC',
  category: 'Data',
  calls: '890',
},
]

export const transactions = [
  {
    id: 'TL-20481',
    wallet: 'ALGO...92A',
    walletFull: 'ALGO7F3K9X2M4P8Q1R6T5V0W9Y2Z4B7C1D3E92A',
    api: 'Market Data API',
    amount: 0.05,
    currency: 'USDC',
    risk: 12,
    decision: 'APPROVED',
    status: 'VERIFIED',
    timestamp: '2026-08-08T10:42:05Z',
    txId: '7XK9F2M4P8Q1R6T5V0W9Y2Z4B7C1D3E9A2A',
    responseHash: 'a82f91d7c4e3b6a19f0d582c74b1e9a03f6c88d1b52e47af91c02d7e4a6f91c',
    reason: 'Trusted wallet and amount within limit',
    evidence: ['Wallet trust score: 94/100', 'Amount within daily spend limit', 'Provider reputation: verified'],
  },
  {
    id: 'TL-20480',
    wallet: 'ALGO...41F',
    walletFull: 'ALGO2Q8W4E6R1T3Y5U7I9O0P2A4S6D8F0G241F',
    api: 'Premium Weather API',
    amount: 0.02,
    currency: 'USDC',
    risk: 8,
    decision: 'APPROVED',
    status: 'VERIFIED',
    timestamp: '2026-08-08T10:38:41Z',
    txId: '3M5N7B9V1C3X5Z7A9S1D3F5G7H9J1K3L541F',
    responseHash: 'c14d72e9b8a3f1d6c05e982b47a1f9c3d6e8b02a4f7c19d5e3b8a6f2c9d14d7',
    reason: 'Low-risk provider, well within spend limit',
    evidence: ['Wallet trust score: 88/100', 'Frequency within normal range'],
  },
  {
    id: 'TL-20479',
    wallet: 'ALGO...73K',
    walletFull: 'ALGO9K1L3M5N7P9R1T3V5X7Z9B1D3F5H7J973K',
    api: 'Frontier LLM API',
    amount: 0.18,
    currency: 'USDC',
    risk: 34,
    decision: 'APPROVED',
    status: 'VERIFIED',
    timestamp: '2026-08-08T10:31:12Z',
    txId: '8H2J4K6L8N0Q2S4U6W8Y0A2C4E6G8I0K278K',
    responseHash: 'e91a35c7d4b8f2a6c19e072b5d3a8f4c6e91b02d5a7c39f1e6b8a4d2c7f91a3',
    reason: 'Medium risk — approved, elevated token spend',
    evidence: ['Amount above average for wallet', 'Provider reputation: verified', 'No prior flags on wallet'],
  },
  {
    id: 'TL-20478',
    wallet: 'ALGO...0X9',
    walletFull: 'ALGO4R6T8Y0U2I4O6P8A0S2D4F6H8J0L2N40X9',
    api: 'GPU Compute API',
    amount: 250.0,
    currency: 'USDC',
    risk: 87,
    decision: 'BLOCKED',
    status: 'BLOCKED',
    timestamp: '2026-08-08T10:22:03Z',
    txId: null,
    responseHash: null,
    reason: 'Payment exceeds authorized spending limit',
    evidence: ['Amount: $250, daily limit: $100', 'Wallet trust score: 22/100', 'Unusual request frequency: 6x baseline'],
  },
  {
    id: 'TL-20477',
    wallet: 'ALGO...56P',
    walletFull: 'ALGO1D3F5H7J9L1N3P5R7T9V1X3Z5B7D9F156P',
    api: 'Dataset API',
    amount: 0.11,
    currency: 'USDC',
    risk: 19,
    decision: 'APPROVED',
    status: 'VERIFIED',
    timestamp: '2026-08-08T09:58:27Z',
    txId: '1A3C5E7G9I1K3M5O7Q9S1U3W5Y7A9C158G56P',
    responseHash: 'f37b91a4d6c8e2f0b5a3d7c9e1f4a6b8d0c2e4f6a8b0d2c4e6f8a0b2d4c6e19',
    reason: 'Trusted provider and wallet',
    evidence: ['Wallet trust score: 91/100', 'Amount within limit'],
  },
  {
    id: 'TL-20476',
    wallet: 'ALGO...18M',
    walletFull: 'ALGO6T8V0X2Z4B6D8F0H2J4L6N8P0R2T4V618M',
    api: 'Image Generation API',
    amount: 0.09,
    currency: 'USDC',
    risk: 58,
    decision: 'APPROVED',
    status: 'UNVERIFIED',
    timestamp: '2026-08-08T09:44:56Z',
    txId: '5G7I9K1M3O5Q7S9U1W3Y5A7C9E158K18M18M',
    responseHash: 'b04d82f6a1c3e5b7d9f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e57',
    reason: 'Approved under review — new provider, moderate risk',
    evidence: ['Provider onboarded < 30 days ago', 'Wallet trust score: 61/100'],
  },
  {
    id: 'TL-20475',
    wallet: 'ALGO...29D',
    walletFull: 'ALGO8V0X2Z4B6D8F0H2J4L6N8P0R2T4V6X829D',
    api: 'Market Data API',
    amount: 0.05,
    currency: 'USDC',
    risk: 11,
    decision: 'APPROVED',
    status: 'VERIFIED',
    timestamp: '2026-08-08T09:30:02Z',
    txId: '2B4D6F8H0J2L4N6P8R0T2V4X6Z8B052T29D',
    responseHash: 'd58e93b7c1a4f6d8b0a2c4e6f8a0b2d4c6e8f0a2c4e6b8d0f2a4c6e8b0d391a',
    reason: 'Trusted wallet, low-risk provider',
    evidence: ['Wallet trust score: 96/100'],
  },
]

export function getTransaction(id) {
  return transactions.find((t) => t.id === id)
}

export const decisionRules = [
  { label: 'Unknown wallet', points: 20 },
  { label: 'Amount exceeds spending limit', points: 40 },
  { label: 'Untrusted API provider', points: 20 },
  { label: 'Unusual request frequency', points: 15 },
  { label: 'Suspicious request pattern', points: 25 },
]

export const auditSteps = (tx) => {
  const t = new Date(tx.timestamp)
  const at = (offsetSec) => new Date(t.getTime() + offsetSec * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  const steps = [
    { title: 'API request received', time: at(0), detail: `${tx.api} requested by wallet ${tx.wallet}`, tone: 'neutral' },
    { title: 'AI decision engine evaluated', time: at(1), detail: `Risk score ${tx.risk}/100 — ${tx.decision}`, tone: tx.decision === 'APPROVED' ? 'success' : 'danger' },
  ]

  if (tx.decision === 'BLOCKED') {
    steps.push({ title: 'Payment blocked', time: at(2), detail: tx.reason, tone: 'danger' })
    return steps
  }

  steps.push(
    { title: 'x402 payment initiated', time: at(2), detail: `${tx.amount} ${tx.currency} authorized`, tone: 'neutral' },
    { title: 'Algorand transaction confirmed', time: at(3), detail: `TX ${tx.txId?.slice(0, 10)}...`, tone: 'success' },
    { title: 'API response received', time: at(4), detail: `${tx.api} returned a payload`, tone: 'neutral' },
    { title: 'SHA-256 fingerprint generated', time: at(4), detail: `${tx.responseHash?.slice(0, 16)}...`, tone: 'neutral' },
    { title: 'Audit record anchored on Algorand', time: at(5), detail: 'Audit proof written to chain', tone: 'success' },
  )
  return steps
}

export const stats = {
  totalPayments: 1284,
  paymentVolume: 482.9,
  verifiedRate: 97.8,
  blocked: 31,
  approvalRate: 92.4,
  verificationRate: 97.8,
}

export const volumeSeries = [
  { day: 'Mon', volume: 52.1, blocked: 3 },
  { day: 'Tue', volume: 61.4, blocked: 5 },
  { day: 'Wed', volume: 58.9, blocked: 2 },
  { day: 'Thu', volume: 74.2, blocked: 6 },
  { day: 'Fri', volume: 69.8, blocked: 4 },
  { day: 'Sat', volume: 41.3, blocked: 1 },
  { day: 'Sun', volume: 48.5, blocked: 3 },
]

export const riskDistribution = [
  { name: 'Low', value: 782, color: '#22c55e' },
  { name: 'Medium', value: 214, color: '#f5a524' },
  { name: 'High', value: 66, color: '#f0465b' },
]
