/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Autocomplete,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material'
import { IconAdjustments } from '@tabler/icons-react'
import { useDebounce } from '@uidotdev/usehooks'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import WarehouseService from '@renderer/services/warehouseService'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, rupiah } from '@renderer/utils/format'

const label = (p) => `${p.product_name || ''} (${p.product_code || p.guid})`

const AdjustDialog = ({ initial, warehouses, products, onClose, onSaved }) => {
  const service = WarehouseService()
  const notify = useNotify()
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const { data: bins } = useReport(() => service.getBins(form.warehouse_id), [form.warehouse_id], {
    enabled: Boolean(form.warehouse_id),
    errorText: 'Gagal memuat bin'
  })

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const field = (key, text, size, extra) => (
    <Grid size={{ xs: 6, sm: size }}>
      <TextField
        fullWidth
        size="small"
        label={text}
        value={form[key]}
        onChange={(e) => set({ [key]: e.target.value })}
        {...extra}
      />
    </Grid>
  )

  const save = async () => {
    if (!form.warehouse_id || !form.product_guid) {
      return notify.warning('Gudang dan produk wajib dipilih')
    }
    setBusy(true)
    try {
      await service.adjustStock({
        ...form,
        delta_available: Number(form.delta_available),
        delta_committed: Number(form.delta_committed),
        delta_damaged: Number(form.delta_damaged)
      })
      notify.success('Stok gudang berhasil diperbarui')
      onSaved()
    } catch (error) {
      notify.error(error, 'Gagal menyesuaikan stok')
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} maxWidth="sm" fullWidth>
      <DialogTitle>Penyesuaian Stok, Lokasi Bin & Segregasi</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          {field('warehouse_id', 'Gudang *', 6, {
            select: true,
            onChange: (e) => set({ warehouse_id: e.target.value, bin_id: '' }),
            children: warehouses
              .filter((w) => w.is_active)
              .map((w) => (
                <MenuItem key={w.guid} value={w.guid}>
                  {w.name}
                </MenuItem>
              ))
          })}
          {field('bin_id', 'Lokasi Bin (Opsional)', 6, {
            select: true,
            value: (bins || []).some((b) => b.id === form.bin_id) ? form.bin_id : '',
            children: [
              <MenuItem key="general" value="">
                Umum (Tanpa Bin)
              </MenuItem>,
              ...(bins || []).map((b) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.full_code}
                </MenuItem>
              ))
            ]
          })}
          <Grid size={{ xs: 12 }}>
            <Autocomplete
              size="small"
              options={products}
              value={products.find((p) => p.guid === form.product_guid) || null}
              getOptionLabel={label}
              isOptionEqualToValue={(o, v) => o.guid === v.guid}
              onChange={(_e, value) => set({ product_guid: value?.guid || '' })}
              renderInput={(params) => <TextField {...params} label="Produk *" />}
            />
          </Grid>
          {field('delta_available', '+/- Available', 3, { type: 'number' })}
          {field('delta_committed', '+/- Committed', 3, { type: 'number' })}
          {field('delta_damaged', '+/- Damaged', 3, { type: 'number' })}
          {field('min_stock', 'Min Stock', 3, { type: 'number' })}
          {field('notes', 'Catatan Penyesuaian', 12)}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={save} disabled={busy}>
          Simpan Penyesuaian
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const StockTab = ({ warehouses, products, onChanged }) => {
  const service = WarehouseService()
  const [warehouseId, setWarehouseId] = useState('')
  const [search, setSearch] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [adjusting, setAdjusting] = useState(null)
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading, reload } = useReport(
    () =>
      service.getStocks({
        ...(warehouseId && { warehouse_id: warehouseId }),
        ...(keyword && { search: keyword }),
        ...(lowOnly && { low_stock_only: '1' })
      }),
    [warehouseId, keyword, lowOnly],
    { errorText: 'Gagal memuat stok gudang' }
  )

  const adjust = (row) =>
    setAdjusting({
      warehouse_id: row?.warehouse_guid || warehouseId || warehouses[0]?.guid || '',
      bin_id: row?.bin_id || '',
      product_guid: row?.product_guid || '',
      delta_available: 0,
      delta_committed: 0,
      delta_damaged: 0,
      min_stock: row?.min_stock ?? '',
      type: 'adjustment',
      notes: ''
    })

  return (
    <>
      <Stack direction="row" gap={1.5} mb={1.5} flexWrap="wrap" alignItems="center">
        <TextField
          select
          size="small"
          label="Filter Gudang"
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          sx={{ minWidth: 220 }}
        >
          <MenuItem value="">Semua Gudang</MenuItem>
          {warehouses.map((w) => (
            <MenuItem key={w.guid} value={w.guid}>
              {w.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          label="Cari Produk / SKU"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <FormControlLabel
          control={<Switch checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />}
          label="Stok Menipis Saja"
        />
        <Button
          variant="contained"
          startIcon={<IconAdjustments size={18} />}
          onClick={() => adjust(null)}
          sx={{ ml: 'auto' }}
        >
          Adjustment / Input Stok
        </Button>
      </Stack>
      <DataTable
        loading={loading}
        rows={data || []}
        empty='Belum ada data stok. Gunakan tombol "Adjustment / Input Stok".'
        columns={[
          { label: 'Gudang', render: (r) => r.warehouse_name },
          {
            label: 'Bin',
            render: (r) => <Chip size="small" variant="outlined" label={r.bin_code} />
          },
          {
            label: 'Produk',
            render: (r) => (
              <>
                <Typography variant="body2" fontWeight={600}>
                  {r.product_name || r.product_guid}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {r.product_code || '-'}
                </Typography>
              </>
            )
          },
          {
            label: 'Available',
            align: 'right',
            render: (r) => {
              const low = Number(r.min_stock) > 0 && Number(r.qty_available) <= Number(r.min_stock)
              return (
                <Typography variant="body2" fontWeight={700} color={low ? 'error' : undefined}>
                  {angka(r.qty_available)}
                </Typography>
              )
            }
          },
          { label: 'Committed', align: 'right', render: (r) => angka(r.qty_committed) },
          { label: 'In-Transit', align: 'right', render: (r) => angka(r.qty_in_transit) },
          { label: 'Damaged', align: 'right', render: (r) => angka(r.qty_damaged) },
          { label: 'Min Stock', align: 'right', render: (r) => angka(r.min_stock) },
          {
            label: 'Nilai Available',
            align: 'right',
            render: (r) => rupiah(Number(r.qty_available) * Number(r.unit_cost || 0))
          },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Button size="small" variant="outlined" onClick={() => adjust(r)}>
                Adjust
              </Button>
            )
          }
        ]}
      />
      {adjusting && (
        <AdjustDialog
          initial={adjusting}
          warehouses={warehouses}
          products={products}
          onClose={() => setAdjusting(null)}
          onSaved={() => {
            setAdjusting(null)
            reload()
            onChanged()
          }}
        />
      )}
    </>
  )
}

export default StockTab
