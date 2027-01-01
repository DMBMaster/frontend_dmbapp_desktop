/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconBuildingSkyscraper, IconBuildingStore } from '@tabler/icons-react'
import { DashboardCard } from './DashboardCard'
import DashboardService from '@renderer/services/dashboardService'
import { rupiah } from '@renderer/utils/format'
import { isHotelCategory } from '../utils/dashboard'

const PAGE = 10
const DEMO = /demo|testing|dummy/i

const Metric = ({ label, value, color = 'text.primary' }) => (
  <Grid size={{ xs: 6, sm: 2.4 }}>
    <Typography variant="subtitle2" fontWeight={800} color={color}>
      {value}
    </Typography>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
  </Grid>
)

const Row = ({ icon, title, caption, metrics, highlight }) => (
  <Paper
    variant="outlined"
    sx={{ px: 2, py: 1.25, borderRadius: 2, borderColor: highlight ? 'primary.main' : 'divider' }}
  >
    <Grid container spacing={1} alignItems="center">
      <Grid size={{ xs: 12, sm: 3 }}>
        <Stack direction="row" gap={1.2} alignItems="center">
          <Box color={highlight ? 'primary.main' : 'text.secondary'} display="flex">
            {icon}
          </Box>
          <Box minWidth={0}>
            <Typography variant="subtitle2" fontWeight={700} noWrap title={title}>
              {title}
            </Typography>
            {caption && (
              <Typography variant="caption" color="text.secondary">
                {caption}
              </Typography>
            )}
          </Box>
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, sm: 9 }}>
        <Grid container spacing={1}>
          {metrics.map((m) => (
            <Metric key={m.label} {...m} />
          ))}
        </Grid>
      </Grid>
    </Grid>
  </Paper>
)

export const HotelForecastDashboard = ({ outlets }) => {
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [list, setList] = useState([])
  const [visible, setVisible] = useState(PAGE)
  const [loading, setLoading] = useState(false)
  const service = DashboardService()

  const hotels = useMemo(
    () => outlets.filter((o) => isHotelCategory(o.categoryId) && !DEMO.test(o.name)),
    [outlets]
  )

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      const results = await Promise.all(
        hotels.map(async (outlet) => {
          try {
            const res = await service.getHotelMetrics({
              outlet_id: outlet.id,
              start_date: date,
              end_date: date
            })
            return { outlet, data: res.data || {} }
          } catch {
            return { outlet, data: {}, failed: true }
          }
        })
      )
      if (!active) return
      results.sort((a, b) => Number(b.data.revenue || 0) - Number(a.data.revenue || 0))
      setList(results)
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, hotels])

  const total = useMemo(() => {
    if (list.length <= 1) return null
    const ok = list.filter((i) => !i.failed)
    const nights = ok.reduce((s, i) => s + Number(i.data.room_nights || 0), 0)
    const revenue = ok.reduce((s, i) => s + Number(i.data.revenue || 0), 0)
    const occ = ok.reduce((s, i) => s + Number(i.data.occupancy || 0), 0)
    return {
      occupancy: `${ok.length ? (occ / ok.length).toFixed(1) : 0}%`,
      nights,
      adr: nights ? Math.round(revenue / nights) : 0,
      revPar: ok.length ? Math.round(revenue / ok.length) : 0,
      revenue
    }
  }, [list])

  const isToday = date === dayjs().format('YYYY-MM-DD')

  return (
    <DashboardCard
      title="Forecast Property"
      subtitle={`${new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })} • ${hotels.length} Property Aktif`}
      action={
        <Stack direction="row" spacing={1}>
          {!isToday && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => setDate(dayjs().format('YYYY-MM-DD'))}
            >
              Hari Ini
            </Button>
          )}
          <TextField
            type="date"
            size="small"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            inputProps={{ max: dayjs().format('YYYY-MM-DD') }}
          />
        </Stack>
      }
    >
      {loading ? (
        <Box height={140} display="flex" alignItems="center" justifyContent="center">
          <CircularProgress size={32} />
        </Box>
      ) : list.length === 0 ? (
        <Alert severity="info">Tidak ada data hotel yang dapat diakses.</Alert>
      ) : (
        <Stack spacing={1.2}>
          {total && (
            <Row
              highlight
              icon={<IconBuildingSkyscraper size={20} />}
              title="TOTAL KONSOLIDASI"
              caption={`Semua ${list.length} Hotel Aktif`}
              metrics={[
                { label: 'Rata-rata Okupansi', value: total.occupancy, color: 'primary.main' },
                { label: 'Total Room Nights', value: total.nights },
                { label: 'Rata-rata ADR', value: rupiah(total.adr) },
                { label: 'Rata-rata RevPar', value: rupiah(total.revPar) },
                { label: 'Total Sales', value: rupiah(total.revenue), color: 'success.main' }
              ]}
            />
          )}
          {list.slice(0, visible).map(({ outlet, data, failed }) => {
            const occ = Number(data.occupancy || 0)
            return (
              <Row
                key={outlet.id}
                icon={<IconBuildingStore size={18} />}
                title={outlet.name}
                caption={
                  failed
                    ? 'Gagal memuat data'
                    : outlet.totalRooms > 0 && `${outlet.totalRooms} Kamar`
                }
                metrics={[
                  {
                    label: 'Occupancy',
                    value: `${occ}%`,
                    color: occ > 20 ? 'primary.main' : occ > 0 ? 'warning.main' : 'text.secondary'
                  },
                  { label: 'Room Nights', value: Number(data.room_nights || 0) },
                  { label: 'ADR', value: rupiah(data.adr) },
                  { label: 'RevPar', value: rupiah(data.revPar) },
                  { label: 'Sales', value: rupiah(data.revenue), color: 'success.main' }
                ]}
              />
            )
          })}
          {list.length > PAGE && (
            <Button
              size="small"
              onClick={() => setVisible((v) => (v < list.length ? v + PAGE : PAGE))}
            >
              {visible < list.length
                ? `Tampilkan Lebih Banyak (${visible} dari ${list.length} Hotel)`
                : `Ciutkan (Tampilkan ${PAGE} Saja)`}
            </Button>
          )}
        </Stack>
      )}
    </DashboardCard>
  )
}
