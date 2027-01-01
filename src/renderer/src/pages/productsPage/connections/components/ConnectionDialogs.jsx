/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField
} from '@mui/material'
import { rupiah } from '@renderer/utils/format'

export const CreateConnectionDialog = ({ products, outlets, onSubmit, onClose, notify }) => {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    source_product_guid: '',
    partner_outlet_id: '',
    partner_secret_key: '',
    supply_price: '',
    sync_stock: true
  })
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const submit = async () => {
    if (
      !form.source_product_guid ||
      !form.partner_outlet_id ||
      !form.partner_secret_key ||
      !form.supply_price
    ) {
      return notify('Lengkapi produk, mitra tujuan, secret key, dan harga supplier', 'error')
    }
    setSaving(true)
    await onSubmit({
      ...form,
      supply_price: Number(form.supply_price),
      partner_selling_price: Number(form.supply_price)
    })
    setSaving(false)
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Hubungkan Produk ke Mitra</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Autocomplete
            options={products}
            getOptionLabel={(p) => `${p.product_name || ''} (${rupiah(p.unit_cost)})`}
            isOptionEqualToValue={(a, b) => a.guid === b.guid}
            onChange={(_e, v) => set({ source_product_guid: v?.guid || '' })}
            renderOption={(props, p) => (
              <li {...props} key={p.guid}>
                {p.product_name} ({rupiah(p.unit_cost)})
              </li>
            )}
            renderInput={(params) => <TextField {...params} label="Pilih Produk *" />}
          />
          <Autocomplete
            options={outlets}
            getOptionLabel={(o) => `${o.outlet_name}${o.city ? ` (${o.city})` : ''}`}
            isOptionEqualToValue={(a, b) => a.guid === b.guid}
            onChange={(_e, v) => set({ partner_outlet_id: v?.guid || '' })}
            renderOption={(props, o) => (
              <li {...props} key={o.guid}>
                {o.outlet_name}
                {o.city ? ` (${o.city})` : ''}
              </li>
            )}
            renderInput={(params) => <TextField {...params} label="Pilih Mitra Tujuan *" />}
          />
          <TextField
            label="Secret Key Mitra *"
            placeholder="Contoh: DMB-PK-XXXXXXXXXX"
            helperText="Minta Secret Key dari menu Koneksi Supplier di outlet mitra."
            value={form.partner_secret_key}
            onChange={(e) => set({ partner_secret_key: e.target.value })}
          />
          <TextField
            type="number"
            label="Harga Supplier *"
            helperText="Harga modal dari supplier. Mitra bebas mengatur harga jualnya sendiri."
            value={form.supply_price}
            onChange={(e) => set({ supply_price: e.target.value })}
          />
          <FormControlLabel
            control={
              <Switch
                checked={form.sync_stock}
                onChange={(e) => set({ sync_stock: e.target.checked })}
              />
            }
            label="Potong stok produk ini otomatis saat mitra menjual"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          {saving ? 'Menghubungkan...' : 'Hubungkan Produk'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const EditConnectionDialog = ({ connection, onSubmit, onClose }) => {
  const [form, setForm] = useState(connection)
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Edit Koneksi Supplier</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <TextField
            type="number"
            label="Harga Supplier"
            value={form.supply_price}
            onChange={(e) => set({ supply_price: e.target.value })}
          />
          <TextField
            select
            label="Status Koneksi"
            value={form.status}
            onChange={(e) => set({ status: e.target.value })}
          >
            <MenuItem value="active">Aktif</MenuItem>
            <MenuItem value="suspended">Nonaktif</MenuItem>
          </TextField>
          <FormControlLabel
            control={
              <Switch
                checked={Boolean(form.sync_stock)}
                onChange={(e) => set({ sync_stock: e.target.checked })}
              />
            }
            label="Sinkron Stok Otomatis"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button
          variant="contained"
          onClick={() =>
            onSubmit(form.guid, {
              supply_price: Number(form.supply_price),
              status: form.status,
              sync_stock: form.sync_stock
            })
          }
        >
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}
