import { dateKey } from '@renderer/utils/calendar'

export const ASSET_STATUS = { 0: 'Baru', 1: 'Second', 2: 'Pemindahan' }
export const CONDITIONS = ['Baik', 'Rusak', 'Perbaikan']
export const INTERVALS = [
  [1, 'Setiap 1 Bulan (Bulanan)'],
  [2, 'Setiap 2 Bulan'],
  [3, 'Setiap 3 Bulan (Triwulan)'],
  [6, 'Setiap 6 Bulan (Semester)'],
  [12, 'Setiap 12 Bulan (Tahunan)']
]

export const addMonths = (date, months) => {
  if (!date || !(Number(months) > 0)) return ''
  const d = new Date(`${date}T00:00:00`)
  d.setMonth(d.getMonth() + Number(months))
  return dateKey(d)
}

export const photoUrl = (raw, baseUrl) => {
  if (!raw || raw === 'null' || raw === 'undefined') return ''
  if (/^https?:\/\//.test(raw)) return raw
  return `${baseUrl || ''}${raw.startsWith('/') ? '' : '/'}${raw}`
}
