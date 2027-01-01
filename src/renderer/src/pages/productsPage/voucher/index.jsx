/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QRCodeSVG } from 'qrcode.react'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip
} from '@mui/material'
import { IconEdit, IconPlus, IconPrinter, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { errorMessage, outletId, rupiah, tanggal } from '@renderer/utils/format'

const CHANNELS = {
  ALL: 'Semua Channel',
  BOOKING_ENGINE: 'Booking Engine',
  STORE: 'Online Store',
  POS: 'Kasir POS'
}

const discountText = (v) => (v.type === 'percent' ? `${Number(v.value)}%` : rupiah(v.value))

const randomCode = () => `VCH-${Math.random().toString(36).substring(2, 8).toUpperCase()}`

// Voucher dicetak selebar kertas thermal lewat driver printer
const voucherHTML = (voucher, outlet) => {
  const qr = renderToStaticMarkup(<QRCodeSVG value={voucher.voucher_code} size={120} />)
  return renderToStaticMarkup(
    <div
      style={{
        width: '48mm',
        margin: '0 auto',
        padding: 8,
        border: '2px dashed #000',
        textAlign: 'center',
        fontFamily: 'monospace'
      }}
    >
      <div style={{ fontSize: 18, fontWeight: 'bold' }}>
        {outlet?.nama_outlet || localStorage.getItem('outletName') || 'Voucher'}
      </div>
      <div>Voucher Diskon</div>
      <div style={{ fontSize: 22, fontWeight: 'bold', margin: '10px 0' }}>
        {discountText(voucher)}
      </div>
      <div dangerouslySetInnerHTML={{ __html: qr }} />
      <div style={{ fontSize: 16, letterSpacing: 2, margin: '10px 0' }}>{voucher.voucher_code}</div>
      <div style={{ fontSize: 11 }}>
        Expired: {voucher.expired_at ? tanggal(voucher.expired_at) : 'Tanpa Batas Waktu'}
        <br />
        S&amp;K Berlaku
      </div>
    </div>
  )
}

const VoucherForm = ({ voucher, products, isHotel, onClose, onSaved }) => {
  const service = TradeService()
  const notifier = useNotifier()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(() => ({
    merchant_id: voucher?.merchant_id || outletId(),
    voucher_code: voucher?.voucher_code || randomCode(),
    type: voucher?.type || 'nominal',
    value: voucher?.value ?? '',
    quota: voucher?.quota ?? 1,
    expired_at: voucher?.expired_at?.split(/[T ]/)[0] || '',
    channel: voucher?.channel || 'ALL',
    scope_type: voucher?.scope_type || 'ALL',
    product_id: voucher?.product_id || '',
    product_name: voucher?.product_name || ''
  }))
  const unit = isHotel ? 'Tipe Kamar' : 'Produk'
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const warn = (description) =>
    notifier.show({ message: 'Perhatian', description, severity: 'warning' })

  const save = async (e) => {
    e.preventDefault()
    const value = Number(form.value)
    if (form.type === 'percent' && (value <= 0 || value > 100)) {
      return warn('Nilai diskon persentase harus antara 1% sampai 100%')
    }
    if (form.scope_type === 'PRODUCT' && !form.product_id) return warn(`Pilih ${unit}`)

    const payload = {
      ...form,
      merchant_id: outletId() || form.merchant_id,
      expired_at: form.expired_at ? `${form.expired_at} 23:59:59` : null
    }
    setSaving(true)
    try {
      if (voucher) await service.updateVoucher(voucher.guid, payload)
      else await service.createVoucher(payload)
      notifier.show({
        message: 'Sukses',
        description: voucher ? 'Voucher berhasil diupdate' : 'Voucher berhasil dibuat',
        severity: 'success'
      })
      onSaved()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal menyimpan voucher'),
        severity: 'error'
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={() => !saving && onClose()} maxWidth="xs" fullWidth>
      <form onSubmit={save}>
        <DialogTitle>{voucher ? 'Edit Voucher' : 'Tambah Voucher'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              required
              label="Kode Voucher"
              value={form.voucher_code}
              onChange={(e) => set({ voucher_code: e.target.value.toUpperCase() })}
            />
            <TextField
              select
              label="Tipe Diskon"
              value={form.type}
              onChange={(e) =>
                set({
                  type: e.target.value,
                  ...(e.target.value === 'percent' && Number(form.value) > 100 && { value: '100' })
                })
              }
            >
              <MenuItem value="nominal">Nominal (Rp)</MenuItem>
              <MenuItem value="percent">Persentase (%)</MenuItem>
            </TextField>
            <TextField
              required
              type="number"
              label={form.type === 'nominal' ? 'Nilai Diskon (Rp)' : 'Nilai Diskon (%)'}
              helperText={form.type === 'percent' ? 'Maksimal 100%' : undefined}
              value={form.value}
              inputProps={form.type === 'percent' ? { min: 1, max: 100 } : { min: 0 }}
              onChange={(e) => set({ value: e.target.value })}
            />
            <TextField
              required
              type="number"
              label="Kuota (Maksimal Penggunaan)"
              value={form.quota}
              inputProps={{ min: 1 }}
              onChange={(e) => set({ quota: e.target.value })}
            />
            <TextField
              select
              label="Saluran / Channel Voucher"
              value={form.channel}
              onChange={(e) => set({ channel: e.target.value })}
            >
              <MenuItem value="ALL">Semua Channel (Store, Booking Engine & POS)</MenuItem>
              <MenuItem value="BOOKING_ENGINE">Khusus Booking Engine (Hotel)</MenuItem>
              <MenuItem value="STORE">Khusus Toko Online (DMB Store)</MenuItem>
              <MenuItem value="POS">Khusus Kasir / POS Toko</MenuItem>
            </TextField>
            <TextField
              select
              label="Cakupan Produk"
              value={form.scope_type}
              onChange={(e) =>
                set({
                  scope_type: e.target.value,
                  ...(e.target.value === 'ALL' && { product_id: '', product_name: '' })
                })
              }
            >
              <MenuItem value="ALL">Semua {unit}</MenuItem>
              <MenuItem value="PRODUCT">Khusus 1 {unit}</MenuItem>
            </TextField>
            {form.scope_type === 'PRODUCT' && (
              <TextField
                select
                label={`Pilih ${unit} *`}
                value={form.product_id}
                onChange={(e) => {
                  const found = products.find((p) => (p.guid || String(p.id)) === e.target.value)
                  set({
                    product_id: e.target.value,
                    product_name: found?.product_name || found?.name || ''
                  })
                }}
              >
                {products.map((p) => (
                  <MenuItem key={p.guid || p.id} value={p.guid || String(p.id)}>
                    {p.product_name || p.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <TextField
              type="date"
              label="Tanggal Expired"
              helperText="Kosongkan jika tidak ada batas waktu"
              value={form.expired_at}
              InputLabelProps={{ shrink: true }}
              onChange={(e) => set({ expired_at: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button color="inherit" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export const VoucherPage = () => {
  const service = TradeService()
  const notifier = useNotifier()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [outlet, setOutlet] = useState(null)
  const [editing, setEditing] = useState(undefined)
  const [deleting, setDeleting] = useState(null)

  const isHotel =
    String(outlet?.category_id) === '1' || localStorage.getItem('outletCategoryId') === '1'

  const load = async () => {
    setLoading(true)
    try {
      setRows(await service.getVouchers())
    } catch (error) {
      console.error('Gagal memuat voucher:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    service.getProducts().then(setProducts).catch(console.warn)
    service.getOutletDetail().then(setOutlet).catch(console.warn)
  }, [])

  const remove = async () => {
    try {
      await service.deleteVoucher(deleting.guid)
      notifier.show({
        message: 'Sukses',
        description: 'Voucher berhasil dihapus',
        severity: 'success'
      })
      await load()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal menghapus voucher'),
        severity: 'error'
      })
    }
    setDeleting(null)
  }

  const print = async (voucher) => {
    const result = await window.api.printOrderReceipt({
      contentHTML: voucherHTML(voucher, outlet),
      paperSize: 'MM58',
      copies: 1
    })
    if (!result?.success) {
      notifier.show({ message: 'Gagal', description: result?.error, severity: 'error' })
    }
  }

  const columns = [
    { label: 'Kode Voucher', render: (v) => <b>{v.voucher_code}</b> },
    {
      label: 'Tipe',
      render: (v) => (
        <Chip
          size="small"
          color={v.type === 'percent' ? 'info' : 'primary'}
          label={v.type === 'percent' ? 'Persentase' : 'Nominal'}
        />
      )
    },
    { label: 'Nilai Diskon', render: discountText },
    {
      label: 'Channel',
      render: (v) => <Chip size="small" label={CHANNELS[v.channel] || 'Semua Channel'} />
    },
    {
      label: 'Berlaku Untuk',
      render: (v) => (
        <Chip
          size="small"
          variant="outlined"
          label={
            v.scope_type === 'PRODUCT' ? v.product_name || 'Kamar/Produk Khusus' : 'Semua Produk'
          }
        />
      )
    },
    { label: 'Kuota (Terpakai)', render: (v) => `${v.quota} (${v.used || 0})` },
    { label: 'Expired', render: (v) => tanggal(v.expired_at) },
    {
      label: 'Status',
      render: (v) => (
        <Chip
          size="small"
          color={v.status === 1 ? 'success' : 'default'}
          label={v.status === 1 ? 'Aktif' : 'Non-Aktif'}
        />
      )
    },
    {
      label: 'Aksi',
      align: 'center',
      render: (v) => (
        <Stack direction="row" justifyContent="center">
          <Tooltip title="Cetak">
            <IconButton size="small" onClick={() => print(v)}>
              <IconPrinter size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Edit">
            <IconButton size="small" color="primary" onClick={() => setEditing(v)}>
              <IconEdit size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Hapus">
            <IconButton size="small" color="error" onClick={() => setDeleting(v)}>
              <IconTrash size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      )
    }
  ]

  return (
    <PageShell
      title="Voucher"
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={16} />}
          onClick={() => setEditing(null)}
        >
          Tambah Voucher
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada voucher yang dibuat."
      />
      {editing !== undefined && (
        <VoucherForm
          voucher={editing}
          products={products}
          isHotel={isHotel}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            load()
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Hapus Voucher?"
          text="Voucher yang dihapus tidak bisa dikembalikan!"
          confirmLabel="Ya, Hapus"
          color="error"
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </PageShell>
  )
}
