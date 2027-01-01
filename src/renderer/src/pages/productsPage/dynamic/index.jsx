import { useCallback, useEffect, useState } from 'react'
import { Alert, Box, Button, Drawer, MenuItem, Stack, TextField, Typography } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import PriceCalendar from '@renderer/components/shared/PriceCalendar'
import { datesBetween, dateKey, monthKey } from '@renderer/utils/calendar'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import PricingService from '@renderer/services/pricingService'
import { errorMessage, rupiah } from '@renderer/utils/format'

const roomGuid = (room) => room?.product_guid || room?.guid || ''
const planId = (plan) => String(plan?.guid || plan?.id || '')

export const DynamicPricingPage = () => {
  const service = PricingService()
  const notifier = useNotifier()

  const [rooms, setRooms] = useState([])
  const [room, setRoom] = useState('')
  const [plans, setPlans] = useState([])
  const [plan, setPlan] = useState('')
  const [month, setMonth] = useState(new Date())
  const [days, setDays] = useState({})
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  const warn = (description) =>
    notifier.show({ message: 'Perhatian', description, severity: 'warning' })

  useEffect(() => {
    service
      .getRooms()
      .then((list) => {
        setRooms(list)
        if (list[0]) setRoom(roomGuid(list[0]))
      })
      .catch((error) => console.error('Gagal memuat kamar:', error))
  }, [])

  useEffect(() => {
    setPlans([])
    setPlan('')
    setDays({})
    if (!room) return
    service
      .getRatePlans(room)
      .then((list) => {
        setPlans(list)
        if (list[0]) setPlan(planId(list[0]))
      })
      .catch((error) => console.error('Gagal memuat rate plan:', error))
  }, [room])

  const load = async () => {
    if (!plan) return
    setLoading(true)
    try {
      const last = new Date(month.getFullYear(), month.getMonth() + 1, 0)
      const calendar = await service.getRatePlanCalendar(plan, {
        start_date: `${monthKey(month)}-01`,
        end_date: dateKey(last)
      })
      const next = {}
      calendar.forEach((item) => {
        const total = item.total_rooms ?? 0
        const booked = item.booked_rooms ?? 0
        const left = item.availability ?? 0
        next[String(item.date).slice(0, 10)] = {
          title: rupiah(item.price),
          subtitle:
            total > 0
              ? `Sisa: ${left}/${total}${booked > 0 ? ` (Terisi: ${booked})` : ''}`
              : `Sisa: ${left}`,
          price: parseInt(item.price, 10) || 0,
          stock: parseInt(left, 10) || 0,
          total,
          booked,
          real: item.real_availability ?? left
        }
      })
      setDays(next)
    } catch (error) {
      console.error('Gagal memuat kalender harga:', error)
      setDays({})
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [plan, monthKey(month)])

  const openForm = useCallback(
    (start, end) => {
      const day = days[start] || {}
      setForm({
        start,
        end,
        price: day.price || '',
        allotment: day.stock ?? 0,
        capacity: day.total ? day : null
      })
    },
    [days]
  )

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const save = async () => {
    if (!plan || !form.price) return warn('Harga wajib diisi')
    if (form.end < form.start) return warn('Tanggal selesai tidak boleh sebelum tanggal mulai')
    if (form.start < dateKey(new Date()))
      return warn('Tidak dapat memilih tanggal sebelum hari ini')

    setSaving(true)
    try {
      await service.saveRatePlanCalendar(
        plan,
        datesBetween(form.start, form.end).map((date) => ({
          date,
          price: parseInt(form.price, 10),
          availability: parseInt(form.allotment, 10) || 0,
          min_stay: 1,
          stop_sell: false,
          closed_to_arrival: false,
          closed_to_departure: false
        }))
      )
      notifier.show({
        message: 'Sukses',
        description: 'Harga berhasil disimpan',
        severity: 'success'
      })
      setForm(null)
      await load()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal menyimpan harga'),
        severity: 'error'
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell title="Dynamic Pricing Walk-in">
      <PriceCalendar
        month={month}
        onMonthChange={setMonth}
        days={days}
        loading={loading}
        selection={form ? [form.start, form.end] : null}
        onSelect={openForm}
        filters={
          <>
            <TextField
              select
              size="small"
              label="Nama Kamar"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              sx={{ minWidth: 220 }}
            >
              {rooms.map((r) => (
                <MenuItem key={r.guid} value={roomGuid(r)}>
                  {r.product_name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Rate Plan"
              value={plan}
              disabled={!plans.length}
              onChange={(e) => setPlan(e.target.value)}
              helperText={room && !plans.length ? 'Belum ada rate plan' : ''}
              sx={{ minWidth: 220 }}
            >
              {plans.map((p) => (
                <MenuItem key={planId(p)} value={planId(p)}>
                  {p.name}
                </MenuItem>
              ))}
            </TextField>
          </>
        }
      />

      <Drawer anchor="right" open={Boolean(form)} onClose={() => setForm(null)}>
        {form && (
          <Stack spacing={2} sx={{ width: 360, p: 3, pt: 7 }}>
            <Typography variant="h6">Ketersediaan untuk pemesanan</Typography>
            <Typography variant="body2" color="text.secondary">
              Atur harga harian dan batas kuota allotment kamar untuk rate plan ini.
            </Typography>
            <TextField
              type="date"
              label="Tanggal Mulai"
              value={form.start}
              InputLabelProps={{ shrink: true }}
              onChange={set('start')}
            />
            <TextField
              type="date"
              label="Tanggal Selesai"
              value={form.end}
              InputLabelProps={{ shrink: true }}
              onChange={set('end')}
            />
            {form.capacity && (
              <Alert severity="info" icon={false}>
                <b>Status Kapasitas Kamar Fisik</b>
                <Box>Total Fisik: {form.capacity.total} Kamar</Box>
                <Box>Terisi / Booked: {form.capacity.booked} Kamar</Box>
                <Box>Sisa Riil: {form.capacity.real} Kamar</Box>
              </Alert>
            )}
            <TextField type="number" label="Harga" value={form.price} onChange={set('price')} />
            <TextField
              type="number"
              label="Allotment"
              value={form.allotment}
              onChange={set('allotment')}
            />
            <Stack direction="row" spacing={1}>
              <Button fullWidth color="inherit" onClick={() => setForm(null)}>
                Batalkan
              </Button>
              <Button fullWidth variant="contained" disabled={saving} onClick={save}>
                Simpan
              </Button>
            </Stack>
          </Stack>
        )}
      </Drawer>
    </PageShell>
  )
}
