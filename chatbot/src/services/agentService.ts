/**
 * Agent Service
 * Communicates with the AI Agent Backend
 */

const API_BASE_URL = 'http://localhost:4022';

export interface ChatMessage {
  session_id: string;
  message: string;
}

export interface AuditInfo {
  audit_id: string;
  transaction_id: string;
  response_hash: string;
  decision: string;
  risk_score: number;
  verified: boolean;
}

export interface PaymentInfo {
  amount?: number;
  currency?: string;
  reason?: string;
  payment_url?: string;
  expires_at?: string;
}

export interface ChatResponse {
  request_id: string;
  status: string;
  activity_state: string;
  intent: string;
  provider: string;
  parameters: Record<string, any>;
  session_id: string;
  message?: string;
  data?: Record<string, any>;
  audit?: AuditInfo;
  payment_required?: PaymentInfo;
  error?: string;
}

// Map backend activity states to display labels
export const ACTIVITY_STATE_LABELS: Record<string, string> = {
  'thinking': 'Understanding request...',
  'provider_selected': 'Finding provider...',
  'risk_check': 'Running risk analysis...',
  'payment_required': 'Payment required...',
  'payment_authorizing': 'Processing payment...',
  'paid': 'Payment completed...',
  'retrieving': 'Retrieving data...',
  'audited': 'Auditing transaction...',
  'final': 'Request completed',
  'error': 'Error occurred',
};

/**
 * Send a chat message to the agent backend
 */
export async function sendMessage(
  sessionId: string,
  message: string
): Promise<ChatResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/agent/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session_id: sessionId,
        message: message,
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data: ChatResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error communicating with agent backend:', error);
    throw error;
  }
}

/**
 * Check backend health status
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/agent/health`);
    return response.ok;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
}

/**
 * Get session details
 */
export async function getSession(sessionId: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/agent/sessions/${sessionId}`);
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching session:', error);
    throw error;
  }
}

/**
 * Retry a payment-pending request after payment completion
 */
export async function retryPayment(
  sessionId: string,
  paymentProof?: string
): Promise<ChatResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/agent/sessions/${sessionId}/retry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        payment_proof: paymentProof,
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error retrying payment:', error);
    throw error;
  }
}

/**
 * Format response data into user-friendly text
 */
export function formatResponseData(data: Record<string, any>): string {
  if (!data || Object.keys(data).length === 0) {
    return 'No data returned';
  }

  return Object.entries(data)
    .map(([key, value]) => {
      if (typeof value === 'object') {
        return `${key}: ${JSON.stringify(value)}`;
      }
      return `${key}: ${value}`;
    })
    .join('\n');
}

/**
 * Format audit information
 */
export function formatAuditInfo(audit: AuditInfo | undefined): string {
  if (!audit) return '';

  return `
📋 **Audit Information**:
  • Audit ID: ${audit.audit_id}
  • Transaction ID: ${audit.transaction_id}
  • Decision: ${audit.decision}
  • Risk Score: ${(audit.risk_score * 100).toFixed(1)}%
  • Verified: ${audit.verified ? '✓ Yes' : '✗ No'}
  `;
}

