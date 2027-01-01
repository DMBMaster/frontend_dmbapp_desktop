import { useEffect, useMemo, useState } from 'react'
import {
  Autocomplete,
  Button,
  Chip,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField
} from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { outletId } from '@renderer/utils/format'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { ReloadButton } from '@renderer/pages/reportPage/shared/components'
import { isoDate } from '@renderer/pages/reportPage/shared/utils'
import RouteMap from './RouteMap'

const timeOf = (item) =>
  item.location_time || (item.created_at ? new Date(item.created_at).toLocaleString('id-ID') : '-')

const SalesMonitoringPage = () => {
  const service = EmployeeReportService()
  const [date, setDate] = useState(isoDate)
  const [type, setType] = useState('history')
  const [employee, setEmployee] = useState(null)
  const [auto, setAuto] = useState(false)

  const employees = useReport(
    async () => (await service.getEmployees({ outlet_id: outletId(), ps: 100 }))?.data || [],
    [],
    { initial: [], errorText: 'Gagal memuat pegawai' }
  )
  const { data, loading, reload } = useReport(
    async () =>
      (
        await service.getSalesHistory({
          ps: 200,
          filter: type,
          date,
          ...(employee ? { employee_id: employee.guid } : {})
        })
      )?.data || [],
    [type, date, employee?.guid],
    { initial: [], errorText: 'Gagal memuat data lokasi' }
  )

  const live = type === 'now'
  useEffect(() => {
    if (!auto && !live) return
    const timer = setInterval(reload, 20000)
    return () => clearInterval(timer)
  }, [auto, live])

  const points = useMemo(
    () =>
      (data || [])
        .map((item) => ({
          lat: parseFloat(item.lat ?? item.latitude),
          lng: parseFloat(item.long ?? item.lng ?? item.longitude),
          name:
            item.employee_name ||
            (employees.data || []).find(
              (e) => e.guid === item.employee_id || e.id === item.employee_id
            )?.employee_name ||
            'Petugas Lapangan',
          time: timeOf(item)
        }))
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat || p.lng)),
    [data, employees.data]
  )

  return (
    <PageShell
      title="Pemantauan Posisi"
      toolbar={
        <>
          <TextField
            type="date"
            size="small"
            label="Tanggal"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            select
            size="small"
            label="Tipe Pemantauan"
            value={type}
            onChange={(e) => setType(e.target.value)}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="history">Riwayat Perjalanan (Rute)</MenuItem>
            <MenuItem value="now">Posisi Saat Ini (Live)</MenuItem>
          </TextField>
          <Autocomplete
            size="small"
            sx={{ minWidth: 240 }}
            options={employees.data || []}
            value={employee}
            onChange={(_e, v) => setEmployee(v)}
            getOptionLabel={(o) =>
              `${o.employee_name || ''}${o.position ? ` (${o.position})` : ''}`
            }
            isOptionEqualToValue={(a, b) => a.guid === b.guid}
            renderInput={(params) => <TextField {...params} label="Semua Petugas" />}
          />
          <FormControlLabel
            label="Auto-Live (20 dtk)"
            control={
              <Switch
                checked={auto || live}
                disabled={live}
                onChange={(e) => setAuto(e.target.checked)}
              />
            }
          />
          <Chip label={`${points.length} titik`} />
        </>
      }
      actions={<ReloadButton onClick={reload} />}
    >
      <RouteMap points={points} live={live} />
      <DataTable
        columns={[
          { label: 'No', render: (_r, i) => i + 1 },
          { label: 'Petugas', key: 'name' },
          { label: 'Waktu', key: 'time' },
          { label: 'Koordinat', render: (r) => `${r.lat.toFixed(6)}, ${r.lng.toFixed(6)}` },
          {
            label: 'Aksi',
            render: (r) => (
              <Button
                size="small"
                onClick={() =>
                  window.open(
                    `https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`,
                    '_blank'
                  )
                }
              >
                Google Maps
              </Button>
            )
          }
        ]}
        rows={points}
        loading={loading && !points.length}
        empty="Belum ada rekaman lokasi untuk filter ini"
      />
    </PageShell>
  )
}

export default SalesMonitoringPage
