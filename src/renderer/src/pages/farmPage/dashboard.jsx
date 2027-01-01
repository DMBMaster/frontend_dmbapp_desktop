import { useState } from 'react'
import { Box, CircularProgress } from '@mui/material'
import PoultryService from '@renderer/services/poultryService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { Section, Stats } from '@renderer/pages/reportPage/shared/components'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { angka, tanggal } from '@renderer/utils/format'
import { FlockSelect, NoFlock } from './shared'
import { flockId } from './utils'

const FarmDashboardPage = () => {
  const service = PoultryService()
  const [selected, setSelected] = useState('')
  const flocks = useReport(() => service.getFlocks(), [], {
    initial: [],
    errorText: 'Gagal memuat periode'
  })
  const current = selected || flockId(flocks.data?.[0]) || ''
  const stats = useReport(() => service.getStatistics(current), [current], {
    enabled: !flocks.loading,
    errorText: 'Gagal memuat statistik farm'
  })
  const data = stats.data

  return (
    <PageShell
      title="Dashboard Farm"
      toolbar={
        flocks.data?.length > 0 && (
          <FlockSelect flocks={flocks.data} value={current} onChange={setSelected} />
        )
      }
      actions={data?.start_date && <span>Mulai batch: {tanggal(data.start_date)}</span>}
    >
      {flocks.loading || stats.loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !data ? (
        <NoFlock text="Belum ada batch ayam di outlet ini. Lakukan Chick In terlebih dahulu." />
      ) : (
        <>
          <Stats
            items={[
              ['Populasi Awal', angka(data.initial_population)],
              ['Sisa Populasi', angka(data.current_population)],
              [
                'Total Kematian',
                angka(data.total_mortality),
                data.initial_population > 0 && data.total_mortality > 0
                  ? `${((data.total_mortality / data.initial_population) * 100).toFixed(2)}%`
                  : ''
              ],
              ['Survival Rate', `${data.survival_rate_percent ?? 0}%`]
            ]}
          />
          <Stats
            items={[
              ['Umur Saat Ini (Hari)', data.current_age_days ?? '-'],
              ['FCR', data.current_fcr ?? '-'],
              ['Index Prestasi (IP)', data.current_ip ?? '-'],
              ['Rata-rata BB (gram)', angka(data.current_avg_bw_gram)]
            ]}
          />
          <Section title="Riwayat Harian">
            <DataTable
              rows={data.history || []}
              empty="Belum ada riwayat harian"
              columns={[
                { label: 'Umur (Hari)', key: 'age' },
                { label: 'Mati (Ekor)', key: 'mortality', align: 'right' },
                { label: 'Pakan Dipakai (Sak)', key: 'feed_used_sacks', align: 'right' },
                { label: 'Rata-rata BB (g)', key: 'avg_bw', align: 'right' }
              ]}
            />
          </Section>
        </>
      )}
    </PageShell>
  )
}

export default FarmDashboardPage
