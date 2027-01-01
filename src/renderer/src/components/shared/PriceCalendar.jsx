/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { dateKey, monthKey } from '@renderer/utils/calendar'

const monthLabel = (d) => d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })

const monthOptions = () => {
  const now = new Date()
  const list = []
  for (let i = 0; i < 36 - now.getMonth(); i++) {
    list.push(new Date(now.getFullYear(), now.getMonth() + i, 1))
  }
  return list
}

/**
 * Kalender harga per bulan. Klik satu tanggal atau klik-geser untuk rentang;
 * tanggal yang sudah lewat tidak bisa dipilih.
 */
const PriceCalendar = ({ month, onMonthChange, days, loading, selection, onSelect, filters }) => {
  const [drag, setDrag] = useState(null)
  const dragRef = useRef(null)
  const todayKey = dateKey(new Date())

  useEffect(() => {
    dragRef.current = drag
  }, [drag])

  useEffect(() => {
    const finish = () => {
      const current = dragRef.current
      if (!current) return
      const [start, end] = [current.from, current.to].sort()
      setDrag(null)
      onSelect(start, end)
    }
    window.addEventListener('mouseup', finish)
    return () => window.removeEventListener('mouseup', finish)
  }, [onSelect])

  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [
    ...Array(first.getDay()).fill(null),
    ...Array.from({ length: count }, (_, i) =>
      dateKey(new Date(month.getFullYear(), month.getMonth(), i + 1))
    )
  ]
  const shift = (step) => onMonthChange(new Date(month.getFullYear(), month.getMonth() + step, 1))

  const active = drag ? [drag.from, drag.to].sort() : selection
  const isSelected = (key) => active && key >= active[0] && key <= active[1]
  const options = monthOptions()

  return (
    <Box>
      <Stack direction="row" gap={1.5} mb={2} flexWrap="wrap" alignItems="center">
        <IconButton onClick={() => shift(-1)}>
          <IconChevronLeft size={18} />
        </IconButton>
        <TextField
          select
          size="small"
          label="Bulan & Tahun"
          value={options.some((o) => monthKey(o) === monthKey(month)) ? monthKey(month) : ''}
          onChange={(e) => onMonthChange(new Date(`${e.target.value}-01T00:00:00`))}
          sx={{ minWidth: 180 }}
        >
          {options.map((o) => (
            <MenuItem key={monthKey(o)} value={monthKey(o)}>
              {monthLabel(o)}
            </MenuItem>
          ))}
        </TextField>
        {filters}
        <Box flex={1} />
        <Button size="small" onClick={() => onMonthChange(new Date())}>
          Hari Ini
        </Button>
        <IconButton onClick={() => shift(1)}>
          <IconChevronRight size={18} />
        </IconButton>
      </Stack>

      <Box sx={{ position: 'relative', userSelect: 'none' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.75 }}>
          {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
            <Typography key={d} variant="caption" fontWeight={700} textAlign="center">
              {d}
            </Typography>
          ))}
          {cells.map((key, index) => {
            if (!key) return <Box key={`blank-${index}`} />
            const day = days[key]
            const past = key < todayKey
            const selected = isSelected(key)
            return (
              <Box
                key={key}
                onMouseDown={() => !past && setDrag({ from: key, to: key })}
                onMouseEnter={() => drag && !past && setDrag((p) => ({ ...p, to: key }))}
                sx={{
                  minHeight: 84,
                  p: 0.75,
                  borderRadius: 1.5,
                  border: '1px solid',
                  borderColor: selected || key === todayKey ? 'primary.main' : 'divider',
                  bgcolor: selected ? 'primary.light' : past ? 'grey.100' : 'background.paper',
                  opacity: past ? 0.55 : 1,
                  cursor: past ? 'not-allowed' : 'pointer'
                }}
              >
                <Typography variant="caption" fontWeight={700}>
                  {Number(key.slice(-2))}
                </Typography>
                {day && (
                  <Box
                    sx={{
                      mt: 0.5,
                      px: 0.75,
                      py: 0.25,
                      borderRadius: 1,
                      bgcolor: day.highlight ? 'primary.main' : 'grey.100',
                      color: day.highlight ? 'primary.contrastText' : 'text.primary'
                    }}
                  >
                    <Typography variant="caption" fontWeight={700} display="block" noWrap>
                      {day.title}
                    </Typography>
                    <Typography variant="caption" display="block" noWrap>
                      {day.subtitle}
                    </Typography>
                  </Box>
                )}
              </Box>
            )
          })}
        </Box>
        {loading && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'rgba(128, 128, 128, 0.15)'
            }}
          >
            <CircularProgress />
          </Box>
        )}
      </Box>
    </Box>
  )
}

export default PriceCalendar
