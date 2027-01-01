import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Button, Grid, MenuItem, TextField } from '@mui/material'
import TrackerService from '@renderer/services/trackerService'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'

const TrackerItemCreatePage = () => {
  const navigate = useNavigate()
  const service = TrackerService()
  const notify = useNotify()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: '',
    sub_location_id: '',
    parent_id: '',
    qty: 0,
    unit: 'Ekor',
    tags: '',
    notes: ''
  })
  const locations = useReport(() => service.getSubLocations(), [], {
    initial: [],
    errorText: 'Gagal memuat sub-lokasi'
  })
  const parents = useReport(async () => (await service.getItems({ ps: 500 })).rows, [], {
    initial: [],
    errorText: 'Gagal memuat item'
  })

  const field = (key, label, size = 6, props = {}) => (
    <Grid size={{ xs: 12, md: size }}>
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
    if (!form.name.trim()) return notify.warning('Nama item wajib diisi')
    setSaving(true)
    const { sub_location_id: location, parent_id: parent, ...rest } = form
    try {
      await service.createItem({
        ...rest,
        qty: Number(form.qty) || 0,
        ...(location && { sub_location_id: location }),
        ...(parent && { parent_id: parent }),
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      })
      notify.success('Item berhasil dibuat')
      navigate('/tracker/items')
    } catch (error) {
      notify.error(error, 'Gagal membuat item')
      setSaving(false)
    }
  }

  return (
    <PageShell title="Buat Item Baru">
      <Box component="form" onSubmit={submit}>
        <Grid container spacing={2}>
          {field('code', 'Kode Item')}
          {field('name', 'Nama Item (Misal: Babi, Mesin A) *')}
          {field('category', 'Kategori')}
          {field('sub_location_id', 'Sub Lokasi / Kandang', 6, {
            select: true,
            children: [
              <MenuItem key="" value="">
                -- Tidak Ada --
              </MenuItem>,
              ...(locations.data || []).map((l) => (
                <MenuItem key={l.id} value={l.id}>
                  {l.name}
                </MenuItem>
              ))
            ]
          })}
          {field('parent_id', 'Induk Item (opsional)', 6, {
            select: true,
            children: [
              <MenuItem key="" value="">
                -- Bukan Turunan --
              </MenuItem>,
              ...(parents.data || []).map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </MenuItem>
              ))
            ]
          })}
          {field('qty', 'Stok Awal', 3, { type: 'number' })}
          {field('unit', 'Satuan (Ekor, Pcs, dll)', 3)}
          {field('tags', 'Tags / Atribut (pisahkan dengan koma)', 12)}
          {field('notes', 'Catatan Tambahan', 12, { multiline: true, rows: 3 })}
        </Grid>
        <Box display="flex" justifyContent="flex-end" gap={2} mt={2}>
          <Button color="inherit" onClick={() => navigate('/tracker/items')}>
            Batal
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Item'}
          </Button>
        </Box>
      </Box>
    </PageShell>
  )
}

export default TrackerItemCreatePage
