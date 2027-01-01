/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Autocomplete,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import DataTable from '@renderer/components/shared/DataTable'
import { rupiah } from '@renderer/utils/format'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { Charts, ExportButton, Stats } from '@renderer/pages/reportPage/shared/components'
import { bars, donut } from '@renderer/pages/reportPage/shared/charts'
import { exportExcel } from '@renderer/pages/reportPage/shared/utils'
import { MONTH_NAMES } from '@renderer/pages/homePage/utils/dashboard'

const signed = (amount, percent) =>
  `${amount > 0 ? '+' : ''}${rupiah(amount)}${percent !== undefined ? ` (${percent}%)` : ''}`

const OutletRecap = ({ service, outlets, onSelect }) => {
  const theme = useTheme()
  const [mode, setMode] = useState('month')
  const [outletPeriod, setOutletPeriod] = useState('month')
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [picked, setPicked] = useState([])
  const [search, setSearch] = useState('')
  const [hideZero, setHideZero] = useState(false)
  const [view, setView] = useState('outlet')

  const backendMode = mode === 'outlet' ? outletPeriod : mode
  const ids = outlets.map((o) => o.id).join(',')
  const { data, loading } = useReport(
    async () =>
      (
        await service.getPayrollRecap({
          compare_mode: backendMode,
          month,
          year,
          ...(ids ? { outlet_id: ids } : {})
        })
      )?.data || {},
    [backendMode, month, year, ids],
    { errorText: 'Gagal memuat perbandingan payroll outlet' }
  )

  const all = data?.outlets || []
  const summary = data?.summary || {}
  const current = data?.current_label || 'Periode Ini'
  const previous = data?.previous_label || 'Periode Lalu'
  // Mode antar outlet: 3 teratas otomatis, maksimal 6
  const chosen = picked.length ? all.filter((o) => picked.includes(o.outlet_id)) : all.slice(0, 3)
  const source = mode === 'outlet' ? chosen : all
  const q = search.trim().toLowerCase()
  const rows = source.filter(
    (o) =>
      (!hideZero || o.net_salary > 0 || o.prev_net_salary > 0) &&
      (!q || o.outlet_name.toLowerCase().includes(q))
  )
  const active = [...source]
    .filter((o) => o.net_salary > 0)
    .sort((a, b) => b.net_salary - a.net_salary)
  const top = active.slice(0, 8)
  const rest = active.slice(8).reduce((sum, o) => sum + o.net_salary, 0)
  const names = (list) => list.map((o) => o.outlet_name)

  const comparison =
    mode === 'outlet'
      ? bars(
          theme,
          names(chosen),
          [
            ['Gaji Pokok', 'basic_salary'],
            ['Potongan', 'total_deductions'],
            ['Net Salary', 'net_salary']
          ].map(([name, key]) => ({ name, data: chosen.map((o) => o[key]) }))
        )
      : view === 'trend'
        ? bars(
            theme,
            MONTH_NAMES,
            active.slice(0, 5).map((o) => ({
              name: o.outlet_name,
              data: data?.outlet_monthly?.[o.outlet_id] || Array(12).fill(0)
            }))
          )
        : bars(theme, names(top), [
            { name: current, data: top.map((o) => o.net_salary) },
            { name: previous, data: top.map((o) => o.prev_net_salary) }
          ])

  const total = mode === 'outlet' ? chosen.reduce((s, o) => s + o.net_salary, 0) : summary.total_net
  const exportRows = () =>
    exportExcel(
      `payroll-outlet-${year}-${month}.xlsx`,
      'Payroll Outlet',
      rows.map((o, i) => ({
        No: i + 1,
        Outlet: o.outlet_name,
        Karyawan: o.employee_count,
        'Gaji Pokok': o.basic_salary,
        Potongan: o.total_deductions,
        [current]: o.net_salary,
        [previous]: o.prev_net_salary,
        Selisih: o.diff_amount,
        'Porsi %': o.share_percent
      }))
    )

  return (
    <>
      <Stack direction="row" gap={2} flexWrap="wrap" mb={2} alignItems="center">
        <ToggleButtonGroup
          exclusive
          size="small"
          value={mode}
          onChange={(_e, v) => v && setMode(v)}
        >
          <ToggleButton value="month">Per Bulan</ToggleButton>
          <ToggleButton value="year">Per Tahun</ToggleButton>
          <ToggleButton value="outlet">Antar Outlet</ToggleButton>
        </ToggleButtonGroup>
        {mode === 'outlet' && (
          <TextField
            select
            size="small"
            value={outletPeriod}
            onChange={(e) => setOutletPeriod(e.target.value)}
          >
            <MenuItem value="month">Bulanan</MenuItem>
            <MenuItem value="year">Tahunan</MenuItem>
          </TextField>
        )}
        {backendMode === 'month' && (
          <TextField
            select
            size="small"
            label="Bulan"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTH_NAMES.map((name, i) => (
              <MenuItem key={name} value={i + 1}>
                {name}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          size="small"
          type="number"
          label="Tahun"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          sx={{ width: 110 }}
        />
        {mode === 'outlet' ? (
          <Autocomplete
            multiple
            size="small"
            sx={{ minWidth: 320 }}
            options={all}
            value={chosen}
            onChange={(_e, v) => setPicked(v.slice(0, 6).map((o) => o.outlet_id))}
            getOptionLabel={(o) => `${o.outlet_name} (${o.employee_count} org)`}
            isOptionEqualToValue={(a, b) => a.outlet_id === b.outlet_id}
            renderInput={(params) => <TextField {...params} label="Outlet (maks 6)" />}
          />
        ) : (
          <ToggleButtonGroup
            exclusive
            size="small"
            value={view}
            onChange={(_e, v) => v && setView(v)}
          >
            <ToggleButton value="outlet">Per Outlet</ToggleButton>
            <ToggleButton value="trend">Tren 12 Bulan</ToggleButton>
          </ToggleButtonGroup>
        )}
      </Stack>
      <Stats
        items={[
          [`Total Net Payroll (${current})`, rupiah(total), `vs ${previous}`],
          [
            `Selisih vs ${previous}`,
            signed(summary.diff_amount || 0, summary.diff_percent),
            `Pembanding: ${rupiah(summary.prev_total_net)}`
          ],
          [
            'Outlet',
            mode === 'outlet' ? chosen.length : summary.total_outlets || 0,
            `${mode === 'outlet' ? chosen.reduce((s, o) => s + o.employee_count, 0) : summary.total_employees || 0} karyawan`
          ],
          ['Rata-rata per Outlet', rupiah(summary.avg_per_outlet)]
        ]}
      />
      <Charts
        loading={loading}
        items={[
          { title: 'Perbandingan Payroll', size: 8, ...comparison },
          {
            title: 'Distribusi Payroll',
            size: 4,
            ...donut(
              theme,
              [...names(top), ...(rest ? ['Lainnya'] : [])],
              [...top.map((o) => o.net_salary), ...(rest ? [rest] : [])]
            )
          }
        ]}
      />
      <Stack direction="row" gap={2} mb={2} alignItems="center">
        <TextField
          size="small"
          placeholder="Cari outlet"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <FormControlLabel
          label="Sembunyikan yang nol"
          control={<Switch checked={hideZero} onChange={(e) => setHideZero(e.target.checked)} />}
        />
        <ExportButton onClick={exportRows} disabled={!rows.length} label="Export Excel" />
      </Stack>
      <DataTable
        columns={[
          { label: 'No', render: (_r, i) => i + 1 },
          {
            label: 'Nama Outlet',
            render: (r) => (
              <Stack
                component="span"
                sx={{ cursor: 'pointer', color: 'primary.main', fontWeight: 600 }}
                onClick={() => onSelect(r.outlet_id, month, year)}
              >
                {r.outlet_name}
              </Stack>
            )
          },
          { label: 'Karyawan', key: 'employee_count' },
          { label: 'Gaji Pokok', render: (r) => rupiah(r.basic_salary) },
          { label: 'Potongan', render: (r) => rupiah(r.total_deductions) },
          { label: current, render: (r) => rupiah(r.net_salary) },
          {
            label: 'Rata-rata/Orang',
            render: (r) => rupiah(r.employee_count ? r.net_salary / r.employee_count : 0)
          },
          { label: previous, render: (r) => rupiah(r.prev_net_salary) },
          { label: 'Selisih', render: (r) => signed(r.diff_amount, r.diff_percent) },
          { label: 'Porsi', render: (r) => `${r.share_percent}%` }
        ]}
        rows={rows}
        loading={loading}
        rowKey="outlet_id"
      />
    </>
  )
}

export default OutletRecap
