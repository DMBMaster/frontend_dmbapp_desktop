import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { IconCheck, IconExternalLink, IconEye, IconRefresh } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import OperationService from '@renderer/services/operationService'
import { rupiah } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const PORTAL = 'https://satu.dmbapp.cloud/vendor-portal/rfq'
const STATUS = {
  APPROVED: ['success', 'Disetujui (Approved)'],
  QUOTED: ['primary', 'Penawaran Masuk (Quoted)'],
  REVISION_REQUESTED: ['warning', 'Minta Revisi'],
  REJECTED: ['error', 'Ditolak']
}

const statusChip = (status) => {
  const [color, label] = STATUS[status] || ['default', 'Menunggu Penawaran']
  return <Chip size="small" color={color} label={label} />
}

const itemColumns = [
  {
    label: 'Barang',
    render: (i) => (
      <>
        <b>{i.product_name}</b>
        {i.notes && <div>{i.notes}</div>}
      </>
    )
  },
  { label: 'Qty', key: 'qty', align: 'center' },
  { label: 'Satuan', render: (i) => i.satuan || 'PCS' },
  { label: 'Harga Satuan', render: (i) => rupiah(i.unit_price) },
  { label: 'Total', align: 'right', render: (i) => <b>{rupiah(i.total_price)}</b> }
]

export const SupplierQuotationPage = () => {
  const service = OperationService()
  const notify = useNotify()
  const [status, setStatus] = useState('ALL')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [approving, setApproving] = useState(false)
  const request = useRef(0)

  const load = useCallback(async () => {
    const id = ++request.current
    setLoading(true)
    try {
      const data = await service.getQuotations(status)
      if (id === request.current) setRows(Array.isArray(data) ? data : [])
    } catch (error) {
      if (id === request.current) notify.error(error, 'Gagal memuat penawaran supplier')
    } finally {
      if (id === request.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  const approve = async () => {
    setApproving(true)
    try {
      await service.approveQuotation(detail.id)
      notify.success('Penawaran harga supplier disetujui')
      setDetail(null)
      load()
    } catch (error) {
      notify.error(error, 'Gagal menyetujui penawaran')
    } finally {
      setApproving(false)
      setConfirming(false)
    }
  }

  const columns = [
    { label: 'No RFQ / SQ', render: (r) => <b>{r.rfq_number}</b> },
    { label: 'Ref No PR', key: 'pr_number' },
    {
      label: 'Supplier',
      render: (r) => (
        <>
          <b>{r.supplier_name}</b>
          <div>{r.supplier_phone || '-'}</div>
        </>
      )
    },
    { label: 'Total Penawaran', render: (r) => <b>{rupiah(r.grand_total)}</b> },
    { label: 'Status', render: (r) => statusChip(r.status) },
    {
      label: 'Revisi',
      render: (r) => (
        <Chip size="small" variant="outlined" label={`Rev #${r.revision_count || 0}`} />
      )
    },
    { label: 'Estimasi Kirim', render: (r) => r.delivery_date?.split('T')[0] || '-' },
    {
      label: 'Aksi',
      render: (r) => (
        <Box display="flex">
          <Tooltip title="Lihat Rincian & Persetujuan">
            <IconButton color="primary" onClick={() => setDetail(r)}>
              <IconEye size={20} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Buka Portal Supplier">
            <IconButton onClick={() => window.open(`${PORTAL}/${r.token}`, '_blank')}>
              <IconExternalLink size={20} />
            </IconButton>
          </Tooltip>
        </Box>
      )
    }
  ]

  return (
    <PageShell
      title="Penawaran Harga Supplier (SQ / QO)"
      toolbar={
        <TextField
          select
          size="small"
          label="Filter Status Dokumen"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          sx={{ minWidth: 260 }}
        >
          <MenuItem value="ALL">Semua Status</MenuItem>
          <MenuItem value="PENDING">Menunggu Input Supplier</MenuItem>
          <MenuItem value="QUOTED">Penawaran Masuk (Quoted)</MenuItem>
          <MenuItem value="APPROVED">Disetujui (Approved)</MenuItem>
        </TextField>
      }
      actions={
        <Button startIcon={<IconRefresh size={18} />} onClick={load} disabled={loading}>
          Refresh
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada dokumen penawaran harga supplier (RFQ / SQ)."
      />

      {detail && (
        <Dialog open onClose={() => !approving && setDetail(null)} maxWidth="md" fullWidth>
          <DialogTitle>Rincian Penawaran Supplier: {detail.rfq_number}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Stack direction="row" justifyContent="space-between">
                <Box>
                  <Typography variant="body1" fontWeight={700}>
                    {detail.supplier_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {detail.supplier_email || '-'}
                  </Typography>
                </Box>
                <Box>{statusChip(detail.status)}</Box>
              </Stack>
              {detail.supplier_notes && (
                <Box p={2} border={1} borderColor="divider" borderRadius={2}>
                  <Typography variant="caption" color="primary.main">
                    Catatan dari Supplier:
                  </Typography>
                  <Typography variant="body2">{detail.supplier_notes}</Typography>
                </Box>
              )}
              <DataTable
                columns={itemColumns}
                rows={detail.items || []}
                rowKey={(_i, index) => index}
              />
              <Box alignSelf="flex-end" minWidth={260}>
                {[
                  ['Subtotal', detail.sub_total],
                  ['Pajak (PPN)', detail.tax],
                  ['Grand Total', detail.grand_total]
                ].map(([label, value]) => (
                  <Stack key={label} direction="row" justifyContent="space-between" gap={3}>
                    <Typography>{label}</Typography>
                    <Typography fontWeight={700}>{rupiah(value)}</Typography>
                  </Stack>
                ))}
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button color="inherit" onClick={() => setDetail(null)}>
              Tutup
            </Button>
            {detail.status === 'QUOTED' && (
              <Button
                variant="contained"
                color="success"
                startIcon={<IconCheck size={18} />}
                disabled={approving}
                onClick={() => setConfirming(true)}
              >
                Setujui Penawaran (Approve QO)
              </Button>
            )}
          </DialogActions>
        </Dialog>
      )}

      {confirming && (
        <ConfirmDialog
          title="Setujui Penawaran?"
          text="Harga dan supplier akan otomatis masuk ke Permintaan Pembelian."
          confirmLabel="Setujui"
          color="success"
          loading={approving}
          onConfirm={approve}
          onClose={() => !approving && setConfirming(false)}
        />
      )}
    </PageShell>
  )
}
