import { useState } from 'react'
import { TextField } from '@mui/material'
import DataTable from '@renderer/components/shared/DataTable'
import PageShell from '@renderer/components/shared/PageShell'
import { Stats } from '@renderer/pages/reportPage/shared/components'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import OfficeService from '@renderer/services/officeService'
import { angka, rupiah, today } from '@renderer/utils/format'

// Server mengirim nominal sebagai teks, mis. "Rp1.250.000"
const toNumber = (value) => Number(String(value ?? '').replace(/[^0-9-]/g, '')) || 0

const DnaGroupPage = () => {
  const service = OfficeService()
  const [start, setStart] = useState(() => `${today().slice(0, 7)}-01`)
  const [end, setEnd] = useState(() => today())

  const { data, loading } = useReport(
    async () => {
      const res = await service.getGroupOmset({ start_date: start, end_date: end })
      return Array.isArray(res?.data) ? res.data : []
    },
    [start, end],
    { initial: [], errorText: 'Gagal memuat omset grup' }
  )

  const months = [
    ...new Set(data.flatMap((row) => row.comparisonLast5Months?.map((m) => m.month) || []))
  ]
  const sum = (key) => data.reduce((total, row) => total + toNumber(row[key]), 0)
  const monthOf = (row, month) => row.comparisonLast5Months?.find((m) => m.month === month)

  return (
    <PageShell
      title="Omset DNA Group"
      toolbar={[
        ['Dari', start, setStart],
        ['Sampai', end, setEnd]
      ].map(([label, value, set]) => (
        <TextField
          key={label}
          type="date"
          size="small"
          label={label}
          value={value}
          onChange={(e) => e.target.value && set(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      ))}
    >
      <Stats
        items={[
          ['Total Tamu', angka(sum('totalTamu'))],
          ['Target', rupiah(sum('target'))],
          ['Realisasi Omset', rupiah(sum('realisasiOmset'))],
          ['Total Omset', rupiah(sum('totalOmset'))]
        ]}
      />
      <DataTable
        loading={loading}
        rows={data}
        rowKey={(row) => row.namaOutlet}
        columns={[
          { label: 'Nama Outlet', key: 'namaOutlet' },
          { label: 'Total Tamu', align: 'right', key: 'totalTamu' },
          { label: 'Target', align: 'right', key: 'target' },
          { label: 'Target Harian', align: 'right', key: 'targetHarian' },
          { label: 'Realisasi Omset', align: 'right', key: 'realisasiOmset' },
          { label: '% Target', align: 'right', key: 'percentageTarget' },
          { label: 'Total Omset', align: 'right', key: 'totalOmset' },
          ...months.map((month) => ({
            label: month,
            align: 'right',
            render: (row) => monthOf(row, month)?.totalOmset || 'Rp0'
          }))
        ]}
      />
    </PageShell>
  )
}

export default DnaGroupPage
