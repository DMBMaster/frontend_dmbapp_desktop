import { useState } from 'react'
import {
  Alert,
  Chip,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme
} from '@mui/material'
import { useDebounce } from '@uidotdev/usehooks'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { angka, outletId, rupiah } from '@renderer/utils/format'
import {
  Charts,
  DateRange,
  ExportButton,
  Filter,
  OutletSelect,
  ReloadButton,
  Section,
  Stats
} from '../shared/components'
import { bars } from '../shared/charts'
import { useOutlets, useReport } from '../shared/hooks'
import { defaultRange, exportCsv } from '../shared/utils'

const STATUS = {
  CHECKIN: ['Check-In', 'success'],
  'IN-HOUSE': ['Check-In', 'success'],
  CHECKOUT: ['Check-Out', 'info'],
  PAID: ['Confirmed', 'primary'],
  CONFIRMED: ['Confirmed', 'primary'],
  CANCEL: ['Cancelled', 'error'],
  CANCELLED: ['Cancelled', 'error']
}

const ReportCheckinAnalysisPage = () => {
  const theme = useTheme()
  const service = InsightReportService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(outletId)
  const [range, setRange] = useState(defaultRange)
  const [tab, setTab] = useState(0)
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const keyword = useDebounce(search.trim(), 500)
  const params = { outlet_id: outlet, start_at: range.start, end_at: range.end }
  const enabled = Boolean(outlet)

  const stats = useReport(
    async () => (await service.getCheckinHours(params))?.data,
    [outlet, range],
    { enabled }
  )
  const history = useReport(
    () =>
      service.getReservationHistory({
        ...params,
        p: page,
        ps: pageSize,
        status,
        search: keyword
      }),
    [outlet, range, page, pageSize, status, keyword],
    { enabled }
  )

  const hourly = stats.data?.hourly_data || []
  const periods = stats.data?.periods || []
  const favorite = periods.reduce((a, b) => (b.count > (a?.count || 0) ? b : a), null)
  const rows = history.data?.data || []
  const peak = stats.data?.peak_hour
  const resetTo = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  return (
    <PageShell
      title="Jam Check-in & Riwayat Reservasi"
      toolbar={
        <>
          <OutletSelect outlets={outlets} value={outlet} onChange={resetTo(setOutlet)} />
          <DateRange presets value={range} onChange={resetTo(setRange)} />
        </>
      }
      actions={
        <ReloadButton
          loading={stats.loading || history.loading}
          onClick={() => {
            stats.reload()
            history.reload()
          }}
        />
      }
    >
      <Stats
        items={[
          ['Total Check-in', angka(stats.data?.total_checkins), 'Tamu terdaftar', 'primary.main'],
          [
            'Jam Paling Ramai',
            peak || '-',
            `${angka(stats.data?.peak_count)} tamu`,
            'warning.main'
          ],
          [
            'Waktu Favorit Tamu',
            favorite?.label?.split(' ')[0] || '-',
            'Kedatangan terbanyak',
            'success.main'
          ]
        ]}
      />
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Analisis Jam Check-in" />
        <Tab label="Riwayat Reservasi" />
      </Tabs>

      {tab === 0 ? (
        <>
          <Charts
            loading={stats.loading}
            items={[
              {
                title: 'Distribusi Jam Check-in (24 Jam, WIB)',
                size: 12,
                ...bars(
                  theme,
                  hourly.map((h) => h.label),
                  [{ name: 'Jumlah Check-in', data: hourly.map((h) => h.count) }],
                  { money: false, colors: [theme.palette.primary.main] }
                )
              }
            ]}
          />
          <Section title="Distribusi Waktu Kedatangan">
            {periods.map((p) => (
              <Stack key={p.label} mb={1.5}>
                <Typography variant="body2" display="flex">
                  <span style={{ flex: 1 }}>{p.label}</span>
                  <b>
                    {p.count} ({p.percentage}%)
                  </b>
                </Typography>
                <LinearProgress variant="determinate" value={Number(p.percentage) || 0} />
              </Stack>
            ))}
            {peak && peak !== 'Belum ada data' && (
              <Alert severity="info">
                Jam puncak kedatangan pukul <b>{peak}</b>. Pastikan Front Office dan Housekeeping
                sudah menyiapkan kunci dan membersihkan kamar sebelum jam tersebut.
              </Alert>
            )}
          </Section>
        </>
      ) : (
        <>
          <Stack direction="row" gap={1.5} mb={2} flexWrap="wrap">
            <TextField
              size="small"
              placeholder="Cari ID booking / tamu / no. kamar"
              value={search}
              onChange={(e) => resetTo(setSearch)(e.target.value)}
              sx={{ minWidth: 280 }}
            />
            <Filter
              label="Status"
              value={status}
              onChange={resetTo(setStatus)}
              options={[
                ['ALL', 'Semua'],
                ['CHECKIN', 'CHECKIN'],
                ['PAID', 'PAID'],
                ['CHECKOUT', 'CHECKOUT'],
                ['CANCEL', 'CANCEL']
              ]}
            />
            <ExportButton
              disabled={!rows.length}
              label="Export CSV (halaman ini)"
              onClick={() =>
                exportCsv(
                  `laporan-reservasi-${range.start}-${range.end}.csv`,
                  [
                    'Booking ID',
                    'Nama Tamu',
                    'No Telepon',
                    'Kamar',
                    'Tanggal Visit',
                    'Jam Check-in',
                    'Status',
                    'Channel',
                    'Total Harga'
                  ],
                  rows.map((r) => [
                    r.booking_id,
                    r.guest_name,
                    r.phone,
                    r.room,
                    r.visit_date,
                    r.checkin_hour || r.checkin_time || '-',
                    r.status,
                    r.channel,
                    r.total_price
                  ])
                )
              }
            />
          </Stack>
          <DataTable
            columns={[
              { label: 'ID Booking', render: (r) => <b>{r.booking_id || '-'}</b> },
              {
                label: 'Tamu',
                render: (r) => [r.guest_name || 'Guest', r.phone].filter(Boolean).join(' • ')
              },
              { label: 'Kamar', render: (r) => r.room || '-' },
              { label: 'Tanggal Visit', render: (r) => r.visit_date || '-' },
              {
                label: 'Jam Check-in',
                render: (r) =>
                  r.checkin_time
                    ? `${r.checkin_time.split(' ')[0]} ${r.checkin_hour || ''}`
                    : 'Belum Check-in'
              },
              {
                label: 'Status',
                render: (r) => {
                  const [label, color] = STATUS[String(r.status).toUpperCase()] || [
                    r.status || 'Unknown',
                    'default'
                  ]
                  return <Chip size="small" label={label} color={color} />
                }
              },
              { label: 'Channel', render: (r) => r.channel || 'Direct' },
              { label: 'Petugas FO', render: (r) => r.employee_name || '-' },
              { label: 'Total Biaya', align: 'right', render: (r) => rupiah(r.total_price) }
            ]}
            rows={rows}
            loading={history.loading}
            rowKey={(r, i) => `${r.booking_id}-${i}`}
            empty="Tidak ada riwayat reservasi pada filter ini"
            pagination={{
              page,
              pageSize,
              total: history.data?.meta?.totalCount ?? rows.length,
              onPage: setPage,
              onPageSize: setPageSize
            }}
          />
        </>
      )}
    </PageShell>
  )
}

export default ReportCheckinAnalysisPage
