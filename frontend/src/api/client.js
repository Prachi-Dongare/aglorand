import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:4021";

const BLOCKCHAIN_API_URL =
  import.meta.env.VITE_BLOCKCHAIN_API_URL ||
  "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// --------------------------------------------------
// DEMO PAYMENT
// --------------------------------------------------

export async function executeDemoPayment(serviceId) {
  const response = await api.post(
    `/api/demo-payment?serviceId=${encodeURIComponent(serviceId)}`
  );

  return response.data;
}

// --------------------------------------------------
// TEST AI
// --------------------------------------------------
// Keep this function because other parts of the
// application may still use it.
// We are NOT deleting the existing endpoint.

export async function testRiskAnalysis() {
  const response = await api.post("/api/test-ai");
  return response.data;
}

// --------------------------------------------------
// REAL TRANSACTIONS
// --------------------------------------------------

export async function getTransactions() {
  const response = await api.get("/api/transactions");

  return response.data;
}

// --------------------------------------------------
// AUDIT
// --------------------------------------------------

export async function getAudit(requestId) {
  const response = await api.get(
    `/api/audit/${requestId}`
  );

  return response.data;
}

// --------------------------------------------------
// BLOCKCHAIN VERIFICATION
// --------------------------------------------------

export async function verifyBlockchainAudit(auditTxId) {
  const response = await axios.get(
    `${BLOCKCHAIN_API_URL}/verify/${auditTxId}`
  );

  return response.data;
}

export default api;