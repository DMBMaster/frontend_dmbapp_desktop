import { useState } from 'react'
import { TextField } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { angka } from '@renderer/utils/format'
import { ReloadButton, Stats } from '../shared/components'
import { useReport } from '../shared/hooks'
import { isoDate } from '../shared/utils'

const ReportBreakfastPage = () => {
  const service = InsightReportService()
  const [date, setDate] = useState(() => isoDate())
  const { data, loading, reload } = useReport(() => service.getBreakfast({ date }), [date])

  const rows = data
    ? [
        ['Tanggal', data.date],
        ['Filter Status', data.filter_status],
        ['Total Records', angka(data.total_records)],
        ['Total Pax', angka(data.total_pax)],
        ['Claimed Pax', angka(data.claimed_pax)],
        ['Unclaimed Pax', angka(data.unclaimed_pax)]
      ]
    : []

  return (
    <PageShell
      title="Laporan Breakfast"
      toolbar={
        <TextField
          type="date"
          size="small"
          label="Tanggal"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      }
      actions={<ReloadButton onClick={reload} loading={loading} />}
    >
      <Stats
        items={[
          ['Total Records', angka(data?.total_records), null, 'primary.main'],
          ['Total Pax', angka(data?.total_pax), null, 'info.main'],
          ['Claimed Pax', angka(data?.claimed_pax), null, 'success.main'],
          ['Unclaimed Pax', angka(data?.unclaimed_pax), null, 'warning.main']
        ]}
      />
      <DataTable
        columns={[
          { label: 'Keterangan', render: (r) => r[0] },
          { label: 'Nilai', render: (r) => r[1] ?? '-' }
        ]}
        rows={rows}
        loading={loading}
        rowKey={(r) => r[0]}
        empty="Tidak ada data"
      />
    </PageShell>
  )
}

export default ReportBreakfastPage
