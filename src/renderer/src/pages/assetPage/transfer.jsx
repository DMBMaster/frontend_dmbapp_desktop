import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconPlus } from '@tabler/icons-react'
import AssetService from '@renderer/services/assetService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { outletId } from '@renderer/utils/format'

const COLORS = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'error' }

const AssetTransferPage = () => {
  const navigate = useNavigate()
  const service = AssetService()
  const notify = useNotify()
  const current = outletId()
  const [status, setStatus] = useState('PENDING')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [decision, setDecision] = useState(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const { data, loading, reload } = useReport(
    () => service.getTransfers({ p: page, ps: pageSize, outlet_id: current, status }),
    [status, page, pageSize],
    { initial: { rows: [], meta: {} }, errorText: 'Gagal memuat transfer aset' }
  )
  const rows = data?.rows || []

  const open = (transfer, type) => {
    setNotes('')
    setDecision({ transfer, type })
  }

  const submit = async () => {
    setSaving(true)
    try {
      await service.decideTransfer(decision.transfer.guid, { status: decision.type, notes })
      notify.success(`Pengajuan berhasil ${decision.type === 'APPROVED' ? 'disetujui' : 'ditolak'}`)
      setDecision(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal memproses pengajuan')
    }
    setSaving(false)
  }

  return (
    <PageShell
      title="Transfer Aset"
      toolbar={
        <TextField
          select
          size="small"
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">Semua Status</MenuItem>
          {Object.keys(COLORS).map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => navigate('/asset/transfer/create')}
        >
          Buat Pengajuan
        </Button>
      }
    >
      <DataTable
        loading={loading}
        rows={rows}
        empty="Tidak ada data pengajuan."
        pagination={{
          page,
          pageSize,
          total: data?.meta?.totalCount ?? rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          { label: 'Aset', render: (r) => r.inventaris?.name_product || '-' },
          { label: 'Jumlah', key: 'qty', align: 'right' },
          { label: 'Dari Outlet', render: (r) => r.from_outlet?.outlet_name || '-' },
          { label: 'Ke Outlet', render: (r) => r.to_outlet?.outlet_name || '-' },
          {
            label: 'Status',
            render: (r) => <Chip size="small" color={COLORS[r.status]} label={r.status} />
          },
          { label: 'Catatan', key: 'notes' },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => {
              if (r.status !== 'PENDING') return null
              // Hanya outlet tujuan yang memutuskan
              if (r.from_outlet?.guid === current && r.to_outlet?.guid !== current) {
                return (
                  <Typography variant="caption" color="text.secondary">
                    Menunggu persetujuan outlet tujuan
                  </Typography>
                )
              }
              return (
                <Stack direction="row" gap={1} justifyContent="center">
                  <Button size="small" color="success" onClick={() => open(r, 'APPROVED')}>
                    Setujui
                  </Button>
                  <Button size="small" color="error" onClick={() => open(r, 'REJECTED')}>
                    Tolak
                  </Button>
                </Stack>
              )
            }
          }
        ]}
      />
      {decision && (
        <Dialog open onClose={() => setDecision(null)} maxWidth="xs" fullWidth>
          <DialogTitle>{decision.type === 'APPROVED' ? 'Setujui' : 'Tolak'} Pengajuan</DialogTitle>
          <DialogContent>
            <Typography mb={2}>
              {decision.transfer.inventaris?.name_product} ({decision.transfer.qty}) dari{' '}
              {decision.transfer.from_outlet?.outlet_name}
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Catatan (opsional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </DialogContent>
          <DialogActions>
            <Button color="inherit" onClick={() => setDecision(null)}>
              Batal
            </Button>
            <Button
              variant="contained"
              color={decision.type === 'APPROVED' ? 'success' : 'error'}
              disabled={saving}
              onClick={submit}
            >
              {decision.type === 'APPROVED' ? 'Setujui' : 'Tolak'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </PageShell>
  )
}

export default AssetTransferPage
