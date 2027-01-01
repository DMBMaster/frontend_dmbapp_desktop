import { useState } from 'react'
import { Chip } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { MONTH_NAMES } from '@renderer/pages/homePage/utils/dashboard'
import { angka, outletId, rupiah } from '@renderer/utils/format'
import { ExportButton, Filter, OutletSelect, ReloadButton, Stats } from '../shared/components'
import { useOutlets, usePaged, useReport } from '../shared/hooks'
import { exportCsv } from '../shared/utils'

const YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i)

const ReportLatenessPage = () => {
  const service = InsightReportService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(() => outletId() || 'all')
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())

  const { data, loading, reload } = useReport(
    async () =>
      (
        await service.getLateness({
          month,
          year,
          ...(outlet !== 'all' ? { outlet_id: outlet } : {})
        })
      )?.data,
    [outlet, month, year]
  )

  const summary = data?.summary || {}
  const details = data?.details || []
  const paged = usePaged(details)

  return (
    <PageShell
      title="Laporan Keterlambatan"
      toolbar={
        <>
          <OutletSelect allValue="all" outlets={outlets} value={outlet} onChange={setOutlet} />
          <Filter
            label="Bulan"
            value={month}
            onChange={setMonth}
            options={MONTH_NAMES.map((name, i) => [i + 1, name])}
          />
          <Filter
            label="Tahun"
            value={year}
            onChange={setYear}
            width={110}
            options={YEARS.map((y) => [y, y])}
          />
        </>
      }
      actions={
        <>
          <ExportButton
            disabled={!details.length}
            onClick={() =>
              exportCsv(
                `laporan-keterlambatan-${year}-${String(month).padStart(2, '0')}.csv`,
                [
                  'Nama Karyawan',
                  'Jabatan',
                  'Tanggal',
                  'Jadwal Masuk',
                  'Jam Masuk',
                  'Menit Telat',
                  'Kategori Denda',
                  'Tarif',
                  'Dispensasi',
                  'Potongan Denda'
                ],
                details.map((d) => [
                  d.employee_name,
                  d.position,
                  d.date,
                  d.clock_in,
                  d.check_in,
                  d.minutes,
                  d.tier_label,
                  d.tier_amount,
                  d.is_free_pass ? 'Ya (Gratis)' : 'Tidak',
                  d.deduction
                ])
              )
            }
          />
          <ReloadButton onClick={reload} loading={loading} />
        </>
      }
    >
      <Stats
        items={[
          ['Total Kejadian Telat', `${angka(summary.total_incidents)} kali`, null, 'primary.main'],
          ['Total Potongan Denda', rupiah(summary.total_deductions), null, 'error.main'],
          ['Karyawan Terdampak', `${angka(summary.affected_employees)} orang`, null, 'success.main']
        ]}
      />
      <DataTable
        columns={[
          { label: 'No', render: (_r, i) => paged.offset + i + 1 },
          { label: 'Nama Karyawan', render: (r) => <b>{r.employee_name}</b> },
          { label: 'Jabatan', render: (r) => r.position || '-' },
          { label: 'Tanggal', render: (r) => r.date || '-' },
          { label: 'Jadwal', render: (r) => r.clock_in || '-' },
          { label: 'Check-In', render: (r) => r.check_in || '-' },
          { label: 'Telat', render: (r) => `${r.minutes} menit` },
          { label: 'Tingkat Denda', render: (r) => r.tier_label },
          {
            label: 'Status Denda',
            render: (r) => (
              <Chip
                size="small"
                color={r.is_free_pass ? 'success' : 'error'}
                label={r.is_free_pass ? 'Dispensasi (Gratis)' : 'Kena Denda'}
              />
            )
          },
          { label: 'Potongan', align: 'right', render: (r) => rupiah(r.deduction) }
        ]}
        rows={paged.rows}
        loading={loading}
        rowKey={(r, i) => `${r.employee_name}-${r.date}-${i}`}
        empty="Tidak ada catatan keterlambatan untuk periode ini"
        pagination={paged.pagination}
      />
    </PageShell>
  )
}

export default ReportLatenessPage
