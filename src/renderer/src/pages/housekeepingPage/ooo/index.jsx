/* eslint-disable react/prop-types */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Autocomplete,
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
import { IconUpload } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import HousekeepingService from '@renderer/services/housekeepingService'
import { useNotify } from '@renderer/utils/useNotify'
import { tanggal } from '@renderer/utils/format'

const STATUS = {
  on_progress: ['warning', 'On Progress'],
  waiting_inspection: ['info', 'Menunggu Inspeksi'],
  done: ['success', 'Fix (VD)']
}

const ACTIONS = {
  waiting_inspection: ['Ajukan Inspeksi', 'Catatan untuk Manager/SPV'],
  done: ['Approve Inspeksi (kamar menjadi VD)', 'Catatan inspeksi'],
  on_progress: ['Tolak & Kembalikan ke On Progress', 'Alasan penolakan']
}

const HandleDialog = ({ order, onClose, onDone }) => {
  const service = HousekeepingService()
  const notify = useNotify()
  const [handler, setHandler] = useState(null)
  const [notes, setNotes] = useState('')
  const [finish, setFinish] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const { data: employees } = useReport(() => service.getEmployees(), [], {
    errorText: 'Gagal memuat karyawan'
  })

  const submit = async () => {
    const name = typeof handler === 'string' ? handler.trim() : handler?.employee_name
    if (!files.length || !notes.trim() || !name) {
      return notify.warning('Lengkapi petugas, catatan, dan foto')
    }
    setBusy(true)
    try {
      const uploaded = []
      for (const file of files) uploaded.push(await service.uploadPhoto(file))
      await service.assignHandler({
        out_of_order_id: order.guid,
        handleby_id: typeof handler === 'string' ? null : handler.id,
        handleby_name: name,
        notes: notes.trim(),
        finish_target: finish,
        file: uploaded
      })
      notify.success('OOO berhasil diupdate')
      onDone()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan')
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} maxWidth="xs" fullWidth>
      <DialogTitle>Handle By - Kamar {order.room?.room_no}</DialogTitle>
      <DialogContent dividers>
        <Stack gap={2}>
          <Typography variant="body2">
            {order.no_order} · Mulai {tanggal(order.start_date)} · Dilaporkan{' '}
            {order.informby_name || '-'}
          </Typography>
          <Autocomplete
            freeSolo
            options={employees || []}
            getOptionLabel={(o) => (typeof o === 'string' ? o : o.employee_name || '')}
            onChange={(_e, value) => setHandler(value)}
            onInputChange={(_e, value, reason) => reason === 'input' && setHandler(value)}
            renderInput={(params) => (
              <TextField {...params} label="Petugas (pilih atau ketik nama)" />
            )}
          />
          <TextField
            multiline
            rows={2}
            label="Catatan Kerusakan"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <TextField
            type="date"
            label="Target Selesai"
            value={finish}
            onChange={(e) => setFinish(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Button component="label" variant="outlined" startIcon={<IconUpload size={18} />}>
            {files.length ? `${files.length} foto dipilih` : 'Pilih Foto'}
            <input
              hidden
              multiple
              type="file"
              accept="image/*"
              onChange={(e) => setFiles([...e.target.files])}
            />
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={submit} disabled={busy}>
          {busy ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const OutOfOrderPage = () => {
  const navigate = useNavigate()
  const notify = useNotify()
  const service = HousekeepingService()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [handling, setHandling] = useState(null)
  const [action, setAction] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    () => service.getOrders({ p: page, ps: pageSize }),
    [page, pageSize],
    { errorText: 'Gagal memuat data Out of Order' }
  )

  const ask = (order, status) => {
    setNote('')
    setAction({ order, status })
  }

  const confirm = async () => {
    setBusy(true)
    try {
      await service.setStatus(action.order.guid, action.status, note)
      notify.success('Status OOO diperbarui')
      setAction(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal memperbarui status')
    } finally {
      setBusy(false)
    }
  }

  const remind = async (order) => {
    try {
      await service.pushManager(order.guid)
      notify.success('Pengingat inspeksi terkirim ke Manager/SPV')
    } catch (error) {
      notify.error(error, 'Gagal mengirim pengingat ke Manager/SPV')
    }
  }

  const actions = (row) => {
    const button = (label, color, onClick) => (
      <Button key={label} size="small" variant="outlined" color={color} onClick={onClick}>
        {label}
      </Button>
    )
    const handled = row.handleby_id != null || row.handleby_name != null
    const workOrder = button('Work Order', 'error', () => navigate(`/housekeeping/ooo/${row.guid}`))
    if (row.status === 'on_progress') {
      return handled
        ? [workOrder, button('Ajukan Inspeksi', 'info', () => ask(row, 'waiting_inspection'))]
        : [button('Handle', 'secondary', () => setHandling(row))]
    }
    if (row.status === 'waiting_inspection') {
      return [
        workOrder,
        button('Push Manager', 'info', () => remind(row)),
        button('Approve (VD)', 'success', () => ask(row, 'done')),
        button('Tolak', 'warning', () => ask(row, 'on_progress'))
      ]
    }
    return '-'
  }

  return (
    <PageShell title="Out of Order">
      <DataTable
        columns={[
          { label: 'Kamar', render: (r) => <b>{r.room?.room_no}</b> },
          {
            label: 'Penanggung Jawab',
            render: (r) => r.handleby?.employee_name || r.handleby_name || '-'
          },
          { label: 'Catatan', render: (r) => r.notes || '-' },
          { label: 'Nomor', render: (r) => r.no_order || '-' },
          { label: 'Mulai', render: (r) => tanggal(r.start_date) },
          { label: 'Dilaporkan', render: (r) => r.informby_name || '-' },
          {
            label: 'Status',
            render: (r) => {
              const [color, label] = STATUS[r.status] || STATUS.done
              return <Chip size="small" color={color} label={label} />
            }
          },
          {
            label: 'Aksi',
            render: (r) => (
              <Stack direction="row" gap={0.75} flexWrap="wrap">
                {actions(r)}
              </Stack>
            )
          },
          { label: 'Selesai', render: (r) => (r.status === 'done' ? tanggal(r.updated_at) : '-') }
        ]}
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

      {handling && (
        <HandleDialog
          order={handling}
          onClose={() => setHandling(null)}
          onDone={() => {
            setHandling(null)
            reload()
          }}
        />
      )}

      {action && (
        <Dialog open onClose={() => !busy && setAction(null)} maxWidth="xs" fullWidth>
          <DialogTitle>{ACTIONS[action.status][0]}</DialogTitle>
          <DialogContent dividers>
            <TextField
              fullWidth
              multiline
              rows={3}
              label={ACTIONS[action.status][1]}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAction(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="contained" onClick={confirm} disabled={busy}>
              Konfirmasi
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </PageShell>
  )
}

export default OutOfOrderPage
