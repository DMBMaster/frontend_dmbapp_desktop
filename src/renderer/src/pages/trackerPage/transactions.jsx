import { useState } from 'react'
import { Chip } from '@mui/material'
import DataTable from '@renderer/components/shared/DataTable'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import TrackerService from '@renderer/services/trackerService'
import { angka, tanggal } from '@renderer/utils/format'

const TrackerTransactionsPage = () => {
  const service = TrackerService()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const { data, loading } = useReport(
    async () => {
      const { rows, meta } = await service.getTransactions({ p: page, ps: pageSize })
      return { rows, total: meta.totalCount ?? rows.length }
    },
    [page, pageSize],
    { initial: { rows: [], total: 0 }, errorText: 'Gagal memuat transaksi tracker' }
  )

  return (
    <PageShell title="Transaksi Tracker">
      <DataTable
        loading={loading}
        rows={data.rows}
        empty="Belum ada transaksi"
        pagination={{ page, pageSize, total: data.total, onPage: setPage, onPageSize: setPageSize }}
        columns={[
          { label: 'Tanggal', render: (row) => tanggal(row.created_at) },
          {
            label: 'Item',
            render: (row) =>
              row.tracker_item?.name ||
              row.item?.name ||
              row.item_name ||
              row.tracker_item_id ||
              '-'
          },
          {
            label: 'Jenis',
            render: (row) => <Chip size="small" label={row.type || '-'} variant="outlined" />
          },
          { label: 'Jumlah', align: 'right', render: (row) => angka(Number(row.qty) || 0) },
          { label: 'Catatan', render: (row) => row.notes || '-' }
        ]}
      />
    </PageShell>
  )
}

export default TrackerTransactionsPage
