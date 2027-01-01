import { dateKey } from './calendar'
export const rupiah = (value) => `Rp ${Number(value || 0).toLocaleString('id-ID')}`

export const angka = (value) => Number(value || 0).toLocaleString('id-ID')

export const tanggal = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  return isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// Tanggal lokal; toISOString memakai UTC sehingga sebelum jam 07.00 WIB masih tanggal kemarin
export const today = (offsetDays = 0) => dateKey(new Date(Date.now() + offsetDays * 86400000))

export const outletId = () => localStorage.getItem('outletGuid') || ''

export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback || error?.message
