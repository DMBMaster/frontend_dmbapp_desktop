import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import { Avatar, Box, Chip, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { IconCash, IconCircleCheck, IconClockHour4, IconReceipt } from '@tabler/icons-react'
import { DashboardCard } from './DashboardCard'
import ChartBox from './ChartBox'
import PctBadge from './PctBadge'
import DataTable from '@renderer/components/shared/DataTable'
import DashboardWidgetService from '@renderer/services/dashboardWidgetService'
import { outletId, rupiah } from '@renderer/utils/format'
import { areaOptions, donutOptions, MONTH_KEYS, MONTH_NAMES } from '../utils/dashboard'

const THIS_YEAR = new Date().getFullYear()
const STATUS = {
  1: { label: 'Menunggu', color: 'warning' },
  2: { label: 'Disetujui', color: 'success' },
  3: { label: 'Ditolak', color: 'error' }
}
const compact = (value) =>
  new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(
    Number(value || 0)
  )

const columns = [
  { label: '#', render: (_r, i) => i + 1 },
  { label: 'Kategori', render: (r) => <b>{r.name}</b> },
  { label: 'Total', render: (r) => rupiah(r.total) },
  { label: 'Jumlah Transaksi', render: (r) => `${r.count} transaksi` },
  { label: 'Rata-rata', render: (r) => rupiah(r.count > 0 ? Math.round(r.total / r.count) : 0) }
]

export const ExpenseDashboard = () => {
  const theme = useTheme()
  const service = DashboardWidgetService()
  const [month, setMonth] = useState(dayjs().format('MM'))
  const [year, setYear] = useState(String(THIS_YEAR))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!outletId()) return
      setLoading(true)
      try {
        const first = dayjs(`${year}-${month}-01`)
        const result = await service.getExpenseDashboard({
          outlet_id: outletId(),
          start_date: first.format('YYYY-MM-DD'),
          end_date: first.endOf('month').format('YYYY-MM-DD')
        })
        if (active) setData(result)
      } catch (error) {
        console.error('Gagal memuat dashboard pengeluaran:', error)
        if (active) setData(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year])

  const categories = data?.by_category || []
  const daily = data?.daily_data || []
  const recent = data?.recent || []
  const summary = data?.summary || {}
  const period = `${MONTH_NAMES[Number(month) - 1]} ${year}`

  const cards = [
    {
      icon: <IconCash size={22} />,
      label: 'Total Pengeluaran',
      value: rupiah(summary.total_expense),
      pct: summary.total_expense_change,
      color: 'warning'
    },
    {
      icon: <IconReceipt size={22} />,
      label: 'Total Transaksi',
      value: summary.total_count ?? 0,
      pct: summary.total_count_change,
      color: 'primary'
    },
    {
      icon: <IconClockHour4 size={22} />,
      label: 'Menunggu Persetujuan',
      value: summary.pending_count ?? 0,
      color: 'warning'
    },
    {
      icon: <IconCircleCheck size={22} />,
      label: 'Disetujui',
      value: summary.approved_count ?? 0,
      color: 'success'
    }
  ]

  return (
    <Box>
      <Stack direction="row" spacing={2} mb={2} alignItems="center">
        <Typography variant="h5" fontWeight={700} flex={1}>
          Pengeluaran
        </Typography>
        <TextField select size="small" value={month} onChange={(e) => setMonth(e.target.value)}>
          {MONTH_KEYS.map((m, i) => (
            <MenuItem key={m} value={m}>
              {MONTH_NAMES[i]}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" value={year} onChange={(e) => setYear(e.target.value)}>
          {[0, 1, 2, 3].map((i) => (
            <MenuItem key={i} value={String(THIS_YEAR - i)}>
              {THIS_YEAR - i}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Grid container spacing={3}>
        {cards.map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <DashboardCard>
              <Stack direction="row" justifyContent="space-between">
                <Box>
                  <Typography variant="h6" fontWeight={700}>
                    {c.label}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {period}
                  </Typography>
                </Box>
                <Box color={`${c.color}.main`}>{c.icon}</Box>
              </Stack>
              <Stack direction="row" gap={1} alignItems="center" mt={2} flexWrap="wrap">
                <Typography variant="h4" fontWeight={700}>
                  {loading ? '—' : c.value}
                </Typography>
                {c.pct !== undefined && c.pct !== null && <PctBadge pct={c.pct} inverse />}
              </Stack>
              <Typography variant="caption" color="text.secondary">
                vs periode sebelumnya
              </Typography>
            </DashboardCard>
          </Grid>
        ))}

        <Grid size={{ xs: 12, lg: 8 }}>
          <DashboardCard title="Pengeluaran Harian">
            <ChartBox
              type="area"
              height={280}
              loading={loading}
              empty={!daily.length}
              series={[{ name: 'Total Pengeluaran', data: daily.map((d) => Number(d.total)) }]}
              options={{
                ...areaOptions(theme, {
                  color: ['#f59e0b'],
                  categories: daily.map((d) => dayjs(d.date).format('DD MMM'))
                }),
                dataLabels: { enabled: false }
              }}
            />
          </DashboardCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <DashboardCard title="Per Kategori">
            <ChartBox
              type="donut"
              height={320}
              loading={loading}
              empty={!categories.length}
              series={categories.map((c) => Number(c.total))}
              options={donutOptions(theme, {
                labels: categories.map((c) => c.name),
                formatValue: compact,
                totalText: (w) => compact(w.globals.seriesTotals.reduce((a, b) => a + b, 0))
              })}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <DashboardCard title="Rincian per Kategori">
            <DataTable
              columns={columns}
              rows={categories}
              loading={loading}
              empty="Tidak ada data"
              rowKey={(r) => r.name}
            />
          </DashboardCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <DashboardCard title="Pengeluaran Terbaru">
            {recent.length === 0 ? (
              <Typography color="text.secondary" textAlign="center" py={3}>
                {loading ? 'Memuat...' : 'Tidak ada data'}
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {recent.map((item) => {
                  const status = STATUS[item.status] ?? STATUS[1]
                  return (
                    <Box
                      key={item.guid}
                      display="flex"
                      alignItems="center"
                      gap={2}
                      p={1.5}
                      border={1}
                      borderColor="divider"
                      borderRadius={2}
                    >
                      <Avatar sx={{ width: 36, height: 36, bgcolor: 'warning.main' }}>
                        <IconReceipt size={18} />
                      </Avatar>
                      <Box flex={1} minWidth={0}>
                        <Typography variant="subtitle2" fontWeight={600} noWrap>
                          {item.category_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap component="div">
                          {item.description || '—'} · {item.user_full_name || '—'}
                        </Typography>
                      </Box>
                      <Box textAlign="right">
                        <Typography variant="subtitle2" fontWeight={700} color="warning.main">
                          {rupiah(item.nominal)}
                        </Typography>
                        <Chip size="small" label={status.label} color={status.color} />
                      </Box>
                    </Box>
                  )
                })}
              </Stack>
            )}
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  )
}
