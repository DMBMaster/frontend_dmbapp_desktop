import { useState } from 'react'
import {
  Autocomplete,
  Box,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { outletId } from '@renderer/utils/format'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { DateRange, ExportButton } from '@renderer/pages/reportPage/shared/components'
import { defaultRange, exportExcel } from '@renderer/pages/reportPage/shared/utils'

const SUMMARY = [
  ['h', 'H'],
  ['t', 'T'],
  ['pc', 'PC'],
  ['tap', 'TAP'],
  ['i', 'I'],
  ['s', 'S'],
  ['c', 'C'],
  ['a', 'A'],
  ['libur', 'LIBUR']
]

const statusOf = (value) => (typeof value === 'object' ? value?.status : value) || '-'
const shortDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })

const cellColor = (status) => {
  if (status === 'A') return { bgcolor: 'error.main', color: 'error.contrastText' }
  if (status === 'T') return { bgcolor: 'warning.light', color: '#000', cursor: 'pointer' }
  return {}
}

const RecapPage = () => {
  const service = EmployeeReportService()
  const [range, setRange] = useState(defaultRange)
  const [employee, setEmployee] = useState(null)
  const [detail, setDetail] = useState(null)

  const employees = useReport(
    async () => (await service.getEmployees({ outlet_id: outletId(), ps: 500 }))?.data || [],
    [],
    { initial: [], errorText: 'Gagal memuat pegawai' }
  )
  const { data, loading } = useReport(
    async () =>
      (
        await service.getRecap({
          outlet_id: outletId(),
          start_at: range.start,
          end_at: range.end,
          ...(employee ? { user_id: employee.user_id } : {})
        })
      )?.data || [],
    [range.start, range.end, employee?.user_id],
    { initial: [], errorText: 'Gagal memuat rekap absensi' }
  )

  const rows = data || []
  const dates = Object.keys(rows[0]?.daily_status || {})

  const exportRows = () =>
    exportExcel(
      `rekap-absensi-${range.start}_${range.end}.xlsx`,
      'Rekap',
      rows.map((r) => ({
        No: r.no,
        Nama: r.name,
        Departemen: r.department,
        ...Object.fromEntries(SUMMARY.map(([key, label]) => [label, r.recap?.[key]])),
        ...Object.fromEntries(dates.map((d) => [d, statusOf(r.daily_status?.[d])]))
      }))
    )

  return (
    <PageShell
      title="Rekap Absensi"
      toolbar={
        <>
          <DateRange value={range} onChange={setRange} />
          <Autocomplete
            size="small"
            sx={{ minWidth: 260 }}
            options={employees.data || []}
            value={employee}
            onChange={(_e, v) => setEmployee(v)}
            getOptionLabel={(o) => o.employee_name || ''}
            isOptionEqualToValue={(a, b) => a.guid === b.guid}
            renderInput={(params) => <TextField {...params} label="Semua Karyawan" />}
          />
        </>
      }
      actions={<ExportButton onClick={exportRows} disabled={!rows.length} label="Export Excel" />}
    >
      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !rows.length ? (
        <Typography align="center" color="text.secondary" py={6}>
          Tidak ada data absensi
        </Typography>
      ) : (
        <TableContainer sx={{ maxHeight: '65vh' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                {['No', 'Nama', 'Departemen', ...SUMMARY.map(([, label]) => label)].map((label) => (
                  <TableCell key={label}>{label}</TableCell>
                ))}
                {dates.map((d) => (
                  <TableCell key={d} sx={{ whiteSpace: 'nowrap' }}>
                    {shortDate(d)}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={i} hover>
                  <TableCell>{r.no}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{r.name}</TableCell>
                  <TableCell>{r.department}</TableCell>
                  {SUMMARY.map(([key]) => (
                    <TableCell key={key}>{r.recap?.[key]}</TableCell>
                  ))}
                  {dates.map((d) => {
                    const value = r.daily_status?.[d]
                    const status = statusOf(value)
                    return (
                      <TableCell
                        key={d}
                        align="center"
                        sx={cellColor(status)}
                        onClick={() =>
                          status === 'T' &&
                          typeof value === 'object' &&
                          setDetail({ name: r.name, date: d, value })
                        }
                      >
                        {status}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="xs">
        <DialogTitle>
          {detail?.name} • {detail && shortDate(detail.date)}
        </DialogTitle>
        <DialogContent dividers>
          {Object.entries(detail?.value || {}).map(([key, value]) => (
            <Typography key={key}>
              <b>{key.replace(/_/g, ' ')}:</b> {String(value ?? '-')}
            </Typography>
          ))}
        </DialogContent>
      </Dialog>
    </PageShell>
  )
}

export default RecapPage
