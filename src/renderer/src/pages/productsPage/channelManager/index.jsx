/* eslint-disable react/prop-types */
import { useCallback, useState } from 'react'
import {
  Alert,
  Button,
  Drawer,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import PriceCalendar from '@renderer/components/shared/PriceCalendar'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useAxiosInstanceCM } from '@renderer/api/axiosInstanceCM'
import { useConfigStore } from '@renderer/store/configProvider'
import { useNotify } from '@renderer/utils/useNotify'
import { outletId, rupiah, tanggal } from '@renderer/utils/format'
import { monthKey } from '@renderer/utils/calendar'

const SWITCHES = [
  ['stopSell', 'Stop Sell', 'Menutup penjualan pada tanggal ini'],
  ['closedToArrival', 'Closed to Arrival', 'Tamu tidak bisa check-in di tanggal ini'],
  ['closedToDeparture', 'Closed to Departure', 'Tamu tidak bisa check-out di tanggal ini']
]

const toDays = (events) => {
  const grouped = {}
  events.forEach((event) => {
    const key = String(event.date || event.start || '').slice(0, 10)
    if (key) (grouped[key] = grouped[key] || []).push(event)
  })
  return Object.fromEntries(
    Object.entries(grouped).map(([key, list]) => [
      key,
      {
        title: list[0].title || rupiah(list[0].price),
        subtitle: `Stok ${list[0].stock ?? '-'}${list.length > 1 ? ` · +${list.length - 1}` : ''}`
      }
    ])
  )
}

const ChannelManagerPage = () => {
  const api = useAxiosInstanceCM()
  const notify = useNotify()
  // Web memakai ID properti tetap 14851; bisa diganti per instalasi lewat config.json
  const propertyId = useConfigStore((s) => s.config?.CM_PROPERTY_ID) || '14851'
  const [month, setMonth] = useState(new Date())
  const [roomCode, setRoomCode] = useState('')
  const [rateCode, setRateCode] = useState('')
  const [selection, setSelection] = useState(null)
  const [form, setForm] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)

  const { data: rooms } = useReport(
    async () => {
      const res = await api.post('/booknlink/room-rate', { property_id: Number(propertyId) })
      return res.data?.status ? res.data.data : []
    },
    [propertyId],
    { errorText: 'Gagal memuat tipe kamar channel manager' }
  )

  const {
    data: events,
    loading,
    reload
  } = useReport(
    async () => {
      const res = await api.get('/room-price/monthly', {
        params: { month: monthKey(month), outlet_id: outletId() }
      })
      return res.data?.data || []
    },
    [monthKey(month)],
    { errorText: 'Gagal memuat harga bulanan' }
  )

  const room = (rooms || []).find((r) => r.roomTypeCode === roomCode) || rooms?.[0]
  const rate = room?.ratePlans?.find((r) => r.ratePlanCode === rateCode)

  const select = useCallback(
    (start, end) => {
      const picked = (events || []).filter((e) => {
        const key = String(e.date || e.start || '').slice(0, 10)
        return key >= start && key <= end
      })
      const prices = [...new Set(picked.map((e) => parseInt(e.price, 10)).filter(Boolean))]
      setSelection([start, end])
      setForm({
        start,
        end,
        price: prices.length === 1 ? String(prices[0]) : '',
        currentPrices: prices.map(rupiah).join(', '),
        minStay: '1',
        stopSell: false,
        closedToArrival: false,
        closedToDeparture: false
      })
    },
    [events]
  )

  const close = () => {
    setForm(null)
    setSelection(null)
  }
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const valid =
    form && room && rate && form.start && form.end >= form.start && Number(form.price) > 0

  const save = async () => {
    setSaving(true)
    try {
      await api.post('/booknlink/update-prices', {
        outletId: String(propertyId),
        property_id: String(propertyId),
        values: [
          {
            rate: parseInt(form.price, 10),
            stop_sell: form.stopSell ? 1 : 0,
            min_stay: parseInt(form.minStay, 10) || 1,
            closed_to_arrival: form.closedToArrival ? 1 : 0,
            closed_to_departure: form.closedToDeparture ? 1 : 0,
            room_type_id: String(room.roomTypeCode),
            rate_plan_id: String(rate.ratePlanCode),
            date_from: form.start,
            date_to: form.end
          }
        ]
      })
      notify.success('Harga berhasil dikirim ke channel manager')
      close()
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan harga')
    } finally {
      setSaving(false)
      setConfirm(false)
    }
  }

  return (
    <PageShell title="Dynamic Pricing (Channel Manager)">
      <Alert severity="info" sx={{ mb: 2 }}>
        Terhubung ke properti channel manager ID {propertyId}. Perubahan harga berlaku langsung di
        OTA.
      </Alert>
      <PriceCalendar
        month={month}
        onMonthChange={setMonth}
        days={toDays(events || [])}
        loading={loading}
        selection={selection}
        onSelect={select}
        filters={
          <>
            <TextField
              select
              size="small"
              label="Nama Kamar"
              value={room?.roomTypeCode || ''}
              onChange={(e) => {
                setRoomCode(e.target.value)
                setRateCode('')
              }}
              sx={{ minWidth: 240 }}
            >
              {(rooms || []).map((r) => (
                <MenuItem key={r.roomTypeCode} value={r.roomTypeCode}>
                  {r.title}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Rate Plan"
              value={rate ? rateCode : ''}
              disabled={!room}
              onChange={(e) => setRateCode(e.target.value)}
              sx={{ minWidth: 240 }}
            >
              {(room?.ratePlans || []).map((r) => (
                <MenuItem key={r.ratePlanCode} value={r.ratePlanCode}>
                  {r.title}
                </MenuItem>
              ))}
            </TextField>
          </>
        }
      />

      <Drawer anchor="right" open={Boolean(form)} onClose={close}>
        {form && (
          <Stack spacing={2} sx={{ width: 360, p: 2.5, pt: 6 }}>
            <Typography variant="h6">{room?.title || 'Pilih tipe kamar'}</Typography>
            <Typography variant="body2" color="text.secondary">
              {rate?.title || 'Rate plan belum dipilih'}
            </Typography>
            {!rate && <Alert severity="warning">Pilih rate plan di atas kalender dulu.</Alert>}
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                type="date"
                label="Tanggal Mulai"
                value={form.start}
                onChange={(e) => set({ start: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                size="small"
                type="date"
                label="Tanggal Selesai"
                value={form.end}
                onChange={(e) => set({ end: e.target.value })}
                error={form.end < form.start}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            <TextField
              size="small"
              type="number"
              label="Harga"
              value={form.price}
              onChange={(e) => set({ price: e.target.value })}
              helperText={form.currentPrices && `Harga saat ini: ${form.currentPrices}`}
            />
            <TextField
              size="small"
              type="number"
              label="Minimum Menginap (malam)"
              value={form.minStay}
              onChange={(e) => set({ minStay: e.target.value })}
            />
            {SWITCHES.map(([key, label, hint]) => (
              <Stack key={key}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={form[key]}
                      onChange={(e) => set({ [key]: e.target.checked })}
                    />
                  }
                  label={label}
                />
                <Typography variant="caption" color="text.secondary">
                  {hint}
                </Typography>
              </Stack>
            ))}
            <Stack direction="row" spacing={1}>
              <Button fullWidth color="inherit" variant="outlined" onClick={close}>
                Batalkan
              </Button>
              <Button
                fullWidth
                variant="contained"
                disabled={!valid}
                onClick={() => setConfirm(true)}
              >
                Simpan
              </Button>
            </Stack>
          </Stack>
        )}
      </Drawer>
      {confirm && valid && (
        <ConfirmDialog
          title="Kirim harga ke OTA?"
          text={`${room.title} - ${rate.title}, ${tanggal(form.start)} s/d ${tanggal(form.end)}, ${rupiah(form.price)} (properti ${propertyId}).`}
          confirmLabel="Kirim"
          loading={saving}
          onConfirm={save}
          onClose={() => setConfirm(false)}
        />
      )}
    </PageShell>
  )
}

export default ChannelManagerPage
