const pendingRequests = new Map<string, string>();

export function registerPendingRequest(
  serviceId: string,
  requestId: string,
): void {
  pendingRequests.set(serviceId, requestId);
}

export function getPendingRequest(
  serviceId: string,
): string | undefined {
  return pendingRequests.get(serviceId);
}

export function removePendingRequest(
  serviceId: string,
): void {
  pendingRequests.delete(serviceId);
}