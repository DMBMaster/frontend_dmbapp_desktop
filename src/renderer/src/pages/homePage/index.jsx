/* eslint-disable react/prop-types */
import { Box, Chip, Grid, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material'
import { IconCalendar, IconCash, IconLogin2, IconLogout2 } from '@tabler/icons-react'
import dayjs from 'dayjs'
import { UseIndex } from './hook/useIndex'
import { DashboardCard } from './components/DashboardCard'
import { HotelForecastDashboard } from './components/HotelForecastDashboard'
import { HotelOccupancyDashboard } from './components/HotelOccupancyDashboard'
import { DailyStockDashboard } from './components/DailyStockDashboard'
import { LifecycleForecastDashboard } from './components/LifecycleForecastDashboard'
import { OutletPerformance } from './components/OutletPerformance'
import { ExpenseDashboard } from './components/ExpenseDashboard'
import ChartBox from './components/ChartBox'
import PctBadge from './components/PctBadge'
import DataTable from '@renderer/components/shared/DataTable'
import { rupiah, tanggal } from '@renderer/utils/format'
import { MONTH_KEYS, MONTH_NAMES } from './utils/dashboard'

const STATUS = {
  PAID: { label: 'Reserved', color: 'primary' },
  CHECKIN: { label: 'Check-In', color: 'success' },
  CHECKOUT: { label: 'Check-Out', color: 'error' }
}

const bookingColumns = [
  { label: 'Booking ID', key: 'refference_id' },
  { label: 'Guest Name', key: 'reservation_name' },
  {
    label: 'Room Type',
    render: (b) =>
      b.transaction_item
        ?.filter((i) => i.check_in != null)
        .map((i, n) => <div key={n}>{i.name}</div>)
  },
  {
    label: 'Room Number',
    render: (b) => b.transaction_item?.map((i, n) => <div key={n}>{i.no_room}</div>)
  },
  { label: 'Duration', render: (b) => `${dayjs(b.check_out).diff(b.check_in, 'day') || 0} malam` },
  {
    label: 'Checkin - Checkout',
    render: (b) => `${tanggal(b.check_in)} - ${tanggal(b.check_out)}`
  },
  {
    label: 'Status',
    render: (b) => {
      const status = STATUS[b.ticket?.status]
      return status ? <Chip size="small" label={status.label} color={status.color} /> : '-'
    }
  }
]

const Filter = ({ label, value, onChange, width = 130, children }) => (
  <TextField
    select
    size="small"
    label={label}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    sx={{ minWidth: width }}
  >
    {children}
  </TextField>
)

const options = (list) =>
  list.map(([value, label]) => (
    <MenuItem key={value} value={value}>
      {label}
    </MenuItem>
  ))

export const HomePage = () => {
  const d = UseIndex()

  if (d.loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Grid container spacing={3}>
          {[1, 2, 3, 4].map((item) => (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={item}>
              <Skeleton variant="rounded" height={140} />
            </Grid>
          ))}
          <Grid size={{ xs: 12 }}>
            <Skeleton variant="rounded" height={400} />
          </Grid>
        </Grid>
      </Box>
    )
  }

  const outletFilter = (label = 'Property / Outlet') => (
    <Filter label={label} value={d.outlet} onChange={d.setOutlet} width={190}>
      {options([['all', 'Semua Property'], ...d.outlets.map((o) => [o.id, o.name])])}
    </Filter>
  )
  const years = d.yearOptions.map((y) => [y, y])
  const months = MONTH_KEYS.map((m, i) => [m, MONTH_NAMES[i]])

  const cards = [
    [
      'New Booking',
      <IconCalendar key="i" />,
      d.summary.booking_count,
      d.summary.booking_change_percentage
    ],
    [
      'Check-In',
      <IconLogin2 key="i" />,
      d.summary.check_in_count,
      d.summary.check_in_change_percentage
    ],
    [
      'Check Out',
      <IconLogout2 key="i" />,
      d.summary.check_out_count,
      d.summary.check_out_change_percentage
    ],
    [
      'Total Sales',
      <IconCash key="i" />,
      rupiah(d.summary.total_revenue),
      d.summary.revenue_change_percentage
    ]
  ]

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={700} mb={3}>
        Dashboard
      </Typography>

      <Grid container spacing={3}>
        {d.isHotel && (
          <>
            {cards.map(([label, icon, value, pct]) => (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={label}>
                <DashboardCard>
                  <Stack direction="row" justifyContent="space-between">
                    <Box>
                      <Typography variant="h6" fontWeight={700}>
                        {label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Minggu Ini
                      </Typography>
                    </Box>
                    <Box color="primary.main">{icon}</Box>
                  </Stack>
                  <Stack direction="row" gap={1} alignItems="center" mt={2} flexWrap="wrap">
                    <Typography variant="h4" fontWeight={700}>
                      {value ?? 0}
                    </Typography>
                    <PctBadge pct={pct} />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    vs minggu lalu
                  </Typography>
                </DashboardCard>
              </Grid>
            ))}
            <Grid size={{ xs: 12 }}>
              <HotelForecastDashboard outlets={d.outlets} />
            </Grid>
          </>
        )}

        <Grid size={{ xs: 12, lg: 8 }}>
          <DashboardCard title="Penjualan Bulanan">
            <Stack direction="row" gap={1.5} mb={2} flexWrap="wrap">
              {outletFilter()}
              <Filter label="Tahun" value={d.year} onChange={d.setYear}>
                {options(years)}
              </Filter>
              <Filter label="Compare" value={d.compareYear} onChange={d.setCompareYear} width={150}>
                {options([
                  ['', 'Tanpa Compare'],
                  ...[1, 2].map((i) => [String(d.year - i), String(d.year - i)])
                ])}
              </Filter>
            </Stack>
            <ChartBox
              type="area"
              loading={d.yearly.loading}
              empty={!d.yearly.series.length}
              options={d.yearlyOptions}
              series={d.yearly.series}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <DashboardCard title="Channel Penjualan" action={outletFilter('Property')}>
            <ChartBox
              type="donut"
              height={370}
              empty={!d.channelSeries.length}
              emptyText="Tidak ada data channel"
              options={d.channelOptions}
              series={d.channelSeries}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <DashboardCard title="Penjualan Harian">
            <Stack direction="row" gap={1.5} mb={2} flexWrap="wrap">
              {outletFilter()}
              <Filter label="Bulan" value={d.month} onChange={d.setMonth}>
                {options(months)}
              </Filter>
              <Filter
                label="Compare Bulan"
                value={d.compareMonth}
                onChange={d.setCompareMonth}
                width={160}
              >
                {options([['', 'Tanpa Compare'], ...months])}
              </Filter>
              {d.compareMonth && (
                <Filter
                  label="Tahun"
                  value={d.compareMonthYear || d.year}
                  onChange={d.setCompareMonthYear}
                >
                  {options(years)}
                </Filter>
              )}
            </Stack>
            <ChartBox
              type="area"
              loading={d.daily.loading}
              empty={!d.daily.series.length}
              options={d.dailyOptions}
              series={d.daily.series}
            />
          </DashboardCard>
        </Grid>

        {d.isHotel && (
          <Grid size={{ xs: 12 }}>
            <HotelOccupancyDashboard year={d.year} month={d.month} outlets={d.outlets} />
          </Grid>
        )}
        <Grid size={{ xs: 12 }}>
          <DailyStockDashboard />
        </Grid>
        {d.isFarm && (
          <Grid size={{ xs: 12 }}>
            <LifecycleForecastDashboard />
          </Grid>
        )}
        <Grid size={{ xs: 12 }}>
          <OutletPerformance outlets={d.outlets} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <ExpenseDashboard />
        </Grid>

        {d.isHotel && (
          <>
            <Grid size={{ xs: 12, lg: 8 }}>
              <DashboardCard title="Booking List">
                <DataTable columns={bookingColumns} rows={d.bookings} />
              </DashboardCard>
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <DashboardCard title="Recent Activity">
                {d.activities.length === 0 && (
                  <Typography color="text.secondary">Belum ada aktivitas</Typography>
                )}
                <Stack spacing={1.5}>
                  {d.activities.map((item, i) => (
                    <Box key={i} borderLeft={2} borderColor="primary.main" pl={1.5}>
                      <Typography variant="caption" color="text.secondary">
                        {dayjs(item.created_at).format('DD/MM HH:mm')}
                      </Typography>
                      <Typography variant="body2">
                        {item.user_full_name} - {item.description}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </DashboardCard>
            </Grid>
          </>
        )}
      </Grid>
    </Box>
  )
}
