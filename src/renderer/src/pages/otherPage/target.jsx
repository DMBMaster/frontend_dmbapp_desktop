import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip
} from '@mui/material'
import { IconEdit, IconPlus } from '@tabler/icons-react'
import DataTable from '@renderer/components/shared/DataTable'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import OfficeService from '@renderer/services/officeService'
import { outletId, rupiah, tanggal, today } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const TargetPage = () => {
  const service = OfficeService()
  const notify = useNotify()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    async () => {
      const res = await service.getTargets({ p: page, ps: pageSize, outlet_id: outletId() })
      const rows = Array.isArray(res?.data) ? res.data : []
      return { rows, total: res?.meta?.totalCount ?? rows.length }
    },
    [page, pageSize],
    { initial: { rows: [], total: 0 }, errorText: 'Gagal memuat target' }
  )

  const save = async () => {
    const value = Number(form.value_target)
    if (!(value > 0)) return notify.warning('Nominal target harus lebih dari 0')
    if (!form.date_target) return notify.warning('Tanggal wajib diisi')
    setBusy(true)
    try {
      await service.saveTarget(form.guid, {
        outlet_id: form.outlet_id,
        value_target: value,
        date_target: form.date_target
      })
      notify.success('Target tersimpan')
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan target')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell
      title="Target Outlet"
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setForm({ outlet_id: outletId(), value_target: '', date_target: today() })}
        >
          Tambah
        </Button>
      }
    >
      <DataTable
        loading={loading}
        rows={data.rows}
        empty="Belum ada target"
        pagination={{ page, pageSize, total: data.total, onPage: setPage, onPageSize: setPageSize }}
        columns={[
          { label: 'Tanggal', render: (row) => tanggal(row.date_target) },
          { label: 'Nominal Target', align: 'right', render: (row) => rupiah(row.value_target) },
          {
            label: 'Aksi',
            align: 'right',
            render: (row) => (
              <Tooltip title="Ubah">
                <IconButton
                  size="small"
                  onClick={() =>
                    setForm({
                      guid: row.guid,
                      outlet_id: row.outlet_id || outletId(),
                      value_target: row.value_target,
                      date_target: String(row.date_target || '').slice(0, 10)
                    })
                  }
                >
                  <IconEdit size={18} />
                </IconButton>
              </Tooltip>
            )
          }
        ]}
      />
      {form && (
        <Dialog open onClose={() => !busy && setForm(null)} fullWidth maxWidth="xs">
          <DialogTitle>{form.guid ? 'Ubah Target' : 'Tambah Target'}</DialogTitle>
          <DialogContent>
            <Stack gap={2} mt={1}>
              <TextField
                type="number"
                label="Nominal"
                value={form.value_target}
                onChange={(e) => setForm({ ...form, value_target: e.target.value })}
                helperText={rupiah(form.value_target)}
              />
              <TextField
                type="date"
                label="Tanggal"
                value={form.date_target}
                onChange={(e) => setForm({ ...form, date_target: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setForm(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="contained" onClick={save} disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </PageShell>
  )
}

export default TargetPage
