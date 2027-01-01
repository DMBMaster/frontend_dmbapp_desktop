/* eslint-disable react/prop-types */
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconEdit, IconTrash } from '@tabler/icons-react'
import PoultryService from '@renderer/services/poultryService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, tanggal } from '@renderer/utils/format'
import { FeedRows, FlockSelect } from './shared'
import { flockId, isActive, toFeeds } from './utils'

const NUMBERS = [
  ['age_days', 'Umur (Hari)'],
  ['mortality', 'Mati (Ekor)'],
  ['culled', 'Culling (Ekor)'],
  ['avg_body_weight_gram', 'Rata-rata BB (Gram)'],
  ['water_consumed_liters', 'Konsumsi Air (Liter)'],
  ['temperature_min', 'Suhu Min (°C)'],
  ['temperature_max', 'Suhu Max (°C)']
]
const OPTIONAL = ['water_consumed_liters', 'temperature_min', 'temperature_max']

const EditDialog = ({ record, onClose, onSaved }) => {
  const service = PoultryService()
  const notify = useNotify()
  const [form, setForm] = useState(() => ({
    record_date: String(record.record_date || '').slice(0, 10),
    ...Object.fromEntries(NUMBERS.map(([key]) => [key, record[key] ?? ''])),
    notes: record.notes || ''
  }))
  const [feeds, setFeeds] = useState(() =>
    (record.feeds_used || []).map((f) => ({
      product_id: f.product_id || '',
      sacks_count: f.sacks_count ?? 0,
      weight_kg: f.weight_kg || 50
    }))
  )
  const [saving, setSaving] = useState(false)
  const products = useReport(() => service.getProducts(), [], {
    initial: [],
    errorText: 'Gagal memuat produk pakan'
  })

  const submit = async () => {
    setSaving(true)
    const values = Object.fromEntries(
      NUMBERS.map(([key]) => [
        key,
        form[key] === '' ? (OPTIONAL.includes(key) ? '' : 0) : Number(form[key])
      ])
    )
    try {
      await service.updateDailyRecord(record.id, { ...form, ...values, feeds_used: toFeeds(feeds) })
      notify.success('Catatan harian diperbarui')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal memperbarui catatan')
      setSaving(false)
    }
  }

  const field = (key, label, props = {}) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      {...props}
    />
  )

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Edit Catatan {tanggal(record.record_date)}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2} mb={2}>
          <Grid size={{ xs: 12, sm: 3 }}>
            {field('record_date', 'Tanggal Record', {
              type: 'date',
              slotProps: { inputLabel: { shrink: true } }
            })}
          </Grid>
          {NUMBERS.map(([key, label]) => (
            <Grid key={key} size={{ xs: 6, sm: 3 }}>
              {field(key, label, { type: 'number' })}
            </Grid>
          ))}
          <Grid size={12}>{field('notes', 'Catatan', { multiline: true, rows: 2 })}</Grid>
        </Grid>
        <Typography variant="h6" mb={1}>
          Pakan Terpakai
        </Typography>
        <FeedRows rows={feeds} onChange={setFeeds} products={products.data || []} minimum={0} />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const FarmRecordsHistoryPage = () => {
  const navigate = useNavigate()
  const service = PoultryService()
  const notify = useNotify()
  const [params] = useSearchParams()
  const [selected, setSelected] = useState(() => Number(params.get('flock_id')) || '')
  const [dialog, setDialog] = useState(null)
  const flocks = useReport(() => service.getFlocks(), [], {
    initial: [],
    errorText: 'Gagal memuat periode'
  })
  const list = flocks.data || []
  const current = selected || flockId(list.find(isActive) || list[0]) || ''
  const records = useReport(() => service.getDailyRecords(current), [current], {
    enabled: Boolean(current),
    initial: [],
    errorText: 'Gagal memuat catatan harian'
  })
  const flock = list.find((f) => flockId(f) === current)

  const remove = async () => {
    const { record } = dialog
    setDialog(null)
    try {
      await service.removeDailyRecord(record.id)
      notify.success('Catatan dihapus')
      records.reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus catatan')
    }
  }

  const number = (key, label, fallback = 0) => ({
    label,
    align: 'right',
    render: (r) => r[key] ?? fallback
  })

  return (
    <PageShell
      title="Riwayat Pemeliharaan Harian"
      toolbar={
        list.length > 0 && <FlockSelect flocks={list} value={current} onChange={setSelected} />
      }
      actions={
        <>
          <Button onClick={records.reload}>Segarkan</Button>
          <Button variant="contained" onClick={() => navigate('/farm/daily-records')}>
            Tambah Catatan
          </Button>
        </>
      }
    >
      {flock && (
        <Typography variant="body2" color="text.secondary" mb={1}>
          Mulai: {tanggal(flock.start_date)} · Populasi awal: {angka(flock.initial_population)}
        </Typography>
      )}
      <DataTable
        loading={flocks.loading || records.loading}
        rows={records.data || []}
        empty="Belum ada catatan harian"
        columns={[
          { label: 'Tanggal', render: (r) => tanggal(r.record_date) },
          { label: 'Umur', key: 'age_days', align: 'center' },
          number('mortality', 'Mati'),
          number('culled', 'Culling'),
          number('feed_received_sacks', 'Pakan Terima (Sak)'),
          number('feed_used_sacks', 'Pakan Pakai (Sak)'),
          number('feed_weight_per_sack_kg', 'Berat/Sak (kg)', 50),
          {
            label: 'Rata-rata BB (g)',
            align: 'right',
            render: (r) => angka(r.avg_body_weight_gram)
          },
          number('temperature_min', 'Suhu Min', '-'),
          number('temperature_max', 'Suhu Max', '-'),
          number('water_consumed_liters', 'Air (L)', '-'),
          { label: 'Catatan', render: (r) => r.notes || '-' },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Stack direction="row" justifyContent="center">
                <IconButton size="small" onClick={() => setDialog({ type: 'edit', record: r })}>
                  <IconEdit size={18} />
                </IconButton>
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => setDialog({ type: 'delete', record: r })}
                >
                  <IconTrash size={18} />
                </IconButton>
              </Stack>
            )
          }
        ]}
      />
      {dialog?.type === 'edit' && (
        <EditDialog
          record={dialog.record}
          onClose={() => setDialog(null)}
          onSaved={records.reload}
        />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Hapus Catatan"
          text={`Hapus catatan tanggal ${tanggal(dialog.record.record_date)}? Stok pakan yang terpakai akan dikembalikan.`}
          confirmLabel="Hapus"
          color="error"
          onConfirm={remove}
          onClose={() => setDialog(null)}
        />
      )}
    </PageShell>
  )
}

export default FarmRecordsHistoryPage
