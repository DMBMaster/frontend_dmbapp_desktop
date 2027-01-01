import { useState } from 'react'
import { Box, Button, CircularProgress, Grid, Stack, TextField, Typography } from '@mui/material'
import { IconDownload, IconUpload } from '@tabler/icons-react'
import PoultryService from '@renderer/services/poultryService'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { downloadBlob, useNotify } from '@renderer/utils/useNotify'
import { today } from '@renderer/utils/format'
import { FeedRows, FlockSelect, NoFlock } from './shared'
import { EMPTY_FEED, ageInDays, flockId, toFeeds } from './utils'

const EMPTY = {
  mortality: '',
  culled: '',
  avg_body_weight_gram: '',
  temperature_min: '',
  temperature_max: '',
  water_consumed_liters: '',
  notes: ''
}

const FarmDailyRecordsPage = () => {
  const service = PoultryService()
  const notify = useNotify()
  const [selected, setSelected] = useState('')
  const [date, setDate] = useState(today())
  const [age, setAge] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [feeds, setFeeds] = useState([EMPTY_FEED])
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const flocks = useReport(() => service.getActiveFlocks(), [], {
    initial: [],
    errorText: 'Gagal memuat periode aktif'
  })
  const products = useReport(() => service.getProducts(), [], {
    initial: [],
    errorText: 'Gagal memuat produk pakan'
  })
  const list = flocks.data || []
  const current = selected || (list.length === 1 ? flockId(list[0]) : '')
  const flock = list.find((f) => flockId(f) === current)
  // Umur dihitung dari tanggal mulai batch, tetap bisa diubah manual
  const ageValue = age ?? ageInDays(flock?.start_date, date)

  const field = (key, label, props = {}) => (
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        fullWidth
        size="small"
        type="number"
        label={label}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...props}
      />
    </Grid>
  )

  const submit = async (e) => {
    e.preventDefault()
    if (!current) return notify.warning('Pilih batch terlebih dahulu')
    if (ageValue === '' || form.mortality === '' || form.avg_body_weight_gram === '') {
      return notify.warning('Umur, kematian, dan rata-rata berat badan wajib diisi')
    }
    const used = toFeeds(feeds)
    if (!used.length) return notify.warning('Minimal satu jenis pakan harus diisi')
    const optional = (value) => (value === '' ? null : Number(value))
    setSaving(true)
    try {
      await service.createDailyRecord(current, {
        record_date: date,
        age_days: Number(ageValue),
        mortality: Number(form.mortality) || 0,
        culled: Number(form.culled) || 0,
        feed_received_sacks: 0,
        avg_body_weight_gram: Number(form.avg_body_weight_gram) || 0,
        temperature_min: optional(form.temperature_min),
        temperature_max: optional(form.temperature_max),
        water_consumed_liters: optional(form.water_consumed_liters),
        notes: form.notes,
        feeds_used: used
      })
      notify.success('Data pemeliharaan harian berhasil disimpan')
      setForm(EMPTY)
      setFeeds([EMPTY_FEED])
    } catch (error) {
      notify.error(error, 'Gagal menyimpan data')
    }
    setSaving(false)
  }

  const template = async () => {
    try {
      downloadBlob(await service.getTemplate(), 'template_rekap_harian.xlsx')
    } catch (error) {
      notify.error(error, 'Gagal mengunduh template')
    }
  }

  const importFile = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!current) return notify.warning('Pilih batch terlebih dahulu')
    setImporting(true)
    try {
      const res = await service.importRecords(current, file)
      notify.success(res.data?.message || 'Import berhasil')
    } catch (error) {
      notify.error(error, 'Terjadi kesalahan saat import')
    }
    setImporting(false)
  }

  return (
    <PageShell
      title="Pemeliharaan Harian"
      actions={
        list.length > 0 && (
          <>
            <Button startIcon={<IconDownload size={18} />} onClick={template}>
              Template Excel
            </Button>
            <Button component="label" startIcon={<IconUpload size={18} />} disabled={importing}>
              {importing ? 'Mengunggah...' : 'Import Excel'}
              <input hidden type="file" accept=".xlsx,.xls" onChange={importFile} />
            </Button>
          </>
        )
      }
    >
      {flocks.loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !list.length ? (
        <NoFlock text="Lakukan Chick In terlebih dahulu sebelum mencatat data harian." />
      ) : (
        <Stack component="form" onSubmit={submit} gap={2} maxWidth={860}>
          <FlockSelect
            flocks={list}
            value={current}
            label="Pilih Batch Aktif"
            onChange={(v) => {
              setSelected(v)
              setAge(null)
            }}
          />
          <Grid container spacing={2}>
            {field('', 'Tanggal Pencatatan', {
              type: 'date',
              value: date,
              onChange: (e) => {
                setDate(e.target.value)
                setAge(null)
              },
              slotProps: { inputLabel: { shrink: true } }
            })}
            {field('', 'Umur (Hari)', {
              value: ageValue,
              onChange: (e) => setAge(e.target.value),
              helperText: 'Dihitung otomatis dari tanggal mulai batch'
            })}
            {field('mortality', 'Kematian (Ekor) *')}
            {field('culled', 'Afkir / Culled (Ekor)')}
          </Grid>
          <Typography variant="h6">Pakan Terpakai</Typography>
          <Typography variant="caption" color="text.secondary">
            Stok produk pakan otomatis terpotong.
          </Typography>
          <FeedRows rows={feeds} onChange={setFeeds} products={products.data || []} />
          <Typography variant="h6">Bobot Badan & Lingkungan</Typography>
          <Grid container spacing={2}>
            {field('avg_body_weight_gram', 'Rata-rata BB (Gram) *')}
            {field('water_consumed_liters', 'Air Diminum (Liter)')}
            {field('temperature_min', 'Suhu Min (°C)')}
            {field('temperature_max', 'Suhu Max (°C)')}
            <Grid size={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Catatan (opsional)"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </Grid>
          </Grid>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Data'}
          </Button>
        </Stack>
      )}
    </PageShell>
  )
}

export default FarmDailyRecordsPage
