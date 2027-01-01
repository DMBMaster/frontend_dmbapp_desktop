/* eslint-disable react/prop-types */
import { useRef, useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import { IconEdit, IconPlus, IconQrcode, IconTrash } from '@tabler/icons-react'
import { useDebounce } from '@uidotdev/usehooks'
import { QRCodeCanvas } from 'qrcode.react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import PhotoThumb from '@renderer/components/shared/PhotoThumb'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { useConfigStore } from '@renderer/store/configProvider'
import { outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { DateRange, ReloadButton, Stats } from '@renderer/pages/reportPage/shared/components'
import { isoDate } from '@renderer/pages/reportPage/shared/utils'

const when = (value) =>
  value ? new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-'

const PatrolPage = () => {
  const service = EmployeeReportService()
  const notify = useNotify()
  const apiUrl = useConfigStore((s) => s.config?.API_URL || '')
  const outlets = useOutlets()
  const qrBox = useRef(null)
  const [tab, setTab] = useState(0)
  const [outlet, setOutlet] = useState(outletId() || 'all')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [range, setRange] = useState(() => ({ start: isoDate(), end: isoDate() }))
  const [form, setForm] = useState(null)
  const [qr, setQr] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const keyword = useDebounce(search.trim(), 500)
  const target = outlet === 'all' ? outlets.map((o) => o.id).join(',') : outlet

  const { data, loading, reload } = useReport(
    async () => {
      const shared = { outlet_id: target, ...(keyword ? { search: keyword } : {}) }
      const [checkpoints, logs] = await Promise.all([
        service.getCheckpoints(shared),
        service.getPatrolLogs({
          ...shared,
          start_at: range.start,
          end_at: range.end,
          ps: 100,
          ...(status ? { status } : {})
        })
      ])
      return { checkpoints: checkpoints?.data || [], logs: logs?.data || [] }
    },
    [target, keyword, range.start, range.end, status],
    { enabled: Boolean(target), errorText: 'Gagal memuat data patroli' }
  )

  const checkpoints = data?.checkpoints || []
  const logs = data?.logs || []
  const active = checkpoints.filter((c) => c.is_active !== false)
  const outletName = (id) => outlets.find((o) => o.id === id)?.name || '-'
  const photoUrl = (url) => (String(url).startsWith('http') ? url : `${apiUrl}${url}`)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const run = async (action, message, done) => {
    setBusy(true)
    try {
      await action()
      notify.success(message)
      done()
      reload()
    } catch (error) {
      notify.error(error, 'Proses gagal')
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    if (!form.outlet_id || !form.name.trim()) {
      return notify.warning('Outlet dan Nama Pos wajib diisi')
    }
    const { guid, ...body } = form
    return run(
      () => service.saveCheckpoint(guid, body),
      'Titik patroli tersimpan',
      () => setForm(null)
    )
  }

  const openForm = (cp) =>
    setForm({
      guid: cp?.guid,
      outlet_id: cp?.outlet_id || (outlet === 'all' ? outlets[0]?.id || '' : outlet),
      name: cp?.name || '',
      area: cp?.area || '',
      code: cp?.code || '',
      description: cp?.description || '',
      latitude: cp?.latitude || '',
      longitude: cp?.longitude || '',
      sort_order: cp?.sort_order ?? checkpoints.length + 1,
      is_active: cp ? cp.is_active !== false : true
    })

  const downloadQr = () => {
    const link = document.createElement('a')
    link.href = qrBox.current.querySelector('canvas').toDataURL('image/png')
    link.download = `QR-Patrol-${qr.code || qr.name}.png`
    link.click()
  }

  const input = (key, label, size = 6, props = {}) => (
    <Grid size={{ xs: 12, md: size }}>
      <TextField
        fullWidth
        label={label}
        value={form[key]}
        onChange={(e) =>
          set({ [key]: props.type === 'number' ? Number(e.target.value) : e.target.value })
        }
        {...props}
      />
    </Grid>
  )

  return (
    <PageShell
      title="Patroli"
      toolbar={
        <>
          <TextField
            select
            size="small"
            label="Outlet"
            value={outlet === 'all' || outlets.some((o) => o.id === outlet) ? outlet : 'all'}
            onChange={(e) => setOutlet(e.target.value)}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="all">Semua Outlet</MenuItem>
            {outlets.map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            placeholder="Cari pos, kode QR, petugas"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {tab === 1 && <DateRange value={range} onChange={setRange} />}
        </>
      }
      actions={
        <>
          <ReloadButton onClick={reload} loading={loading} />
          <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={() => openForm()}>
            Tambah Pos
          </Button>
        </>
      }
    >
      <Stats
        items={[
          ['Titik Pos Aktif', active.length],
          [
            'Dipatroli Hari Ini',
            `${active.filter((c) => c.today_last_log).length} / ${active.length}`
          ],
          ['Total Kunjungan', logs.length],
          ['Laporan Insiden', logs.filter((l) => l.status === 'incident').length]
        ]}
      />
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={`Mapping Checkpoint (${checkpoints.length})`} />
        <Tab label={`Riwayat & Insiden (${logs.length})`} />
      </Tabs>
      {tab === 0 ? (
        <DataTable
          columns={[
            { label: 'Urutan', render: (c) => c.sort_order ?? 0 },
            { label: 'Nama Pos', render: (c) => <b>{c.name}</b> },
            { label: 'Area / Lantai', render: (c) => c.area || '-' },
            { label: 'Kode QR', render: (c) => <Chip size="small" label={c.code} /> },
            { label: 'Outlet', render: (c) => outletName(c.outlet_id) },
            {
              label: 'Status Hari Ini',
              render: (c) => {
                const log = c.today_last_log
                if (!log) return <Chip size="small" variant="outlined" label="Belum Dipatroli" />
                const incident = log.status === 'incident'
                return (
                  <Chip
                    size="small"
                    color={incident ? 'error' : 'success'}
                    label={`${incident ? 'Insiden' : 'Aman'} • ${when(log.scanned_at)}`}
                  />
                )
              }
            },
            {
              label: 'Aksi',
              align: 'right',
              render: (c) => (
                <>
                  <IconButton color="primary" title="QR Code" onClick={() => setQr(c)}>
                    <IconQrcode size={18} />
                  </IconButton>
                  <IconButton title="Edit" onClick={() => openForm(c)}>
                    <IconEdit size={18} />
                  </IconButton>
                  <IconButton color="error" title="Hapus" onClick={() => setRemoving(c)}>
                    <IconTrash size={18} />
                  </IconButton>
                </>
              )
            }
          ]}
          rows={checkpoints}
          loading={loading}
          empty='Belum ada titik patroli. Klik "Tambah Pos".'
        />
      ) : (
        <>
          <Stack direction="row" gap={1} mb={2}>
            {[
              ['', 'Semua'],
              ['normal', 'Normal / Aman'],
              ['incident', 'Insiden']
            ].map(([id, label]) => (
              <Chip
                key={label}
                label={label}
                color={status === id ? 'primary' : 'default'}
                onClick={() => setStatus(id)}
              />
            ))}
          </Stack>
          <DataTable
            columns={[
              { label: 'Waktu Scan', render: (l) => when(l.scanned_at) },
              {
                label: 'Pos / Area',
                render: (l) => (
                  <>
                    <b>{l.checkpoint_name || '-'}</b>
                    <Typography variant="caption" display="block">
                      {l.checkpoint_area || l.checkpoint_code}
                    </Typography>
                  </>
                )
              },
              { label: 'Petugas', render: (l) => l.employee_name || '-' },
              {
                label: 'Status',
                render: (l) => (
                  <Chip
                    size="small"
                    color={l.status === 'incident' ? 'error' : 'success'}
                    label={l.status === 'incident' ? 'Insiden' : 'Normal'}
                  />
                )
              },
              { label: 'Catatan', render: (l) => l.note || '-' },
              {
                label: 'Foto Kondisi',
                render: (l) =>
                  Array.isArray(l.photos) && l.photos.length ? (
                    <Stack direction="row" gap={0.5}>
                      {l.photos.map((url) => (
                        <PhotoThumb key={url} src={photoUrl(url)} alt="Kondisi" />
                      ))}
                    </Stack>
                  ) : (
                    '-'
                  )
              },
              {
                label: 'Lokasi',
                render: (l) =>
                  l.latitude && l.longitude ? (
                    <Button
                      size="small"
                      onClick={() =>
                        window.open(
                          `https://maps.google.com/?q=${l.latitude},${l.longitude}`,
                          '_blank'
                        )
                      }
                    >
                      Maps
                    </Button>
                  ) : (
                    '-'
                  )
              }
            ]}
            rows={logs}
            loading={loading}
            empty="Tidak ada riwayat patroli pada periode ini"
          />
        </>
      )}

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{form?.guid ? 'Edit' : 'Tambah'} Titik Patroli</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Grid container spacing={2}>
              {input('outlet_id', 'Outlet', 12, {
                select: true,
                children: outlets.map((o) => (
                  <MenuItem key={o.id} value={o.id}>
                    {o.name}
                  </MenuItem>
                ))
              })}
              {input('name', 'Nama Pos / Checkpoint', 7, { required: true })}
              {input('sort_order', 'Urutan Rute', 5, { type: 'number' })}
              {input('area', 'Area / Lantai')}
              {input('code', 'Kode QR (kosong = otomatis)')}
              {input('latitude', 'Latitude (opsional)')}
              {input('longitude', 'Longitude (opsional)')}
              {input('description', 'Catatan / Instruksi', 12, { multiline: true, rows: 2 })}
              <Grid size={12}>
                <FormControlLabel
                  label="Pos Aktif"
                  control={
                    <Switch
                      checked={form.is_active}
                      onChange={(e) => set({ is_active: e.target.checked })}
                    />
                  }
                />
              </Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={save} disabled={busy}>
            {busy ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(qr)} onClose={() => setQr(null)} maxWidth="xs" fullWidth>
        <DialogTitle>QR Code Titik Patroli</DialogTitle>
        {qr && (
          <DialogContent sx={{ textAlign: 'center' }}>
            <Box ref={qrBox}>
              <QRCodeCanvas value={qr.code || ''} size={220} includeMargin />
            </Box>
            <Typography variant="h6">{qr.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {qr.area} • Kode: {qr.code}
            </Typography>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setQr(null)}>Tutup</Button>
          <Button variant="contained" onClick={downloadQr}>
            Download QR
          </Button>
        </DialogActions>
      </Dialog>

      {removing && (
        <ConfirmDialog
          title="Hapus Titik Patroli"
          text={`Hapus titik patroli "${removing.name}"?`}
          confirmLabel="Hapus"
          color="error"
          loading={busy}
          onConfirm={() =>
            run(
              () => service.deleteCheckpoint(removing.guid),
              'Titik patroli dihapus',
              () => setRemoving(null)
            )
          }
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}

export default PatrolPage
