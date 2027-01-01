/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconUpload } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import BookingService from '@renderer/services/bookingService'
import MediaService from '@renderer/services/mediaService'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, outletId, rupiah, today } from '@renderer/utils/format'
import { useCashierGuard } from './useCashierGuard'
import { addDays, useRoomRates } from './useRoomRates'

const emptyRoom = () => ({ roomType: '', ratePlan: '', adult: '', child: '' })

const initialForm = () => ({
  checkIn: today(),
  checkOut: today(1),
  monthly: false,
  customer: null,
  name: '',
  email: '',
  phone: '',
  rooms: [emptyRoom()],
  notes: '',
  discountType: '',
  discount: '',
  method: '',
  status: 'PAID',
  sender: '',
  reference: '',
  bankId: '',
  cardType: '',
  approval: '',
  trace: '',
  tenor: '',
  customTenor: '',
  proof: null
})

const Column = ({ title, children }) => (
  <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
    <Typography variant="h6">{title}</Typography>
    <Divider sx={{ my: 1.5 }} />
    <Stack spacing={2}>{children}</Stack>
  </Grid>
)

const Select = ({ options, ...props }) => (
  <TextField select size="small" fullWidth {...props}>
    {options.map(([value, label]) => (
      <MenuItem key={value} value={value}>
        {label}
      </MenuItem>
    ))}
  </TextField>
)

const GuestTransactionPage = () => {
  useCashierGuard()
  const navigate = useNavigate()
  // Diisi saat dibuka dari Room Chart
  const { state: prefill } = useLocation()
  const notify = useNotify()
  const service = BookingService()
  const media = MediaService()
  const [form, setForm] = useState(() => {
    const base = initialForm()
    if (!prefill?.checkIn) return base
    return {
      ...base,
      checkIn: prefill.checkIn,
      checkOut: prefill.checkOut,
      rooms: [{ ...emptyRoom(), roomType: prefill.roomType || '' }]
    }
  })
  const [search, setSearch] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const field = (key, extra) => ({
    size: 'small',
    fullWidth: true,
    value: form[key],
    onChange: (e) => set({ [key]: e.target.value }),
    ...extra
  })
  const setRoom = (index, patch) =>
    set({ rooms: form.rooms.map((r, i) => (i === index ? { ...r, ...patch } : r)) })

  const { data: roomTypes } = useReport(() => service.getRoomTypes(), [], {
    errorText: 'Gagal memuat tipe kamar'
  })
  const { data: banks } = useReport(() => service.getBanks(), [], {
    errorText: 'Gagal memuat daftar bank'
  })
  const [customers, setCustomers] = useState([])
  useEffect(() => {
    const timer = setTimeout(() => {
      service
        .getCustomers(search)
        .then(setCustomers)
        .catch(() => {})
    }, 300)
    return () => clearTimeout(timer)
    // service dibuat ulang tiap render; cukup muat saat kata kunci berubah
  }, [search])

  const { roomInfo, nights } = useRoomRates(form.rooms, form.checkIn, form.checkOut)
  const infos = form.rooms.map(roomInfo)

  const subTotal = infos.reduce((sum, info) => sum + info.total, 0)
  const rawDiscount = Number(form.discount || 0)
  const discount = Math.min(
    subTotal,
    form.discountType === 'percentage' ? (rawDiscount / 100) * subTotal : rawDiscount
  )

  const needsProof = ['bank_transfer', 'debit_credit'].includes(form.method)
  const chosen = (type) => form.rooms.filter((r) => r.roomType === type).length
  const roomsValid =
    nights > 0 &&
    form.rooms.every((room, i) => {
      const info = infos[i]
      return (
        info.plan &&
        !info.priceLoading &&
        room.adult !== '' &&
        room.child !== '' &&
        chosen(room.roomType) <= (info.vacant ?? 0)
      )
    })
  const paymentValid = {
    '': false,
    Cash: Boolean(form.sender),
    bank_transfer: Boolean(form.reference && form.sender && form.bankId && form.proof),
    debit_credit: Boolean(
      form.cardType && form.approval && form.trace && form.reference && form.proof
    ),
    cicilan: Boolean(form.customer)
  }[form.method]
  const valid = roomsValid && paymentValid && (form.customer || (form.name && form.phone))

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const result = await media.uploadReceipt(file)
      if (!result.url) throw new Error(result.message)
      set({ proof: { name: file.name, url: result.url } })
    } catch (error) {
      notify.error(error, 'Gagal mengunggah bukti')
    } finally {
      setUploading(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!valid || saving) return
    setSaving(true)
    const bank = (banks || []).find((b) => b.id === form.bankId)
    const name = form.sender || form.name || form.customer?.full_name || ''
    try {
      const result = await service.createReservation({
        outlet_id: outletId(),
        type_order: 'WALKIN',
        check_in: form.checkIn,
        check_out: form.checkOut,
        items: form.rooms.map((room, i) => ({
          product_id: room.roomType,
          rate_plan_id: room.ratePlan,
          qty: 1,
          note: form.notes,
          adult_qty: room.adult,
          child_qty: room.child,
          breakfast: infos[i].plan.is_breakfast ? 'true' : 'false'
        })),
        ...(form.customer && { customer_id: form.customer.id }),
        payment_method: form.method,
        name,
        billing_name: name,
        phone: form.phone || form.customer?.phone || '',
        email: form.email,
        bank_name: bank?.name || '',
        bank_account: bank?.account_no || '',
        attachment: form.proof?.url || '',
        refference_id: form.reference,
        no_appr: form.approval,
        no_trace: form.trace,
        ticket_status: 'CHECKIN',
        is_repeat: form.monthly,
        status:
          form.method === 'cicilan' ? 'SUBMIT' : form.method === 'Cash' ? form.status : 'PAID',
        ...(form.method === 'cicilan' && {
          tenor_cicilan: form.tenor === 'custom' ? form.customTenor : form.tenor
        }),
        ...(form.discountType && {
          discount_type: form.discountType,
          discount_nominal: rawDiscount
        })
      })
      notify.success('Berhasil membuat transaksi baru')
      if (result.payments?.payment_guide) window.open(result.payments.payment_guide, '_blank')
      navigate(`/transaction/detail/${result.guid}`)
    } catch (error) {
      notify.error(error, error.response?.data?.data?.message || 'Gagal membuat transaksi')
      setSaving(false)
    }
  }

  const types = (roomTypes || []).filter((t) => t.is_minibar === false)

  return (
    <PageShell title="Reservasi Baru">
      <form onSubmit={submit}>
        <Grid container spacing={3}>
          <Column title="Detail Booking">
            <TextField
              size="small"
              type="number"
              label="Jumlah Kamar"
              value={form.rooms.length}
              onChange={(e) => {
                const count = Math.min(50, Math.max(1, parseInt(e.target.value, 10) || 1))
                set({
                  rooms: Array.from({ length: count }, (_, i) => form.rooms[i] || emptyRoom())
                })
              }}
              slotProps={{ htmlInput: { min: 1, max: 50 } }}
            />
            <TextField
              type="date"
              label="Check In"
              {...field('checkIn', {
                onChange: (e) => set({ checkIn: e.target.value, checkOut: '' })
              })}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today(-1) } }}
            />
            <TextField
              type="date"
              label="Check Out"
              disabled={!form.checkIn}
              {...field('checkOut')}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: form.checkIn ? addDays(form.checkIn, 1) : undefined }
              }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.monthly}
                  onChange={(e) => set({ monthly: e.target.checked })}
                />
              }
              label="Transaksi ini bulanan"
            />
          </Column>

          <Column title="Detail Tamu">
            <Autocomplete
              size="small"
              options={customers}
              value={form.customer}
              filterOptions={(x) => x}
              getOptionLabel={(o) => o.full_name || ''}
              isOptionEqualToValue={(o, v) => o.id === v.id}
              noOptionsText="Pelanggan tidak ditemukan"
              onInputChange={(_e, value, reason) => reason === 'input' && setSearch(value)}
              onChange={(_e, customer) =>
                set({
                  customer,
                  sender: customer?.full_name || '',
                  ...(!customer && form.method === 'cicilan' && { method: '' })
                })
              }
              renderInput={(params) => <TextField {...params} label="Pilih Pelanggan (Opsional)" />}
            />
            {!form.customer && <TextField label="Nama Pemesan" {...field('name')} />}
            <TextField label="E-mail Pemesan" type="email" {...field('email')} />
            <TextField label="Nomor HP" {...field('phone')} />
          </Column>

          <Column title="Detail Kamar">
            {form.rooms.map((room, i) => {
              const info = infos[i]
              return (
                <Stack key={i} spacing={1.5}>
                  {form.rooms.length > 1 && (
                    <Typography variant="subtitle2">Kamar {i + 1}</Typography>
                  )}
                  <Select
                    label="Tipe Kamar"
                    value={room.roomType}
                    onChange={(e) => setRoom(i, { roomType: e.target.value, ratePlan: '' })}
                    options={types.map((t) => [t.guid, t.product_name])}
                  />
                  <Select
                    label={info.loading ? 'Memuat rate plan...' : 'Rate Plan'}
                    value={info.plan ? room.ratePlan : ''}
                    disabled={!room.roomType || info.loading}
                    onChange={(e) => setRoom(i, { ratePlan: e.target.value })}
                    options={info.plans.map((p) => [String(p.id), p.name])}
                    helperText={
                      room.roomType && !info.loading
                        ? !info.plans.length
                          ? 'Rate plan tidak tersedia untuk durasi ini'
                          : `Kamar vacant clean: ${info.vacant}`
                        : undefined
                    }
                    error={Boolean(
                      info.vacant !== undefined && chosen(room.roomType) > info.vacant
                    )}
                  />
                  {info.plan && (
                    <Box p={1} borderRadius={1} bgcolor="primary.light">
                      <Typography variant="caption" display="block" fontWeight={700}>
                        {info.priceLoading
                          ? 'Memuat harga...'
                          : `${rupiah(info.nightPrice)} / malam`}
                      </Typography>
                      {!info.priceLoading && (
                        <Typography variant="caption" display="block">
                          Total {nights} malam: {rupiah(info.total)}
                        </Typography>
                      )}
                      <Typography variant="caption" display="block">
                        Breakfast: {info.plan.is_breakfast ? 'Ya' : 'Tidak'}
                        {info.plan.min_nights ? ` · Min. ${info.plan.min_nights} malam` : ''}
                      </Typography>
                    </Box>
                  )}
                  <Stack direction="row" spacing={1}>
                    <Select
                      label="Dewasa"
                      value={room.adult}
                      onChange={(e) => setRoom(i, { adult: e.target.value })}
                      options={['1', '2', '3'].map((v) => [v, v])}
                    />
                    <Select
                      label="Anak"
                      value={room.child}
                      onChange={(e) => setRoom(i, { child: e.target.value })}
                      options={['0', '1', '2'].map((v) => [v, v])}
                    />
                  </Stack>
                  {i < form.rooms.length - 1 && <Divider />}
                </Stack>
              )
            })}
          </Column>

          <Column title="Catatan & Pembayaran">
            <TextField label="Catatan (Keterangan)" multiline rows={3} {...field('notes')} />
            <Select
              label="Jenis Diskon"
              {...field('discountType', {
                onChange: (e) => set({ discountType: e.target.value, discount: '' })
              })}
              options={[
                ['', 'Tanpa diskon'],
                ['percentage', 'Diskon Persen'],
                ['nominal', 'Diskon Nominal']
              ]}
            />
            {form.discountType && (
              <TextField
                label={form.discountType === 'nominal' ? 'Diskon (Rp)' : 'Diskon (%)'}
                {...field('discount', {
                  value: form.discount === '' ? '' : angka(form.discount),
                  onChange: (e) => {
                    const value = Number(e.target.value.replace(/\D/g, ''))
                    set({
                      discount: form.discountType === 'percentage' ? Math.min(100, value) : value
                    })
                  }
                })}
              />
            )}
            <Select
              label="Pembayaran"
              {...field('method', {
                onChange: (e) => set({ method: e.target.value, tenor: '', customTenor: '' })
              })}
              options={[
                ['Cash', 'Tunai'],
                ['bank_transfer', 'Transfer'],
                ['debit_credit', 'Debit/Kredit'],
                ...(form.customer ? [['cicilan', 'Cicilan']] : [])
              ]}
            />
            {form.method === 'Cash' && (
              <>
                <Select
                  label="Status Pembayaran"
                  {...field('status')}
                  options={[
                    ['SUBMIT', 'Belum Bayar'],
                    ['PAID', 'Sudah Bayar']
                  ]}
                />
                <TextField label="Nama Pemesan" {...field('sender')} />
              </>
            )}
            {form.method === 'bank_transfer' && (
              <>
                <TextField label="Nomor Referensi" {...field('reference')} />
                <TextField label="Nama Pengirim" {...field('sender')} />
                <Select
                  label="Bank Penerima"
                  {...field('bankId')}
                  options={(banks || []).map((b) => [b.id, `${b.name} - ${b.account_no}`])}
                />
              </>
            )}
            {form.method === 'debit_credit' && (
              <>
                <Select
                  label="Tipe Kartu"
                  {...field('cardType')}
                  options={[
                    ['debit', 'Debit'],
                    ['credit', 'Kredit']
                  ]}
                />
                <TextField label="Approval Code" {...field('approval')} />
                <TextField label="Seri Trace" {...field('trace')} />
                <TextField label="Nomor Referensi" {...field('reference')} />
              </>
            )}
            {needsProof && (
              <Button
                component="label"
                variant="outlined"
                disabled={uploading}
                startIcon={<IconUpload size={18} />}
              >
                {uploading
                  ? 'Mengunggah...'
                  : form.proof?.name ||
                    (form.method === 'bank_transfer' ? 'Bukti Transfer' : 'Bukti Struk')}
                <input
                  hidden
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => upload(e.target.files[0])}
                />
              </Button>
            )}
            {form.method === 'cicilan' && (
              <>
                <Select
                  label="Tenor"
                  {...field('tenor')}
                  options={[...['1', '2', '3', '6', '12'].map((v) => [v, v]), ['custom', 'Custom']]}
                />
                {form.tenor === 'custom' && (
                  <TextField label="Tenor Bayar" type="number" {...field('customTenor')} />
                )}
              </>
            )}
          </Column>
        </Grid>

        <Divider sx={{ my: 2 }} />
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Sub Total {rupiah(subTotal)} · Diskon {rupiah(discount)}
            </Typography>
            <Typography variant="h5">Total {rupiah(subTotal - discount)}</Typography>
          </Box>
          <Stack direction="row" spacing={1.5}>
            <Button color="inherit" onClick={() => setForm(initialForm())}>
              Reset
            </Button>
            <Button type="submit" variant="contained" disabled={!valid || saving || uploading}>
              {saving ? 'Proses...' : 'Pesan Sekarang'}
            </Button>
          </Stack>
        </Stack>
      </form>
    </PageShell>
  )
}

export default GuestTransactionPage
