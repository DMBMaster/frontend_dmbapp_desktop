import { useState } from 'react'
import {
  Avatar,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import SettingService from '@renderer/services/settingService'
import { outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const emptyBank = () => ({
  name: '',
  code: '',
  logo: '',
  description: '',
  type: 'bank_transfer',
  account_no: ''
})

const BankSettingPage = () => {
  const service = SettingService()
  const notify = useNotify()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form, setForm] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    () => service.getBanks({ p: page, ps: pageSize, outlet_id: outletId() }),
    [page, pageSize],
    { errorText: 'Gagal memuat data bank' }
  )

  const all = data?.data || []
  const q = search.trim().toLowerCase()
  const rows = all.filter((r) => !q || `${r.name || ''} ${r.code || ''}`.toLowerCase().includes(q))
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const save = async () => {
    const required = ['name', 'code', 'logo', 'description', 'account_no']
    if (required.some((key) => !form[key])) return notify.warning('Semua kolom wajib diisi')
    setBusy(true)
    try {
      const { guid, ...body } = form
      if (body.logo instanceof File) body.logo = await service.uploadImage(body.logo)
      await service.saveBank(guid, { ...body, outlet_id: outletId() })
      notify.success('Data bank tersimpan')
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan data bank')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await service.deleteBank(removing.guid)
      notify.success('Data bank dihapus')
      setRemoving(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus data bank')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell
      title="Data Bank"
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
          onClick={() => setForm(emptyBank())}
        >
          Tambah
        </Button>
      }
    >
      <DataTable
        columns={[
          { label: 'Kode', render: (r) => r.code },
          { label: 'Nama', render: (r) => r.name },
          { label: 'Logo', render: (r) => <Avatar variant="rounded" src={r.logo} /> },
          { label: 'Deskripsi', render: (r) => r.description || '-' },
          { label: 'Nomor Rekening', render: (r) => r.account_no || '-' },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <>
                <IconButton
                  color="primary"
                  onClick={() =>
                    setForm({
                      guid: r.guid,
                      name: r.name || '',
                      code: r.code || '',
                      logo: r.logo || '',
                      description: r.description || '',
                      type: r.type || 'bank_transfer',
                      account_no: r.account_no || ''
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
        pagination={{
          page,
          pageSize,
          total: data?.meta?.totalCount ?? all.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{form?.guid ? 'Edit' : 'Tambah'} Data Bank</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Stack gap={2}>
              <TextField
                label="Nama"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <TextField
                label="Kode"
                value={form.code}
                onChange={(e) => set({ code: e.target.value })}
              />
              <Button component="label" variant="outlined">
                {form.logo ? 'Ganti Logo' : 'Pilih Logo'}
                <input
                  hidden
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files[0] && set({ logo: e.target.files[0] })}
                />
              </Button>
              {form.logo && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  {form.logo instanceof File ? form.logo.name : 'Logo saat ini dipertahankan'}
                </Typography>
              )}
              <TextField
                label="Deskripsi"
                value={form.description}
                onChange={(e) => set({ description: e.target.value })}
              />
              <TextField
                label="Nomor Rekening"
                value={form.account_no}
                onChange={(e) => set({ account_no: e.target.value.replace(/\D/g, '') })}
              />
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={save} disabled={busy}>
            {busy ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>
      {removing && (
        <ConfirmDialog
          title="Hapus Bank"
          text={`Hapus ${removing.name} (${removing.account_no})?`}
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

export default BankSettingPage
