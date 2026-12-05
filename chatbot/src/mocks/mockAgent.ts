const responses = [
  'I reviewed your request and confirmed the secure payment channel. The next step is to validate provider credentials and finalize the authorization.',
  'The agent has identified a trusted partner and is preparing a secure settlement path. Please confirm your next transaction details.',
  'Your request looks clear. I can route it through the secure gateway and monitor the transaction state until completion.',
  'I have detected a compliant provider and am aligning the request with ledger security policies for the final step.',
];

export async function mockAgentResponse(_prompt: string) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const index = Math.floor(Math.random() * responses.length);
  return responses[index];
}
