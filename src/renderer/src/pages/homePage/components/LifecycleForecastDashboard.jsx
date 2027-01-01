import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import { Box, LinearProgress, Typography } from '@mui/material'
import { DashboardCard } from './DashboardCard'
import DataTable from '@renderer/components/shared/DataTable'
import DashboardWidgetService from '@renderer/services/dashboardWidgetService'
import { outletId, tanggal } from '@renderer/utils/format'

// Sama dengan web: target siklus standar 150 hari
const TARGET_DAYS = 150

const columns = [
  {
    label: 'Item',
    render: (i) => (
      <>
        <Typography variant="body2" fontWeight={600}>
          {i.name}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {i.sub_location?.name || 'Umum'}
        </Typography>
      </>
    )
  },
  { label: 'Stok', render: (i) => `${i.qty} ${i.unit || ''}` },
  {
    label: 'Estimasi Panen',
    render: (i) => (
      <>
        <Typography variant="body2" color={i.remaining <= 14 ? 'error.main' : 'text.primary'}>
          {tanggal(i.targetDate)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          ({i.remaining > 0 ? `${i.remaining} hari lagi` : 'Siap Panen'})
        </Typography>
      </>
    )
  },
  {
    label: 'Progres Siklus',
    render: (i) => (
      <Box display="flex" alignItems="center" gap={1} minWidth={150}>
        <Box flex={1}>
          <LinearProgress
            variant="determinate"
            value={i.progress}
            color={i.progress >= 100 ? 'success' : 'primary'}
          />
        </Box>
        <Typography variant="caption">{Math.round(i.progress)}%</Typography>
      </Box>
    )
  }
]

export const LifecycleForecastDashboard = () => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const service = DashboardWidgetService()

  useEffect(() => {
    const load = async () => {
      try {
        const data = await service.getTrackerItems({ outlet_id: outletId(), ps: 100 })
        setRows(
          data
            .map((item) => {
              const start = dayjs(item.created_at)
              const elapsed = dayjs().diff(start, 'day')
              return {
                ...item,
                remaining: TARGET_DAYS - elapsed,
                progress: Math.min(100, Math.max(0, (elapsed / TARGET_DAYS) * 100)),
                targetDate: start.add(TARGET_DAYS, 'day').toISOString()
              }
            })
            .filter((i) => i.qty > 0)
            .sort((a, b) => a.remaining - b.remaining)
            .slice(0, 5)
        )
      } catch (error) {
        console.error('Gagal memuat prediksi siklus:', error)
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <DashboardCard
      title="Prediksi Panen / Penyelesaian Siklus (Top 5)"
      subtitle="Estimasi kapan item mencapai target siklus (asumsi target standar: 150 hari / 5 bulan)."
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Tidak ada data item aktif"
      />
    </DashboardCard>
  )
}
