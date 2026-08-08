export function formatCurrency(amount, currency = 'USDC') {
  return `${Number(amount).toFixed(2)} ${currency}`
}

export function formatShortHash(value, visible = 10) {
  if (!value) return 'Not settled'
  if (value.length <= visible * 2) return value
  return `${value.slice(0, visible)}...${value.slice(-visible)}`
}

export function formatDateTime(value) {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTime(value) {
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
