import * as XLSX from 'xlsx'
import { downloadBlob } from '@renderer/utils/useNotify'
import { outletId } from '@renderer/utils/format'

// Tanggal lokal (bukan UTC) supaya tidak mundur sehari pada pagi hari WIB
export const isoDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`

export const monthStart = () => {
  const now = new Date()
  return isoDate(new Date(now.getFullYear(), now.getMonth(), 1))
}

export const daysAgo = (days) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return isoDate(date)
}

export const defaultRange = () => ({ start: monthStart(), end: isoDate() })

export const activeOutlets = () => [outletId()].filter(Boolean)

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`

// BOM agar Excel membaca UTF-8 dengan benar
export const exportCsv = (filename, header, rows) => {
  const text = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
  downloadBlob(`\uFEFF${text}`, filename)
}

export const exportExcel = (filename, sheet, rows) => {
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), sheet)
  XLSX.writeFile(book, filename)
}
