import { useState } from 'react'
import { Button, Chip, Grid, Paper, Stack, TextField, Typography } from '@mui/material'
import AssetService from '@renderer/services/assetService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { angka } from '@renderer/utils/format'
import { MaintenanceDialog, OutletSelect, ServiceChip } from './shared'

const FILTERS = [
  ['all_required', 'Semua Aset Rutin'],
  ['overdue', 'Terlewat / Overdue'],
  ['upcoming', 'Jatuh Tempo 7 Hari'],
  ['month', 'Bulan Ini'],
  ['safe', 'Aman']
]
const CARDS = [
  ['overdue', 'Perlu Servis Segera', 'Jadwal terlewat', 'error.main'],
  ['upcoming', 'Jatuh Tempo (7 Hari)', 'Mendekati tenggat', 'warning.main'],
  ['safe', 'Jadwal Aman', 'Perawatan terjadwal', 'success.main'],
  ['all_required', 'Total Aset Rutin', 'Terdaftar pemeliharaan', 'primary.main']
]

const AssetMaintenancePage = () => {
  const service = AssetService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState('all')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all_required')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [dialog, setDialog] = useState(null)
  const scope = outlet !== 'all' ? { outlet_id: outlet } : {}

  const list = useReport(
    () =>
      service.getAssets({
        ...scope,
        ...(search && { search }),
        p: page,
        ps: pageSize,
        maintenance_filter: filter
      }),
    [outlet, search, filter, page, pageSize],
    { initial: { rows: [], meta: {} }, errorText: 'Gagal memuat data servis' }
  )
  const all = useReport(
    async () =>
      (await service.getAssets({ ...scope, ps: 500, maintenance_filter: 'all_required' })).rows,
    [outlet],
    { initial: [], errorText: 'Gagal memuat ringkasan servis' }
  )

  const rows = list.data?.rows || []
  const meta = list.data?.meta || {}
  const count = (status) =>
    status === 'all_required'
      ? (all.data || []).length
      : (all.data || []).filter((a) => a.maintenance_status === status).length
  const choose = (value) => {
    setFilter(value)
    setPage(1)
  }
  const reload = () => {
    list.reload()
    all.reload()
  }

  return (
    <PageShell
      title="Pemeliharaan Aset"
      toolbar={
        <>
          <OutletSelect
            value={outlet}
            outlets={outlets}
            onChange={(v) => {
              setOutlet(v)
              setPage(1)
            }}
          />
          <TextField
            size="small"
            placeholder="Cari nama aset, kode, merek, lokasi..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            sx={{ minWidth: 300 }}
          />
        </>
      }
      actions={<Button onClick={reload}>Segarkan</Button>}
    >
      <Grid container spacing={2} mb={2}>
        {CARDS.map(([value, title, hint, color]) => (
          <Grid key={value} size={{ xs: 6, md: 3 }}>
            <Paper
              variant="outlined"
              onClick={() => choose(value)}
              sx={{ p: 2, cursor: 'pointer', borderColor: filter === value ? color : 'divider' }}
            >
              <Typography variant="caption" fontWeight={700} color={color}>
                {title.toUpperCase()}
              </Typography>
              <Typography variant="h3" color={color}>
                {angka(count(value))}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {hint}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
      <Stack direction="row" gap={1} mb={2} flexWrap="wrap">
        {FILTERS.map(([value, label]) => (
          <Chip
            key={value}
            label={label}
            color={filter === value ? 'primary' : 'default'}
            onClick={() => choose(value)}
          />
        ))}
      </Stack>
      <DataTable
        loading={list.loading}
        rows={rows}
        empty="Tidak ada aset untuk filter ini."
        pagination={{
          page,
          pageSize,
          total: meta.totalCount ?? meta.total ?? rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
        columns={[
          {
            label: 'Aset',
            render: (r) => `${r.name_product} · ${r.code_product} · ${r.merk || '-'}`
          },
          {
            label: 'Outlet & Lokasi',
            render: (r) => `${r.outlet?.name || '-'} · ${r.location || '-'}`
          },
          {
            label: 'Interval',
            render: (r) =>
              r.maintenance_interval_months ? `Setiap ${r.maintenance_interval_months} bulan` : '-'
          },
          { label: 'Terakhir Servis', render: (r) => r.last_maintenance_date || '-' },
          { label: 'Servis Berikutnya', render: (r) => <ServiceChip asset={r} /> },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Stack direction="row" gap={1} justifyContent="center">
                <Button
                  size="small"
                  variant="contained"
                  onClick={() => setDialog({ asset: r, tab: 0 })}
                >
                  Catat Servis
                </Button>
                <Button size="small" onClick={() => setDialog({ asset: r, tab: 1 })}>
                  Riwayat
                </Button>
              </Stack>
            )
          }
        ]}
      />
      {dialog && (
        <MaintenanceDialog
          asset={dialog.asset}
          initialTab={dialog.tab}
          onClose={() => setDialog(null)}
          onSaved={reload}
        />
      )}
    </PageShell>
  )
}

export default AssetMaintenancePage
