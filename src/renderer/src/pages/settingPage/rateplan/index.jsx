import { useState } from 'react'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Switch,
  TextField
} from '@mui/material'
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react'
import { useDebounce } from '@uidotdev/usehooks'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import SettingService from '@renderer/services/settingService'
import { outletId, rupiah, tanggal } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const MEAL_PLANS = [
  ['RO', 'Room Only'],
  ['BB', 'Bed & Breakfast'],
  ['HB', 'Half Board'],
  ['FB', 'Full Board'],
  ['AI', 'All Inclusive']
]
const NUMBERS = ['min_stay', 'max_stay', 'release_period', 'allotment']
const EMPTY = {
  room_type_id: '',
  name: '',
  description: '',
  base_price: '',
  currency: 'IDR',
  meal_plan: '',
  cancellation: '',
  is_refundable: true,
  min_stay: 1,
  max_stay: 7,
  release_period: 2,
  allotment: 10
}

const RatePlanPage = () => {
  const service = SettingService()
  const notify = useNotify()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form, setForm] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading, reload } = useReport(
    () =>
      service.getRatePlans({
        p: page,
        ps: pageSize,
        outlet_id: outletId(),
        ...(keyword ? { search: keyword } : {})
      }),
    [page, pageSize, keyword],
    { errorText: 'Gagal memuat rate plan' }
  )
  const roomTypes = useReport(
    async () => (await service.getRoomProducts(outletId()))?.data || [],
    [],
    { initial: [], errorText: 'Gagal memuat tipe kamar' }
  )

  const rows = data?.data || []
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const valid = form && form.name && form.base_price && form.room_type_id

  const save = async () => {
    setBusy(true)
    try {
      const { id, ...body } = form
      const payload = { ...body, outlet_id: outletId(), base_price: parseFloat(body.base_price) }
      NUMBERS.forEach((key) => {
        payload[key] = parseInt(body[key], 10) || 0
      })
      await service.saveRatePlan(id, payload)
      notify.success(id ? 'Rate plan diperbarui' : 'Rate plan ditambahkan')
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan rate plan')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await service.deleteRatePlan(removing.id)
      notify.success('Rate plan dihapus')
      setRemoving(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus rate plan')
    } finally {
      setBusy(false)
    }
  }

  const field = (key, label, props = {}) => (
    <TextField
      fullWidth
      label={label}
      value={form[key] ?? ''}
      onChange={(e) => set({ [key]: e.target.value })}
      {...props}
    />
  )

  return (
    <PageShell
      title="Rate Plan"
      toolbar={
        <TextField
          size="small"
          placeholder="Cari rate plan"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setForm({ ...EMPTY })}
        >
          Tambah Rate Plan
        </Button>
      }
    >
      <DataTable
        columns={[
          { label: 'Nama Rate Plan', render: (r) => <b>{r.name}</b> },
          { label: 'Harga Dasar', render: (r) => rupiah(r.base_price) },
          { label: 'Meal Plan', render: (r) => <Chip size="small" label={r.meal_plan || '-'} /> },
          {
            label: 'Refundable',
            render: (r) => (
              <Chip
                size="small"
                color={r.is_refundable ? 'success' : 'default'}
                label={r.is_refundable ? 'Ya' : 'Tidak'}
              />
            )
          },
          { label: 'Min Stay', render: (r) => `${r.min_stay} hari` },
          { label: 'Max Stay', render: (r) => `${r.max_stay} hari` },
          { label: 'Allotment', key: 'allotment' },
          { label: 'Dibuat', render: (r) => tanggal(r.created_at) },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <>
                <IconButton
                  color="primary"
                  onClick={() =>
                    setForm({
                      id: r.id,
                      ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, r[k] ?? EMPTY[k]]))
                    })
                  }
                >
                  <IconEdit size={18} />
                </IconButton>
                <IconButton color="error" onClick={() => setRemoving(r)}>
                  <IconTrash size={18} />
                </IconButton>
              </>
            )
          }
        ]}
        rows={rows}
        loading={loading}
        empty="Belum ada rate plan"
        pagination={{
          page,
          pageSize,
          total: Number(data?.meta?.total) || rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} maxWidth="md" fullWidth>
        <DialogTitle>{form?.id ? 'Edit Rate Plan' : 'Tambah Rate Plan Baru'}</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Tipe Kamar"
                  value={
                    (roomTypes.data || []).some((t) => t.guid === form.room_type_id)
                      ? form.room_type_id
                      : ''
                  }
                  onChange={(e) => set({ room_type_id: e.target.value })}
                >
                  {(roomTypes.data || []).map((t) => (
                    <MenuItem key={t.guid} value={t.guid}>
                      {t.product_name || t.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                {field('name', 'Nama Rate Plan', { required: true })}
              </Grid>
              <Grid size={12}>
                {field('description', 'Deskripsi', { multiline: true, rows: 3 })}
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                {field('base_price', 'Harga Dasar', { type: 'number', required: true })}
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                {field('currency', 'Mata Uang', { disabled: true })}
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                {field('meal_plan', 'Meal Plan', {
                  select: true,
                  children: MEAL_PLANS.map(([id, label]) => (
                    <MenuItem key={id} value={id}>
                      {label}
                    </MenuItem>
                  ))
                })}
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>{field('cancellation', 'Kebijakan Pembatalan')}</Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                {field('min_stay', 'Min Stay (hari)', { type: 'number' })}
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                {field('max_stay', 'Max Stay (hari)', { type: 'number' })}
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                {field('release_period', 'Release Period', { type: 'number' })}
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                {field('allotment', 'Allotment', { type: 'number' })}
              </Grid>
              <Grid size={12}>
                <FormControlLabel
                  label="Refundable"
                  control={
                    <Switch
                      checked={Boolean(form.is_refundable)}
                      onChange={(e) => set({ is_refundable: e.target.checked })}
                    />
                  }
                />
              </Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={save} disabled={busy || !valid}>
            {busy ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>
      {removing && (
        <ConfirmDialog
          title="Hapus Rate Plan"
          text={`Hapus rate plan "${removing.name}"? Tindakan ini tidak dapat dibatalkan.`}
          confirmLabel="Hapus"
          color="error"
          loading={busy}
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}

export default RatePlanPage
