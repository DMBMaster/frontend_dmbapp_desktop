/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Autocomplete,
  Button,
  Card,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import SettingService from '@renderer/services/settingService'
import { outletId, rupiah } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const TYPES = [
  ['expenses', 'Expenses'],
  ['sales', 'Sales']
]
const emptyLevel = () => ({ type: 'select', users: [] })
const emptyRule = () => ({
  name: '',
  description: '',
  expenses_category_id: '',
  type: ['expenses'],
  type_user: 'select',
  user_settings: [],
  minimum_amount: '',
  allow_draft: false,
  approvers: [emptyLevel()]
})

const typeList = (type) => {
  if (Array.isArray(type)) return type
  try {
    const parsed = JSON.parse(type)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch {
    return type ? [type] : []
  }
}

const toForm = (rule) => ({
  id: rule.id,
  name: rule.name || '',
  description: rule.description || '',
  expenses_category_id: rule.approvers?.[0]?.expenses_category_id || '',
  type: typeList(rule.type),
  type_user: rule.type_user || 'select',
  user_settings: Array.isArray(rule.user_settings) ? rule.user_settings : [],
  minimum_amount: rule.minimum_amount ?? '',
  allow_draft: Boolean(Number(rule.allow_draft)),
  approvers: rule.approvers?.length
    ? rule.approvers.map((a) => ({
        type: a.type || 'select',
        users: Array.isArray(a.users) ? a.users : [a.approver_id].filter(Boolean)
      }))
    : [emptyLevel()]
})

const UserPicker = ({ label, employees, value, onChange }) => (
  <Autocomplete
    multiple
    options={employees}
    value={employees.filter((e) => value.includes(e.user_id))}
    onChange={(_e, list) => onChange(list.map((e) => e.user_id))}
    getOptionLabel={(e) => e.employee_name || ''}
    isOptionEqualToValue={(a, b) => a.user_id === b.user_id}
    renderInput={(params) => <TextField {...params} label={label} />}
  />
)

const ApprovalSettingPage = () => {
  const service = SettingService()
  const notify = useNotify()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form, setForm] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    () =>
      service.getApprovals({
        outlet_id: outletId(),
        p: page,
        ps: pageSize,
        ob: 'created_at',
        d: 'DESC'
      }),
    [page, pageSize],
    { errorText: 'Gagal memuat aturan approval' }
  )
  const options = useReport(
    async () => {
      const [employees, categories] = await Promise.all([
        service.getEmployees({ outlet_id: outletId(), ps: 9999 }),
        service.getExpenseCategories(outletId())
      ])
      return { employees: employees?.data || [], categories: categories?.data || [] }
    },
    [],
    { errorText: 'Gagal memuat pegawai / kategori' }
  )

  const employees = options.data?.employees || []
  const categories = options.data?.categories || []
  const all = data?.data || []
  const q = search.trim().toLowerCase()
  const rows = all.filter(
    (r) =>
      !q ||
      [r.name, r.description, typeList(r.type).join(' '), r.minimum_amount]
        .join(' ')
        .toLowerCase()
        .includes(q)
  )

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setLevel = (index, patch) =>
    set({ approvers: form.approvers.map((a, i) => (i === index ? { ...a, ...patch } : a)) })

  const save = async () => {
    if (!form.name.trim() || !form.minimum_amount) {
      return notify.warning('Nama dan minimum jumlah wajib diisi')
    }
    setBusy(true)
    try {
      const { id, ...body } = form
      await service.saveApproval(id, {
        ...body,
        outlet_id: outletId(),
        minimum_amount: Number(body.minimum_amount),
        approvers: body.approvers.map((a, i) => ({
          level: i + 1,
          type: a.type,
          users: a.users,
          approver_id: a.users[0] || ''
        }))
      })
      notify.success('Aturan approval tersimpan')
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan aturan approval')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await service.deleteApproval(removing.id)
      notify.success('Aturan approval dihapus')
      setRemoving(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus aturan approval')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell
      title="Aturan Approval"
      toolbar={
        <TextField
          size="small"
          placeholder="Cari di halaman ini"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setForm(emptyRule())}
        >
          Tambah
        </Button>
      }
    >
      <DataTable
        columns={[
          { label: 'Nama Aturan', render: (r) => r.name },
          {
            label: 'Tipe Transaksi',
            render: (r) => typeList(r.type).map((t) => <Chip key={t} size="small" label={t} />)
          },
          { label: 'Kategori', render: (r) => r.approvers?.[0]?.expensesCategory?.name || '-' },
          { label: 'Minimum Jumlah', render: (r) => rupiah(r.minimum_amount) },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <>
                <IconButton color="primary" onClick={() => setForm(toForm(r))}>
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
        empty="Belum ada data aturan approval"
        pagination={{
          page,
          pageSize,
          total: data?.meta?.totalCount ?? all.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{form?.id ? 'Edit' : 'Tambah'} Data Approval</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Stack gap={2}>
              <TextField
                label="Nama Aturan"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <TextField
                label="Deskripsi"
                value={form.description}
                onChange={(e) => set({ description: e.target.value })}
              />
              <Typography variant="h6">Kondisi Pengaturan</Typography>
              <TextField
                select
                label="Tipe Approval"
                value={form.type}
                onChange={(e) => set({ type: e.target.value })}
                slotProps={{ select: { multiple: true } }}
              >
                {TYPES.map(([id, label]) => (
                  <MenuItem key={id} value={id}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                type="number"
                label="Minimum Jumlah"
                value={form.minimum_amount}
                onChange={(e) => set({ minimum_amount: e.target.value })}
              />
              <TextField
                select
                label="Tipe User"
                value={form.type_user}
                onChange={(e) => set({ type_user: e.target.value })}
              >
                <MenuItem value="all">Semua</MenuItem>
                <MenuItem value="select">Pilih</MenuItem>
              </TextField>
              {form.type_user === 'select' && (
                <UserPicker
                  label="User yang terkena aturan"
                  employees={employees}
                  value={form.user_settings}
                  onChange={(user_settings) => set({ user_settings })}
                />
              )}
              <Typography variant="h6">Level Approval</Typography>
              <TextField
                select
                label="Kategori Expenses"
                value={
                  categories.some((c) => c.guid === form.expenses_category_id)
                    ? form.expenses_category_id
                    : ''
                }
                onChange={(e) => set({ expenses_category_id: e.target.value })}
              >
                {categories.map((c) => (
                  <MenuItem key={c.guid} value={c.guid}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
              {form.approvers.map((level, i) => (
                <Card key={i} variant="outlined" sx={{ p: 2 }}>
                  <Stack gap={1.5}>
                    <Typography fontWeight={700}>Approval Level {i + 1}</Typography>
                    <TextField
                      select
                      label="Tipe"
                      value={level.type}
                      onChange={(e) => setLevel(i, { type: e.target.value })}
                    >
                      <MenuItem value="all">Semua</MenuItem>
                      <MenuItem value="select">Pilih</MenuItem>
                    </TextField>
                    {level.type === 'select' && (
                      <UserPicker
                        label="User untuk level ini"
                        employees={employees}
                        value={level.users}
                        onChange={(users) => setLevel(i, { users })}
                      />
                    )}
                    {form.approvers.length > 1 && (
                      <Button
                        color="error"
                        onClick={() => set({ approvers: form.approvers.filter((_, x) => x !== i) })}
                      >
                        Hapus Level Ini
                      </Button>
                    )}
                  </Stack>
                </Card>
              ))}
              <Button onClick={() => set({ approvers: [...form.approvers, emptyLevel()] })}>
                + Tambah Level
              </Button>
              <FormControlLabel
                label="Terapkan aturan ini ke draft transaksi"
                control={
                  <Checkbox
                    checked={form.allow_draft}
                    onChange={(e) => set({ allow_draft: e.target.checked })}
                  />
                }
              />
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={save} disabled={busy || options.loading}>
            {busy ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>
      {removing && (
        <ConfirmDialog
          title="Hapus Aturan"
          text={`Hapus aturan "${removing.name}"?`}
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

export default ApprovalSettingPage
