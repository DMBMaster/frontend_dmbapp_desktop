import { useEffect, useState } from 'react'
import { Alert, Chip, TextField, useTheme } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { angka, rupiah } from '@renderer/utils/format'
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
import { bars, donut } from '../shared/charts'
import { useOutlets, usePaged, useReport } from '../shared/hooks'
import { activeOutlets, defaultRange, exportCsv } from '../shared/utils'

const LIMIT = 500

const methodOf = (trx) => {
  const raw = String(
    trx?.paid_by || trx?.payment_method || trx?.extranet || trx?.channel || ''
  ).trim()
  if (!raw) return 'Lainnya / Belum Bayar'
  const upper = raw.toUpperCase()
  if (upper === 'CASH' || upper === 'TUNAI') return 'Tunai (Cash)'
  if (upper.includes('QRIS')) return 'QRIS'
  if (upper.includes('VIRTUAL') || /\bVA\b/.test(upper)) return 'Virtual Account'
  if (upper.includes('TRANSFER') || upper.includes('BANK')) return 'Transfer Bank'
  if (/DEBIT|CREDIT|EDC|CARD/.test(upper)) return 'Kartu / EDC'
  return raw
}
const amountOf = (t) => Number(t.grand_total ?? t.sub_total ?? 0)
const guestOf = (t) => t.reservation_name || t.ticket?.account_name || '-'
const numberOf = (t) => t.transaction_no || t.refference_id || '-'

const ReportPaymentMethodPage = () => {
  const theme = useTheme()
  const service = InsightReportService()
  const outlets = useOutlets()
  const [selected, setSelected] = useState(activeOutlets)
  const [range, setRange] = useState(defaultRange)
  const [status, setStatus] = useState('ALL')
  const [method, setMethod] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!selected.length && outlets.length) setSelected(outlets.map((o) => o.id))
  }, [outlets])

  const targets = outlets.filter((o) => selected.includes(o.id))
  const { data, loading, reload } = useReport(
    async () => {
      const results = await Promise.allSettled(
        targets.map(async (outlet) => {
          const hotel = String(outlet.categoryId) === '1'
          const res = await (hotel ? service.getHotelHistory : service.getOutletTransactions)({
            ps: LIMIT,
            outlet_id: outlet.id,
            start_at: range.start,
            end_at: range.end,
            d: 'DESC',
            ...(hotel
              ? { date_of: 'booking', ob: 'transaction.created_at' }
              : { ob: 'created_at' }),
            ...(status !== 'ALL' ? { status } : {})
          })
          return (res?.data || []).map((row) => ({ ...row, _outlet: outlet.name }))
        })
      )
      const ok = results.filter((r) => r.status === 'fulfilled')
      if (!ok.length && results.length) throw results[0].reason
      return {
        rows: ok.flatMap((r) => r.value),
        failed: targets.filter((_, i) => results[i].status === 'rejected').map((o) => o.name),
        capped: targets.filter((_, i) => results[i].value?.length >= LIMIT).map((o) => o.name)
      }
    },
    [targets.map((o) => o.id).join(), range, status],
    { enabled: targets.length > 0 }
  )

  const all = data?.rows || []
  const methods = [...new Set(all.map(methodOf))].sort()
  const q = search.trim().toLowerCase()
  const rows = all.filter((t) => {
    const name = methodOf(t)
    if (method !== 'ALL' && name !== method) return false
    return !q || [numberOf(t), guestOf(t), name].some((v) => String(v).toLowerCase().includes(q))
  })

  const total = rows.reduce((s, t) => s + amountOf(t), 0)
  const summary = Object.values(
    rows.reduce((map, t) => {
      const name = methodOf(t)
      map[name] ??= { method: name, count: 0, total: 0 }
      map[name].count += 1
      map[name].total += amountOf(t)
      return map
    }, {})
  )
    .sort((a, b) => b.total - a.total)
    .map((r) => ({ ...r, pct: total > 0 ? (r.total / total) * 100 : 0 }))
  const paged = usePaged(rows)

  return (
    <PageShell
      title="Metode Pembayaran"
      toolbar={
        <>
          <OutletSelect multiple outlets={outlets} value={selected} onChange={setSelected} />
          <DateRange value={range} onChange={setRange} />
          <Filter
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              ['ALL', 'Semua Status'],
              ['PAID', 'Lunas (PAID)'],
              ['SUBMIT', 'Belum Lunas (SUBMIT)']
            ]}
          />
          <Filter
            label="Metode"
            value={method}
            onChange={setMethod}
            options={[['ALL', 'Semua Metode'], ...methods.map((m) => [m, m])]}
          />
          <TextField
            size="small"
            placeholder="Cari no. transaksi / tamu / metode"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 280 }}
          />
        </>
      }
      actions={
        <>
          <ExportButton
            disabled={!summary.length}
            onClick={() =>
              exportCsv(
                `laporan-metode-pembayaran-${range.start}-${range.end}.csv`,
                ['Metode Pembayaran', 'Jumlah Transaksi', 'Total Nominal', 'Persentase'],
                summary.map((r) => [r.method, r.count, r.total, `${r.pct.toFixed(1)}%`])
              )
            }
          />
          <ReloadButton onClick={reload} loading={loading} />
        </>
      }
    >
      {data?.failed?.length > 0 && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Data outlet berikut gagal dimuat dan tidak ikut dihitung: {data.failed.join(', ')}
        </Alert>
      )}
      {data?.capped?.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Hanya {LIMIT} transaksi terbaru yang dimuat untuk {data.capped.join(', ')}. Persempit
          periode agar total lengkap.
        </Alert>
      )}
      <Stats
        items={[
          ['Total Nominal', rupiah(total), null, 'primary.main'],
          ['Total Transaksi', angka(rows.length), null, 'success.main'],
          ['Metode Terpopuler', summary[0]?.method || '-'],
          ['Rata-rata / Transaksi', rupiah(Math.round(rows.length ? total / rows.length : 0))]
        ]}
      />
      <Charts
        loading={loading}
        items={[
          {
            title: 'Proporsi Metode Pembayaran',
            size: 5,
            ...donut(
              theme,
              summary.map((r) => r.method),
              summary.map((r) => r.total)
            )
          },
          {
            title: 'Perbandingan Nominal per Metode',
            size: 7,
            ...bars(
              theme,
              summary.map((r) => r.method),
              [{ name: 'Total Nominal', data: summary.map((r) => r.total) }],
              { distributed: true }
            )
          }
        ]}
      />
      <Section title="Ringkasan per Metode">
        <DataTable
          columns={[
            { label: 'Metode Pembayaran', render: (r) => r.method },
            { label: 'Jumlah Transaksi', align: 'right', render: (r) => angka(r.count) },
            { label: 'Total Nominal', align: 'right', render: (r) => rupiah(r.total) },
            { label: 'Kontribusi', align: 'right', render: (r) => `${r.pct.toFixed(1)}%` }
          ]}
          rows={summary}
          loading={loading}
          rowKey={(r) => r.method}
        />
      </Section>
      <Section title={`Daftar Transaksi (${angka(rows.length)})`}>
        <DataTable
          columns={[
            {
              label: 'Tanggal',
              render: (t) => String(t.booking_date || t.created_at || '-').slice(0, 16)
            },
            { label: 'Outlet', render: (t) => t._outlet },
            { label: 'No. Transaksi', render: numberOf },
            { label: 'Pelanggan / Tamu', render: guestOf },
            {
              label: 'Metode',
              render: (t) => <Chip size="small" variant="outlined" label={methodOf(t)} />
            },
            { label: 'Status', align: 'center', render: (t) => t.status || '-' },
            { label: 'Total', align: 'right', render: (t) => rupiah(amountOf(t)) }
          ]}
          rows={paged.rows}
          loading={loading}
          rowKey={(t, i) => `${t.guid || t.id}-${i}`}
          pagination={paged.pagination}
        />
      </Section>
    </PageShell>
  )
}

export default ReportPaymentMethodPage
