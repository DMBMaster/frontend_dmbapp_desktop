import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Chip,
  Drawer,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import PriceCalendar from '@renderer/components/shared/PriceCalendar'
import { datesBetween, dateKey, monthKey } from '@renderer/utils/calendar'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import PricingService from '@renderer/services/pricingService'
import { errorMessage, rupiah } from '@renderer/utils/format'

const roomId = (r) => r?.product_guid || r?.guid || r?.id || ''
const physicalCount = (r) =>
  Array.isArray(r?.rooms) ? r.rooms.length : Number(r?.rooms_count || r?.total_room || 0)
// Stok tidak boleh melebihi jumlah kamar fisik
const limitStock = (stock, count) => (count > 0 ? Math.min(stock, count) : stock)

const QUICK = [
  ['+Rp 25.000', (p) => p + 25000],
  ['+Rp 50.000', (p) => p + 50000],
  ['+10%', (p) => Math.round(p * 1.1)],
  ['-10%', (p) => Math.round(p * 0.9)]
]

export const DynamicDmbPricingPage = () => {
  const service = PricingService()
  const notifier = useNotifier()

  const [rooms, setRooms] = useState([])
  const [room, setRoom] = useState('')
  const [month, setMonth] = useState(new Date())
  const [days, setDays] = useState({})
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  const activeRoom = rooms.find((r) => roomId(r) === room)
  const count = physicalCount(activeRoom)

  const warn = (description) =>
    notifier.show({ message: 'Perhatian', description, severity: 'warning' })

  useEffect(() => {
    service
      .getRooms()
      .then((list) => {
        setRooms(list)
        if (list[0]) setRoom(roomId(list[0]))
      })
      .catch((error) => console.error('Gagal memuat kamar:', error))
  }, [])

  const load = async () => {
    if (!room) return
    setLoading(true)
    try {
      const list = await service.getDmbPrices(room, monthKey(month))
      const custom = new Map(list.map((item) => [String(item.date).slice(0, 10), item]))
      const basePrice = Number(activeRoom?.price || 0)
      const baseStock = count > 0 ? count : Number(activeRoom?.stock || 1)
      const last = new Date(month.getFullYear(), month.getMonth() + 1, 0)
      const next = {}
      datesBetween(`${monthKey(month)}-01`, dateKey(last)).forEach((key) => {
        const item = custom.get(key)
        const price = item ? parseInt(item.price, 10) : basePrice
        const stock = limitStock(item ? parseInt(item.stock, 10) : baseStock, count)
        next[key] = {
          title: rupiah(price),
          subtitle: `Stok: ${stock ?? 0}`,
          highlight: Boolean(item),
          price,
          stock
        }
      })
      setDays(next)
    } catch (error) {
      console.error('Gagal memuat harga DMB:', error)
      setDays({})
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [room, monthKey(month)])

  const openForm = useCallback(
    (start, end) => {
      const day = days[start]
      setForm({
        start,
        end,
        price: day ? day.price : Number(activeRoom?.price || 0),
        stock: day ? day.stock : count || Number(activeRoom?.stock || 1)
      })
    },
    [days, activeRoom, count]
  )

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const save = async () => {
    if (!room || !form.price) return warn('Pastikan kamar, tanggal, dan harga sudah terisi')
    if (form.end < form.start) return warn('Tanggal selesai tidak boleh sebelum tanggal mulai')
    if (form.start < dateKey(new Date()))
      return warn('Tidak dapat memilih tanggal sebelum hari ini')

    const entries = datesBetween(form.start, form.end).map((date) => ({
      date,
      price: parseInt(form.price, 10),
      stock: parseInt(form.stock, 10) || 0
    }))
    setSaving(true)
    try {
      await service.saveDmbPrices(room, entries)
      notifier.show({
        message: 'Sukses',
        description: `Harga Dynamic DMB disimpan untuk ${entries.length} tanggal`,
        severity: 'success'
      })
      setForm(null)
      await load()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal menyimpan harga Dynamic DMB'),
        severity: 'error'
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell title="Harga Dynamic DMB">
      <Alert severity="info" sx={{ mb: 2 }}>
        <b>Pengaturan Harga Khusus Aplikasi Mobile DMB.</b> Harga dan kuota kamar di halaman ini
        langsung dibaca aplikasi mobile DMB saat tamu mencari dan memesan kamar. Kotak berwarna =
        harga kustom, abu-abu = harga dasar
        {activeRoom ? ` (${rupiah(activeRoom.price)})` : ''}.
      </Alert>
      <PriceCalendar
        month={month}
        onMonthChange={setMonth}
        days={days}
        loading={loading}
        selection={form ? [form.start, form.end] : null}
        onSelect={openForm}
        filters={
          <TextField
            select
            size="small"
            label="Pilih Tipe Kamar"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            sx={{ minWidth: 240 }}
          >
            {rooms.map((r) => (
              <MenuItem key={r.guid || r.id} value={roomId(r)}>
                {r.product_name || r.name}
              </MenuItem>
            ))}
          </TextField>
        }
      />

      <Drawer anchor="right" open={Boolean(form)} onClose={() => setForm(null)}>
        {form && (
          <Stack spacing={2} sx={{ width: 380, p: 3, pt: 7 }}>
            <Typography variant="h6">Atur Harga Kamar DMB</Typography>
            <Typography variant="body2" color="text.secondary">
              Total {datesBetween(form.start, form.end).length} hari terpilih
            </Typography>
            <Stack direction="row" spacing={1}>
              <TextField
                type="date"
                label="Mulai"
                value={form.start}
                InputLabelProps={{ shrink: true }}
                onChange={(e) => set({ start: e.target.value })}
                fullWidth
              />
              <TextField
                type="date"
                label="Selesai"
                value={form.end}
                InputLabelProps={{ shrink: true }}
                onChange={(e) => set({ end: e.target.value })}
                fullWidth
              />
            </Stack>
            <TextField
              type="number"
              label="Harga Kamar DMB Mobile"
              value={form.price}
              helperText={`Nominal: ${rupiah(form.price)}`}
              InputProps={{ startAdornment: <InputAdornment position="start">Rp</InputAdornment> }}
              onChange={(e) => set({ price: e.target.value })}
            />
            <Stack direction="row" gap={1} flexWrap="wrap">
              {QUICK.map(([label, apply]) => (
                <Chip
                  key={label}
                  label={label}
                  onClick={() => set({ price: apply(Number(form.price || 0)) })}
                />
              ))}
            </Stack>
            <TextField
              type="number"
              label="Kuota Kamar DMB Mobile (Stok)"
              value={form.stock}
              inputProps={{ min: 0, max: count || undefined }}
              helperText={`${count > 0 ? `Total fisik: ${count} kamar. ` : ''}Maksimal sebanyak kamar fisik yang terdaftar.`}
              onChange={(e) =>
                set({
                  stock: count > 0 && Number(e.target.value) > count ? count : e.target.value
                })
              }
            />
            <Stack direction="row" spacing={1}>
              <Button fullWidth color="inherit" disabled={saving} onClick={() => setForm(null)}>
                Batal
              </Button>
              <Button fullWidth variant="contained" disabled={saving} onClick={save}>
                {saving ? 'Menyimpan...' : 'Simpan Harga'}
              </Button>
            </Stack>
          </Stack>
        )}
      </Drawer>
    </PageShell>
  )
}
