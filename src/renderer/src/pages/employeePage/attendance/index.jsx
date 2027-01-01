import { useState } from 'react'
import { Chip, TextField } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import PhotoThumb from '@renderer/components/shared/PhotoThumb'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { outletId } from '@renderer/utils/format'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { DateRange, OutletSelect } from '@renderer/pages/reportPage/shared/components'

const AttendancePage = () => {
  const service = EmployeeReportService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(outletId())
  const [range, setRange] = useState({ start: '', end: '' })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const { data, loading } = useReport(
    () =>
      service.getAttendance({
        p: page,
        ps: pageSize,
        outlet_id: outlet,
        ...(range.start ? { start_at: range.start } : {}),
        ...(range.end ? { end_at: range.end } : {})
      }),
    [page, pageSize, outlet, range.start, range.end],
    { errorText: 'Gagal memuat data presensi' }
  )

  const q = search.trim().toLowerCase()
  const rows = (data?.data || []).filter(
    (r) =>
      !q ||
      String(r.user_full_name || '')
        .toLowerCase()
        .includes(q)
  )

  return (
    <PageShell
      title="Presensi Karyawan"
      toolbar={
        <>
          <TextField
            size="small"
            placeholder="Cari nama di halaman ini"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <OutletSelect
            outlets={outlets}
            value={outlet}
            onChange={(v) => {
              setOutlet(v)
              setPage(1)
            }}
          />
          <DateRange
            value={range}
            onChange={(v) => {
              setRange(v)
              setPage(1)
            }}
          />
        </>
      }
    >
      <DataTable
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          { label: 'Outlet', key: 'outlet_name' },
          { label: 'Nama', key: 'user_full_name' },
          { label: 'Clock In', key: 'check_in' },
          { label: 'Foto Masuk', render: (r) => <PhotoThumb src={r.photo_checkin} /> },
          { label: 'Clock Out', key: 'check_out' },
          { label: 'Foto Pulang', render: (r) => <PhotoThumb src={r.photo_checkout} /> },
          {
            label: 'Status',
            render: (r) => (
              <Chip
                size="small"
                color={r.status === 'P' ? 'success' : 'warning'}
                label={r.status === 'P' ? 'Hadir' : 'Terlambat'}
              />
            )
          },
          { label: 'Shift Masuk', key: 'clock_in' },
          { label: 'Shift Pulang', key: 'clock_out' }
        ]}
        rows={rows}
        loading={loading}
        pagination={{
          page,
          pageSize,
          total: Number(data?.meta?.totalCount) || rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />
    </PageShell>
  )
}

export default AttendancePage
