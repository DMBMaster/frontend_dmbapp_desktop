import { useState } from 'react'
import { Chip, Grid } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { angka, rupiah } from '@renderer/utils/format'
import { DateRange, OutletSelect, ReloadButton, Section, Stats } from '../shared/components'
import { useOutlets, useReport } from '../shared/hooks'
import { activeOutlets, defaultRange } from '../shared/utils'

const statusColor = (status) => {
  const s = String(status || '').toUpperCase()
  if (['PAID', 'SUCCESS'].includes(s)) return 'success'
  if (['WAITING_PAYMENT', 'SUBMIT'].includes(s)) return 'warning'
  if (['CANCEL', 'CANCELED', 'EXPIRED'].includes(s)) return 'error'
  return 'default'
}

const columns = [
  {
    label: 'Status',
    render: (r) => <Chip size="small" label={r.status} color={statusColor(r.status)} />
  },
  { label: 'Jumlah', align: 'right', render: (r) => angka(r.count) },
  { label: 'Nominal', align: 'right', render: (r) => rupiah(r.total) }
]

const ReportRevenuePage = () => {
  const service = InsightReportService()
  const outlets = useOutlets()
  const [selected, setSelected] = useState(activeOutlets)
  const [range, setRange] = useState(defaultRange)

  const { data, loading, reload } = useReport(
    async () =>
      (
        await service.getRevenueSummary({
          outlet_id: selected.join(',') || 'all',
          start_date: range.start,
          end_date: range.end
        })
      )?.data,
    [selected, range]
  )

  const closed = data?.cashier_closing?.closed || {}
  const open = data?.cashier_closing?.open || {}
  const sales = data?.transaction_sales || {}
  const invoice = data?.invoice_revenue || {}

  return (
    <PageShell
      title="Ringkasan Pendapatan"
      toolbar={
        <>
          <OutletSelect multiple outlets={outlets} value={selected} onChange={setSelected} />
          <DateRange value={range} onChange={setRange} />
        </>
      }
      actions={<ReloadButton onClick={reload} loading={loading} />}
    >
      <Stats
        items={[
          [
            'Penjualan (Transaksi)',
            rupiah(sales.paid_total),
            `${angka(sales.paid_count)} transaksi PAID`,
            'success.main'
          ],
          [
            'Pendapatan (Faktur)',
            rupiah(invoice.paid_total),
            `${angka(invoice.paid_count)} faktur PAID • Belum lunas ${rupiah(invoice.unpaid_total)}`,
            'primary.main'
          ],
          ['Sudah Tutup Kasir', rupiah(closed.total), `${angka(closed.count)} transaksi`],
          [
            'Belum Tutup Kasir',
            rupiah(open.total),
            `${angka(open.count)} transaksi belum closing`,
            'warning.main'
          ]
        ]}
      />
      <Grid container spacing={2}>
        {[
          ['Sudah Tutup Kasir', closed.by_status],
          ['Belum Tutup Kasir', open.by_status],
          ['Penjualan per Status (Transaksi)', sales.by_status],
          ['Pendapatan per Status (Faktur)', invoice.by_status]
        ].map(([title, rows]) => (
          <Grid key={title} size={{ xs: 12, md: 6 }}>
            <Section title={title} sx={{ mb: 0 }}>
              <DataTable
                columns={columns}
                rows={rows || []}
                loading={loading}
                rowKey={(r) => r.status}
              />
            </Section>
          </Grid>
        ))}
      </Grid>
    </PageShell>
  )
}

export default ReportRevenuePage
