import { useMemo } from 'react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import { errorMessage } from '@renderer/utils/format'

// Notifikasi singkat: sukses, peringatan, gagal (memakai pesan dari server bila ada)
export const useNotify = () => {
  const notifier = useNotifier()
  return useMemo(() => {
    const show = (severity, message, description) =>
      notifier.show({ severity, message, description })
    return {
      success: (text) => show('success', 'Sukses', text),
      warning: (text) => show('warning', 'Perhatian', text),
      error: (error, fallback) => show('error', 'Gagal', errorMessage(error, fallback))
    }
  }, [notifier])
}

export const downloadBlob = (data, filename) => {
  const url = URL.createObjectURL(new Blob([data]))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
