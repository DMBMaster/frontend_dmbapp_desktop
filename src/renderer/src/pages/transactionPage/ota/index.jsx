import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Autocomplete,
  Button,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import BookingService from '@renderer/services/bookingService'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, outletId } from '@renderer/utils/format'
import { useCashierGuard } from '../guest/useCashierGuard'

const CHANNELS = ['Booking', 'Expedia', 'Tiket.com', 'Traveloka', 'Agoda', 'AirBnb', 'RedDoorz']

const AMOUNTS = [
  ['subTotal', 'Sub Total'],
  ['grandTotal', 'Grand Total'],
  ['bankCommission', 'Komisi Bank'],
  ['commission', 'Komisi'],
  ['totalCommission', 'Total Komisi']
]

const emptyRoom = () => ({
  roomType: '',
  price: '',
  guest: '',
  breakfast: 'false',
  check_in: '',
  check_out: '',
  description: ''
})

const initialForm = () => ({
  channel: null,
  reference: '',
  rooms: [emptyRoom()],
  subTotal: 0,
  grandTotal: 0,
  bankCommission: 0,
  commission: 0,
  totalCommission: 0,
  guests: 1,
  status: 'PAID',
  notes: ''
})

// Kamar yang datanya persis sama digabung menjadi satu item
const buildItems = (rooms) => {
  const items = new Map()
  rooms.forEach((room) => {
    const item = {
      product_id: room.roomType,
      check_in: room.check_in,
      check_out: room.check_out,
      base_price: Number(room.price) || 0,
      price: Number(room.price) || 0,
      description: room.description,
      account_name: room.guest,
      breakfast: room.breakfast
    }
    const key = JSON.stringify(item)
    const same = items.get(key)
    if (same) same.qty += 1
    else items.set(key, { ...item, qty: 1 })
  })
  return [...items.values()]
}

const OtaTransactionPage = () => {
  useCashierGuard()
  const navigate = useNavigate()
  const notify = useNotify()
  const service = BookingService()
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const { data: products, loading } = useReport(() => service.getRoomTypes(), [], {
    errorText: 'Gagal memuat tipe kamar'
  })

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const setRoom = (index, patch) =>
    set({ rooms: form.rooms.map((r, i) => (i === index ? { ...r, ...patch } : r)) })
  const roomField = (index, key, extra) => ({
    size: 'small',
    fullWidth: true,
    value: form.rooms[index][key],
    onChange: (e) => setRoom(index, { [key]: e.target.value }),
    ...extra
  })

  const valid =
    form.channel &&
    form.reference.trim() &&
    Number(form.guests) >= 1 &&
    form.grandTotal > 0 &&
    form.rooms.every(
      (r) => r.roomType && r.guest && r.price && r.check_in && r.check_out > r.check_in
    )

  const submit = async (e) => {
    e.preventDefault()
    if (!valid || saving) return
    setSaving(true)
    try {
      await service.createChannelOrder({
        grand_total: form.grandTotal,
        sub_total: form.subTotal,
        merchant_id: outletId(),
        refference_id: form.reference,
        description: form.notes,
        status: form.status,
        paid_by: 'channel',
        type_order: 'CHANNEL',
        extranet: form.channel,
        comission: form.commission,
        total_comission: form.totalCommission,
        bank_comission: form.bankCommission,
        visitor: parseInt(form.guests, 10) || 1,
        tax: 0,
        items: buildItems(form.rooms)
      })
      notify.success('Berhasil membuat transaksi baru')
      navigate('/dashboard/frontoffice')
    } catch (error) {
      notify.error(error, error.response?.data?.data?.message || 'Gagal membuat transaksi')
      setSaving(false)
    }
  }

  return (
    <PageShell title="Transaksi OTA">
      <form onSubmit={submit}>
        <Typography variant="h5" mb={2}>
          Pemesanan Online Travel Agent Manual
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Autocomplete
              size="small"
              options={CHANNELS}
              value={form.channel}
              onChange={(_e, channel) => set({ channel })}
              renderInput={(params) => <TextField {...params} label="Pilih OTA" required />}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              size="small"
              fullWidth
              required
              label="Nomor Referensi"
              value={form.reference}
              onChange={(e) => set({ reference: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              size="small"
              fullWidth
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
          </Grid>

          {form.rooms.map((room, i) => (
            <Grid key={i} size={{ xs: 12 }}>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle2" mb={1.5}>
                  Detail Kamar {i + 1}
                </Typography>
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Autocomplete
                      size="small"
                      loading={loading}
                      options={products || []}
                      value={(products || []).find((p) => p.guid === room.roomType) || null}
                      getOptionLabel={(p) => p.product_name || ''}
                      isOptionEqualToValue={(o, v) => o.guid === v.guid}
                      onChange={(_e, product) =>
                        setRoom(i, {
                          roomType: product?.guid || '',
                          price: product?.price_walkin || product?.price || room.price
                        })
                      }
                      renderInput={(params) => (
                        <TextField {...params} label="Pilih Kamar" required />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField label="Nama Tamu" required {...roomField(i, 'guest')} />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField label="Harga" type="number" required {...roomField(i, 'price')} />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      label="Tanggal Check-in"
                      type="date"
                      required
                      {...roomField(i, 'check_in')}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      label="Tanggal Check-out"
                      type="date"
                      required
                      {...roomField(i, 'check_out')}
                      error={Boolean(room.check_out && room.check_out <= room.check_in)}
                      slotProps={{
                        inputLabel: { shrink: true },
                        htmlInput: { min: room.check_in || undefined }
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField select label="Breakfast" {...roomField(i, 'breakfast')}>
                      <MenuItem value="true">Ya</MenuItem>
                      <MenuItem value="false">Tidak</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField label="Deskripsi" {...roomField(i, 'description')} />
                  </Grid>
                </Grid>
              </Paper>
            </Grid>
          ))}

          <Grid size={{ xs: 12 }}>
            <Typography variant="h6">Detail Pesanan</Typography>
          </Grid>
          {AMOUNTS.map(([key, label]) => (
            <Grid key={key} size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField
                size="small"
                fullWidth
                label={label}
                value={angka(form[key])}
                onChange={(e) => set({ [key]: Number(e.target.value.replace(/\D/g, '')) })}
              />
            </Grid>
          ))}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <TextField
              size="small"
              fullWidth
              type="number"
              label="Tamu"
              value={form.guests}
              onChange={(e) => set({ guests: e.target.value })}
              slotProps={{ htmlInput: { min: 1 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <TextField
              select
              size="small"
              fullWidth
              label="Status"
              value={form.status}
              onChange={(e) => set({ status: e.target.value })}
            >
              <MenuItem value="PAID">Sudah Bayar</MenuItem>
              <MenuItem value="SUBMIT">Pay at Hotel</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Catatan (Keterangan)"
              value={form.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </Grid>
        </Grid>
        <Stack direction="row" spacing={1.5} mt={2} justifyContent="flex-end">
          <Button color="inherit" onClick={() => setForm(initialForm())}>
            Reset
          </Button>
          <Button type="submit" variant="contained" disabled={!valid || saving}>
            {saving ? 'Proses...' : 'Simpan Pesanan'}
          </Button>
        </Stack>
      </form>
    </PageShell>
  )
}

export default OtaTransactionPage
