export const flockId = (f) => f?.flock_id ?? f?.id
export const productId = (p) => p.id ?? p.product_id
export const productName = (p) => p.value || p.name_product || p.product_name || p.name || ''
export const population = (f) => f?.current_population ?? f?.initial_population ?? 0
export const isActive = (f) => f.status === 'active'
export const round2 = (value) => Math.round(value * 100) / 100

export const ageInDays = (start, date) => {
  if (!start || !date) return ''
  const days = Math.round((new Date(date) - new Date(String(start).slice(0, 10))) / 86400000)
  return String(Math.max(0, days))
}

export const EMPTY_FEED = { product_id: '', sacks_count: '', weight_kg: '50' }

export const toFeeds = (rows) =>
  rows
    .filter((f) => f.product_id && f.sacks_count !== '')
    .map((f) => ({
      product_id: f.product_id,
      sacks_count: Number(f.sacks_count),
      weight_kg: Number(f.weight_kg) || 50
    }))
