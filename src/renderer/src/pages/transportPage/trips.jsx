/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import TransportService from '@renderer/services/transportService'
import PageShell from '@renderer/components/shared/PageShell'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { rupiah, tanggal } from '@renderer/utils/format'
import SeatMap from './SeatMap'
import { isSeat } from './constants'

const clock = (value) => value?.slice(11, 16) || '-'
const dateTime = { type: 'datetime-local', slotProps: { inputLabel: { shrink: true } } }

const TripDialog = ({ routes, onClose, onSaved }) => {
  const service = TransportService()
  const notify = useNotify()
  const [form, setForm] = useState({
    trip_code: '',
    transport_type: 'BUS',
    operator_name: '',
    route_id: routes[0]?.id || '',
    seat_layout_id: '',
    departure_time: '',
    arrival_time: '',
    base_price: ''
  })
  const [saving, setSaving] = useState(false)
  const layouts = useReport(() => service.getLayouts(), [], {
    initial: [],
    errorText: 'Gagal memuat denah'
  })
  const field = (key, label, props = {}) => (
    <TextField
      size="small"
      label={label}
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      {...props}
    />
  )

  const submit = async () => {
    if (!form.route_id) return notify.warning('Silakan pilih rute perjalanan')
    if (!form.seat_layout_id) return notify.warning('Silakan pilih denah kursi')
    if (!form.operator_name.trim() || !form.departure_time) {
      return notify.warning('Nama operator dan waktu keberangkatan wajib diisi')
    }
    if (!(Number(form.base_price) > 0)) return notify.warning('Harga tiket harus lebih dari 0')
    setSaving(true)
    try {
      await service.createTrip({ ...form, base_price: Number(form.base_price) })
      notify.success('Jadwal armada dan denah kursi berhasil dibuat')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal membuat jadwal armada')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Tambah Jadwal Armada</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          {field('route_id', 'Rute Perjalanan', {
            select: true,
            helperText: routes.length ? '' : 'Belum ada rute. Buat di menu Rute.',
            children: routes.map((r) => (
              <MenuItem key={r.id} value={r.id}>
                {r.origin_city} → {r.destination_city}
              </MenuItem>
            ))
          })}
          {field('transport_type', 'Tipe Transportasi', {
            select: true,
            children: [
              <MenuItem key="BUS" value="BUS">
                Bus Antarkota
              </MenuItem>,
              <MenuItem key="TRAIN" value="TRAIN">
                Kereta Api
              </MenuItem>
            ]
          })}
          {field('operator_name', 'Nama Armada / Operator')}
          {field('trip_code', 'Kode Trip (opsional)')}
          {field('seat_layout_id', 'Denah Layout Kursi', {
            select: true,
            children: (layouts.data || []).map((l) => (
              <MenuItem key={l.id} value={l.id}>
                {l.name} ({l.total_seats} kursi)
              </MenuItem>
            ))
          })}
          {field('base_price', 'Tarif Tiket per Kursi (Rp)', {
            type: 'number',
            helperText: form.base_price ? rupiah(form.base_price) : ''
          })}
          {field('departure_time', 'Waktu Keberangkatan', dateTime)}
          {field('arrival_time', 'Estimasi Waktu Tiba', dateTime)}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// Pilih kursi -> kunci sementara -> isi penumpang -> konfirmasi
const BookingDialog = ({ trip, onClose, onBooked }) => {
  const service = TransportService()
  const notify = useNotify()
  const [selected, setSelected] = useState([])
  const [passengers, setPassengers] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const seats = useReport(() => service.getTripSeats(trip.id), [trip.id], {
    errorText: 'Gagal memuat denah kursi'
  })
  const grid = seats.data?.grid || []
  const info = { ...trip, ...seats.data?.trip }
  const price = (no) => Number(grid.find((c) => c.seat_no === no)?.price || info.base_price || 0)
  const total = selected.reduce((sum, no) => sum + price(no), 0)

  const lock = async () => {
    setBusy(true)
    try {
      await service.lockSeats({
        trip_id: trip.id,
        seat_numbers: selected,
        session_id: `desktop_${Date.now().toString(36)}`
      })
      setPassengers(Object.fromEntries(selected.map((s) => [s, { name: '', phone: '' }])))
    } catch (error) {
      notify.error(error, 'Gagal mengunci kursi. Mungkin baru saja diambil orang lain.')
      setSelected([])
      seats.reload()
    }
    setBusy(false)
  }

  const book = async () => {
    setBusy(true)
    const bookingId = `TKT-${Math.floor(100000 + Math.random() * 900000)}`
    try {
      await service.bookSeats({
        trip_id: trip.id,
        booking_id: bookingId,
        seats: selected.map((s) => ({
          seat_no: s,
          passenger_name: passengers[s].name || 'Penumpang',
          passenger_phone: passengers[s].phone || ''
        }))
      })
      setDone(bookingId)
      onBooked()
    } catch (error) {
      notify.error(error, 'Gagal memesan tiket')
    }
    setBusy(false)
  }

  const cellProps = (cell) => {
    if (!isSeat(cell)) return {}
    const booked = cell.status === 'BOOKED'
    const locked = cell.status === 'LOCKED'
    const chosen = selected.includes(cell.seat_no)
    return {
      title: booked
        ? `Kursi ${cell.seat_no}: Sudah dipesan`
        : locked
          ? `Kursi ${cell.seat_no}: Sedang diproses pemesan lain`
          : `Kursi ${cell.seat_no}: ${rupiah(price(cell.seat_no))}`,
      disabled: booked || locked,
      onClick:
        booked || locked
          ? undefined
          : () =>
              setSelected((prev) =>
                chosen ? prev.filter((s) => s !== cell.seat_no) : [...prev, cell.seat_no]
              ),
      sx: booked
        ? { bgcolor: 'error.main', color: 'error.contrastText' }
        : locked
          ? { bgcolor: 'warning.main', color: 'warning.contrastText' }
          : chosen
            ? { bgcolor: 'primary.main', color: 'primary.contrastText' }
            : undefined
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {info.operator_name} · {info.origin_city} → {info.destination_city}
        <Typography variant="body2" color="text.secondary">
          {tanggal(info.departure_time)} {clock(info.departure_time)}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        {done ? (
          <Stack alignItems="center" py={3} gap={1}>
            <Typography variant="h5">Pemesanan berhasil</Typography>
            <Typography>Kode booking: {done}</Typography>
            <Typography>
              Kursi {selected.join(', ')} · {rupiah(total)}
            </Typography>
          </Stack>
        ) : passengers ? (
          <Stack gap={1.5}>
            <Typography variant="body2" color="text.secondary">
              Kursi dikunci selama 10 menit.
            </Typography>
            {selected.map((s) => (
              <Stack key={s} direction="row" gap={1.5} alignItems="center">
                <Chip label={s} />
                {[
                  ['name', 'Nama Lengkap'],
                  ['phone', 'Nomor WhatsApp / HP']
                ].map(([key, label]) => (
                  <TextField
                    key={key}
                    fullWidth
                    size="small"
                    label={label}
                    value={passengers[s][key]}
                    onChange={(e) =>
                      setPassengers({
                        ...passengers,
                        [s]: { ...passengers[s], [key]: e.target.value }
                      })
                    }
                  />
                ))}
              </Stack>
            ))}
            <Typography variant="h6">Total: {rupiah(total)}</Typography>
          </Stack>
        ) : seats.loading ? (
          <Box textAlign="center" py={5}>
            <CircularProgress />
          </Box>
        ) : (
          <SeatMap
            grid={grid}
            rows={Math.max(0, ...grid.map((c) => c.row))}
            cols={Math.max(0, ...grid.map((c) => c.col))}
            type={info.transport_type}
            cellProps={cellProps}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          {done ? 'Tutup' : 'Batal'}
        </Button>
        {!done && !passengers && (
          <Button variant="contained" disabled={!selected.length || busy} onClick={lock}>
            Lanjutkan ({selected.length} kursi · {rupiah(total)})
          </Button>
        )}
        {!done && passengers && (
          <Button variant="contained" disabled={busy} onClick={book}>
            Konfirmasi Pemesanan
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

const TransportTripsPage = () => {
  const service = TransportService()
  const notify = useNotify()
  const [filter, setFilter] = useState({ origin: '', destination: '', type: '' })
  const [dialog, setDialog] = useState(null)
  const routes = useReport(() => service.getRoutes(), [], {
    initial: [],
    errorText: 'Gagal memuat rute'
  })
  const { data, loading, reload } = useReport(
    () => service.getTrips(Object.fromEntries(Object.entries(filter).filter(([, v]) => v))),
    [filter],
    { initial: [], errorText: 'Gagal memuat jadwal transportasi' }
  )
  const trips = data || []
  const unique = (key) => [...new Set((routes.data || []).map((r) => r[key]).filter(Boolean))]

  const select = (key, label, options) => (
    <TextField
      select
      size="small"
      label={label}
      value={filter[key]}
      onChange={(e) => setFilter({ ...filter, [key]: e.target.value })}
      sx={{ minWidth: 190 }}
    >
      <MenuItem value="">Semua</MenuItem>
      {options.map(([value, text]) => (
        <MenuItem key={value} value={value}>
          {text}
        </MenuItem>
      ))}
    </TextField>
  )

  const remove = async () => {
    const { trip } = dialog
    setDialog(null)
    try {
      await service.removeTrip(trip.id)
      notify.success(`Jadwal ${trip.trip_code || ''} dibatalkan`)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal membatalkan jadwal')
    }
  }

  return (
    <PageShell
      title="Jadwal Perjalanan"
      toolbar={
        <>
          {select(
            'origin',
            'Kota Asal',
            unique('origin_city').map((c) => [c, c])
          )}
          {select(
            'destination',
            'Kota Tujuan',
            unique('destination_city').map((c) => [c, c])
          )}
          {select('type', 'Tipe', [
            ['BUS', 'Bus Antarkota'],
            ['TRAIN', 'Kereta Api']
          ])}
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setDialog({ kind: 'create' })}
        >
          Tambah Jadwal
        </Button>
      }
    >
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !trips.length ? (
        <Typography color="text.secondary" textAlign="center" py={6}>
          Belum ada jadwal perjalanan.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {trips.map((trip) => {
            const seats = Number(trip.total_seats || 0)
            const free = Number(trip.available_seats || 0)
            const occupancy =
              trip.occupancy_rate || Math.round(((seats - free) / (seats || 1)) * 100)
            return (
              <Grid key={trip.id} size={{ xs: 12, md: 6, lg: 4 }}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Stack gap={1}>
                    <Stack direction="row" justifyContent="space-between" gap={1}>
                      <Typography fontWeight={700}>{trip.operator_name}</Typography>
                      <Chip size="small" label={trip.seat_class || 'EXECUTIVE'} />
                    </Stack>
                    <Typography variant="caption">
                      Kode Trip: {trip.trip_code} · {tanggal(trip.departure_time)}
                    </Typography>
                    <Stack direction="row" justifyContent="space-between">
                      <Box>
                        <Typography variant="h5">{clock(trip.departure_time)}</Typography>
                        <Typography variant="body2">{trip.origin_city}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {trip.departure_station || '-'}
                        </Typography>
                      </Box>
                      <Typography variant="caption" alignSelf="center">
                        {trip.estimated_duration || 'Langsung'}
                      </Typography>
                      <Box textAlign="right">
                        <Typography variant="h5">{clock(trip.arrival_time)}</Typography>
                        <Typography variant="body2">{trip.destination_city}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {trip.arrival_station || '-'}
                        </Typography>
                      </Box>
                    </Stack>
                    <LinearProgress variant="determinate" value={Math.min(100, occupancy)} />
                    <Typography variant="caption">
                      Okupansi {occupancy}% · {free} dari {seats} kursi tersedia
                    </Typography>
                    {trip.is_surge && (
                      <Chip
                        size="small"
                        color="warning"
                        label={`Tarif Dinamis +${trip.surge_percent}% ${trip.tier_name || ''}`}
                      />
                    )}
                    <Typography variant="h6" color="primary">
                      {rupiah(trip.current_price || trip.price || trip.base_price)}
                    </Typography>
                    <Stack direction="row" gap={1}>
                      <Button
                        fullWidth
                        variant="contained"
                        disabled={free === 0}
                        onClick={() => setDialog({ kind: 'book', trip })}
                      >
                        {free === 0 ? 'Penuh' : 'Pilih Kursi'}
                      </Button>
                      <IconButton color="error" onClick={() => setDialog({ kind: 'delete', trip })}>
                        <IconTrash size={18} />
                      </IconButton>
                    </Stack>
                  </Stack>
                </Paper>
              </Grid>
            )
          })}
        </Grid>
      )}
      {dialog?.kind === 'create' && (
        <TripDialog routes={routes.data || []} onClose={() => setDialog(null)} onSaved={reload} />
      )}
      {dialog?.kind === 'book' && (
        <BookingDialog trip={dialog.trip} onClose={() => setDialog(null)} onBooked={reload} />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Batalkan Jadwal"
          text={`Yakin ingin membatalkan jadwal ${dialog.trip.trip_code || dialog.trip.operator_name}?`}
          confirmLabel="Batalkan Jadwal"
          color="error"
          onConfirm={remove}
          onClose={() => setDialog(null)}
        />
      )}
    </PageShell>
  )
}

export default TransportTripsPage
