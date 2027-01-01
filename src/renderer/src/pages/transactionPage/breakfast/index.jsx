import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Chip, IconButton, TextField, Tooltip } from '@mui/material'
import { IconEye, IconPlus } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import BookingService from '@renderer/services/bookingService'
import { angka, tanggal } from '@renderer/utils/format'

const BreakfastListPage = () => {
  const navigate = useNavigate()
  const service = BookingService()
  const [search, setSearch] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const { data, loading } = useReport(
    () =>
      service.getBreakfasts({
        p: page,
        ps: pageSize,
        ...(search && { search }),
        ...(start && end && { start_at: start, end_at: end })
      }),
    [search, start, end, page, pageSize],
    { errorText: 'Gagal memuat daftar breakfast' }
  )

  const filter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  const columns = [
    { label: 'No', key: 'no', render: (_row, i) => (page - 1) * pageSize + i + 1 },
    {
      label: 'No. Transaksi',
      key: 'trx',
      render: (row) => row.transaction_item?.transaction?.transaction_no || '-'
    },
    { label: 'Produk', key: 'product', render: (row) => row.transaction_item?.name || '-' },
    { label: 'Kamar', key: 'room', render: (row) => row.transaction_item?.no_room || '-' },
    {
      label: 'Kategori',
      key: 'category',
      render: (row) => row.transaction_item?.category_product || '-'
    },
    {
      label: 'Harga',
      key: 'price',
      align: 'right',
      render: (row) => angka(row.transaction_item?.price)
    },
    {
      label: 'Status',
      key: 'status',
      render: (row) => {
        const paid = row.transaction_item?.transaction?.status === 'PAID'
        return (
          <Chip
            size="small"
            color={paid ? 'success' : 'warning'}
            label={paid ? 'Paid' : 'Unpaid'}
          />
        )
      }
    },
    { label: 'Tanggal Breakfast', key: 'date', render: (row) => tanggal(row.breakfast_date) },
    {
      label: 'Klaim',
      key: 'claim',
      render: (row) => (
        <Chip
          size="small"
          variant="outlined"
          color={row.claim_status === 'claimed' ? 'success' : 'default'}
          label={row.claim_status === 'claimed' ? 'Claimed' : 'Unclaimed'}
        />
      )
    },
    {
      label: 'Aksi',
      key: 'action',
      align: 'center',
      render: (row) => (
        <Tooltip title="Lihat">
          <IconButton
            size="small"
            onClick={() => navigate(`/transaction/breakfast/detail/${row.guid}`)}
          >
            <IconEye size={18} />
          </IconButton>
        </Tooltip>
      )
    }
  ]

  return (
    <PageShell
      title="Daftar Breakfast"
      toolbar={
        <>
          <TextField
            size="small"
            label="Cari berdasarkan nama faktur, nomor faktur"
            value={search}
            onChange={filter(setSearch)}
            sx={{ minWidth: 320 }}
          />
          <TextField
            size="small"
            type="date"
            label="Tanggal Mulai"
            value={start}
            onChange={filter(setStart)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            size="small"
            type="date"
            label="Tanggal Akhir"
            value={end}
            onChange={filter(setEnd)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => navigate('/transaction/invoice/create')}
        >
          Buat Breakfast Baru
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={data?.data || []}
        loading={loading}
        pagination={{
          page,
          pageSize,
          total: data?.meta?.totalCount || 0,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />
    </PageShell>
  )
}

export default BreakfastListPage
