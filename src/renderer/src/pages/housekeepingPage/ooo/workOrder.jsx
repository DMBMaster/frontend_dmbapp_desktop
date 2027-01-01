import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip
} from '@mui/material'
import { IconCheck, IconPlus } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import HousekeepingService from '@renderer/services/housekeepingService'
import { useNotify } from '@renderer/utils/useNotify'
import { tanggal } from '@renderer/utils/format'

const WorkOrderPage = () => {
  const { slug } = useParams()
  const navigate = useNavigate()
  const notify = useNotify()
  const service = HousekeepingService()
  const [form, setForm] = useState(null)
  const [finishing, setFinishing] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(() => service.getWorkOrders(slug), [slug], {
    errorText: 'Gagal memuat work order'
  })

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const run = async (action, message) => {
    setBusy(true)
    try {
      await action()
      notify.success(message)
      setForm(null)
      setFinishing(null)
      reload()
    } catch (error) {
      notify.error(error, 'Proses gagal')
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    if (!form.description.trim() || !form.pic.trim() || !form.due_date) {
      return notify.warning('Detail pekerjaan, PIC, dan due date wajib diisi')
    }
    return run(
      () => service.createWorkOrder({ ...form, out_of_order_id: slug }),
      'Work order tersimpan'
    )
  }

  return (
    <PageShell
      title="Work Order"
      actions={
        <>
          <Button color="inherit" onClick={() => navigate('/housekeeping/ooo')}>
            Kembali
          </Button>
          <Button
            variant="contained"
            startIcon={<IconPlus size={18} />}
            onClick={() => setForm({ description: '', pic: '', due_date: '' })}
          >
            Tambah
          </Button>
        </>
      }
    >
      <DataTable
        columns={[
          { label: 'Detail Pekerjaan', render: (r) => r.description || '-' },
          { label: 'PIC', render: (r) => r.pic || '-' },
          { label: 'Due Date', render: (r) => tanggal(r.due_date) },
          {
            label: 'Status',
            render: (r) => (
              <Chip
                size="small"
                color={r.status === 'done' ? 'success' : 'warning'}
                label={r.status === 'done' ? 'Selesai' : 'On Progress'}
              />
            )
          },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) =>
              r.status !== 'done' && (
                <Stack direction="row" justifyContent="center">
                  <Tooltip title="Tandai selesai">
                    <IconButton color="success" onClick={() => setFinishing(r)}>
                      <IconCheck size={18} />
                    </IconButton>
                  </Tooltip>
                </Stack>
              )
          }
        ]}
        rows={data?.data || []}
        loading={loading}
      />

      {form && (
        <Dialog open onClose={() => !busy && setForm(null)} maxWidth="xs" fullWidth>
          <DialogTitle>Tambah Work Order</DialogTitle>
          <DialogContent dividers>
            <Stack gap={2}>
              <TextField
                multiline
                rows={2}
                label="Detail Pekerjaan"
                value={form.description}
                onChange={(e) => set({ description: e.target.value })}
              />
              <TextField
                label="PIC"
                value={form.pic}
                onChange={(e) => set({ pic: e.target.value })}
              />
              <TextField
                type="date"
                label="Due Date"
                value={form.due_date}
                onChange={(e) => set({ due_date: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setForm(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="contained" onClick={save} disabled={busy}>
              Simpan
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {finishing && (
        <ConfirmDialog
          title="Selesaikan Pekerjaan"
          text={`Tandai "${finishing.description}" sebagai selesai?`}
          loading={busy}
          onConfirm={() =>
            run(
              () =>
                service.updateWorkOrder({
                  work_order_id: finishing.guid,
                  status: 'done'
                }),
              'Work order selesai'
            )
          }
          onClose={() => setFinishing(null)}
        />
      )}
    </PageShell>
  )
}

export default WorkOrderPage
