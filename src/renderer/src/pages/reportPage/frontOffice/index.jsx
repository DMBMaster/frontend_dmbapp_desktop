import { useEffect, useState } from 'react'
import { Chip, Stack, Tab, Tabs, TextField, useTheme } from '@mui/material'
import dayjs from 'dayjs'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import InsightReportService from '@renderer/services/insightReportService'
import { angka, rupiah } from '@renderer/utils/format'
import {
  Charts,
  DateRange,
  ExportButton,
  Filter,
  OutletSelect,
  ReloadButton,
  Stats
} from '../shared/components'
import { bars, donut } from '../shared/charts'
import { useOutlets, usePaged, useReport } from '../shared/hooks'
import { activeOutlets, defaultRange, exportCsv } from '../shared/utils'

const BADGE = {
  CHECKIN: ['Check-In', 'success'],
  INHOUSE: ['In-House', 'info'],
  CHECKOUT: ['Check-Out', 'default'],
  BOOKING: ['Booking', 'warning'],
  CANCEL: ['Cancel', 'error']
}
const hour = (value) => (value ? ` (${dayjs(value).format('HH:mm')})` : '')

const ReportFrontOfficePage = () => {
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
    async () =>
      (
        await service.getFrontOffice({
          outlet_id: selected.join(','),
          start_at: range.start,
          end_at: range.end,
          status
        })
      )?.data,
    [selected, range, status],
    { enabled: selected.length > 0 }
  )

  const summary = data?.summary || {}
  const channels = data?.by_channel || []
  const staff = data?.by_staff || []
  const nameOf = (id) => outlets.find((o) => o.id === id)?.name || id || '-'
  const q = search.trim().toLowerCase()
  const match = (...values) =>
    !q ||
    values.some((v) =>
      String(v || '')
        .toLowerCase()
        .includes(q)
    )
  const items = (data?.items || []).filter((i) =>
    match(i.guest_name, i.booking_id, i.no_room, i.room_type, i.channel, i.staff_name)
  )
  const staffRows = staff.filter((s) => match(s.staff_name))
  const paged = usePaged(items)
  const topStaff = staff.slice(0, 8)

  return (
    <PageShell
      title="Operasional Front Office"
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
              ...Object.entries(BADGE).map(([id, [label]]) => [id, label])
            ]}
          />
        </>
      }
      actions={
        <>
          <ExportButton
            disabled={!items.length}
            onClick={() =>
              exportCsv(
                `laporan-front-office-${range.start}-${range.end}.csv`,
                [
                  'Booking ID',
                  'Outlet',
                  'Tamu',
                  'No Kamar',
                  'Tipe Kamar',
                  'Channel',
                  'Check-In',
                  'Check-Out',
                  'Waktu Check-In',
                  'Waktu Check-Out',
                  'Status',
                  'Petugas FO',
                  'Total'
                ],
                items.map((i) => [
                  i.booking_id,
                  nameOf(i.outlet_id),
                  i.guest_name,
                  i.no_room || '-',
                  i.room_type,
                  i.channel,
                  i.check_in,
                  i.check_out,
                  i.checkin_time,
                  i.checkout_time,
                  i.normalized_status,
                  i.staff_name,
                  i.sub_total || 0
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
          [
            'Total Check-In',
            angka(summary.total_checkin),
            `Dari ${angka(summary.total_reservations)} reservasi`,
            'success.main'
          ],
          [
            'Total Check-Out',
            angka(summary.total_checkout),
            `In-House: ${angka(summary.total_inhouse)}`,
            'primary.main'
          ],
          [
            'In-House / Cancel',
            `${angka(summary.total_inhouse)} / ${angka(summary.total_cancelled)}`,
            'Tamu menginap / batal',
            'warning.main'
          ],
          ['Pendapatan Kamar', rupiah(summary.total_revenue), 'Tidak termasuk batal']
        ]}
      />
      <Charts
        loading={loading}
        items={[
          {
            title: 'Distribusi Channel / OTA',
            size: 5,
            ...donut(
              theme,
              channels.map((c) => c.channel),
              channels.map((c) => c.count || 0),
              angka
            )
          },
          {
            title: 'Check-In & Check-Out per Petugas',
            size: 7,
            ...bars(
              theme,
              topStaff.map((s) => s.staff_name),
              [
                { name: 'Check-In', data: topStaff.map((s) => s.checkin_count || 0) },
                { name: 'Check-Out', data: topStaff.map((s) => s.checkout_count || 0) }
              ],
              { money: false, colors: ['#16a34a', '#2563eb'] }
            )
          }
        ]}
      />
      <Stack direction="row" justifyContent="space-between" gap={2} mb={2} flexWrap="wrap">
        <Tabs value={tab} onChange={(_e, v) => setTab(v)}>
          <Tab label={`Daftar Tamu (${items.length})`} />
          <Tab label={`Rekap Petugas (${staffRows.length})`} />
        </Tabs>
        <TextField
          size="small"
          placeholder="Cari tamu, kamar, booking ID, petugas"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 300 }}
        />
      </Stack>
      {tab === 0 ? (
        <DataTable
          columns={[
            {
              label: 'Tamu / Booking',
              render: (r) => `${r.guest_name || '-'} • #${r.booking_id}`
            },
            { label: 'Outlet', render: (r) => nameOf(r.outlet_id) },
            {
              label: 'Kamar',
              render: (r) =>
                [r.no_room && `Kamar ${r.no_room}`, r.room_type].filter(Boolean).join(' • ') || '-'
            },
            { label: 'Channel', render: (r) => r.channel || '-' },
            {
              label: 'Check-In',
              render: (r) => `${r.check_in || '-'}${hour(r.checkin_time)}`
            },
            {
              label: 'Check-Out',
              render: (r) => `${r.check_out || '-'}${hour(r.checkout_time)}`
            },
            {
              label: 'Status',
              render: (r) => {
                const [label, color] = BADGE[r.normalized_status] || BADGE.BOOKING
                return <Chip size="small" label={label} color={color} />
              }
            },
            { label: 'Petugas FO', render: (r) => r.staff_name || '-' },
            { label: 'Total', align: 'right', render: (r) => rupiah(r.sub_total) }
          ]}
          rows={paged.rows}
          loading={loading}
          rowKey={(r, i) => `${r.booking_id}-${i}`}
          empty="Tidak ada data reservasi / check-in"
          pagination={paged.pagination}
        />
      ) : (
        <DataTable
          columns={[
            { label: 'No', render: (_r, i) => i + 1 },
            { label: 'Petugas FO', render: (r) => r.staff_name },
            { label: 'Check-In', align: 'right', render: (r) => angka(r.checkin_count) },
            { label: 'Check-Out', align: 'right', render: (r) => angka(r.checkout_count) },
            { label: 'Total Proses', align: 'right', render: (r) => angka(r.total_count) },
            { label: 'Total Pendapatan', align: 'right', render: (r) => rupiah(r.revenue) }
          ]}
          rows={staffRows}
          loading={loading}
          rowKey={(r, i) => `${r.staff_name}-${i}`}
          empty="Tidak ada data petugas"
        />
      )}
    </PageShell>
  )
}

export default ReportFrontOfficePage
