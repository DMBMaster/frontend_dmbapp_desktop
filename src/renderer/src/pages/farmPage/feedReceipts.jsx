import { useState } from 'react'
import { Autocomplete, Box, Button, CircularProgress, Grid, Stack, TextField } from '@mui/material'
import PoultryService from '@renderer/services/poultryService'
import MediaService from '@renderer/services/mediaService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import PhotoThumb from '@renderer/components/shared/PhotoThumb'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, tanggal, today } from '@renderer/utils/format'
import { FlockSelect, NoFlock } from './shared'
import { flockId, productId, productName } from './utils'

const empty = () => ({
  receipt_date: today(),
  product_id: '',
  sacks_count: '',
  weight_per_sack_kg: '50',
  driver_name: '',
  license_plate: '',
  notes: ''
})

const FarmFeedReceiptsPage = () => {
  const service = PoultryService()
  const media = MediaService()
  const notify = useNotify()
  const [selected, setSelected] = useState('')
  const [form, setForm] = useState(empty)
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const flocks = useReport(() => service.getActiveFlocks(), [], {
    initial: [],
    errorText: 'Gagal memuat periode aktif'
  })
  const products = useReport(() => service.getProducts(), [], {
    initial: [],
    errorText: 'Gagal memuat produk pakan'
  })
  const list = flocks.data || []
  const current = selected || flockId(list[0]) || ''
  const records = useReport(() => service.getFeedReceipts(current), [current], {
    enabled: Boolean(current),
    initial: [],
    errorText: 'Gagal memuat riwayat penerimaan'
  })
  const productList = products.data || []
  const name = (id) => {
    const product = productList.find((p) => String(productId(p)) === String(id))
    return product ? productName(product) : `Produk ${id}`
  }

  const field = (key, label, size = 12, props = {}) => (
    <Grid size={{ xs: 12, sm: size }}>
      <TextField
        fullWidth
        size="small"
        label={label}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...props}
      />
    </Grid>
  )

  const submit = async (e) => {
    e.preventDefault()
    if (!form.product_id || !(Number(form.sacks_count) > 0)) {
      return notify.warning('Jenis pakan dan jumlah sak wajib diisi')
    }
    setSaving(true)
    let photo_url = null
    if (file) {
      try {
        const res = await media.uploadReceipt(file)
        photo_url = res.url || null
      } catch {
        notify.warning('Gagal mengunggah foto DO. Lanjut tanpa foto.')
      }
    }
    try {
      await service.createFeedReceipt(current, {
        ...form,
        sacks_count: Number(form.sacks_count),
        weight_per_sack_kg: Number(form.weight_per_sack_kg) || 0,
        photo_url
      })
      notify.success('Penerimaan pakan berhasil disimpan')
      setForm(empty())
      setFile(null)
      records.reload()
    } catch (error) {
      notify.error(error, 'Terjadi kesalahan saat menyimpan data')
    }
    setSaving(false)
  }

  return (
    <PageShell
      title="Penerimaan Pakan"
      toolbar={
        list.length > 1 && (
          <FlockSelect
            flocks={list}
            value={current}
            onChange={setSelected}
            label="Pilih Batch / Flock"
          />
        )
      }
    >
      {flocks.loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !list.length ? (
        <NoFlock text="Lakukan Chick In terlebih dahulu sebelum menginput penerimaan pakan." />
      ) : (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack component="form" onSubmit={submit} gap={2}>
              <Grid container spacing={2}>
                {field('receipt_date', 'Tanggal Terima', 12, {
                  type: 'date',
                  slotProps: { inputLabel: { shrink: true } }
                })}
                <Grid size={12}>
                  <Autocomplete
                    size="small"
                    options={productList}
                    getOptionLabel={productName}
                    getOptionKey={productId}
                    value={productList.find((p) => productId(p) === form.product_id) || null}
                    onChange={(_e, v) => setForm({ ...form, product_id: v ? productId(v) : '' })}
                    renderInput={(params) => (
                      <TextField {...params} label="Jenis Pakan (Master Produk)" />
                    )}
                  />
                </Grid>
                {field('sacks_count', 'Jumlah Sak', 6, { type: 'number' })}
                {field('weight_per_sack_kg', 'Berat / Sak (kg)', 6, { type: 'number' })}
                {field('license_plate', 'Plat Nomor Kendaraan', 6)}
                {field('driver_name', 'Nama Supir', 6)}
                {field('notes', 'Catatan (opsional)', 12, { multiline: true, rows: 2 })}
              </Grid>
              <Button component="label" variant="outlined">
                {file ? file.name : 'Foto Surat Jalan (DO)'}
                <input
                  hidden
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files[0] || null)}
                />
              </Button>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan Penerimaan Pakan'}
              </Button>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <DataTable
              loading={records.loading}
              rows={records.data || []}
              empty="Belum ada penerimaan pakan untuk batch ini"
              columns={[
                { label: 'Tanggal', render: (r) => tanggal(r.receipt_date) },
                { label: 'Jenis Pakan', render: (r) => r.product_name || name(r.product_id) },
                { label: 'Qty (Sak)', key: 'sacks_count', align: 'right' },
                {
                  label: 'Total (Kg)',
                  align: 'right',
                  render: (r) => angka(r.sacks_count * r.weight_per_sack_kg)
                },
                {
                  label: 'Ekspedisi',
                  render: (r) => [r.driver_name, r.license_plate].filter(Boolean).join(' · ') || '-'
                },
                { label: 'DO', render: (r) => <PhotoThumb src={r.photo_url} /> }
              ]}
            />
          </Grid>
        </Grid>
      )}
    </PageShell>
  )
}

export default FarmFeedReceiptsPage
