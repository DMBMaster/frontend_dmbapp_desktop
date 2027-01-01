import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  InputAdornment,
  Link,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField
} from '@mui/material'
import { IconPlus, IconSearch } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import TradeService from '@renderer/services/tradeService'
import { angka, outletId } from '@renderer/utils/format'

const waktu = (value) => (value ? new Date(value).toLocaleString('id-ID') : '-')

export const ReturnPage = () => {
  const navigate = useNavigate()
  const service = TradeService()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await service.getRefunds({ p: page, ps: pageSize, outlet_id: outletId() })
        setRows(res.data || [])
        setTotal(res.meta?.totalCount || res.data?.length || 0)
      } catch (error) {
        console.error('Gagal memuat pengembalian:', error)
        setRows([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [page, pageSize])

  const keyword = search.toLowerCase()
  const visible = rows.filter((r) =>
    [r.no_refund, r.trx_detail?.transaction_no].join(' ').toLowerCase().includes(keyword)
  )

  const columns = [
    { label: 'Nomor', key: 'no_refund' },
    { label: 'ID Transaksi', render: (r) => r.trx_detail?.transaction_no || '-' },
    { label: 'Tanggal', render: (r) => waktu(r.created_at) },
    { label: 'Item', align: 'right', render: (r) => r.items?.length ?? 0 },
    { label: 'Total', align: 'right', render: (r) => angka(r.total_refund) },
    { label: 'Alasan', key: 'reason' },
    { label: 'Catatan', key: 'notes' },
    {
      label: 'Lampiran',
      render: (r) =>
        r.attachment ? (
          <Link component="button" onClick={() => window.open(r.attachment, '_blank')}>
            Lihat
          </Link>
        ) : (
          '-'
        )
    }
  ]

  return (
    <PageShell
      title="Pengembalian"
      toolbar={
        <TextField
          size="small"
          placeholder="Cari nomor / transaksi"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconSearch size={16} />
              </InputAdornment>
            )
          }}
        />
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={16} />}
          onClick={() => navigate('/transaction/return/create')}
        >
          Buat Pengembalian
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={visible}
        loading={loading}
        empty="Belum ada data pengembalian"
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
        renderExpand={(row) => (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nama</TableCell>
                <TableCell>Satuan</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Sub Total</TableCell>
                <TableCell>Catatan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(row.items || []).map((item) => (
                <TableRow key={item.guid}>
                  <TableCell>{item.product?.product_name || '-'}</TableCell>
                  <TableCell>{item.product?.satuan?.name || '-'}</TableCell>
                  <TableCell align="right">{item.qty}</TableCell>
                  <TableCell align="right">{angka(item.amount)}</TableCell>
                  <TableCell>{item.notes || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      />
    </PageShell>
  )
}
