import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Button, CircularProgress, Stack, TextField, Tooltip, Typography } from '@mui/material'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import OfficeService from '@renderer/services/officeService'
import { dateKey, datesBetween } from '@renderer/utils/calendar'
import { outletId, today } from '@renderer/utils/format'

const DAYS = 30
const CELL = 44
const LABEL = 150
const COLORS = { CHECKIN: '#1976d2', CHECKOUT: '#cb1818', PAID: '#388e3c' }

const shift = (key, days) => {
  const d = new Date(`${key}T00:00:00`)
  d.setDate(d.getDate() + days)
  return dateKey(d)
}

const RoomChartPage = () => {
  const service = OfficeService()
  const navigate = useNavigate()
  const [start, setStart] = useState(() => today(-3))
  const [drag, setDrag] = useState(null)
  const end = shift(start, DAYS - 1)
  const days = datesBetween(start, end)

  const { data, loading } = useReport(
    async () => {
      const [rooms, stays] = await Promise.all([
        service.getRooms({ p: 1, ps: 200, outlet_id: outletId(), ob: 'room_no', d: 'ASC' }),
        service.getStays({
          p: 1,
          ps: 200,
          outlet_id: outletId(),
          start_date: start,
          end_date: end
        })
      ])
      const bookings = (stays?.data || []).flatMap((trx) => {
        if (!trx.check_in || !trx.check_out) return []
        return (trx.transaction_item || [])
          .filter((item) => item.no_room)
          .map((item, index) => ({
            key: `${trx.guid}-${index}`,
            roomNo: String(item.no_room),
            guest: trx.reservation_name || '-',
            from: dateKey(new Date(trx.check_in)),
            to: dateKey(new Date(trx.check_out)),
            status: trx.ticket?.status || '-',
            guid: trx.guid
          }))
      })
      return {
        rooms: (rooms?.data || []).filter((r) => r?.is_active && r.product),
        bookings
      }
    },
    [start],
    { initial: { rooms: [], bookings: [] }, errorText: 'Gagal memuat room chart' }
  )

  const occupiedCount = (day) =>
    new Set(data.bookings.filter((b) => b.from <= day && day < b.to).map((b) => b.roomNo)).size

  // Lepas mouse di mana saja: buka form transaksi tamu dengan tanggal yang diblok
  useEffect(() => {
    if (!drag) return
    const finish = () => {
      const [from, last] = [drag.from, drag.to].sort()
      setDrag(null)
      navigate('/transaction/guest', {
        state: { checkIn: from, checkOut: shift(last, 1), roomType: drag.room.product.guid }
      })
    }
    window.addEventListener('mouseup', finish)
    return () => window.removeEventListener('mouseup', finish)
  }, [drag, navigate])

  const inDrag = (room, day) => {
    if (drag?.room.guid !== room.guid) return false
    const [from, last] = [drag.from, drag.to].sort()
    return from <= day && day <= last
  }

  const cellSx = {
    width: CELL,
    minWidth: CELL,
    borderLeft: 1,
    borderColor: 'divider',
    textAlign: 'center'
  }
  const labelSx = {
    width: LABEL,
    minWidth: LABEL,
    position: 'sticky',
    left: 0,
    zIndex: 2,
    bgcolor: 'background.paper',
    px: 1,
    py: 0.5
  }

  return (
    <PageShell
      title="Room Chart"
      toolbar={
        <Stack direction="row" gap={1} alignItems="center">
          <Button
            startIcon={<IconChevronLeft size={18} />}
            onClick={() => setStart(shift(start, -14))}
          >
            Sebelumnya
          </Button>
          <TextField
            type="date"
            size="small"
            label="Mulai"
            value={start}
            onChange={(e) => e.target.value && setStart(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Button
            endIcon={<IconChevronRight size={18} />}
            onClick={() => setStart(shift(start, 14))}
          >
            Berikutnya
          </Button>
          <Button variant="outlined" onClick={() => setStart(today(-3))}>
            Hari ini
          </Button>
        </Stack>
      }
    >
      <Typography variant="caption" color="text.secondary">
        Klik booking untuk melihat detail. Tarik pada tanggal kosong untuk membuat transaksi tamu.
      </Typography>
      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : data.rooms.length === 0 ? (
        <Typography color="text.secondary" align="center" py={6}>
          Belum ada kamar aktif
        </Typography>
      ) : (
        <Box sx={{ overflow: 'auto', maxHeight: '65vh', mt: 1, userSelect: 'none' }}>
          <Box display="flex" position="sticky" top={0} zIndex={3} bgcolor="background.paper">
            <Box sx={{ ...labelSx, zIndex: 4 }}>
              <Typography variant="subtitle2">Kamar</Typography>
              <Typography variant="caption" color="text.secondary">
                Terisi / Okupansi
              </Typography>
            </Box>
            {days.map((day) => {
              const date = new Date(`${day}T00:00:00`)
              const filled = occupiedCount(day)
              return (
                <Box
                  key={day}
                  sx={{ ...cellSx, bgcolor: day === today() ? 'primary.light' : 'transparent' }}
                >
                  <Typography variant="caption" display="block" fontWeight={700}>
                    {date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                  </Typography>
                  <Typography variant="caption" display="block">
                    {filled}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {Math.round((filled / data.rooms.length) * 100)}%
                  </Typography>
                </Box>
              )
            })}
          </Box>
          {data.rooms.map((room) => {
            const stays = data.bookings.filter((b) => b.roomNo === String(room.room_no))
            return (
              <Box key={room.guid} display="flex" borderTop={1} borderColor="divider">
                <Box sx={labelSx}>
                  <Typography variant="body2" fontWeight={700}>
                    {room.room_no}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">
                    {room.product.product_name || room.product.name}
                  </Typography>
                </Box>
                <Box display="flex" position="relative">
                  {days.map((day) => {
                    const booked = stays.some((b) => b.from <= day && day < b.to)
                    return (
                      <Box
                        key={day}
                        onMouseDown={() =>
                          !booked && day >= today() && setDrag({ room, from: day, to: day })
                        }
                        onMouseEnter={() =>
                          drag?.room.guid === room.guid && !booked && setDrag({ ...drag, to: day })
                        }
                        sx={{
                          ...cellSx,
                          cursor: !booked && day >= today() ? 'pointer' : 'default',
                          bgcolor: inDrag(room, day) ? 'info.light' : 'transparent'
                        }}
                      />
                    )
                  })}
                  {stays.map((b) => {
                    // Bar dipotong di tepi rentang; check-out tidak dihitung sebagai malam
                    const first = b.from < start ? 0 : days.indexOf(b.from)
                    const stop = b.to > end ? DAYS : days.indexOf(b.to)
                    if (first < 0 || stop < 0 || b.to <= start) return null
                    return (
                      <Tooltip
                        key={b.key}
                        title={`${b.guest} • ${b.from} s/d ${b.to} • ${b.status}`}
                      >
                        <Box
                          onClick={() => navigate(`/transaction/detail/${b.guid}`)}
                          sx={{
                            position: 'absolute',
                            left: first * CELL + 2,
                            width: Math.max(1, stop - first) * CELL - 4,
                            top: 6,
                            bottom: 6,
                            px: 0.5,
                            borderRadius: 1,
                            bgcolor: COLORS[b.status] || 'grey.600',
                            color: '#fff',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center'
                          }}
                        >
                          <Typography variant="caption" noWrap>
                            {b.guest}
                          </Typography>
                        </Box>
                      </Tooltip>
                    )
                  })}
                </Box>
              </Box>
            )
          })}
        </Box>
      )}
    </PageShell>
  )
}

export default RoomChartPage
