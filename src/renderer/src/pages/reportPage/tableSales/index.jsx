import { useState } from 'react'
import { Chip, Stack, TextField, useTheme } from '@mui/material'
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
  Stats
} from '../shared/components'
import { bars, donut } from '../shared/charts'
import { useOutlets, usePaged, useReport } from '../shared/hooks'
import { defaultRange, exportCsv } from '../shared/utils'

const ReportTableSalesPage = () => {
  const theme = useTheme()
  const service = InsightReportService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(outletId)
  const [range, setRange] = useState(defaultRange)
  const [sortBy, setSortBy] = useState('revenue')
  const [area, setArea] = useState('ALL')
  const [search, setSearch] = useState('')

  const { data, loading, reload } = useReport(
    async () =>
      (
        await service.getTableSales({
          outlet_id: outlet,
          start_at: range.start,
          end_at: range.end,
          sort_by: sortBy,
          sort_dir: sortBy === 'table_no' ? 'ASC' : 'DESC'
        })
      )?.data,
    [outlet, range, sortBy],
    { enabled: Boolean(outlet) }
  )

  const summary = data?.summary || {}
  const tables = data?.tables || []
  const areas = data?.areas || []
  const areaNames = [...new Set(tables.map((t) => t.table_area).filter(Boolean))]
  const q = search.trim().toLowerCase()
  const rows = tables.filter(
    (t) =>
      (area === 'ALL' || t.table_area === area) &&
      (!q || `${t.table_no} ${t.table_area}`.toLowerCase().includes(q))
  )
  const top = [...tables].sort((a, b) => b.total_revenue - a.total_revenue).slice(0, 10)
  const paged = usePaged(rows)

  return (
    <PageShell
      title="Penjualan per Meja"
      toolbar={
        <>
          <OutletSelect outlets={outlets} value={outlet} onChange={setOutlet} />
          <DateRange presets value={range} onChange={setRange} />
        </>
      }
      actions={
        <>
          <ExportButton
            disabled={!rows.length}
            onClick={() =>
              exportCsv(
                `laporan-penjualan-meja-${range.start}-${range.end}.csv`,
                [
                  'Nomor Meja',
                  'Area',
                  'Total Pesanan',
                  'Total Item/Porsi',
                  'Rata-rata Belanja',
                  'Total Omzet',
                  'Kontribusi (%)'
                ],
                rows.map((t) => [
                  t.table_no,
                  t.table_area,
                  t.total_orders,
                  t.total_items,
                  t.average_spend,
                  t.total_revenue,
                  t.revenue_share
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
          ['Total Omzet Meja', rupiah(summary.total_all_revenue), null, 'primary.main'],
          ['Total Pesanan', angka(summary.total_all_orders), 'Perputaran meja', 'success.main'],
          ['Rata-rata Belanja', rupiah(summary.overall_avg_spend), 'Per transaksi', 'warning.main'],
          [
            'Meja Aktif',
            `${angka(summary.active_tables_count)} / ${angka(summary.total_tables)}`,
            null
          ],
          ['Meja Terlaris', summary.top_table || '-', null, 'error.main']
        ]}
      />
      <Charts
        loading={loading}
        items={[
          {
            title: '10 Meja Teratas berdasarkan Omzet',
            size: 7,
            ...bars(
              theme,
              top.map((t) => t.table_no),
              [{ name: 'Total Omzet', data: top.map((t) => t.total_revenue) }],
              { horizontal: true, distributed: true }
            )
          },
          {
            title: 'Kontribusi Omzet per Area',
            size: 5,
            ...donut(
              theme,
              areas.map((a) => a.area_name),
              areas.map((a) => a.total_revenue)
            )
          }
        ]}
      />
      <Stack direction="row" gap={1.5} mb={2} flexWrap="wrap">
        <TextField
          size="small"
          placeholder="Cari nomor meja"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Filter
          label="Area"
          value={area}
          onChange={setArea}
          options={[['ALL', 'Semua Area'], ...areaNames.map((a) => [a, a])]}
        />
        <Filter
          label="Urutkan"
          value={sortBy}
          onChange={setSortBy}
          options={[
            ['revenue', 'Omzet Tertinggi'],
            ['orders', 'Pesanan Terbanyak'],
            ['avg_spend', 'Rata-rata Belanja'],
            ['items', 'Total Porsi/Item'],
            ['table_no', 'Nomor Meja']
          ]}
        />
      </Stack>
      <DataTable
        columns={[
          { label: 'Nomor Meja', render: (t) => <b>{t.table_no}</b> },
          { label: 'Area', render: (t) => t.table_area || 'Indoor' },
          { label: 'Total Pesanan', align: 'right', render: (t) => `${angka(t.total_orders)}x` },
          { label: 'Total Porsi', align: 'right', render: (t) => angka(t.total_items) },
          { label: 'Rata-rata Belanja', align: 'right', render: (t) => rupiah(t.average_spend) },
          { label: 'Total Omzet', align: 'right', render: (t) => rupiah(t.total_revenue) },
          { label: 'Kontribusi', align: 'right', render: (t) => `${t.revenue_share}%` },
          {
            label: 'Status',
            align: 'center',
            render: (t) => (
              <Chip
                size="small"
                color={t.is_active ? 'success' : 'default'}
                label={t.is_active ? 'Aktif Terjual' : 'Belum Ada Order'}
              />
            )
          }
        ]}
        rows={paged.rows}
        loading={loading}
        rowKey={(t, i) => `${t.table_no}-${i}`}
        empty="Tidak ada data meja yang sesuai filter"
        pagination={paged.pagination}
      />
    </PageShell>
  )
}

export default ReportTableSalesPage
