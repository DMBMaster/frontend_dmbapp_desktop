/* eslint-disable react/prop-types */
import { useState } from 'react'
import { TextField, useTheme } from '@mui/material'
import { useDebounce } from '@uidotdev/usehooks'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { angka, outletId, rupiah } from '@renderer/utils/format'
import { Charts, DateRange, ExportButton, ReloadButton, Stats } from './components'
import { bars, donut } from './charts'
import { useReport } from './hooks'
import { defaultRange, exportCsv } from './utils'

// Laporan penjualan yang dikelompokkan server (per channel / per produk)
const GroupedSales = ({ title, fetcher, labelKey, itemLabel, qtyLabel, filename }) => {
  const theme = useTheme()
  const [range, setRange] = useState(defaultRange)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading, reload } = useReport(
    () =>
      fetcher({
        p: page,
        ps: pageSize,
        start_date: range.start,
        end_date: range.end,
        outlet_id: outletId(),
        ...(keyword ? { search: keyword } : {})
      }),
    [range, page, pageSize, keyword]
  )

  const rows = Array.isArray(data?.data) ? data.data : []
  const total = Number(data?.meta?.totalCount ?? rows.length)
  const sorted = [...rows].sort((a, b) => Number(b.total) - Number(a.total))
  const head = sorted.slice(0, 7)
  const rest = sorted.slice(7).reduce((sum, r) => sum + Number(r.total || 0), 0)
  const pie = [
    ...head.map((r) => [r[labelKey] || 'Lainnya', Number(r.total || 0)]),
    ...(rest > 0 ? [['Lainnya', rest]] : [])
  ]
  const top = sorted.slice(0, 10)
  // Ringkasan dihitung dari baris yang sedang dimuat, jadi diberi keterangan bila berhalaman
  const scope = total > rows.length ? 'Halaman ini saja' : undefined

  return (
    <PageShell
      title={title}
      toolbar={
        <>
          <TextField
            size="small"
            placeholder="Cari..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
          <DateRange
            value={range}
            onChange={(v) => {
              setRange(v)
              setPage(1)
            }}
          />
        </>
      }
      actions={
        <>
          <ExportButton
            disabled={!rows.length}
            onClick={() =>
              exportCsv(
                `${filename}-${range.start}-${range.end}.csv`,
                [itemLabel, qtyLabel, 'Total'],
                rows.map((r) => [r[labelKey], r.qty, r.total])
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
            'Total Pendapatan',
            rupiah(rows.reduce((s, r) => s + Number(r.total || 0), 0)),
            scope,
            'primary.main'
          ],
          [qtyLabel, angka(rows.reduce((s, r) => s + Number(r.qty || 0), 0)), scope],
          [`${itemLabel} Tertinggi`, sorted[0]?.[labelKey] || '-', scope, 'success.main']
        ]}
      />
      <Charts
        loading={loading}
        items={[
          {
            title: `Proporsi per ${itemLabel}`,
            size: 5,
            ...donut(
              theme,
              pie.map((p) => p[0]),
              pie.map((p) => p[1])
            )
          },
          {
            title: `10 Teratas per ${itemLabel}`,
            size: 7,
            ...bars(
              theme,
              top.map((r) => r[labelKey] || 'Lainnya'),
              [{ name: 'Total', data: top.map((r) => Number(r.total || 0)) }],
              { distributed: true }
            )
          }
        ]}
      />
      <DataTable
        columns={[
          { label: itemLabel, render: (r) => r[labelKey] || '-' },
          { label: 'Total', align: 'right', render: (r) => rupiah(r.total) },
          { label: qtyLabel, align: 'right', render: (r) => angka(r.qty) }
        ]}
        rows={rows}
        loading={loading}
        rowKey={(r, i) => `${r[labelKey]}-${i}`}
        empty="Belum ada laporan"
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
    </PageShell>
  )
}

export default GroupedSales
