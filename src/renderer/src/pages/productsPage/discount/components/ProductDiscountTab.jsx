/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import { IconPencil, IconPlus } from '@tabler/icons-react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import PosService from '@renderer/services/posService'
import { formatIDR } from '@renderer/pages/transactionPage/create/utils/posLogic'

const productGuid = (p) => p?.product_guid || p?.guid || ''
const productName = (p) => p?.product_name || p?.name || '-'
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().split('T')[0]

const emptyForm = () => ({
  product_id: '',
  promo_name: '',
  description: '',
  discount_type: 'nominal',
  discount: '',
  apply_mode: 'manual',
  allow_cashier_edit: false,
  min_qty: 1,
  min_subtotal: 0,
  bonus_products: [],
  start_date: day(0),
  end_date: day(30)
})

const DiscountForm = ({ row, products, onClose, onSaved }) => {
  const notifier = useNotifier()
  const posService = PosService()
  const editId = row?.guid || row?.id
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(() => {
    if (!row) return emptyForm()
    return {
      product_id: row.product_guid || row.product_id || '',
      promo_name: row.promo_name || '',
      description: row.description || '',
      discount_type: row.discount_type || 'nominal',
      discount: row.discount ?? '',
      apply_mode: row.apply_mode || 'manual',
      allow_cashier_edit: Boolean(row.allow_cashier_edit),
      min_qty: row.min_qty ?? 1,
      min_subtotal: row.min_subtotal ?? 0,
      bonus_products: Array.isArray(row.bonus_products) ? row.bonus_products : [],
      start_date: row.start_date?.split('T')[0] || day(0),
      end_date: row.end_date?.split('T')[0] || day(0)
    }
  })

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  const field = (key, label, props = {}) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={form[key]}
      onChange={set(key)}
      {...props}
    />
  )

  const save = async () => {
    const warn = (description) =>
      notifier.show({ message: 'Perhatian', description, severity: 'warning' })
    if ((!editId && !form.product_id) || form.discount === '') {
      return warn('Pilih produk dan masukkan nilai diskon.')
    }
    if (form.discount_type === 'percentage' && Number(form.discount) > 100) {
      return warn('Diskon persentase maksimal 100%.')
    }
    if (form.end_date < form.start_date) {
      return warn('Tanggal berakhir tidak boleh sebelum tanggal mulai.')
    }

    const payload = {
      discount: Number(form.discount),
      promo_name: form.promo_name || null,
      description: form.description || null,
      discount_type: form.discount_type,
      apply_mode: form.apply_mode,
      allow_cashier_edit: form.allow_cashier_edit,
      min_qty: Number(form.min_qty) || 1,
      min_subtotal: Number(form.min_subtotal) || 0,
      bonus_products: form.bonus_products.map((b) => ({
        product_guid: b.product_guid || b.guid,
        product_name: b.product_name || b.name,
        qty: Number(b.qty) || 1
      })),
      start_date: form.start_date,
      end_date: form.end_date
    }

    setSaving(true)
    try {
      if (editId) await posService.updateProductDiscount(editId, payload)
      else {
        await posService.createProductDiscount({
          outlet_id: localStorage.getItem('outletGuid'),
          product_id: form.product_id,
          ...payload
        })
      }
      notifier.show({
        message: 'Sukses',
        description: 'Diskon produk berhasil disimpan',
        severity: 'success'
      })
      onSaved()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: error?.response?.data?.message || 'Gagal menyimpan diskon produk',
        severity: 'error'
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editId ? 'Ubah Diskon Produk' : 'Tambah Diskon Produk'}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={12}>
            <Autocomplete
              size="small"
              disabled={Boolean(editId)}
              options={products}
              value={products.find((p) => productGuid(p) === form.product_id) || null}
              getOptionLabel={productName}
              isOptionEqualToValue={(a, b) => productGuid(a) === productGuid(b)}
              onChange={(_e, value) =>
                setForm((prev) => ({ ...prev, product_id: productGuid(value) }))
              }
              renderOption={(props, option) => (
                <li {...props} key={productGuid(option)}>
                  {productName(option)}
                </li>
              )}
              renderInput={(params) => <TextField {...params} label="Tipe Kamar / Produk *" />}
            />
          </Grid>
          <Grid size={12}>{field('promo_name', 'Nama Program Promo (opsional)')}</Grid>
          <Grid size={12}>
            {field('description', 'Syarat & Ketentuan / Deskripsi Promo', {
              multiline: true,
              minRows: 2
            })}
          </Grid>
          <Grid size={6}>
            {field('discount_type', 'Tipe Potongan', {
              select: true,
              children: [
                <MenuItem key="nominal" value="nominal">
                  Nominal (Rp)
                </MenuItem>,
                <MenuItem key="percentage" value="percentage">
                  Persentase (%)
                </MenuItem>
              ]
            })}
          </Grid>
          <Grid size={6}>{field('discount', 'Besar Potongan *', { type: 'number' })}</Grid>
          <Grid size={12}>
            {field('apply_mode', 'Metode Penerapan', {
              select: true,
              children: [
                <MenuItem key="manual" value="manual">
                  Manual (dipilih kasir)
                </MenuItem>,
                <MenuItem key="auto" value="auto">
                  Otomatis di POS
                </MenuItem>
              ]
            })}
          </Grid>
          <Grid size={6}>{field('min_qty', 'Min. Qty Beli', { type: 'number' })}</Grid>
          <Grid size={6}>{field('min_subtotal', 'Min. Belanja (Rp)', { type: 'number' })}</Grid>
          <Grid size={12}>
            <FormControlLabel
              control={
                <Switch
                  checked={form.allow_cashier_edit}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, allow_cashier_edit: e.target.checked }))
                  }
                />
              }
              label="Izinkan kasir mengubah besaran potongan di POS"
            />
          </Grid>
          <Grid size={12}>
            <Autocomplete
              multiple
              size="small"
              options={products}
              value={form.bonus_products.map(
                (b) => products.find((p) => productGuid(p) === (b.product_guid || b.guid)) || b
              )}
              getOptionLabel={productName}
              isOptionEqualToValue={(a, b) => productGuid(a) === productGuid(b)}
              onChange={(_e, value) =>
                setForm((prev) => ({
                  ...prev,
                  bonus_products: value.map((v) => ({
                    product_guid: productGuid(v),
                    product_name: productName(v),
                    // Pertahankan jumlah bonus yang sudah tersimpan
                    qty:
                      prev.bonus_products.find((b) => b.product_guid === productGuid(v))?.qty || 1
                  }))
                }))
              }
              renderInput={(params) => (
                <TextField {...params} label="Produk Bonus (opsional, Buy X Get Y)" />
              )}
            />
          </Grid>
          <Grid size={6}>
            {field('start_date', 'Tanggal Mulai', {
              type: 'date',
              InputLabelProps: { shrink: true }
            })}
          </Grid>
          <Grid size={6}>
            {field('end_date', 'Tanggal Berakhir', {
              type: 'date',
              InputLabelProps: { shrink: true }
            })}
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={save}>
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const ProductDiscountTab = () => {
  const posService = PosService()
  const notifier = useNotifier()
  const [rows, setRows] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(undefined)

  const load = async () => {
    setLoading(true)
    try {
      setRows(await posService.getProductDiscounts())
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: error?.response?.data?.message || 'Gagal memuat diskon produk',
        severity: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    posService
      .getDiscountableProducts()
      .then(setProducts)
      .catch((error) => console.warn('Gagal memuat produk:', error.message))
  }, [])

  const nameOf = (row) =>
    row.product_name ||
    row.product?.product_name ||
    row.product?.name ||
    productName(products.find((p) => [row.product_guid, row.product_id].includes(productGuid(p))))
  const visible = rows.filter((row) =>
    `${nameOf(row)} ${row.promo_name || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" mb={2}>
        <TextField
          size="small"
          placeholder="Cari diskon..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button
          variant="contained"
          startIcon={<IconPlus size={16} />}
          onClick={() => setEditing(null)}
        >
          Tambah Diskon
        </Button>
      </Stack>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Produk</TableCell>
              <TableCell>Program Promo</TableCell>
              <TableCell align="right">Potongan</TableCell>
              <TableCell>Penerapan</TableCell>
              <TableCell>Periode</TableCell>
              <TableCell align="center">Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading || visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  {loading ? (
                    <CircularProgress size={26} />
                  ) : (
                    <Typography color="text.secondary">Belum ada diskon produk.</Typography>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              visible.map((row) => (
                <TableRow key={row.guid || row.id} hover>
                  <TableCell>{nameOf(row)}</TableCell>
                  <TableCell>{row.promo_name || '-'}</TableCell>
                  <TableCell align="right">
                    {row.discount_type === 'percentage'
                      ? `${row.discount}%`
                      : formatIDR(row.discount)}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={row.apply_mode === 'auto' ? 'success' : 'default'}
                      label={row.apply_mode === 'auto' ? 'Otomatis' : 'Manual'}
                    />
                  </TableCell>
                  <TableCell>
                    {row.start_date?.split('T')[0] || '-'} s/d {row.end_date?.split('T')[0] || '-'}
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => setEditing(row)}>
                      <IconPencil size={16} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {editing !== undefined && (
        <DiscountForm
          row={editing}
          products={products}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            load()
          }}
        />
      )}
    </Box>
  )
}

export default ProductDiscountTab
