/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { IconBan, IconEdit, IconEye, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { usePermissions } from '@renderer/store/usePermission'
import { userRole } from '@renderer/utils/config'
import { angka, errorMessage, outletId, tanggal } from '@renderer/utils/format'
import InvoiceStatus from './status'

const Stat = ({ label, value, color }) => (
  <Grid size={{ xs: 6, md: 3 }}>
    <Card variant="outlined" sx={{ borderLeft: 4, borderLeftColor: `${color}.main` }}>
      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h5" fontWeight={800}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  </Grid>
)

export const InvoicePage = () => {
  const navigate = useNavigate()
  const service = TradeService()
  const notifier = useNotifier()
  const permissions = usePermissions(userRole)

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [confirm, setConfirm] = useState(null) // {type, invoice}
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await service.getInvoices({
        p: page,
        ps: pageSize,
        outlet_id: outletId(),
        ob: 'created_at',
        d: 'DESC',
        ...(search && { search }),
        ...(start && end && { start_at: start, end_at: end })
      })
      setRows(res.data || [])
      setTotal(res.meta?.totalCount || res.data?.length || 0)
    } catch (error) {
      console.error('Gagal memuat faktur:', error)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(load, 300)
    return () => clearTimeout(timer)
  }, [page, pageSize, search, start, end])

  const runConfirm = async () => {
    const { type, invoice } = confirm
    setBusy(true)
    try {
      if (type === 'cancel') {
        await service.updateInvoice(invoice.guid, { status: 'CANCEL', transaction_guid: [] })
      } else {
        await service.deleteInvoice(invoice.guid)
      }
      notifier.show({
        message: 'Sukses',
        description: type === 'cancel' ? 'Faktur dibatalkan' : 'Faktur dihapus',
        severity: 'success'
      })
      await load()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal memproses faktur'),
        severity: 'error'
      })
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const action = (title, icon, onClick, color = 'default') => (
    <Tooltip title={title}>
      <IconButton size="small" color={color} onClick={onClick}>
        {icon}
      </IconButton>
    </Tooltip>
  )

  const columns = [
    { label: 'No', key: 'invoice_number' },
    { label: 'Nama', key: 'name' },
    { label: 'Waktu Terbit', render: (r) => tanggal(r.transaction_date) },
    { label: 'Bill From', key: 'from_company_name' },
    { label: 'Bill To', key: 'to_company_name' },
    { label: 'Total', align: 'right', render: (r) => angka(r.sum_grand_total) },
    { label: 'Status', render: (r) => <InvoiceStatus status={r.status} /> },
    { label: 'Due Date', render: (r) => tanggal(r.due_date) },
    { label: 'Waktu Input', key: 'created_at' },
    {
      label: 'Aksi',
      align: 'center',
      render: (r) => (
        <Stack direction="row" justifyContent="center">
          {action('Lihat Faktur', <IconEye size={16} />, () =>
            navigate(`/transaction/invoice/detail/${r.guid}`)
          )}
          {r.status !== 'CANCEL' &&
            action(
              'Batalkan Faktur',
              <IconBan size={16} />,
              () => setConfirm({ type: 'cancel', invoice: r }),
              'warning'
            )}
          {r.status === 'WAITING_PAYMENT' &&
            permissions.update &&
            action('Edit Faktur', <IconEdit size={16} />, () =>
              navigate(`/transaction/invoice/edit/${r.guid}`)
            )}
          {r.status === 'WAITING_PAYMENT' &&
            permissions.delete &&
            action(
              'Hapus Faktur',
              <IconTrash size={16} />,
              () => setConfirm({ type: 'delete', invoice: r }),
              'error'
            )}
        </Stack>
      )
    }
  ]

  const reset = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  return (
    <PageShell
      title="Daftar Faktur"
      toolbar={
        <>
          <TextField
            size="small"
            placeholder="Cari nama / nomor faktur"
            value={search}
            onChange={reset(setSearch)}
            sx={{ minWidth: 260 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconSearch size={16} />
                </InputAdornment>
              )
            }}
          />
          <TextField
            size="small"
            type="date"
            label="Dari"
            value={start}
            onChange={reset(setStart)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            size="small"
            type="date"
            label="Sampai"
            value={end}
            onChange={reset(setEnd)}
            InputLabelProps={{ shrink: true }}
          />
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={16} />}
          onClick={() => navigate('/transaction/invoice/create')}
        >
          Buat Invoice Baru
        </Button>
      }
    >
      <Grid container spacing={1.5} mb={2}>
        <Stat label="Total" value={rows.length} color="primary" />
        <Stat
          label="Pengiriman"
          value={rows.filter((r) => r.delivery_order?.status === '1').length}
          color="secondary"
        />
        <Stat
          label="Diterima"
          value={rows.filter((r) => r.delivery_order?.status === '2').length}
          color="success"
        />
        <Stat
          label="Belum Bayar"
          value={rows.filter((r) => r.status === 'WAITING_PAYMENT').length}
          color="warning"
        />
      </Grid>
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada data faktur / invoice"
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
      {confirm && (
        <ConfirmDialog
          title={confirm.type === 'cancel' ? 'Konfirmasi Pembatalan Faktur' : 'Konfirmasi Hapus'}
          text={
            confirm.type === 'cancel'
              ? `Batalkan faktur ${confirm.invoice.invoice_number}? Transaksi yang terhubung dengan faktur ini juga akan otomatis dibatalkan.`
              : `Hapus faktur ${confirm.invoice.invoice_number}?`
          }
          color="error"
          confirmLabel={confirm.type === 'cancel' ? 'Batalkan Faktur' : 'Hapus'}
          loading={busy}
          onConfirm={runConfirm}
          onClose={() => setConfirm(null)}
        />
      )}
    </PageShell>
  )
}
