/* eslint-disable react/prop-types */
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
  Stack,
  Switch,
  TextField,
  Tooltip
} from '@mui/material'
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import WarehouseService from '@renderer/services/warehouseService'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, rupiah } from '@renderer/utils/format'

const TYPES = [
  ['pusat', 'Gudang Pusat'],
  ['cabang', 'Gudang Cabang / Outlet'],
  ['produksi', 'Gudang Produksi'],
  ['karantina', 'Gudang Karantina / Retur']
]

const emptyWarehouse = {
  code: '',
  name: '',
  type: 'pusat',
  outlet_id: '',
  pic_name: '',
  pic_phone: '',
  address: '',
  is_active: true
}

const emptyBin = {
  zone: 'Utama',
  row_code: 'R1',
  rack_code: 'RAK-A',
  bin_code: 'BIN-01',
  capacity: '',
  notes: ''
}

const BinDialog = ({ warehouse, onClose, onChanged }) => {
  const service = WarehouseService()
  const notify = useNotify()
  const [form, setForm] = useState(emptyBin)
  const [removing, setRemoving] = useState(null)
  const { data, loading, reload } = useReport(
    () => service.getBins(warehouse.guid),
    [warehouse.guid],
    { errorText: 'Gagal memuat daftar rak/bin' }
  )

  const run = async (action, message) => {
    try {
      await action()
      notify.success(message)
      setRemoving(null)
      reload()
      onChanged()
    } catch (error) {
      notify.error(error, 'Proses bin gagal')
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Penyimpanan (Zona / Row / Rack / Bin) - {warehouse.name}</DialogTitle>
      <DialogContent dividers>
        <Stack direction="row" gap={1} mb={2} flexWrap="wrap">
          {[
            ['zone', 'Zona'],
            ['row_code', 'Row'],
            ['rack_code', 'Rack'],
            ['bin_code', 'Bin'],
            ['capacity', 'Kapasitas']
          ].map(([key, label]) => (
            <TextField
              key={key}
              size="small"
              label={label}
              type={key === 'capacity' ? 'number' : 'text'}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              sx={{ width: 130 }}
            />
          ))}
          <Button
            variant="contained"
            onClick={() =>
              run(() => service.addBin(warehouse.guid, form), 'Lokasi Row/Rack/Bin ditambahkan')
            }
          >
            Tambah
          </Button>
        </Stack>
        <DataTable
          loading={loading}
          rows={data || []}
          empty="Belum ada lokasi Bin di gudang ini."
          columns={[
            { label: 'Kode Lokasi', key: 'full_code' },
            { label: 'Zona', key: 'zone' },
            { label: 'Row', key: 'row_code' },
            { label: 'Rack', key: 'rack_code' },
            { label: 'Bin', key: 'bin_code' },
            { label: 'Kapasitas', align: 'right', render: (r) => r.capacity || '-' },
            { label: 'Stok', align: 'right', render: (r) => angka(r.total_qty) },
            {
              label: 'Aksi',
              align: 'center',
              render: (r) => (
                <IconButton size="small" color="error" onClick={() => setRemoving(r)}>
                  <IconTrash size={16} />
                </IconButton>
              )
            }
          ]}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tutup</Button>
      </DialogActions>
      {removing && (
        <ConfirmDialog
          title="Hapus Bin"
          text={`Hapus lokasi ${removing.full_code}?`}
          confirmLabel="Hapus"
          color="error"
          onConfirm={() => run(() => service.deleteBin(removing.id), 'Bin dihapus')}
          onClose={() => setRemoving(null)}
        />
      )}
    </Dialog>
  )
}

const MasterTab = ({ warehouses, loading, onChanged }) => {
  const service = WarehouseService()
  const notify = useNotify()
  const outlets = useOutlets()
  const [form, setForm] = useState(null)
  const [binsFor, setBinsFor] = useState(null)
  const [disabling, setDisabling] = useState(null)
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const run = async (action, message) => {
    setBusy(true)
    try {
      await action()
      notify.success(message)
      setForm(null)
      setDisabling(null)
      onChanged()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan gudang')
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    if (!form.name.trim()) return notify.warning('Nama gudang wajib diisi')
    const { guid, ...body } = form
    return run(
      () => service.saveWarehouse(guid, body),
      guid ? 'Gudang berhasil diperbarui' : 'Gudang berhasil ditambahkan'
    )
  }

  const input = (key, label, size, extra) => (
    <Grid size={{ xs: 12, sm: size }}>
      <TextField
        fullWidth
        size="small"
        label={label}
        value={form[key]}
        onChange={set(key)}
        {...extra}
      />
    </Grid>
  )

  return (
    <>
      <Stack direction="row" justifyContent="flex-end" mb={1.5}>
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setForm(emptyWarehouse)}
        >
          Tambah Gudang
        </Button>
      </Stack>
      <DataTable
        loading={loading}
        rows={warehouses}
        empty="Belum ada gudang terdaftar."
        columns={[
          { label: 'Kode', render: (r) => <b>{r.code}</b> },
          { label: 'Nama Gudang', render: (r) => r.name },
          { label: 'PIC / Alamat', render: (r) => r.pic_name || r.address || '-' },
          {
            label: 'Tipe',
            render: (r) => <Chip size="small" variant="outlined" label={r.type?.toUpperCase()} />
          },
          { label: 'Outlet', render: (r) => r.outlet_name || 'Lintas Outlet (Pusat)' },
          {
            label: 'Rak/Bin',
            align: 'center',
            render: (r) => (
              <Button size="small" onClick={() => setBinsFor(r)}>
                {r.bin_count || 0} Bin
              </Button>
            )
          },
          { label: 'Stok Available', align: 'right', render: (r) => angka(r.total_available) },
          { label: 'Nilai Stok', align: 'right', render: (r) => rupiah(r.inventory_value) },
          {
            label: 'Status',
            render: (r) => (
              <Chip
                size="small"
                color={r.is_active ? 'success' : 'default'}
                label={r.is_active ? 'Aktif' : 'Nonaktif'}
              />
            )
          },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Stack direction="row" justifyContent="center">
                <Tooltip title="Edit Gudang">
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() =>
                      setForm({
                        ...Object.fromEntries(
                          Object.keys(emptyWarehouse).map((k) => [k, r[k] ?? emptyWarehouse[k]])
                        ),
                        guid: r.guid
                      })
                    }
                  >
                    <IconEdit size={18} />
                  </IconButton>
                </Tooltip>
                {r.is_active && (
                  <Tooltip title="Nonaktifkan Gudang">
                    <IconButton size="small" color="error" onClick={() => setDisabling(r)}>
                      <IconTrash size={18} />
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>
            )
          }
        ]}
      />

      {form && (
        <Dialog open onClose={() => !busy && setForm(null)} maxWidth="sm" fullWidth>
          <DialogTitle>{form.guid ? 'Edit Gudang' : 'Tambah Gudang Baru'}</DialogTitle>
          <DialogContent dividers>
            <Grid container spacing={2}>
              {input('code', 'Kode Gudang', 4, { placeholder: 'Otomatis jika kosong' })}
              {input('name', 'Nama Gudang *', 8)}
              {input('type', 'Tipe Gudang', 6, {
                select: true,
                children: TYPES.map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))
              })}
              {input('outlet_id', 'Outlet Terkait (Opsional)', 6, {
                select: true,
                children: [
                  <MenuItem key="all" value="">
                    Lintas Outlet (Gudang Pusat)
                  </MenuItem>,
                  ...outlets.map((o) => (
                    <MenuItem key={o.id} value={o.id}>
                      {o.name}
                    </MenuItem>
                  ))
                ]
              })}
              {input('pic_name', 'Nama PIC Gudang', 6)}
              {input('pic_phone', 'No. HP PIC', 6)}
              {input('address', 'Alamat Gudang', 12, { multiline: true, rows: 2 })}
              {form.guid && (
                <Grid size={{ xs: 12 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={form.is_active}
                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                      />
                    }
                    label="Gudang Aktif"
                  />
                </Grid>
              )}
            </Grid>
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
      {binsFor && (
        <BinDialog warehouse={binsFor} onClose={() => setBinsFor(null)} onChanged={onChanged} />
      )}
      {disabling && (
        <ConfirmDialog
          title="Nonaktifkan Gudang"
          text={`Nonaktifkan gudang ${disabling.name}?`}
          confirmLabel="Nonaktifkan"
          color="error"
          loading={busy}
          onConfirm={() =>
            run(() => service.disableWarehouse(disabling.guid), 'Gudang dinonaktifkan')
          }
          onClose={() => setDisabling(null)}
        />
      )}
    </>
  )
}

export default MasterTab
