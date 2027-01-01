import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Chip, TextField } from '@mui/material'
import { IconFileText, IconPlus } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import OperationService from '@renderer/services/operationService'
import { outletId, tanggal } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { timeDebounce } from '@renderer/utils/config'

const columns = [
  {
    label: 'No. Faktur / Surat Jalan',
    render: (r) => (
      <>
        <b>{r.no_facture || '-'}</b>
        {r.pre_order?.nomor && <div>Ref PO: {r.pre_order.nomor}</div>}
      </>
    )
  },
  { label: 'Tanggal Masuk', render: (r) => tanggal(r.date || r.created_at) },
  {
    label: 'Supplier / Pengirim',
    render: (r) => r.suplier?.name || r.supplier?.name || 'Supplier Umum'
  },
  {
    label: 'Jumlah Item Fisik',
    render: (r) => (
      <Chip size="small" color="info" variant="outlined" label={`${r.items?.length || 0} Item`} />
    )
  },
  { label: 'Catatan Gudang', render: (r) => r.notes || '-' },
  {
    label: 'Bukti Surat Jalan',
    render: (r) =>
      r.receipt ? (
        <Button
          size="small"
          startIcon={<IconFileText size={16} />}
          onClick={() => window.open(r.receipt, '_blank')}
        >
          Lihat Foto
        </Button>
      ) : (
        '-'
      )
  },
  {
    label: 'Status',
    render: () => <Chip size="small" color="success" label="Diterima di Gudang" />
  }
]

export const ReceivePage = () => {
  const navigate = useNavigate()
  const notify = useNotify()
  const service = OperationService()
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await service.getReceives({
          p: page,
          ps: pageSize,
          outlet_id: outletId(),
          category: 'receive',
          ob: 'id',
          d: 'DESC',
          ...(search ? { search } : {})
        })
        if (!active) return
        setRows(res.data || [])
        setTotal(res.meta?.totalCount ?? (res.data || []).length)
      } catch (error) {
        if (active) notify.error(error, 'Gagal memuat penerimaan barang')
      } finally {
        if (active) setLoading(false)
      }
    }, timeDebounce)
    return () => {
      active = false
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, search])

  return (
    <PageShell
      title="Penerimaan Barang (Goods Receipt)"
      toolbar={
        <TextField
          size="small"
          label="Cari No. Faktur / Surat Jalan"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          sx={{ minWidth: 300 }}
        />
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => navigate('/inventory/receive/create')}
        >
          Terima Barang Baru (Surat Jalan)
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada riwayat penerimaan barang fisik."
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
    </PageShell>
  )
}
