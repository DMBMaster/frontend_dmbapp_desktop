import { useState } from 'react'
import {
  Alert,
  Button,
  Chip,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip
} from '@mui/material'
import { IconFileText, IconSettings } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { outletId, rupiah } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { MONTH_NAMES } from '@renderer/pages/homePage/utils/dashboard'
import { EditDialog, PreviewDialog, ReportDialog, SlipDialog } from './dialogs'
import OutletRecap from './OutletRecap'

const toRows = (preview) =>
  (preview?.employees || []).map((e) => ({
    guid: `preview_${e.employee_id}`,
    employee_name: e.employee_name,
    position: e.position,
    basic_salary: e.basic_salary || 0,
    allowance: e.total_allowance || 0,
    commission: 0,
    overtime: 0,
    late_deduction: e.late_deduction || 0,
    total_deductions: e.late_deduction || 0,
    net_salary: e.net_salary ?? e.estimated_net_salary ?? 0,
    status: 'estimasi',
    is_preview: true,
    attendance_summary: { total_telat: e.total_telat },
    late_detail: { details: e.late_details || [] }
  }))

const lateTitle = (row) => {
  const details = row.late_detail?.details || []
  if (!details.length) return `${row.attendance_summary?.total_telat || 0}x terlambat`
  return (
    <>
      {details.map((d, i) => (
        <div key={i}>
          {d.date || '-'}: {d.minutes}m ({d.is_free_pass ? 'Dispensasi' : rupiah(d.deduction)})
        </div>
      ))}
    </>
  )
}

const PayrollPage = () => {
  const service = EmployeeReportService()
  const notify = useNotify()
  const outlets = useOutlets()
  const [tab, setTab] = useState(0)
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [outlet, setOutlet] = useState(outletId())
  const [edit, setEdit] = useState(null)
  const [slip, setSlip] = useState(null)
  const [report, setReport] = useState(null)
  const [preview, setPreview] = useState({ open: false, data: null })
  const [busy, setBusy] = useState(false)

  const allIds = outlets.map((o) => o.id).join(',')
  const target = outlet || allIds
  const period = `${MONTH_NAMES[month - 1]} ${year}`

  const { data, loading, reload } = useReport(
    async () => {
      const params = { month, year, outlet_id: target }
      const rows = (await service.getPayroll(params))?.data || []
      if (rows.length || !target) return { rows, estimate: false }
      const estimate = toRows((await service.getPayrollPreview(params))?.data)
      return { rows: estimate, estimate: true }
    },
    [month, year, target],
    { errorText: 'Gagal memuat data payroll' }
  )
  const rows = data?.rows || []

  const attempt = async (action, errorText) => {
    setBusy(true)
    try {
      await action()
    } catch (error) {
      notify.error(error, errorText)
      return false
    } finally {
      setBusy(false)
    }
    return true
  }

  const openPreview = async () => {
    if (!outlet) return notify.warning('Pilih satu outlet terlebih dahulu')
    setPreview({ open: true, data: null })
    const ok = await attempt(async () => {
      const res = await service.getPayrollPreview({ month, year, outlet_id: outlet })
      setPreview({ open: true, data: res?.data || {} })
    }, 'Gagal memuat preview payroll')
    if (!ok) setPreview({ open: false, data: null })
  }

  const generate = () =>
    attempt(async () => {
      await service.generatePayroll({ month, year, outlet_id: outlet })
      notify.success('Payroll berhasil digenerate')
      setPreview({ open: false, data: null })
      reload()
    }, 'Gagal generate payroll')

  const saveEdit = () =>
    attempt(async () => {
      await service.updatePayroll(edit.guid, edit)
      notify.success('Payroll diperbarui')
      setEdit(null)
      reload()
    }, 'Gagal menyimpan payroll')

  const openSlip = (guid) =>
    attempt(async () => setSlip((await service.getPayrollSlip(guid))?.data), 'Gagal memuat slip')

  const openReport = () =>
    attempt(
      async () =>
        setReport((await service.getFinanceReport({ month, year, outlet_id: target }))?.data),
      'Gagal memuat laporan finance'
    )

  return (
    <PageShell title="Payroll Karyawan">
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Data Payroll" />
        <Tab label="Compare Outlet" />
      </Tabs>
      {tab === 1 ? (
        <OutletRecap
          service={service}
          outlets={outlets}
          onSelect={(id, m, y) => {
            setOutlet(id)
            setMonth(m)
            setYear(y)
            setTab(0)
          }}
        />
      ) : (
        <>
          <Stack direction="row" gap={2} flexWrap="wrap" mb={2} alignItems="center">
            <TextField
              select
              size="small"
              label="Bulan"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              sx={{ minWidth: 140 }}
            >
              {MONTH_NAMES.map((name, i) => (
                <MenuItem key={name} value={i + 1}>
                  {name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              type="number"
              label="Tahun"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              sx={{ width: 110 }}
            />
            <TextField
              select
              size="small"
              label="Outlet"
              value={outlets.some((o) => o.id === outlet) ? outlet : ''}
              onChange={(e) => setOutlet(e.target.value)}
              sx={{ minWidth: 220 }}
              slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
            >
              <MenuItem value="">Semua Outlet</MenuItem>
              {outlets.map((o) => (
                <MenuItem key={o.id} value={o.id}>
                  {o.name}
                </MenuItem>
              ))}
            </TextField>
            <Stack direction="row" gap={1} ml="auto">
              <Button variant="contained" onClick={openPreview} disabled={busy}>
                Preview & Finalisasi
              </Button>
              <Button variant="outlined" onClick={openReport} disabled={busy}>
                Report Finance
              </Button>
              <Button onClick={reload}>Muat Ulang</Button>
            </Stack>
          </Stack>
          {data?.estimate && rows.length > 0 && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Data estimasi berjalan untuk {period} (belum difinalisasi). Klik Preview & Finalisasi
              untuk menyimpan resmi, lalu bisa diedit dan dicetak slipnya.
            </Alert>
          )}
          <DataTable
            columns={[
              { label: 'No', render: (_r, i) => i + 1 },
              { label: 'Nama Karyawan', render: (r) => <b>{r.employee_name}</b> },
              { label: 'Jabatan', key: 'position' },
              { label: 'Gaji Pokok', render: (r) => rupiah(r.basic_salary) },
              {
                label: 'Tunjangan',
                render: (r) =>
                  rupiah(Number(r.allowance) + Number(r.commission) + Number(r.overtime))
              },
              {
                label: 'Pot. Telat',
                render: (r) => (
                  <Tooltip title={r.late_deduction > 0 ? lateTitle(r) : ''}>
                    <span>{rupiah(r.late_deduction)}</span>
                  </Tooltip>
                )
              },
              { label: 'Total Potongan', render: (r) => rupiah(r.total_deductions) },
              { label: 'Net Salary', render: (r) => <b>{rupiah(r.net_salary)}</b> },
              {
                label: 'Status',
                render: (r) => (
                  <Chip
                    size="small"
                    label={r.status || 'pending'}
                    color={r.status === 'published' ? 'success' : r.is_preview ? 'info' : 'warning'}
                  />
                )
              },
              {
                label: 'Aksi',
                align: 'center',
                render: (r) => (
                  <>
                    <IconButton
                      color="primary"
                      title="Input manual"
                      disabled={r.is_preview}
                      onClick={() => setEdit({ ...r })}
                    >
                      <IconSettings size={18} />
                    </IconButton>
                    <IconButton
                      color="secondary"
                      title="Lihat slip"
                      disabled={r.is_preview || busy}
                      onClick={() => openSlip(r.guid)}
                    >
                      <IconFileText size={18} />
                    </IconButton>
                  </>
                )
              }
            ]}
            rows={rows}
            loading={loading}
            empty="Belum ada data payroll untuk periode ini"
          />
        </>
      )}
      <EditDialog row={edit} setRow={setEdit} onSave={saveEdit} busy={busy} />
      <SlipDialog slip={slip} onClose={() => setSlip(null)} />
      <ReportDialog report={report} onClose={() => setReport(null)} />
      <PreviewDialog
        open={preview.open}
        data={preview.data}
        period={period}
        busy={busy}
        onClose={() => setPreview({ open: false, data: null })}
        onGenerate={generate}
      />
    </PageShell>
  )
}

export default PayrollPage
