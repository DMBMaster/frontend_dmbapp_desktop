import { useState } from 'react'
import { Chip, Grid, TextField, Typography, useTheme } from '@mui/material'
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
import { shortMoney } from '../shared/charts'
import { useOutlets, usePaged, useReport } from '../shared/hooks'
import { defaultRange, exportCsv } from '../shared/utils'

const ReportRoomSalesPage = () => {
  const theme = useTheme()
  const service = InsightReportService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(outletId)
  const [range, setRange] = useState(defaultRange)
  const [sortBy, setSortBy] = useState('revenue')
  const [sortDir, setSortDir] = useState('DESC')
  const [type, setType] = useState('ALL')
  const [search, setSearch] = useState('')

  const { data, loading, reload } = useReport(
    async () =>
      (
        await service.getRoomSales({
          outlet_id: outlet,
          start_at: range.start,
          end_at: range.end,
          sort_by: sortBy,
          sort_dir: sortDir
        })
      )?.data,
    [outlet, range, sortBy, sortDir],
    { enabled: Boolean(outlet) }
  )

  const summary = data?.summary || {}
  const types = data?.room_types || []
  const q = search.trim().toLowerCase()
  const rooms = (data?.rooms || []).filter(
    (r) =>
      (type === 'ALL' || r.room_type === type) &&
      (!q || `${r.room_no} ${r.room_type}`.toLowerCase().includes(q))
  )
  const top = rooms.slice(0, 20)
  const paged = usePaged(rooms)
  const sold = summary.total_rooms
    ? Math.round(((summary.rooms_sold_count || 0) / summary.total_rooms) * 100)
    : 0

  return (
    <PageShell
      title="Penjualan per Kamar"
      toolbar={
        <>
          <OutletSelect outlets={outlets} value={outlet} onChange={setOutlet} />
          <DateRange presets value={range} onChange={setRange} />
        </>
      }
      actions={
        <>
          <ExportButton
            disabled={!rooms.length}
            onClick={() =>
              exportCsv(
                `laporan-penjualan-kamar-${range.start}-${range.end}.csv`,
                [
                  'Nomor Kamar',
                  'Tipe Kamar',
                  'Status Smoking',
                  'Total Malam Terjual',
                  'Total Booking',
                  'Rata-rata ADR',
                  'Total Omset',
                  'Okupansi (%)'
                ],
                rooms.map((r) => [
                  r.room_no,
                  r.room_type,
                  r.smoking_type || '-',
                  r.total_nights,
                  r.total_bookings,
                  r.adr,
                  r.total_revenue,
                  r.occupancy_rate
                ])
              )
            }
          />
          <ReloadButton onClick={reload} loading={loading} />
        </>
      }
    >
      <Stats
        items={[
          [
            'Total Kamar',
            angka(summary.total_rooms),
            `${angka(summary.rooms_sold_count)} terjual (${sold}%)`,
            'primary.main'
          ],
          ['Total Omset', rupiah(summary.total_all_revenue), 'Pendapatan kamar', 'success.main'],
          [
            'Malam Terjual',
            angka(summary.total_all_nights),
            `${angka(summary.total_all_bookings)} transaksi`,
            'warning.main'
          ],
          ['Rata-rata ADR', rupiah(summary.overall_adr), 'Harga rata-rata / malam'],
          ['Kamar Terlaris', summary.top_room || '-', null, 'error.main']
        ]}
      />
      <Charts
        loading={loading}
        items={[
          {
            title: '20 Kamar Teratas (sesuai urutan)',
            size: 12,
            type: 'bar',
            empty: !top.length,
            series: [
              { name: 'Total Omset', data: top.map((r) => r.total_revenue) },
              { name: 'Malam Terjual', data: top.map((r) => r.total_nights) }
            ],
            options: {
              chart: { toolbar: { show: false }, foreColor: theme.palette.text.secondary },
              colors: [theme.palette.primary.main, theme.palette.success.main],
              plotOptions: { bar: { columnWidth: '55%' } },
              dataLabels: { enabled: false },
              grid: { borderColor: theme.palette.divider },
              xaxis: { categories: top.map((r) => `Kamar ${r.room_no}`) },
              yaxis: [
                { labels: { formatter: shortMoney } },
                { opposite: true, labels: { formatter: (v) => `${Math.floor(v)}` } }
              ],
              tooltip: {
                theme: theme.palette.mode,
                shared: true,
                intersect: false,
                y: {
                  formatter: (v, { seriesIndex }) => (seriesIndex === 0 ? rupiah(v) : `${v} malam`)
                }
              }
            }
          }
        ]}
      />
      {types.length > 0 && (
        <Section title="Performa per Tipe Kamar">
          <Grid container spacing={2}>
            {types.map((t) => (
              <Grid key={t.room_type} size={{ xs: 12, sm: 6, md: 3 }}>
                <Section title={t.room_type} sx={{ mb: 0 }}>
                  {[
                    ['Jumlah Kamar', angka(t.total_rooms)],
                    ['Total Omset', rupiah(t.total_revenue)],
                    ['Malam Terjual', angka(t.total_nights)],
                    ['ADR', rupiah(t.adr)],
                    ['Okupansi', `${t.occupancy_rate}%`],
                    ['Share Omset', `${t.revenue_share}%`]
                  ].map(([label, value]) => (
                    <Typography key={label} variant="body2" display="flex">
                      <span style={{ flex: 1 }}>{label}</span>
                      <b>{value}</b>
                    </Typography>
                  ))}
                </Section>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}
      <Grid container gap={1.5} mb={2}>
        <TextField
          size="small"
          placeholder="Cari nomor kamar / tipe"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Filter
          label="Tipe Kamar"
          value={type}
          onChange={setType}
          options={[['ALL', 'Semua Tipe'], ...types.map((t) => [t.room_type, t.room_type])]}
        />
        <Filter
          label="Urutkan"
          value={sortBy}
          onChange={setSortBy}
          options={[
            ['revenue', 'Omset'],
            ['nights', 'Malam Terjual'],
            ['bookings', 'Frekuensi Booking'],
            ['occupancy', 'Okupansi'],
            ['room_no', 'Nomor Kamar'],
            ['room_type', 'Tipe Kamar']
          ]}
        />
        <Filter
          label="Arah"
          value={sortDir}
          onChange={setSortDir}
          options={[
            ['DESC', 'Terbesar'],
            ['ASC', 'Terkecil']
          ]}
        />
      </Grid>
      <DataTable
        columns={[
          { label: 'Nomor Kamar', render: (r) => <b>Kamar {r.room_no}</b> },
          {
            label: 'Tipe Kamar',
            render: (r) => [r.room_type, r.smoking_type].filter(Boolean).join(' • ')
          },
          {
            label: 'Status',
            render: (r) => (
              <Chip
                size="small"
                color={r.is_sold ? 'success' : 'default'}
                label={r.is_sold ? 'Aktif Terjual' : 'Belum Ada Penjualan'}
              />
            )
          },
          { label: 'Malam Terjual', align: 'center', render: (r) => angka(r.total_nights) },
          { label: 'Booking', align: 'center', render: (r) => `${r.total_bookings}x` },
          { label: 'Rata-rata ADR', align: 'right', render: (r) => rupiah(r.adr) },
          { label: 'Total Omset', align: 'right', render: (r) => rupiah(r.total_revenue) },
          { label: 'Okupansi', align: 'center', render: (r) => `${r.occupancy_rate}%` }
        ]}
        rows={paged.rows}
        loading={loading}
        rowKey={(r, i) => `${r.room_no}-${i}`}
        empty="Tidak ada kamar yang cocok"
        pagination={paged.pagination}
      />
    </PageShell>
  )
}

export default ReportRoomSalesPage
