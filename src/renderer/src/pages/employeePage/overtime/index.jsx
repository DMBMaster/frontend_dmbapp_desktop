import { useState } from 'react'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField
} from '@mui/material'
import { IconCheck, IconPlus, IconX } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import PhotoThumb from '@renderer/components/shared/PhotoThumb'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import EmployeeReportService from '@renderer/services/employeeReportService'
import SettingService from '@renderer/services/settingService'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const COLORS = { APPROVED: 'success', REJECTED: 'error', PENDING: 'warning' }
const EMPTY = { date: '', reason: '', start_at: '', end_at: '', category: '', photo: '' }

const OvertimePage = () => {
  const service = EmployeeReportService()
  const { uploadImage } = SettingService()
  const notify = useNotify()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form, setForm] = useState(null)
  const [decision, setDecision] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    () => service.getOvertime({ p: page, limit: pageSize }),
    [page, pageSize],
    { errorText: 'Gagal memuat pengajuan lembur' }
  )
  const all = data?.data || []
  const q = search.trim().toLowerCase()
  const rows = all.filter(
    (r) =>
      !q ||
      String(r.reason || '')
        .toLowerCase()
        .includes(q)
  )
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const run = async (action, message, done) => {
    setBusy(true)
    try {
      await action()
      notify.success(message)
      done()
      reload()
    } catch (error) {
      notify.error(error, 'Proses gagal')
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    if (!form.date || !form.start_at || !form.end_at || !form.reason.trim()) {
      return notify.warning('Tanggal, jam, dan alasan wajib diisi')
    }
    return run(
      () =>
        service.createLeave({
          date: form.date,
          reason: form.reason,
          start_at: `${form.date} ${form.start_at}:00`,
          end_at: `${form.date} ${form.end_at}:00`,
          type: 'OVERTIME',
          category: form.category,
          photo: form.photo
        }),
      'Pengajuan lembur terkirim',
      () => setForm(null)
    )
  }

  const upload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      set({ photo: await uploadImage(file) })
    } catch (error) {
      notify.error(error, 'Gagal mengunggah bukti')
    } finally {
      setBusy(false)
    }
  }

  const input = (key, label, type = 'text') => (
    <TextField
      label={label}
      type={type}
      value={form[key]}
      onChange={(e) => set({ [key]: e.target.value })}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  )

  return (
    <PageShell
      title="Pengajuan Lembur"
      toolbar={
        <TextField
          size="small"
          placeholder="Cari alasan di halaman ini"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setForm({ ...EMPTY })}
        >
          Tambah Pengajuan
        </Button>
      }
    >
      <DataTable
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          { label: 'Tanggal', key: 'date' },
          { label: 'Alasan', key: 'reason' },
          { label: 'Mulai', key: 'start_at' },
          { label: 'Selesai', key: 'end_at' },
          { label: 'Kategori', render: (r) => r.category || '-' },
          { label: 'Bukti', render: (r) => <PhotoThumb src={r.photo} alt="Bukti lembur" /> },
          {
            label: 'Status',
            render: (r) => (
              <Chip size="small" color={COLORS[r.status] || 'default'} label={r.status} />
            )
          },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) =>
              r.status === 'PENDING' ? (
                <>
                  <IconButton
                    color="success"
                    onClick={() => setDecision({ row: r, status: 'APPROVED' })}
                  >
                    <IconCheck size={18} />
                  </IconButton>
                  <IconButton
                    color="error"
                    onClick={() => setDecision({ row: r, status: 'REJECTED' })}
                  >
                    <IconX size={18} />
                  </IconButton>
                </>
              ) : (
                '-'
              )
          }
        ]}
        rows={rows}
        loading={loading}
        empty="Belum ada pengajuan lembur"
        pagination={{
          page,
          pageSize,
          total: Number(data?.meta?.totalCount) || all.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>Tambah Pengajuan Lembur</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Stack gap={2}>
              {input('date', 'Tanggal', 'date')}
              {input('start_at', 'Jam Mulai', 'time')}
              {input('end_at', 'Jam Selesai', 'time')}
              {input('reason', 'Alasan')}
              {input('category', 'Kategori Lembur (opsional)')}
              <Button variant="outlined" component="label" disabled={busy}>
                {form.photo ? 'Ganti Bukti' : 'Upload Bukti (opsional)'}
                <input hidden type="file" accept="image/*" onChange={upload} />
              </Button>
              {form.photo && <PhotoThumb src={form.photo} alt="Bukti lembur" />}
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={save} disabled={busy}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>

      {decision && (
        <ConfirmDialog
          title={decision.status === 'APPROVED' ? 'Setujui Lembur' : 'Tolak Lembur'}
          text={`${decision.row.date} - ${decision.row.reason}`}
          confirmLabel={decision.status === 'APPROVED' ? 'Setujui' : 'Tolak'}
          color={decision.status === 'APPROVED' ? 'success' : 'error'}
          loading={busy}
          onConfirm={() =>
            run(
              () =>
                service.updateLeave(decision.row.guid, {
                  status: decision.status,
                  edited_by: localStorage.getItem('userId')
                }),
              'Status lembur diperbarui',
              () => setDecision(null)
            )
          }
          onClose={() => setDecision(null)}
        />
      )}
    </PageShell>
  )
}

export default OvertimePage
