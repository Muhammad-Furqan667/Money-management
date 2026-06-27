const CURRENCY_SYMBOLS = {
  PKR: 'Rs',
  USD: '$',
  // EUR: '€',
  // GBP: '£',
  // AED: 'AED',
  // SAR: 'SAR',
  // INR: '₹',
}

export function formatCurrency(amount, currency = 'PKR') {
  const symbol = CURRENCY_SYMBOLS[currency] || currency
  const num = Number(amount || 0)
  const formatted = num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  return `${symbol} ${formatted}`
}

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function monthLabel(date) {
  return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function firstOfMonth(date = new Date()) {
  // Use local date parts to avoid UTC timezone shifting the month
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}-01`
}

export function shiftMonth(date, delta) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + delta)
  return firstOfMonth(d)
}
