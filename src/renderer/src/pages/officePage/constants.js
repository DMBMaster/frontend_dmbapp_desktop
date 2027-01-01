export const MAIL_STATUS = {
  Baru: 'info',
  Didisposisi: 'warning',
  Diproses: 'primary',
  Selesai: 'success'
}
export const URGENCY = { Biasa: 'default', Penting: 'warning', Segera: 'error', Rahasia: 'error' }
export const DISPOSITION_STATUS = {
  'Belum Diproses': 'default',
  'Sedang Diproses': 'warning',
  Selesai: 'success',
  Ditolak: 'error'
}
export const INSTRUCTIONS = [
  'Tindak Lanjuti Segera',
  'Pelajari & Berikan Tanggapan',
  'Untuk Diketahui & Arsipkan',
  'Siapkan Surat Balasan / Jawaban',
  'Hadiri / Koordinasikan Pertemuan',
  'Verifikasi & Rekonsiliasi Data',
  'Lakukan Investigasi / Pengecekan Lapangan'
]
export const TYPE_LABEL = { incoming: 'Surat Masuk', outgoing: 'Surat Keluar', document: 'E-Arsip' }

export const deadline = (due, status) => {
  if (status === 'Selesai') return ['success', 'Selesai']
  if (!due) return null
  const target = new Date(due)
  target.setHours(0, 0, 0, 0)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const days = Math.round((target - now) / 86400000)
  if (days < 0) return ['error', `Terlambat ${-days} hari`]
  if (days === 0) return ['warning', 'Hari ini']
  return ['default', `${days} hari lagi`]
}
