/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'
import {
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  ListSubheader,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { IconRefresh } from '@tabler/icons-react'
import { DashboardCard } from './DashboardCard'
import ChartBox from './ChartBox'
import PctBadge from './PctBadge'
import DataTable from '@renderer/components/shared/DataTable'
import DashboardWidgetService from '@renderer/services/dashboardWidgetService'
import { rupiah } from '@renderer/utils/format'
import { juta } from '../utils/dashboard'

const ALL = '__all__'
const sum = (list, key) => list.reduce((s, d) => s + Number(d[key] || 0), 0)

const money = (row, color) => (
  <Stack alignItems="flex-start" spacing={0.3}>
    <Typography variant="subtitle2" fontWeight={700} color={color}>
      {rupiah(row.total_revenue)}
    </Typography>
    <PctBadge pct={row.revenue_change} />
  </Stack>
)

const count = (row) => (
  <Stack alignItems="flex-start" spacing={0.3}>
    <Typography variant="subtitle2">{row.booking_count}</Typography>
    <PctBadge pct={row.booking_change} />
  </Stack>
)

const base = [
  { label: '#', render: (_r, i) => i + 1 },
  { label: 'Outlet', render: (r) => <b>{r.outlet_name}</b> }
]
const pmsColumns = [
  ...base,
  { label: 'Sales', render: (r) => money(r, 'primary.main') },
  { label: 'Booking', render: count },
  { label: 'Check-In', key: 'check_in_count' },
  { label: 'Check-Out', key: 'check_out_count' },
  { label: 'Avg/Booking', render: (r) => rupiah(r.avg_revenue_per_booking) }
]
const posColumns = [
  ...base,
  { label: 'Sales', render: (r) => money(r, 'success.main') },
  { label: 'Transaction Count', render: count },
  { label: 'Avg/Transaction', render: (r) => rupiah(r.avg_revenue_per_booking) }
]

const PaymentBreakdown = ({ loading, data }) => {
  const theme = useTheme()
  const cash = Number(data?.cash?.total || 0)
  const cashless = Number(data?.cashless?.total || 0)
  const details = Object.entries(data?.cashless?.details || {})
    .map(([name, v]) => ({ name, total: Number(v.total || 0) }))
    .sort((a, b) => b.total - a.total)
  const colors = [theme.palette.primary.main, '#fb9678']

  return (
    <DashboardCard title="Metode Pembayaran">
      {loading ? (
        <Skeleton variant="rounded" height={220} />
      ) : (
        <Grid container spacing={3} alignItems="center">
          <Grid size={{ xs: 12, sm: 6 }}>
            <ChartBox
              type="donut"
              height={240}
              empty={cash + cashless === 0}
              series={[cash, cashless]}
              options={{
                chart: { type: 'donut', foreColor: '#adb0bb' },
                labels: ['Cash', 'Cashless'],
                colors,
                stroke: { show: false },
                legend: { show: false },
                dataLabels: { enabled: false },
                tooltip: { y: { formatter: rupiah } },
                plotOptions: {
                  pie: {
                    donut: {
                      size: '70%',
                      labels: {
                        show: true,
                        value: { color: theme.palette.text.primary, formatter: juta },
                        total: {
                          show: true,
                          label: 'Total',
                          color: theme.palette.text.secondary,
                          formatter: () => juta(cash + cashless)
                        }
                      }
                    }
                  }
                }
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="h4" fontWeight={700}>
              {rupiah(cash + cashless)}
            </Typography>
            <Typography variant="subtitle2" color="text.secondary" mb={2}>
              Total Penerimaan
            </Typography>
            {[
              ['Cash', cash],
              ['Cashless', cashless]
            ].map(([label, value], i) => (
              <Stack key={label} direction="row" justifyContent="space-between" mb={0.5}>
                <Stack direction="row" gap={1} alignItems="center">
                  <Box width={9} height={9} borderRadius="50%" bgcolor={colors[i]} />
                  <Typography variant="subtitle2" fontWeight={600}>
                    {label}
                  </Typography>
                </Stack>
                <Typography variant="subtitle2" fontWeight={600}>
                  {rupiah(value)}
                </Typography>
              </Stack>
            ))}
            {details.length > 0 && (
              <Box mt={2}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  BREAKDOWN CASHLESS
                </Typography>
                {details.map((d) => (
                  <Stack key={d.name} direction="row" justifyContent="space-between" mt={0.5}>
                    <Typography variant="caption" color="text.secondary">
                      {d.name} ({cashless > 0 ? ((d.total / cashless) * 100).toFixed(1) : 0}%)
                    </Typography>
                    <Typography variant="caption" fontWeight={600}>
                      {rupiah(d.total)}
                    </Typography>
                  </Stack>
                ))}
              </Box>
            )}
          </Grid>
        </Grid>
      )}
    </DashboardCard>
  )
}

export const OutletPerformance = ({ outlets }) => {
  const theme = useTheme()
  const service = DashboardWidgetService()
  const [selected, setSelected] = useState([])
  const [startDate, setStartDate] = useState(dayjs().startOf('month').format('YYYY-MM-DD'))
  const [endDate, setEndDate] = useState(dayjs().endOf('month').format('YYYY-MM-DD'))
  const [rows, setRows] = useState([])
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(false)
  const requestRef = useRef(0)

  useEffect(() => {
    setSelected(outlets.map((o) => o.id))
  }, [outlets])

  const load = useCallback(async () => {
    const request = ++requestRef.current
    const chosen = outlets
      .filter((o) => selected.includes(o.id))
      .map((o) => ({
        id: o.id,
        name: o.name,
        category_id: o.categoryId,
        total_rooms: o.totalRooms
      }))
    if (!chosen.length) {
      setRows([])
      setPayment(null)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const body = { outlets: chosen, start_date: startDate, end_date: endDate }
      const [performance, methods] = await Promise.all([
        service.getOutletPerformance(body),
        service.getPaymentMethods(body)
      ])
      if (request !== requestRef.current) return
      setRows(performance)
      setPayment(methods)
    } catch (error) {
      console.error('Gagal memuat performa outlet:', error)
    } finally {
      if (request === requestRef.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlets, selected, startDate, endDate])

  useEffect(() => {
    load()
  }, [load])

  const pms = rows.filter((d) => String(d.category_id) === '1')
  const pos = rows.filter((d) => String(d.category_id) !== '1')
  const groups = [
    {
      label: 'PMS (Property)',
      chip: 'PMS',
      list: outlets.filter((o) => String(o.categoryId) === '1')
    },
    {
      label: 'POS (Retail/Restoran)',
      chip: 'POS',
      list: outlets.filter((o) => String(o.categoryId) !== '1')
    }
  ]

  return (
    <Stack spacing={3}>
      <DashboardCard title="Performa Outlet">
        <Stack direction="row" gap={2} flexWrap="wrap">
          <TextField
            select
            size="small"
            label="Pilih Outlet"
            value={selected}
            onChange={(e) => {
              const value = e.target.value
              if (value.includes(ALL)) {
                setSelected(selected.length === outlets.length ? [] : outlets.map((o) => o.id))
              } else setSelected(value)
            }}
            sx={{ minWidth: 240 }}
            SelectProps={{
              multiple: true,
              renderValue: (value) => {
                if (value.length === outlets.length) return `Semua Outlet (${value.length})`
                if (value.length === 1) return outlets.find((o) => o.id === value[0])?.name || ''
                return `${value.length} outlet dipilih`
              }
            }}
          >
            <MenuItem value={ALL} sx={{ fontWeight: 600, color: 'primary.main' }}>
              {selected.length === outlets.length ? '✕ Clear Semua' : '✓ Pilih Semua'}
            </MenuItem>
            {groups.flatMap((g) =>
              g.list.length
                ? [
                    <ListSubheader key={g.label}>{g.label}</ListSubheader>,
                    ...g.list.map((o) => (
                      <MenuItem key={o.id} value={o.id} selected={selected.includes(o.id)}>
                        <Chip
                          label={g.chip}
                          size="small"
                          color={g.chip === 'PMS' ? 'primary' : 'success'}
                          sx={{ mr: 1 }}
                        />
                        {o.name}
                      </MenuItem>
                    ))
                  ]
                : []
            )}
          </TextField>
          <TextField
            type="date"
            size="small"
            label="Tanggal Mulai"
            InputLabelProps={{ shrink: true }}
            value={startDate}
            onChange={(e) => e.target.value && setStartDate(e.target.value)}
          />
          <TextField
            type="date"
            size="small"
            label="Tanggal Akhir"
            InputLabelProps={{ shrink: true }}
            value={endDate}
            onChange={(e) => e.target.value && setEndDate(e.target.value)}
          />
          <Button
            variant="contained"
            startIcon={<IconRefresh size={16} />}
            onClick={load}
            disabled={loading}
          >
            Refresh
          </Button>
        </Stack>
      </DashboardCard>

      <DashboardCard
        title="Perbandingan Sales"
        action={<Chip size="small" label={`${pms.length} PMS • ${pos.length} POS`} />}
      >
        <ChartBox
          type="bar"
          height={320}
          loading={loading}
          empty={!rows.length}
          series={[
            { name: 'Total Sales', data: rows.map((d) => d.total_revenue) },
            { name: 'Avg/Booking', data: rows.map((d) => d.avg_revenue_per_booking) }
          ]}
          options={{
            chart: { type: 'bar', foreColor: '#adb0bb', toolbar: { show: false } },
            colors: [theme.palette.primary.main, '#10b981'],
            plotOptions: { bar: { columnWidth: '50%', borderRadius: 4 } },
            dataLabels: {
              enabled: true,
              formatter: (v) => (v > 0 ? juta(v) : ''),
              style: { fontSize: '10px' }
            },
            stroke: { show: true, width: 2, colors: ['transparent'] },
            xaxis: {
              categories: rows.map((d) => d.outlet_name),
              labels: { rotate: -45, style: { fontSize: '10px' } }
            },
            yaxis: { labels: { formatter: juta } },
            grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
            legend: { position: 'top' },
            tooltip: { theme: theme.palette.mode, y: { formatter: rupiah } }
          }}
        />
      </DashboardCard>

      <PaymentBreakdown loading={loading} data={payment} />

      <DashboardCard
        title="Detail Performa Outlet"
        subtitle={`All Sales: ${rupiah(sum(rows, 'total_revenue'))}`}
      >
        {loading || !rows.length ? (
          <DataTable columns={posColumns} rows={[]} loading={loading} empty="Tidak ada data" />
        ) : (
          <Stack spacing={3} divider={<Divider />}>
            {[
              ['PMS', 'Property', pms, pmsColumns, 'primary', 'Booking'],
              ['POS', 'Restoran / Retail / Lainnya', pos, posColumns, 'success', 'Transaksi']
            ]
              .filter(([, , list]) => list.length)
              .map(([chip, label, list, columns, color, countLabel]) => (
                <Box key={chip}>
                  <Stack direction="row" gap={1} alignItems="center" mb={1}>
                    <Chip label={chip} size="small" color={color} />
                    <Typography variant="subtitle2" color="text.secondary">
                      {label} • Sales: {rupiah(sum(list, 'total_revenue'))} • {countLabel}:{' '}
                      {sum(list, 'booking_count')}
                    </Typography>
                  </Stack>
                  <DataTable columns={columns} rows={list} rowKey={(r) => r.outlet_id} />
                </Box>
              ))}
          </Stack>
        )}
      </DashboardCard>
    </Stack>
  )
}
