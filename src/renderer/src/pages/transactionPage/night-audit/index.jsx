import { useCallback, useEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Grid,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import { IconCheck, IconHistory, IconRefresh } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import OperationService from '@renderer/services/operationService'
import { rupiah } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const day = (value) => value.format('YYYY-MM-DD')
// Sebelum jam 06:00 masih dihitung hari bisnis kemarin
const businessDay = () => day(dayjs().hour() < 6 ? dayjs().subtract(1, 'day') : dayjs())

const parseDetail = (raw) => {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
    return { name: obj?.product_name || obj?.name || '-', room: obj?.no_room }
  } catch {
    return { name: '-' }
  }
}

const withRoom = (name, room) => (room && room !== '-' ? `${name} (Kamar ${room})` : name)

const historyColumns = [
  {
    label: 'No. Transaksi',
    render: (h) => h.transaction?.transaction_no || `#${h.transaction_id}`
  },
  { label: 'Tamu', render: (h) => h.transaction?.reservation_name || '-' },
  {
    label: 'Kamar / Produk',
    render: (h) => {
      const detail = parseDetail(h.product_detail)
      return withRoom(detail.name, detail.room)
    }
  },
  { label: 'Tanggal Audit', render: (h) => h.checkin_time || h.created_at || '-' },
  { label: 'Total', align: 'right', render: (h) => <b>{rupiah(h.total)}</b> }
]

export const NightAuditPage = () => {
  const service = OperationService()
  const notify = useNotify()
  const [date, setDate] = useState(businessDay)
  const [tab, setTab] = useState(0)
  const [preview, setPreview] = useState({ summary: {}, items: [] })
  const [history, setHistory] = useState([])
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const request = useRef(0)

  const previous = day(dayjs(date).subtract(1, 'day'))
  const items = preview.items || []
  const summary = preview.summary || {}

  const load = useCallback(async () => {
    const id = ++request.current
    setLoading(true)
    // Data tanggal sebelumnya dibuang supaya tidak ikut diproses
    setPreview({ summary: {}, items: [] })
    setHistory([])
    setSelected([])
    try {
      const [data, list] = await Promise.all([
        service.getAuditPreview(date),
        service.getAuditHistory(date)
      ])
      if (id !== request.current) return
      setPreview(data || { summary: {}, items: [] })
      setHistory(Array.isArray(list) ? list : [])
    } catch (error) {
      if (id === request.current) notify.error(error, 'Gagal memuat data Night Audit')
    } finally {
      if (id === request.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  useEffect(() => {
    load()
  }, [load])

  const process = async () => {
    setSaving(true)
    try {
      if (confirm === 'move') {
        await service.moveAuditDate(previous, selected)
        notify.success(`${selected.length} transaksi dipindahkan ke laporan ${previous}`)
      } else {
        await service.runAudit(date, selected)
        notify.success(`Night Audit tanggal ${date} berhasil diproses`)
      }
      setConfirm(null)
      await load()
    } catch (error) {
      notify.error(error, 'Gagal memproses permintaan')
    } finally {
      setSaving(false)
    }
  }

  const ids = items.map((i) => i.transaction_id)
  const toggle = (id) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const columns = [
    {
      key: 'check',
      label: (
        <Checkbox
          size="small"
          checked={ids.length > 0 && selected.length === ids.length}
          indeterminate={selected.length > 0 && selected.length < ids.length}
          onChange={() => setSelected(selected.length === ids.length ? [] : ids)}
        />
      ),
      render: (i) => (
        <Checkbox
          size="small"
          checked={selected.includes(i.transaction_id)}
          onChange={() => toggle(i.transaction_id)}
        />
      )
    },
    {
      label: 'No. Transaksi',
      render: (i) => (
        <>
          <Typography variant="body2" fontWeight={600}>
            {i.transaction_no}
          </Typography>
          {i.is_late_night && (
            <Chip size="small" color="warning" variant="outlined" label="Dini Hari" />
          )}
        </>
      )
    },
    { label: 'Tamu', key: 'customer_name' },
    { label: 'Kamar / Produk', render: (i) => withRoom(i.product_name, i.no_room) },
    { label: 'Waktu', render: (i) => i.created_at || '-' },
    { label: 'Pembayaran', key: 'paid_by' },
    { label: 'Total', align: 'right', render: (i) => <b>{rupiah(i.grand_total)}</b> },
    {
      label: 'Status Audit',
      render: (i) => (
        <Chip
          size="small"
          label={i.is_audited ? 'Sudah Audit' : 'Belum Audit'}
          color={i.is_audited ? 'success' : 'default'}
        />
      )
    }
  ]

  const cards = [
    [`Total Omzet Audit (${date})`, rupiah(summary.total_amount)],
    ['Total Transaksi', summary.total_transactions || 0],
    ['Sudah / Belum Audit', `${summary.audited_count || 0} / ${summary.unaudited_count || 0}`],
    ['Check-in Dini Hari (00:00–06:00)', summary.late_night_count || 0]
  ]

  return (
    <PageShell
      title="Night Audit"
      toolbar={
        <>
          <TextField
            type="date"
            size="small"
            label="Tanggal Bisnis (Audit)"
            InputLabelProps={{ shrink: true }}
            value={date}
            disabled={saving}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
          <Button variant="outlined" onClick={() => setDate(day(dayjs().subtract(1, 'day')))}>
            Semalam
          </Button>
          <Button variant="outlined" onClick={() => setDate(day(dayjs()))}>
            Hari Ini
          </Button>
          <Button startIcon={<IconRefresh size={16} />} onClick={load} disabled={loading}>
            Refresh
          </Button>
        </>
      }
      actions={
        <>
          {selected.length > 0 && (
            <Button
              variant="outlined"
              color="warning"
              startIcon={<IconHistory size={18} />}
              disabled={saving}
              onClick={() => setConfirm('move')}
            >
              Pindah {selected.length} ke {previous}
            </Button>
          )}
          <Button
            variant="contained"
            startIcon={<IconCheck size={18} />}
            disabled={saving || loading || items.length === 0}
            onClick={() => setConfirm('audit')}
          >
            {selected.length ? `Proses Audit (${selected.length})` : 'Proses Night Audit'}
          </Button>
        </>
      }
    >
      <Grid container spacing={2} mb={2}>
        {cards.map(([label, value]) => (
          <Grid key={label} size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  {label}
                </Typography>
                <Typography variant="h5" fontWeight={700} mt={1}>
                  {value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {summary.late_night_count > 0 && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() =>
                setSelected(items.filter((i) => i.is_late_night).map((i) => i.transaction_id))
              }
            >
              Pilih Semua Dini Hari
            </Button>
          }
        >
          Terdeteksi {summary.late_night_count} transaksi dini hari (00:00–06:00). Centang transaksi
          tersebut lalu klik Pindah ke {previous} jika seharusnya masuk laporan semalam.
        </Alert>
      )}

      <Box borderBottom={1} borderColor="divider" mb={1}>
        <Tabs value={tab} onChange={(_e, v) => setTab(v)}>
          <Tab label={`Siap Audit (${items.length})`} />
          <Tab label={`Riwayat Audit (${history.length})`} />
        </Tabs>
      </Box>
      {tab === 0 ? (
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          rowKey={(i) => i.transaction_id}
          empty={`Belum ada transaksi pada tanggal ${date}`}
        />
      ) : (
        <DataTable
          columns={historyColumns}
          rows={history}
          loading={loading}
          empty={`Belum ada riwayat Night Audit pada tanggal ${date}`}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm === 'move' ? 'Pindahkan ke Laporan Semalam?' : 'Proses Night Audit'}
          text={
            confirm === 'move'
              ? `${selected.length} transaksi terpilih akan dipindahkan dan diaudit ke laporan tanggal ${previous}.`
              : selected.length
                ? `Jalankan Night Audit untuk ${selected.length} transaksi terpilih pada tanggal bisnis ${date}?`
                : `Jalankan Night Audit untuk semua transaksi yang belum diaudit pada tanggal bisnis ${date}?`
          }
          confirmLabel="Ya, Lanjutkan"
          loading={saving}
          onConfirm={process}
          onClose={() => !saving && setConfirm(null)}
        />
      )}
    </PageShell>
  )
}
