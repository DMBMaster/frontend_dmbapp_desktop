import { useState } from 'react'
import { Alert, TextField } from '@mui/material'
import { useDebounce } from '@uidotdev/usehooks'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { angka, rupiah } from '@renderer/utils/format'
import {
  DateRange,
  ExportButton,
  Filter,
  OutletSelect,
  ReloadButton,
  Stats
} from '../shared/components'
import { useOutlets, usePaged, useReport } from '../shared/hooks'
import { activeOutlets, defaultRange, exportExcel } from '../shared/utils'

const PAGE_SIZE = 500
const MAX_PAGES = 40
const CANCELLED = ['CANCEL', 'CANCELED', 'CANCELLED', 'EXPIRED']

// Ambil seluruh halaman: total pajak tidak boleh dihitung dari sebagian data
const fetchAll = async (service, params) => {
  const found = new Map()
  let total = 0
  for (let p = 1; p <= MAX_PAGES; p += 1) {
    const res = await service.getTaxTransactions({ ...params, p, ps: PAGE_SIZE })
    const list = Array.isArray(res?.data) ? res.data : []
    const before = found.size
    list.forEach((trx, i) => found.set(trx.guid || trx.id || `${p}-${i}`, trx))
    total = Number(res?.meta?.totalCount ?? res?.meta?.total ?? found.size)
    if (found.size >= total || found.size === before) break
  }
  return { rows: [...found.values()], total }
}

const subtotalOf = (t) => Number(t.sub_total || t.subtotal || 0)
const taxOf = (t) => Number(t.tax || 0)
const totalOf = (t) => Number(t.grand_total || t.total || subtotalOf(t) + taxOf(t))
const itemsOf = (t) => (t.transaction_item?.length ? t.transaction_item : t.items || [])
const productsOf = (t) =>
  itemsOf(t)
    .map((i) => {
      const name = i.product_name || i.name || i.product_detail?.name || 'Item'
      const qty = Number(i.qty || i.quantity || 1)
      return qty > 1 ? `${name} (${qty}x)` : name
    })
    .join(', ') || '-'
const channelOf = (t) =>
  [t.extranet, t.channel, t.sales_channel, t.order_type].find(
    (v) => v && !['WALKIN', 'direct'].includes(String(v).trim())
  ) || 'WALKIN'
const roomOf = (t) => t.no_room || itemsOf(t)[0]?.no_room || '-'
const guestOf = (t) => t.reservation_name || t.customer_name || t.guest_name || '-'
const numberOf = (t) => t.transaction_no || t.code || '-'
const dateValue = (v) => (v && typeof v === 'object' ? v.date : v)
const dateTime = (v) => {
  const date = new Date(dateValue(v))
  return isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
}
const cashierOf = (t) =>
  t.cashier_name ||
  t.cashier?.full_name ||
  t.created_by_name ||
  t.created_by?.full_name ||
  t.user_fullname ||
  t.user?.full_name ||
  '-'

const ReportTaxPage = () => {
  const service = InsightReportService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(() => activeOutlets()[0] || 'all')
  const [range, setRange] = useState(defaultRange)
  const [search, setSearch] = useState('')
  const [taxFilter, setTaxFilter] = useState('ALL')
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading, reload } = useReport(
    () =>
      fetchAll(service, {
        start_at: range.start,
        end_at: range.end,
        ob: 'created_at',
        d: 'DESC',
        ...(outlet !== 'all' ? { outlet_id: outlet, merchant_id: outlet } : {}),
        ...(keyword ? { search: keyword } : {})
      }),
    [outlet, range, keyword]
  )

  const all = data?.rows || []
  const active = all.filter((t) => !CANCELLED.includes(String(t.status).toUpperCase()))
  const rows = taxFilter === 'TAXED' ? active.filter((t) => taxOf(t) > 0) : active
  const sum = (pick) => rows.reduce((s, t) => s + pick(t), 0)
  const totals = { dpp: sum(subtotalOf), tax: sum(taxOf), grand: sum(totalOf) }
  const incomplete = data && data.total > all.length
  const paged = usePaged(rows)

  const outletName = (t) =>
    t.outlet?.outlet_name ||
    t.outlet_name ||
    t.merchant_name ||
    outlets.find((o) => [t.outlet_id, t.merchant_id].includes(o.id))?.name ||
    (outlet !== 'all' ? outlets.find((o) => o.id === outlet)?.name : '') ||
    '-'
  const scopeName = outlet === 'all' ? 'Semua Outlet' : outlets.find((o) => o.id === outlet)?.name
  const filename = `laporan-pajak-${range.start}-${range.end}`

  const toExcel = () =>
    exportExcel(`${filename}.xlsx`, 'Laporan Pajak', [
      ...rows.map((t, i) => ({
        No: i + 1,
        'Tanggal & Waktu': dateTime(t.created_at || t.booking_date),
        'No. Transaksi': numberOf(t),
        Outlet: outletName(t),
        'Sumber (OTA)': channelOf(t),
        'Pelanggan / Tamu': guestOf(t),
        'Produk / Item': productsOf(t),
        'No. Kamar': roomOf(t),
        Kasir: cashierOf(t),
        Status: t.status || '-',
        'DPP (Subtotal)': subtotalOf(t),
        Pajak: taxOf(t),
        Total: totalOf(t)
      })),
      { Status: 'TOTAL', 'DPP (Subtotal)': totals.dpp, Pajak: totals.tax, Total: totals.grand }
    ])

  const toPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    doc.setFontSize(15)
    doc.text('LAPORAN PAJAK PENJUALAN', 14, 15)
    doc.setFontSize(9)
    doc.text(`Outlet: ${scopeName || '-'}`, 14, 21)
    doc.text(`Periode: ${range.start} s/d ${range.end}`, 14, 26)
    doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 31)
    autoTable(doc, {
      startY: 36,
      head: [
        [
          'No',
          'Tanggal',
          'No. Transaksi',
          'Outlet',
          'Sumber',
          'Pelanggan',
          'Produk',
          'Kasir',
          'DPP',
          'Pajak',
          'Total'
        ]
      ],
      body: rows.map((t, i) => [
        i + 1,
        dateTime(t.created_at || t.booking_date),
        numberOf(t),
        outletName(t),
        channelOf(t),
        guestOf(t),
        productsOf(t),
        cashierOf(t),
        rupiah(subtotalOf(t)),
        rupiah(taxOf(t)),
        rupiah(totalOf(t))
      ]),
      foot: [
        [
          { content: 'TOTAL', colSpan: 8, styles: { halign: 'right' } },
          rupiah(totals.dpp),
          rupiah(totals.tax),
          rupiah(totals.grand)
        ]
      ],
      showFoot: 'lastPage',
      theme: 'striped',
      styles: { fontSize: 7.5, cellPadding: 1.8 }
    })
    doc.save(`${filename}.pdf`)
  }

  return (
    <PageShell
      title="Laporan Pajak"
      toolbar={
        <>
          <OutletSelect allValue="all" outlets={outlets} value={outlet} onChange={setOutlet} />
          <DateRange value={range} onChange={setRange} />
          <Filter
            label="Transaksi"
            value={taxFilter}
            onChange={setTaxFilter}
            options={[
              ['ALL', 'Semua Transaksi'],
              ['TAXED', 'Hanya Ada Pajak']
            ]}
          />
          <TextField
            size="small"
            placeholder="Cari no. nota / nama tamu"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </>
      }
      actions={
        <>
          <ExportButton label="Excel" disabled={loading || !rows.length} onClick={toExcel} />
          <ExportButton label="PDF" disabled={loading || !rows.length} onClick={toPdf} />
          <ReloadButton onClick={reload} loading={loading} />
        </>
      }
    >
      {incomplete && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Baru {angka(all.length)} dari {angka(data.total)} transaksi yang termuat, total belum
          lengkap. Persempit periode sebelum dipakai untuk pelaporan.
        </Alert>
      )}
      <Stats
        items={[
          [
            'Jumlah Transaksi',
            angka(rows.length),
            `${angka(all.length - active.length)} batal/kedaluwarsa tidak dihitung`
          ],
          ['DPP (Subtotal)', rupiah(totals.dpp), null, 'info.main'],
          ['Total Pajak', rupiah(totals.tax), null, 'success.main'],
          ['Total Omzet', rupiah(totals.grand), null, 'warning.main']
        ]}
      />
      <DataTable
        columns={[
          { label: 'Tanggal', render: (t) => dateTime(t.created_at || t.booking_date) },
          { label: 'No. Transaksi', render: numberOf },
          { label: 'Outlet', render: outletName },
          { label: 'Sumber', render: channelOf },
          { label: 'Kasir', render: cashierOf },
          { label: 'Pelanggan / Tamu', render: guestOf },
          { label: 'Produk / Item', render: productsOf },
          { label: 'Status', render: (t) => t.status || '-' },
          { label: 'DPP', align: 'right', render: (t) => rupiah(subtotalOf(t)) },
          { label: 'Pajak', align: 'right', render: (t) => rupiah(taxOf(t)) },
          { label: 'Total', align: 'right', render: (t) => rupiah(totalOf(t)) }
        ]}
        rows={paged.rows}
        loading={loading}
        rowKey={(t, i) => `${t.guid || t.id}-${i}`}
        empty="Tidak ada transaksi pada filter ini"
        pagination={paged.pagination}
      />
    </PageShell>
  )
}

export default ReportTaxPage
