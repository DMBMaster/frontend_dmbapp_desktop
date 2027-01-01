import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Autocomplete,
  Box,
  Button,
  Grid,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import { IconTrash, IconUpload } from '@tabler/icons-react'
import { useDropzone } from 'react-dropzone'
import PageShell from '@renderer/components/shared/PageShell'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { errorMessage, outletId, today } from '@renderer/utils/format'

const generateNumber = () =>
  `DO-${today().replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`

export const CreateDeliveryOrderPage = () => {
  const navigate = useNavigate()
  const service = TradeService()
  const notifier = useNotifier()

  const [invoices, setInvoices] = useState([])
  const [search, setSearch] = useState('')
  const [invoice, setInvoice] = useState(null)
  const [employees, setEmployees] = useState([])
  const [products, setProducts] = useState([])
  const [driver, setDriver] = useState(null)
  const [items, setItems] = useState([])
  const [form, setForm] = useState({
    no: generateNumber(),
    date: today(),
    address: '',
    notes: ''
  })
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  const fail = (error, fallback) =>
    notifier.show({
      message: 'Gagal',
      description: errorMessage(error, fallback),
      severity: 'error'
    })

  useEffect(() => {
    service.getEmployees().then(setEmployees).catch(console.warn)
    service.getProductsV2().then(setProducts).catch(console.warn)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      service
        .searchInvoices(search)
        .then(setInvoices)
        .catch(() => setInvoices([]))
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const chooseInvoice = async (_e, value) => {
    setInvoice(value)
    setItems([])
    if (!value) return
    try {
      const detail = await service.getInvoiceDetail(value.guid)
      // Hanya item yang belum pernah dibuatkan surat jalan
      setItems(
        (detail?.transaction || []).flatMap((trx) =>
          (trx.transaction_item || [])
            .filter((item) => item.delivery_order_id === null)
            .map((item) => ({
              product_id: item.product_id,
              trx_item_id: item.id,
              name: item.name || item.product_detail?.name,
              qty: item.qty,
              satuan: item.satuan || '-',
              notes: item.note || ''
            }))
        )
      )
      setForm((prev) => ({ ...prev, address: detail?.to_company_address || '' }))
    } catch (error) {
      fail(error, 'Gagal memuat item faktur')
    }
  }

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'image/*': [], 'application/pdf': [] },
    multiple: false,
    onDrop: async (files) => {
      if (!files[0]) return
      try {
        const url = await service.uploadReceipt(files[0])
        if (url) setFile({ name: files[0].name, url })
      } catch (error) {
        fail(error, 'Gagal mengupload lampiran')
      }
    }
  })

  const ready = items.length > 0 && form.date && form.no && driver

  const submit = async () => {
    setSaving(true)
    try {
      await service.createDeliveryOrder({
        outlet_id: outletId(),
        no: form.no,
        date_created: form.date,
        invoice_id: invoice.id,
        status: 0,
        address: form.address,
        employee_id: driver.guid,
        notes: form.notes,
        products: items.map(({ product_id, trx_item_id, notes }) => ({
          product_id,
          trx_item_id,
          notes
        })),
        ...(file && { attachment: file.url })
      })
      notifier.show({ message: 'Sukses', description: 'DO berhasil dibuat', severity: 'success' })
      navigate('/transaction/do')
    } catch (error) {
      fail(error, 'Gagal membuat surat jalan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell title="Buat Surat Jalan">
      <Stack spacing={2}>
        <Autocomplete
          options={invoices}
          value={invoice}
          filterOptions={(list) => list}
          getOptionLabel={(o) => `${o.name || '-'} - ${o.invoice_number}`}
          isOptionEqualToValue={(a, b) => a.guid === b.guid}
          onInputChange={(_e, value, reason) => reason === 'input' && setSearch(value)}
          onChange={chooseInvoice}
          renderInput={(params) => <TextField {...params} label="Pilih Faktur" />}
        />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField fullWidth label="Nomor Surat Jalan" value={form.no} onChange={set('no')} />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Autocomplete
              options={employees}
              value={driver}
              getOptionLabel={(o) => o.employee_name || o.name || ''}
              isOptionEqualToValue={(a, b) => a.guid === b.guid}
              onChange={(_e, value) => setDriver(value)}
              renderInput={(params) => <TextField {...params} label="Driver *" />}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              type="date"
              label="Tanggal"
              value={form.date}
              inputProps={{ min: today() }}
              InputLabelProps={{ shrink: true }}
              onChange={set('date')}
            />
          </Grid>
          <Grid size={12}>
            <TextField fullWidth label="Alamat" value={form.address} onChange={set('address')} />
          </Grid>
        </Grid>

        <Box>
          <Typography variant="subtitle2" mb={1}>
            Produk yang dikirimkan
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Item</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell>Catatan</TableCell>
                <TableCell align="center">Aksi</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    {invoice ? 'Tidak ada item yang bisa dikirim' : 'Pilih terlebih dahulu faktur'}
                  </TableCell>
                </TableRow>
              )}
              {items.map((item, index) => (
                <TableRow key={item.trx_item_id}>
                  <TableCell>
                    {products.find((p) => p.guid === item.product_id)?.name || item.name || '-'}
                  </TableCell>
                  <TableCell align="right">{item.qty}</TableCell>
                  <TableCell>{item.satuan}</TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      fullWidth
                      value={item.notes}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) => (i === index ? { ...it, notes: e.target.value } : it))
                        )
                      }
                    />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => setItems((p) => p.filter((_, i) => i !== index))}
                    >
                      <IconTrash size={16} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>

        <Box
          {...getRootProps()}
          sx={{
            p: 2,
            border: '1px dashed',
            borderColor: 'divider',
            borderRadius: 2,
            textAlign: 'center',
            cursor: 'pointer'
          }}
        >
          <input {...getInputProps()} />
          <IconUpload size={20} />
          <Typography variant="body2" color="text.secondary">
            {file ? file.name : 'Tarik file ke sini atau klik untuk memilih lampiran'}
          </Typography>
        </Box>
        <TextField label="Catatan" multiline rows={3} value={form.notes} onChange={set('notes')} />
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button color="inherit" onClick={() => navigate('/transaction/do')}>
            Batal
          </Button>
          <Button variant="contained" disabled={!ready || saving} onClick={submit}>
            Buat Surat Jalan
          </Button>
        </Stack>
      </Stack>
    </PageShell>
  )
}
