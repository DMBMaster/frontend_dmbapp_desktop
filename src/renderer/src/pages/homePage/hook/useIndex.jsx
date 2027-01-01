import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import dayjs from 'dayjs'
import DashboardService from '@renderer/services/dashboardService'
import DashboardWidgetService from '@renderer/services/dashboardWidgetService'
import { listOutlets } from '@renderer/utils/config'
import {
  areaOptions,
  donutOptions,
  isHotelCategory,
  MONTH_NAMES,
  MONTH_SHORT,
  normalizeOutlets
} from '../utils/dashboard'

const CURRENT_YEAR = String(new Date().getFullYear())
const YEAR_OPTIONS = [0, 1, 2, 3].map((i) => String(Number(CURRENT_YEAR) - i))

export const UseIndex = () => {
  const theme = useTheme()
  const service = DashboardService()
  const widgetService = DashboardWidgetService()
  const ownOutlet = localStorage.getItem('outletGuid') || ''

  const [outlets, setOutlets] = useState(() => normalizeOutlets(listOutlets))
  const [outlet, setOutlet] = useState(ownOutlet || 'all')
  const [year, setYear] = useState(CURRENT_YEAR)
  const [month, setMonth] = useState(dayjs().format('MM'))
  const [compareYear, setCompareYear] = useState('')
  const [compareMonth, setCompareMonth] = useState('')
  const [compareMonthYear, setCompareMonthYear] = useState('')

  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState({})
  const [activities, setActivities] = useState([])
  const [bookings, setBookings] = useState([])
  const [channels, setChannels] = useState([])
  const [yearly, setYearly] = useState({ categories: [], series: [], loading: true })
  const [daily, setDaily] = useState({ categories: [], series: [], loading: true })

  // Penjualan semua property dikirim sebagai merchant_id kosong
  const merchantId = outlet === 'all' ? '' : outlet

  useEffect(() => {
    const load = async () => {
      const safe = async (task, setter) => {
        try {
          setter(await task())
        } catch (error) {
          console.error('Gagal memuat dashboard:', error)
        }
      }
      await Promise.all([
        safe(
          async () => normalizeOutlets(await widgetService.getOutlets()),
          (list) => list.length && setOutlets(list)
        ),
        safe(
          async () =>
            (
              await service.getDashboardSummary({
                outlet_id: ownOutlet,
                start_date: dayjs().startOf('month').format('YYYY-MM-DD')
              })
            ).data || {},
          setSummary
        ),
        safe(
          async () =>
            (await service.getRecentActivities({ p: 1, ps: 6, outlet_id: ownOutlet })).data || [],
          setActivities
        ),
        safe(
          async () =>
            (
              await service.getBookingList({
                p: 1,
                ps: 5,
                outlet_id: ownOutlet,
                ob: 'transaction.created_at',
                d: 'DESC',
                date_of: 'booking'
              })
            ).data || [],
          setBookings
        )
      ])
      setLoading(false)
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const res = await service.getBookingChannel({
          outlet_id: outlet,
          start_date: `${year}-01-01`,
          end_date: `${year}-12-31`
        })
        if (active) setChannels(Array.isArray(res.data) ? res.data : [])
      } catch {
        if (active) setChannels([])
      }
    }
    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlet, year])

  useEffect(() => {
    let active = true
    const load = async () => {
      setYearly((p) => ({ ...p, loading: true }))
      try {
        let categories = MONTH_SHORT
        let series
        if (compareYear) {
          const { data } = await service.getYearCompare({
            year,
            compare_year: compareYear,
            merchant_id: merchantId
          })
          series = [
            { name: `${data.current_year}`, data: data.current.monthly_revenue },
            { name: `${data.compare_year}`, data: data.previous.monthly_revenue }
          ]
        } else {
          const res = await service.getYearlySales({
            type: 'non-ppob',
            year,
            merchant_id: merchantId
          })
          const list = res.data || []
          categories = list.map((i) => MONTH_SHORT[Number(i.month) - 1] || i.month)
          series = [{ name: year, data: list.map((i) => Number(i.total_sales)) }]
        }
        if (active) setYearly({ categories, series, loading: false })
      } catch (error) {
        console.error('Gagal memuat penjualan bulanan:', error)
        if (active) setYearly({ categories: [], series: [], loading: false })
      }
    }
    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlet, year, compareYear])

  useEffect(() => {
    let active = true
    const monthData = async (y, m) => {
      const res = await service.getMonthlySales({
        type: 'non-ppob',
        year: y,
        month: m,
        merchant_id: merchantId
      })
      const sales = {}
      for (const item of res.data || []) {
        const raw = String(item.day)
        sales[Number(raw.includes('-') ? raw.split('-')[2] : raw)] = Number(item.total_sales)
      }
      const days = dayjs(`${y}-${m}-01`).daysInMonth()
      return {
        name: `${MONTH_NAMES[Number(m) - 1]} ${y}`,
        data: Array.from({ length: days }, (_, i) => sales[i + 1] || 0)
      }
    }
    const load = async () => {
      setDaily((p) => ({ ...p, loading: true }))
      try {
        const series = await Promise.all([
          monthData(year, month),
          ...(compareMonth ? [monthData(compareMonthYear || year, compareMonth)] : [])
        ])
        const days = Math.max(...series.map((s) => s.data.length))
        if (active) {
          setDaily({
            categories: Array.from({ length: days }, (_, i) => String(i + 1).padStart(2, '0')),
            series: series.map((s) => ({
              ...s,
              data: [...s.data, ...Array(days - s.data.length).fill(0)]
            })),
            loading: false
          })
        }
      } catch (error) {
        console.error('Gagal memuat penjualan harian:', error)
        if (active) setDaily({ categories: [], series: [], loading: false })
      }
    }
    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlet, year, month, compareMonth, compareMonthYear])

  const yearlyOptions = useMemo(
    () => areaOptions(theme, { color: ['#3b82f6', '#f59e0b'], categories: yearly.categories }),
    [theme, yearly.categories]
  )
  const dailyOptions = useMemo(
    () =>
      areaOptions(theme, {
        color: ['#10b981', '#f59e0b'],
        categories: daily.categories,
        xTitle: 'Tanggal'
      }),
    [theme, daily.categories]
  )
  const channelSeries = useMemo(() => channels.map((c) => Number(c.total)), [channels])
  const channelOptions = useMemo(() => {
    const format = (v) => Number(v).toLocaleString('id-ID')
    return donutOptions(theme, {
      labels: channels.map((c) => c.extranet),
      formatValue: format,
      totalText: (w) => format(w.globals.seriesTotals.reduce((a, b) => a + b, 0))
    })
  }, [theme, channels])

  const categoryId = localStorage.getItem('outletCategoryId')
  const isHotel = isHotelCategory(categoryId) || outlets.some((o) => isHotelCategory(o.categoryId))
  const current = outlets.find((o) => o.id === ownOutlet)
  const isFarm = /farm|peternakan/i.test(
    current?.categoryName || localStorage.getItem('outletCategoryName') || ''
  )

  return {
    outlets,
    outlet,
    setOutlet,
    year,
    setYear: (value) => {
      setCompareYear('')
      setYear(value)
    },
    yearOptions: YEAR_OPTIONS,
    month,
    setMonth,
    compareYear,
    setCompareYear,
    compareMonth,
    setCompareMonth: (value) => {
      setCompareMonth(value)
      if (value && !compareMonthYear) setCompareMonthYear(year)
      if (!value) setCompareMonthYear('')
    },
    compareMonthYear,
    setCompareMonthYear,
    loading,
    summary,
    activities,
    bookings,
    yearly,
    yearlyOptions,
    daily,
    dailyOptions,
    channelSeries,
    channelOptions,
    isHotel,
    isFarm
  }
}
