import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import {
  Autocomplete,
  Box,
  Button,
  Grid,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import { IconPlus, IconTrash, IconUpload } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import OperationService from '@renderer/services/operationService'
import { outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const productName = (p) => p?.name_product || p?.product_name || p?.name || ''
const unitName = (value) =>
  typeof value === 'string' ? value : value?.name_satuan || value?.satuan?.name_satuan || ''
const newRow = () => ({ key: crypto.randomUUID(), product: null, qty: 1, satuan: '', notes: '' })

export const CreateReceivePage = () => {
  const navigate = useNavigate()
  const notify = useNotify()
  const service = OperationService()
  const [options, setOptions] = useState({ products: [], suppliers: [], preOrders: [] })
  const [header, setHeader] = useState({
    number: '',
    date: dayjs().format('YYYY-MM-DD'),
    supplier: null,
    order: null,
    notes: '',
    receipt: ''
  })
  const [items, setItems] = useState(() => [newRow()])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pending, setPending] = useState(null)

  useEffect(() => {
    service.getReceiveOptions().then(setOptions)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (patch) => setHeader((prev) => ({ ...prev, ...patch }))
  const setItem = (key, patch) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)))

  // Memilih PO mengisi supplier, catatan, dan daftar barang (tanpa harga)
  const selectOrder = (order) => {
    set({ order })
    if (!order) return
    const supplierId = order.suplier_id || order.supplier_id
    const supplier = options.suppliers.find((s) => s.id === supplierId || s.guid === supplierId)
    set({
      ...(supplier ? { supplier } : {}),
      ...(order.nomor ? { notes: `Penerimaan fisik dari PO: ${order.nomor}` } : {})
    })
    if (!order.items?.length) return
    setItems(
      order.items.map((it) => {
        const found = options.products.find((p) => p.id === it.product_id || p.guid === it.guid)
        return {
          key: crypto.randomUUID(),
          product: found || {
            id: it.product_id,
            guid: it.guid,
            name: it.product_name || `Item #${it.product_id}`
          },
          qty: Number(it.qty || 1),
          satuan: unitName(it.satuan || found?.satuan),
          notes: it.notes || ''
        }
      })
    )
  }

  const upload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      set({ receipt: await service.uploadReceipt(file) })
      notify.success('Foto Surat Jalan berhasil diunggah')
    } catch (error) {
      notify.error(error, 'Gagal mengunggah foto surat jalan')
    } finally {
      setUploading(false)
    }
  }

  const submit = (event) => {
    event.preventDefault()
    const number = header.number.trim()
    if (!number) return notify.warning('Nomor Surat Jalan / Faktur wajib diisi')
    const valid = items.filter((i) => i.product && Number(i.qty) > 0)
    if (!valid.length) return notify.warning('Pilih minimal 1 produk dengan Qty masuk yang valid')

    // Harga dikirim 0: staf gudang hanya mencatat kuantitas fisik
    setPending({
      outlet_id: outletId(),
      no_facture: number,
      date: header.date,
      category: 'receive',
      transaction_type: 'IN',
      suplier_id: header.supplier?.id || header.supplier?.guid || null,
      pre_order_id: header.order?.id || null,
      notes: header.notes.trim() || `Penerimaan Barang Gudang (Surat Jalan: ${number})`,
      receipt: header.receipt || null,
      products: valid.map((i) => ({
        guid: i.product.guid,
        qty: Number(i.qty),
        price: 0,
        type: 'IN',
        notes: i.notes || 'Diterima gudang fisik',
        product_satuan_id: i.product.satuan_id || null
      }))
    })
  }

  const save = async () => {
    setSaving(true)
    try {
      await service.createReceive(pending)
      notify.success('Barang berhasil diterima, stok bertambah di sistem')
      navigate('/inventory/receive')
    } catch (error) {
      notify.error(error, 'Gagal mencatat penerimaan barang')
      setPending(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell title="Terima Barang Masuk">
      <form onSubmit={submit}>
        <Grid container spacing={2} mb={3}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Autocomplete
              size="small"
              options={options.preOrders}
              value={header.order}
              onChange={(_e, value) => selectOrder(value)}
              getOptionLabel={(o) =>
                `${o.nomor || 'PO'} - ${o.suplier?.name || 'Supplier'} (${o.date?.split('T')[0] || ''})`
              }
              renderInput={(p) => <TextField {...p} label="Referensi PO (Opsional)" />}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              required
              size="small"
              label="Nomor Surat Jalan / Faktur Supplier"
              value={header.number}
              onChange={(e) => set({ number: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              required
              type="date"
              size="small"
              label="Tanggal Terima Fisik"
              InputLabelProps={{ shrink: true }}
              value={header.date}
              onChange={(e) => set({ date: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Autocomplete
              size="small"
              options={options.suppliers}
              value={header.supplier}
              onChange={(_e, supplier) => set({ supplier })}
              getOptionLabel={(s) => s.name || s.suplier_name || ''}
              renderInput={(p) => <TextField {...p} label="Supplier / Pengirim" />}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Box display="flex" gap={1} alignItems="center">
              <Button
                variant="outlined"
                component="label"
                startIcon={<IconUpload size={16} />}
                disabled={uploading}
              >
                {uploading ? 'Mengunggah...' : header.receipt ? 'Ubah Foto' : 'Unggah Surat Jalan'}
                <input type="file" accept="image/*,application/pdf" hidden onChange={upload} />
              </Button>
              {header.receipt && (
                <Typography variant="caption" color="success.main">
                  ✓ Terunggah
                </Typography>
              )}
            </Box>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              size="small"
              label="Catatan / Kondisi Pengiriman"
              value={header.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </Grid>
        </Grid>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nama Produk / Barang</TableCell>
                <TableCell width={120}>Qty Fisik</TableCell>
                <TableCell width={140}>Satuan</TableCell>
                <TableCell>Catatan Kondisi Barang</TableCell>
                <TableCell width={60} />
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.key}>
                  <TableCell sx={{ minWidth: 280 }}>
                    <Autocomplete
                      size="small"
                      options={options.products}
                      value={row.product}
                      isOptionEqualToValue={(a, b) => a.guid === b.guid}
                      getOptionKey={(p) => p.guid}
                      getOptionLabel={(p) => `${productName(p)} (${p.product_code || '-'})`}
                      onChange={(_e, product) =>
                        setItem(row.key, {
                          product,
                          satuan: unitName(product?.satuan || product?.measurement_unit)
                        })
                      }
                      renderInput={(p) => (
                        <TextField {...p} placeholder="Pilih produk..." required />
                      )}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      size="small"
                      required
                      inputProps={{ min: 1, step: 'any' }}
                      value={row.qty}
                      onChange={(e) => setItem(row.key, { qty: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      value={row.satuan}
                      onChange={(e) => setItem(row.key, { satuan: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      fullWidth
                      size="small"
                      value={row.notes}
                      onChange={(e) => setItem(row.key, { notes: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton
                      color="error"
                      size="small"
                      disabled={items.length === 1}
                      onClick={() => setItems((p) => p.filter((i) => i.key !== row.key))}
                    >
                      <IconTrash size={18} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box display="flex" justifyContent="space-between" mt={2}>
          <Button
            startIcon={<IconPlus size={16} />}
            onClick={() => setItems((p) => [...p, newRow()])}
          >
            Tambah Baris Barang
          </Button>
          <Box display="flex" gap={1}>
            <Button color="inherit" onClick={() => navigate('/inventory/receive')}>
              Batal
            </Button>
            <Button type="submit" variant="contained" disabled={saving || uploading}>
              Simpan Penerimaan Barang
            </Button>
          </Box>
        </Box>
      </form>

      {pending && (
        <ConfirmDialog
          title="Simpan Penerimaan Barang?"
          text={`${pending.products.length} barang akan dicatat masuk dan stok bertambah.`}
          confirmLabel="Simpan"
          loading={saving}
          onConfirm={save}
          onClose={() => !saving && setPending(null)}
        />
      )}
    </PageShell>
  )
}
