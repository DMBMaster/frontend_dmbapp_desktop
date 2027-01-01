import { useEffect, useState } from 'react'
import { Alert, Chip, Stack, Tab, Tabs, TextField, useTheme } from '@mui/material'
import dayjs from 'dayjs'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { angka } from '@renderer/utils/format'
import {
  Charts,
  DateRange,
  ExportButton,
  Filter,
  OutletSelect,
  ReloadButton,
  Stats
} from '../shared/components'
import { bars } from '../shared/charts'
import { useOutlets, usePaged, useReport } from '../shared/hooks'
import { activeOutlets, defaultRange, exportCsv } from '../shared/utils'

const STATUS = {
  VC: ['VC (Vacant Clean)', 'success'],
  VCI: ['VCI (Inspected)', 'success'],
  VD: ['VD (Vacant Dirty)', 'error'],
  OC: ['OC (Occupied Clean)', 'info'],
  OD: ['OD (Occupied Dirty)', 'warning'],
  OOO: ['OOO (Out of Order)', 'secondary']
}
const statusOf = (s) => STATUS[s === 'OO' ? 'OOO' : s] || [s || '-', 'default']

const ReportHousekeepingPage = () => {
  const theme = useTheme()
  const service = InsightReportService()
  const outlets = useOutlets()
  const [selected, setSelected] = useState(activeOutlets)
  const [range, setRange] = useState(defaultRange)
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState(0)

  useEffect(() => {
    if (!selected.length && outlets.length) setSelected(outlets.map((o) => o.id))
  }, [outlets])

  const { data, loading, reload } = useReport(
    async () => {
      const params = { outlet_id: selected.join(','), start_at: range.start, end_at: range.end }
      const [hk, maintenance] = await Promise.all([
        service.getHousekeeping({ ...params, status }),
        service.getMaintenanceKpi(params)
      ])
      return { ...hk?.data, maintenance: maintenance?.data }
    },
    [selected, range, status],
    { enabled: selected.length > 0 }
  )

  const summary = data?.summary || {}
  const trend = data?.daily_trend || []
  const technicians = data?.maintenance?.staff_kpi || []
  const nameOf = (id) => outlets.find((o) => o.id === id)?.name || id || '-'
  const q = search.trim().toLowerCase()
  const match = (...values) =>
    !q ||
    values.some((v) =>
      String(v || '')
        .toLowerCase()
        .includes(q)
    )
  const staff = (data?.staff_kpi || []).filter((s) => match(s.staff_name))
  const logs = (data?.logs || []).filter((l) =>
    match(l.room_no, l.staff_name, l.status, l.description)
  )
  const paged = usePaged(logs)
  const top = staff.slice(0, 10)

  const exportCurrent = () => {
    if (tab === 1) {
      exportCsv(
        `log-housekeeping-${range.start}-${range.end}.csv`,
        ['Waktu', 'Outlet', 'No Kamar', 'Status', 'Petugas', 'Keterangan'],
        logs.map((l) => [
          l.created_at,
          nameOf(l.outlet_id),
          l.room_no || '-',
          l.status,
          l.staff_name,
          l.description
        ])
      )
      return
    }
    exportCsv(
      `kpi-housekeeping-${range.start}-${range.end}.csv`,
      [
        'No',
        'Petugas',
        'VC',
        'VCI',
        'Total Dibersihkan',
        'VD',
        'OOO',
        'Lainnya',
        'Total Aktivitas'
      ],
      staff.map((s, i) => [
        i + 1,
        s.staff_name,
        s.vc_count,
        s.vci_count,
        s.total_cleaned,
        s.vd_count,
        s.ooo_count,
        s.other_count,
        s.total_activities
      ])
    )
  }

  return (
    <PageShell
      title="Housekeeping & KPI"
      toolbar={
        <>
          <OutletSelect multiple outlets={outlets} value={selected} onChange={setSelected} />
          <DateRange value={range} onChange={setRange} />
          <Filter
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              ['ALL', 'Semua Status'],
              ...Object.entries(STATUS).map(([id, [label]]) => [id, label])
            ]}
          />
        </>
      }
      actions={
        <>
          {tab < 2 && (
            <ExportButton
              disabled={tab === 0 ? !staff.length : !logs.length}
              onClick={exportCurrent}
            />
          )}
          <ReloadButton onClick={reload} loading={loading} />
        </>
      }
    >
      <Stats
        items={[
          [
            'Total Kamar Di-VC-kan',
            angka((summary.total_vc || 0) + (summary.total_vci || 0)),
            `VC: ${angka(summary.total_vc)} • VCI: ${angka(summary.total_vci)}`,
            'success.main'
          ],
          [
            'Kamar VD (Dirty)',
            angka(summary.total_vd),
            `OD: ${angka(summary.total_od)}`,
            'error.main'
          ],
          [
            'Out of Order',
            angka(summary.total_ooo),
            `Total aktivitas: ${angka(summary.total_activities)}`
          ],
          ['Petugas Aktif', angka(summary.total_staff), 'Tercatat di periode', 'primary.main']
        ]}
      />
      <Charts
        loading={loading}
        items={[
          {
            title: '10 Petugas Teratas (VC / VCI)',
            size: 5,
            ...bars(
              theme,
              top.map((s) => s.staff_name),
              [
                { name: 'VC', data: top.map((s) => s.vc_count || 0) },
                { name: 'VCI', data: top.map((s) => s.vci_count || 0) }
              ],
              { money: false, horizontal: true, colors: ['#16a34a', '#0284c7'] }
            )
          },
          {
            title: 'Tren Harian Status Kamar',
            size: 7,
            ...bars(
              theme,
              trend.map((d) => dayjs(d.date).format('DD/MM')),
              [
                { name: 'VC + VCI', data: trend.map((d) => d.vc_count || 0) },
                { name: 'VD', data: trend.map((d) => d.vd_count || 0) },
                { name: 'OOO', data: trend.map((d) => d.ooo_count || 0) }
              ],
              { money: false, colors: ['#16a34a', '#ef4444', '#9333ea'] }
            )
          }
        ]}
      />
      <Stack direction="row" justifyContent="space-between" gap={2} mb={2} flexWrap="wrap">
        <Tabs value={tab} onChange={(_e, v) => setTab(v)}>
          <Tab label={`KPI Housekeeping (${staff.length})`} />
          <Tab label={`Riwayat Status (${logs.length})`} />
          <Tab label={`KPI Maintenance (${technicians.length})`} />
        </Tabs>
        {tab < 2 && (
          <TextField
            size="small"
            placeholder="Cari petugas, kamar, status"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        )}
      </Stack>
      {tab === 0 && (
        <DataTable
          columns={[
            { label: 'No', render: (_r, i) => i + 1 },
            { label: 'Nama Petugas', render: (r) => r.staff_name },
            { label: 'VC', align: 'right', render: (r) => angka(r.vc_count) },
            { label: 'VCI', align: 'right', render: (r) => angka(r.vci_count) },
            { label: 'Total Dibersihkan', align: 'right', render: (r) => <b>{r.total_cleaned}</b> },
            { label: 'VD', align: 'right', render: (r) => angka(r.vd_count) },
            { label: 'OOO', align: 'right', render: (r) => angka(r.ooo_count) },
            { label: 'Total Aktivitas', align: 'right', render: (r) => angka(r.total_activities) }
          ]}
          rows={staff}
          loading={loading}
          rowKey={(r, i) => `${r.staff_name}-${i}`}
          empty="Tidak ada data KPI petugas"
        />
      )}
      {tab === 1 && (
        <DataTable
          columns={[
            { label: 'Waktu', render: (l) => dayjs(l.created_at).format('DD/MM/YYYY HH:mm') },
            { label: 'Outlet', render: (l) => nameOf(l.outlet_id) },
            { label: 'Kamar', render: (l) => l.room_no || '-' },
            {
              label: 'Status',
              render: (l) => {
                const [label, color] = statusOf(l.status)
                return <Chip size="small" label={label} color={color} />
              }
            },
            { label: 'Petugas', render: (l) => l.staff_name },
            { label: 'Keterangan', render: (l) => l.description || '-' }
          ]}
          rows={paged.rows}
          loading={loading}
          rowKey={(l, i) => `${l.guid || l.created_at}-${i}`}
          empty="Tidak ada log aktivitas kamar"
          pagination={paged.pagination}
        />
      )}
      {tab === 2 && (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            Hanya pekerjaan OOO berstatus Completed / Approved Manager (VD) yang masuk KPI teknisi.
            Yang masih menunggu inspeksi wajib di-push ke Manager/SPV.
          </Alert>
          <DataTable
            columns={[
              { label: 'No', render: (_r, i) => i + 1 },
              { label: 'Teknisi', render: (r) => r.staff_name },
              { label: 'Completed (KPI)', align: 'right', render: (r) => angka(r.completed_kpi) },
              {
                label: 'Menunggu Inspeksi',
                align: 'right',
                render: (r) => angka(r.waiting_inspection)
              },
              { label: 'On Progress', align: 'right', render: (r) => angka(r.on_progress) },
              { label: 'Total Ditangani', align: 'right', render: (r) => angka(r.total_assigned) }
            ]}
            rows={technicians}
            loading={loading}
            rowKey={(r, i) => `${r.staff_name}-${i}`}
            empty="Belum ada data KPI maintenance"
          />
        </>
      )}
    </PageShell>
  )
}

export default ReportHousekeepingPage
