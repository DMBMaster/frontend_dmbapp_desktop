import { useEffect, useRef, useState } from 'react'
import InsightReportService from '@renderer/services/insightReportService'
import { normalizeOutlets } from '@renderer/pages/homePage/utils/dashboard'
import { listOutlets } from '@renderer/utils/config'
import { useNotify } from '@renderer/utils/useNotify'

export const useOutlets = () => {
  const service = InsightReportService()
  const [outlets, setOutlets] = useState(() => normalizeOutlets(listOutlets))

  useEffect(() => {
    service
      .getOutlets()
      .then((res) => {
        const list = normalizeOutlets(res)
        if (list.length) setOutlets(list)
      })
      .catch(() => {})
  }, [])

  return outlets
}

// Muat ulang setiap kali deps berubah; respons lama yang datang terlambat diabaikan
export const useReport = (loader, deps, { enabled = true, initial = null, errorText = 'Gagal memuat laporan' } = {}) => {
  const notify = useNotify()
  const [version, setVersion] = useState(0)
  const [state, setState] = useState({ key: null, data: initial })
  const key = JSON.stringify([...deps, version])
  const latest = useRef(key)

  useEffect(() => {
    latest.current = key
    if (!enabled) return
    loader()
      .then((data) => {
        if (latest.current === key) setState({ key, data })
      })
      .catch((error) => {
        if (latest.current !== key) return
        setState({ key, data: initial })
        notify.error(error, errorText)
      })
  }, [key, enabled])

  return {
    data: enabled ? state.data : initial,
    loading: enabled && state.key !== key,
    reload: () => setVersion((v) => v + 1)
  }
}

// Paginasi sisi klien untuk data yang sudah dimuat semua
export const usePaged = (rows, initialSize = 25) => {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialSize)
  const last = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, last)

  return {
    rows: rows.slice((current - 1) * pageSize, current * pageSize),
    offset: (current - 1) * pageSize,
    pagination: {
      page: current,
      pageSize,
      total: rows.length,
      onPage: setPage,
      onPageSize: setPageSize
    }
  }
}
