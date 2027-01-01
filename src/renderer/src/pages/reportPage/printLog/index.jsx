/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography
} from '@mui/material'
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
import { useOutlets, useReport } from '../shared/hooks'
import { defaultRange, exportExcel } from '../shared/utils'

const dateTime = (v) => {
  const date = new Date(v && typeof v === 'object' ? v.date : v)
  return isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
}
const numberOf = (t) => t.transaction_no || t.code || '-'
const guestOf = (t) => t.reservation_name || t.customer_name || t.guest_name || '-'
const cashierOf = (t) =>
  t.cashier_name || t.created_by_name || t.created_by?.full_name || t.user_fullname || '-'
const totalOf = (t) => Number(t.grand_total || t.total || 0)

const localLogs = () => {
  try {
    return JSON.parse(localStorage.getItem('dmb_print_logs') || '{}')
  } catch {
    return {}
  }
}

// Jumlah & riwayat cetak dari log server, atribut transaksi, dan catatan POS di perangkat ini
const printInfo = (trx, logs) => {
  const server = logs[String(trx.guid || trx.id)] || logs[String(trx.transaction_no || trx.code)]
  let count = server?.count || 0
  if (typeof trx.print_count === 'number') count = Math.max(count, trx.print_count)
  else if (typeof trx.reprint_count === 'number') count = Math.max(count, trx.reprint_count + 1)
  if (Array.isArray(trx.print_logs)) count = Math.max(count, trx.print_logs.length)
  const id = String(trx.guid || trx.id)
  count = Math.max(count, Number(localStorage.getItem(`receipt_print_count_${id}`) || 0))
  const history = [...(server?.history || []), ...(trx.print_logs || [])]
  return { count, history: history.length ? history : localLogs()[id]?.history || [] }
}

const toLogMap = (list) =>
  list.reduce((map, l) => {
    const key = String(l.transaction_id || l.transaction_guid || l.transaction_no || l.id)
    map[key] ??= { count: 0, history: [] }
    map[key].count = Math.max(map[key].count, Number(l.print_count || l.count || 1))
    map[key].history.push({
      timestamp: l.printed_at || l.created_at,
      cashier: l.cashier_name || l.user_fullname || l.created_by_name || '-',
      type: l.print_type || 'Struk Thermal'
    })
    return map
  }, {})

const CountChip = ({ count }) => (
  <Chip
    size="small"
    color={count === 0 ? 'default' : count === 1 ? 'success' : count === 2 ? 'warning' : 'error'}
    label={count === 0 ? '0x (Belum Cetak)' : count === 1 ? '1x (Original)' : `${count}x (Reprint)`}
  />
)

const ReportPrintLogPage = () => {
  const service = InsightReportService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState('all')
  const [range, setRange] = useState(defaultRange)
  const [search, setSearch] = useState('')
  const [printFilter, setPrintFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [detail, setDetail] = useState(null)
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading, reload } = useReport(async () => {
    const filter = {
      start_at: range.start,
      end_at: range.end,
      ...(outlet !== 'all' ? { outlet_id: outlet } : {})
    }
    const [trx, logs] = await Promise.all([
      service.getTaxTransactions({
        ...filter,
        p: page,
        ps: pageSize,
        ob: 'created_at',
        d: 'DESC',
        ...(keyword ? { search: keyword } : {})
      }),
      service.getPrintLogs(filter).catch(() => null)
    ])
    const logList = Array.isArray(logs?.data) ? logs.data : Array.isArray(logs) ? logs : []
    return {
      rows: trx?.data || [],
      total: trx?.meta?.totalCount ?? trx?.meta?.total,
      logs: toLogMap(logList),
      logFailed: logs === null
    }
  }, [outlet, range, page, pageSize, keyword])

  const all = (data?.rows || []).map((t) => ({ ...t, print: printInfo(t, data.logs) }))
  const rows = all.filter(
    ({ print }) =>
      printFilter === 'all' ||
      (printFilter === 'printed' && print.count === 1) ||
      (printFilter === 'reprinted' && print.count > 1) ||
      (printFilter === 'unprinted' && print.count === 0)
  )
  const total = Number(data?.total ?? all.length)
  const count = (test) => angka(all.filter((t) => test(t.print.count)).length)
  const outletName = (t) =>
    t.outlet?.outlet_name ||
    t.outlet_name ||
    t.merchant_name ||
    outlets.find((o) => o.id === (t.outlet_id || outlet))?.name ||
    '-'
  const filename = `laporan-cetak-struk-${range.start}-${range.end}`
  const table = rows.map((t, i) => [
    i + 1,
    dateTime(t.created_at || t.booking_date),
    numberOf(t),
    outletName(t),
    cashierOf(t),
    guestOf(t),
    totalOf(t),
    t.print.count
  ])
  const header = [
    'No',
    'Tanggal',
    'No. Transaksi',
    'Outlet',
    'Kasir',
    'Pelanggan',
    'Total',
    'Jumlah Cetak'
  ]

  const toExcel = () =>
    exportExcel(
      `${filename}.xlsx`,
      'Cetak Struk',
      table.map((row) => Object.fromEntries(header.map((h, i) => [h, row[i]])))
    )
  const toPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    doc.setFontSize(15)
    doc.text('LAPORAN FREKUENSI CETAK STRUK', 14, 15)
    doc.setFontSize(9)
    doc.text(`Periode: ${range.start} s/d ${range.end} (halaman ${page})`, 14, 22)
    autoTable(doc, {
      startY: 28,
      head: [header],
      body: table.map((row) => row.map((v, i) => (i === 6 ? rupiah(v) : v))),
      styles: { fontSize: 8 }
    })
    doc.save(`${filename}.pdf`)
  }

  return (
    <PageShell
      title="Laporan Cetak Struk"
      toolbar={
        <>
          <OutletSelect
            allValue="all"
            outlets={outlets}
            value={outlet}
            onChange={(v) => {
              setOutlet(v)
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
          <Filter
            label="Status Cetak"
            value={printFilter}
            onChange={setPrintFilter}
            options={[
              ['all', 'Semua'],
              ['printed', 'Original (1x)'],
              ['reprinted', 'Dicetak Ulang'],
              ['unprinted', 'Belum Dicetak']
            ]}
          />
          <TextField
            size="small"
            placeholder="Cari no. transaksi / pelanggan"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </>
      }
      actions={
        <>
          <ExportButton label="Excel" disabled={!rows.length} onClick={toExcel} />
          <ExportButton label="PDF" disabled={!rows.length} onClick={toPdf} />
          <ReloadButton onClick={reload} loading={loading} />
        </>
      }
    >
      {data?.logFailed && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Log cetak dari server gagal dimuat, angka cetak bisa lebih rendah dari sebenarnya.
        </Alert>
      )}
      <Stats
        items={[
          ['Total Transaksi', angka(total), 'Sesuai periode', 'primary.main'],
          ['Original (1x)', count((c) => c === 1), 'Halaman ini', 'success.main'],
          ['Dicetak Ulang', count((c) => c > 1), 'Halaman ini', 'warning.main'],
          ['Belum Dicetak', count((c) => c === 0), 'Halaman ini']
        ]}
      />
      <DataTable
        columns={[
          { label: 'Tanggal', render: (t) => dateTime(t.created_at || t.booking_date) },
          { label: 'No. Nota', render: (t) => <b>{numberOf(t)}</b> },
          { label: 'Outlet', render: outletName },
          { label: 'Kasir', render: cashierOf },
          { label: 'Pelanggan / Tamu', render: guestOf },
          { label: 'Total', align: 'right', render: (t) => rupiah(totalOf(t)) },
          {
            label: 'Frekuensi Cetak',
            align: 'center',
            render: (t) => <CountChip count={t.print.count} />
          },
          {
            label: 'Riwayat',
            align: 'center',
            render: (t) => (
              <Button size="small" onClick={() => setDetail(t)}>
                Lihat
              </Button>
            )
          }
        ]}
        rows={rows}
        loading={loading}
        rowKey={(t, i) => `${t.guid || t.id}-${i}`}
        empty="Belum ada transaksi pada filter ini"
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />

      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Riwayat Cetak Struk</DialogTitle>
        {detail && (
          <DialogContent dividers>
            <Typography variant="h6">{numberOf(detail)}</Typography>
            <Typography variant="body2" mb={2}>
              {guestOf(detail)} • {rupiah(totalOf(detail))} • dicetak {detail.print.count} kali
            </Typography>
            {detail.last_printed_at && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Terakhir: {dateTime(detail.last_printed_at)} oleh {detail.last_printed_by || '-'}
              </Alert>
            )}
            <Stack gap={1}>
              {detail.print.history.map((h, i) => (
                <Typography key={i} variant="body2">
                  Cetak ke-{i + 1} ({h.type || 'Struk Thermal'}) • {dateTime(h.timestamp)} •{' '}
                  {h.cashier || '-'}
                </Typography>
              ))}
              {!detail.print.history.length && (
                <Typography color="text.secondary">Tidak ada rincian waktu cetak.</Typography>
              )}
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setDetail(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>
    </PageShell>
  )
}

export default ReportPrintLogPage
