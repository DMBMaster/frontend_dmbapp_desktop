import { useState } from 'react'
import {
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField
} from '@mui/material'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { angka, outletId, rupiah } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const EMPTY = {
  name: '',
  isActive: true,
  isRequired: true,
  afterDiscount: false,
  basis: 'product',
  valueType: 'percentage',
  amount: '',
  employees: [],
  products: []
}

const names = (list, detail, field) =>
  (list || []).map((item) => item[detail]?.[field]).filter(Boolean)

const CommissionPage = () => {
  const service = EmployeeReportService()
  const notify = useNotify()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form, setForm] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    () => service.getCommissions({ p: page, ps: pageSize, outlet_id: outletId() }),
    [page, pageSize],
    { errorText: 'Gagal memuat grup komisi' }
  )
  const options = useReport(
    async () => {
      const [employees, products] = await Promise.all([
        service.getEmployees({ outlet_id: outletId(), ps: 500 }),
        service.getProducts(outletId())
      ])
      return { employees: employees?.data || [], products: products?.data || [] }
    },
    [],
    { errorText: 'Gagal memuat pegawai / produk' }
  )

  const all = data?.data || []
  const q = search.trim().toLowerCase()
  const rows = all.filter(
    (r) => !q || `${r.name || ''} ${r.description || ''}`.toLowerCase().includes(q)
  )
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const valid =
    form &&
    form.name.trim() &&
    Number(form.amount) > 0 &&
    (form.valueType !== 'percentage' || Number(form.amount) <= 100) &&
    form.employees.length &&
    (form.basis !== 'product' || form.products.length)

  const save = async () => {
    setBusy(true)
    try {
      await service.createCommission({
        name: form.name.trim(),
        type: form.basis === 'product' ? 1 : 2,
        description: '-',
        outlet_id: outletId(),
        is_active: form.isActive,
        is_required: form.isRequired,
        commission_type: form.valueType === 'percentage' ? '2' : '1',
        commission_amount: String(form.amount),
        after_discount: form.afterDiscount,
        employee_id: form.employees.map((e) => e.guid),
        product_id: form.basis === 'product' ? form.products.map((p) => p.guid) : []
      })
      notify.success('Grup komisi dibuat')
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan grup komisi')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await service.deleteCommission(removing.guid)
      notify.success('Grup komisi dihapus')
      setRemoving(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus grup komisi')
    } finally {
      setBusy(false)
    }
  }

  const picker = (key, label, list, getLabel) => (
    <Autocomplete
      multiple
      disableCloseOnSelect
      options={list}
      value={form[key]}
      onChange={(_e, v) => set({ [key]: v })}
      getOptionLabel={(o) => getLabel(o) || ''}
      isOptionEqualToValue={(a, b) => a.guid === b.guid}
      renderOption={(props, o) => (
        <li {...props} key={o.guid}>
          {getLabel(o)}
        </li>
      )}
      renderInput={(params) => <TextField {...params} label={label} />}
    />
  )

  const toggle = (key, label) => (
    <FormControlLabel
      label={label}
      control={<Switch checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} />}
    />
  )

  return (
    <PageShell
      title="Komisi Karyawan"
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
          onClick={() => setForm({ ...EMPTY })}
        >
          Tambah
        </Button>
      }
    >
      <DataTable
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          { label: 'Nama', key: 'name' },
          { label: 'Tipe', render: (r) => (r.type === 1 ? 'Produk' : 'Transaksi') },
          { label: 'Tipe Komisi', render: (r) => (r.commission_type === 1 ? 'Nominal' : 'Persen') },
          {
            label: 'Nilai',
            render: (r) =>
              r.commission_type === 1
                ? rupiah(r.commission_amount)
                : `${angka(r.commission_amount)}%`
          },
          { label: 'Komisi Wajib', render: (r) => (r.is_required === false ? 'Tidak' : 'Ya') },
          {
            label: 'Karyawan',
            render: (r) =>
              names(r.group_commission_employee, 'employee_detail', 'employee_name').join(', ') ||
              'Tidak ada karyawan'
          },
          {
            label: 'Produk',
            render: (r) =>
              names(r.group_commission_product, 'product_detail', 'name').join(', ') ||
              'Tidak ada produk'
          },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <IconButton color="error" onClick={() => setRemoving(r)}>
                <IconTrash size={18} />
              </IconButton>
            )
          }
        ]}
        rows={rows}
        loading={loading}
        empty="Belum ada grup komisi"
        pagination={{
          page,
          pageSize,
          total: Number(data?.meta?.totalCount) || all.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>Tambah Grup Komisi</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Stack gap={2}>
              <Stack direction="row" flexWrap="wrap">
                {toggle('isActive', 'Status aktif')}
                {toggle('isRequired', 'Wajib pilih komisi')}
                {toggle('afterDiscount', 'Hitung setelah diskon')}
              </Stack>
              <TextField
                label="Nama Grup Komisi"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <TextField
                select
                label="Tipe Komisi"
                value={form.basis}
                onChange={(e) => set({ basis: e.target.value })}
              >
                <MenuItem value="product">Per Produk</MenuItem>
                <MenuItem value="transaction">Per Transaksi</MenuItem>
              </TextField>
              {form.basis === 'product' &&
                picker('products', 'Pilih Produk', options.data?.products || [], (p) => p.name)}
              {picker(
                'employees',
                'Pilih Pegawai',
                options.data?.employees || [],
                (e) => e.employee_name
              )}
              <Stack direction="row" gap={2}>
                <TextField
                  select
                  label="Satuan"
                  value={form.valueType}
                  onChange={(e) => set({ valueType: e.target.value, amount: '' })}
                  sx={{ minWidth: 150 }}
                >
                  <MenuItem value="percentage">Persen (%)</MenuItem>
                  <MenuItem value="nominal">Nominal (Rp)</MenuItem>
                </TextField>
                <TextField
                  fullWidth
                  type="number"
                  label="Nilai Komisi"
                  value={form.amount}
                  onChange={(e) => set({ amount: e.target.value })}
                />
              </Stack>
            </Stack>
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
          title="Hapus Grup Komisi"
          text={`Hapus grup komisi "${removing.name}"?`}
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

export default CommissionPage
