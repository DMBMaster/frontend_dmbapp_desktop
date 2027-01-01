import { useState } from 'react'
import { useAxiosInstanceB } from '@renderer/api/axiosInstanceB'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { userRole } from '@renderer/utils/config'
import { useNotify } from '@renderer/utils/useNotify'
import { dateKey } from '@renderer/utils/calendar'

export const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00`)
  d.setDate(d.getDate() + days)
  return dateKey(d)
}

// Hanya Finance, Owner, GM/Manager, dan Admin (mengikuti web)
export const canAccessFinance = () => {
  const roles = userRole?.data
  if (!Array.isArray(roles) || !roles.length) return true
  return roles.some((item) => {
    const id = Number(item.role_id || item.role?.id)
    const name = String(item.role_name || item.role?.name || '').toLowerCase()
    return [33, 26, 31, 6].includes(id) || /finance|owner|manager|admin|gm/.test(name)
  })
}

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback
  } catch {
    return fallback
  }
}

const DEFAULT_LIMIT = { useLimit: true, dailyLimit: 2000000 }

// Jadwal kas keluar disimpan di perangkat ini (sama seperti web yang menyimpannya di browser);
// tanggal dan status bayar juga dikirim ke modul Pengeluaran
export const useFinance = () => {
  const api = useAxiosInstanceB()
  const notify = useNotify()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState('all')
  const [, setRevision] = useState(0)

  const schedules = read(`dmb_finance_schedules_${outlet}`, {})
  const limit = read(`dmb_finance_limit_${outlet}`, DEFAULT_LIMIT)

  const { data, loading, reload } = useReport(
    async () => {
      const res = await api.get('/expenses', {
        params: { p: 1, ps: 150, ...(outlet !== 'all' && { outlet_id: outlet }) }
      })
      return res.data?.data || res.data?.results || (Array.isArray(res.data) ? res.data : [])
    },
    [outlet],
    { errorText: 'Gagal memuat data pengeluaran' }
  )

  const outletName = (id) => outlets.find((o) => o.id === id)?.name || 'Outlet'

  const expenses = (data || []).map((exp) => ({
    guid: exp.guid,
    outletName: outletName(exp.outlet_id),
    title: exp.description || exp.category_name || 'Pengeluaran',
    category: exp.category_name || 'Operasional',
    nominal: Number(exp.nominal || 0),
    date: String(exp.date || '').slice(0, 10),
    applicant: exp.user_full_name || 'Petugas Outlet',
    serverStatus: exp.status,
    schedule: schedules[exp.guid] || null
  }))

  const save = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value))
    setRevision((n) => n + 1)
  }
  const saveSchedules = (changes) => {
    const next = { ...read(`dmb_finance_schedules_${outlet}`, {}), ...changes }
    Object.keys(next).forEach((guid) => next[guid] === null && delete next[guid])
    save(`dmb_finance_schedules_${outlet}`, next)
  }

  const scheduled = (guid, date, priority = '2') => ({
    [guid]: {
      scheduled_date: date,
      priority: String(priority),
      status: 'scheduled',
      notes: `Dijadwalkan untuk ${date}`
    }
  })

  const deferred = (item, date, note) => {
    const current = item.schedule || {}
    return {
      [item.guid]: {
        priority: '2',
        ...current,
        scheduled_date: date,
        status: 'deferred',
        notes: [current.notes, note].filter(Boolean).join(' | ')
      }
    }
  }

  // Perubahan lokal hanya disimpan bila server menerima
  const patch = async (item, body, changes, message) => {
    try {
      await api.patch(`/expenses/${item.guid}`, body)
      saveSchedules(changes)
      notify.success(message)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal memperbarui pengeluaran')
    }
  }

  const shiftToTomorrow = (item) => {
    const date = addDays(item.schedule?.scheduled_date || item.date, 1)
    return patch(
      item,
      { date },
      deferred(item, date, `Digeser ke ${date} oleh Finance`),
      `Tagihan digeser ke ${date}`
    )
  }

  const isPaid = (item) =>
    item.schedule?.status ? item.schedule.status === 'paid' : item.serverStatus === 4

  const togglePaid = (item) => {
    const paid = !isPaid(item)
    return patch(
      item,
      { status: paid ? 4 : 2 },
      {
        [item.guid]: {
          scheduled_date: item.date,
          priority: '2',
          ...item.schedule,
          status: paid ? 'paid' : 'scheduled'
        }
      },
      paid ? 'Tagihan ditandai telah dibayar' : 'Status pembayaran dibatalkan'
    )
  }

  return {
    outlets,
    outlet,
    setOutlet,
    expenses,
    loading,
    reload,
    limit,
    setLimit: (value) => save(`dmb_finance_limit_${outlet}`, value),
    saveSchedules,
    scheduled,
    deferred,
    shiftToTomorrow,
    togglePaid,
    isPaid
  }
}
