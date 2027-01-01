/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import {
  Chip,
  IconButton,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { IconCash, IconSearch } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { angka, errorMessage, outletId, tanggal, today } from '@renderer/utils/format'

const InstalmentList = ({ type }) => {
  const isInvoice = type === 'invoice'
  const service = TradeService()
  const notifier = useNotifier()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [paying, setPaying] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      // Sama seperti web: cicilan faktur tidak difilter outlet_id
      const res = await service.getInstalments({
        p: page,
        ps: pageSize,
        type,
        ...(!isInvoice && { outlet_id: outletId() })
      })
      setRows(res.data || [])
      setTotal(res.meta?.totalCount || res.data?.length || 0)
    } catch (error) {
      console.error('Gagal memuat cicilan:', error)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [page, pageSize])

  const pay = async () => {
    setBusy(true)
    try {
      await service.payInstalment({
        installment_item_id: paying.guid,
        tanggal_pembayaran: today(),
        notes: ''
      })
      notifier.show({
        message: 'Sukses',
        description: 'Cicilan berhasil dibayar',
        severity: 'success'
      })
      setPaying(null)
      await load()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal membayar cicilan'),
        severity: 'error'
      })
    } finally {
      setBusy(false)
    }
  }

  const number = (row) => (isInvoice ? row.detail?.invoice_number : row.detail?.contract_number)
  const keyword = search.toLowerCase()
  const visible = rows.filter((row) =>
    [number(row), row.detail?.transaction_no, row.customer_detail?.full_name]
      .join(' ')
      .toLowerCase()
      .includes(keyword)
  )

  const columns = [
    { label: isInvoice ? 'Nomor Faktur' : 'Nomor Kontrak', render: (r) => number(r) || '-' },
    ...(isInvoice
      ? []
      : [{ label: 'ID Transaksi', render: (r) => r.detail?.transaction_no || '-' }]),
    {
      label: 'Tenor',
      render: (r) => (isInvoice ? r.tenor : r.detail?.tenor_cicilan) || '-'
    },
    { label: 'Total', align: 'right', render: (r) => angka(r.jumlah) },
    {
      label: 'Nama Pelanggan - No. HP',
      render: (r) => `${r.customer_detail?.full_name || '-'} - ${r.customer_detail?.phone || '-'}`
    }
  ]

  const renderItems = (row) => (
    <>
      <Typography variant="subtitle2" mb={1}>
        Rincian Cicilan
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Cicilan</TableCell>
            <TableCell>Jatuh Tempo</TableCell>
            <TableCell align="right">Jumlah</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Catatan</TableCell>
            <TableCell align="center">Aksi</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(row.items || []).map((item, index) => (
            <TableRow key={item.guid || item.id}>
              <TableCell>{index + 1}</TableCell>
              <TableCell>{tanggal(item.due_date)}</TableCell>
              <TableCell align="right">{angka(item.paid_amount)}</TableCell>
              <TableCell>
                <Chip
                  size="small"
                  color={item.status === 'WAITING_PAYMENT' ? 'warning' : 'success'}
                  label={item.status === 'WAITING_PAYMENT' ? 'Belum Bayar' : 'Sudah Bayar'}
                />
              </TableCell>
              <TableCell>{item.notes || '-'}</TableCell>
              <TableCell align="center">
                {item.status !== 'PAID' && (
                  <Tooltip title="Bayar">
                    <IconButton size="small" color="primary" onClick={() => setPaying(item)}>
                      <IconCash size={18} />
                    </IconButton>
                  </Tooltip>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  )

  return (
    <PageShell
      title={isInvoice ? 'Riwayat Cicilan Faktur' : 'Riwayat Transaksi Cicilan'}
      toolbar={
        <TextField
          size="small"
          placeholder="Cari nomor / pelanggan"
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
    >
      <DataTable
        columns={columns}
        rows={visible}
        loading={loading}
        empty="Belum ada data cicilan"
        renderExpand={renderItems}
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
      {paying && (
        <ConfirmDialog
          title="Konfirmasi Pembayaran"
          text={`Bayar cicilan jatuh tempo ${tanggal(paying.due_date)} sebesar Rp ${angka(paying.paid_amount)}?`}
          confirmLabel="Konfirmasi"
          loading={busy}
          onConfirm={pay}
          onClose={() => setPaying(null)}
        />
      )}
    </PageShell>
  )
}

export const TransactionInstalmentPage = () => <InstalmentList key="trx" type="transaction" />
export const InvoiceInstalmentPage = () => <InstalmentList key="inv" type="invoice" />
