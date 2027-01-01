import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box, Button, CircularProgress, Grid, MenuItem, TextField } from '@mui/material'
import { IconMapPin } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import OperationService from '@renderer/services/operationService'
import { outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const EMPTY = {
  full_name: '',
  phone: '',
  type_identity: '',
  no_identity: '',
  email: '',
  city: '',
  address: '',
  type_of_work: '',
  gender: '',
  lat: '',
  long: '',
  radius: 2
}

const CustomerForm = () => {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const notify = useNotify()
  const service = OperationService()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!editing) return
    const load = async () => {
      try {
        const data = await service.getCustomer(id)
        setForm((prev) => {
          const next = { ...prev }
          Object.keys(EMPTY).forEach((key) => {
            next[key] = data?.[key] ?? EMPTY[key]
          })
          return next
        })
        setLoading(false)
      } catch (error) {
        // Jangan tampilkan form kosong: menyimpannya akan menimpa data asli
        notify.error(error, 'Gagal memuat data pelanggan')
        navigate('/customers')
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const field = (name, label, props) => (
    <Grid size={{ xs: 12, md: 6 }}>
      <TextField
        fullWidth
        size="small"
        label={label}
        value={form[name]}
        onChange={(e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))}
        error={Boolean(errors[name])}
        helperText={errors[name]}
        {...props}
      />
    </Grid>
  )

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (form.full_name.trim().length < 2) next.full_name = 'Nama minimal 2 huruf'
    if (!String(form.phone).trim()) next.phone = 'Nomor HP wajib diisi'
    setErrors(next)
    if (Object.keys(next).length) return

    // Field yang dikirim sama dengan web (alamat hanya saat edit)
    const { type_of_work, gender, address, ...common } = form
    const body = {
      outlet_id: outletId(),
      outlet_name: localStorage.getItem('outletName'),
      ...common,
      ...(editing ? { address } : { type_of_work, gender })
    }

    setSaving(true)
    try {
      const res = editing
        ? await service.updateCustomer(id, body)
        : await service.createCustomer(body)
      if (res?.data == 400) {
        notify.warning('Data pelanggan sudah pernah ada')
        return
      }
      notify.success(editing ? 'Pelanggan diperbarui' : 'Pelanggan baru ditambahkan')
      navigate('/customers')
    } catch (error) {
      notify.error(error, 'Gagal menyimpan pelanggan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell title={editing ? 'Edit Pelanggan' : 'Tambah Pelanggan'}>
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : (
        <form onSubmit={submit}>
          <Grid container spacing={2}>
            {field('full_name', 'Nama')}
            {field('phone', 'Nomor HP')}
            {field('type_identity', 'Jenis Identitas', {
              select: true,
              children: ['KTP', 'SIM', 'Passport'].map((v) => (
                <MenuItem key={v} value={v}>
                  {v}
                </MenuItem>
              ))
            })}
            {field('no_identity', 'Nomor Identitas')}
            {field('email', 'Email', { type: 'email' })}
            {field('city', 'Kota')}
            {editing && field('address', 'Alamat', { multiline: true, minRows: 2 })}
            {field('lat', 'Latitude', { type: 'number', inputProps: { step: 'any' } })}
            {field('long', 'Longitude', { type: 'number', inputProps: { step: 'any' } })}
            {field('radius', 'Radius', { type: 'number' })}
          </Grid>
          <Box display="flex" justifyContent="space-between" mt={3} gap={2}>
            <Button
              startIcon={<IconMapPin size={16} />}
              onClick={() =>
                window.open(
                  form.lat && form.long
                    ? `https://www.google.com/maps?q=${form.lat},${form.long}`
                    : 'https://www.google.com/maps',
                  '_blank'
                )
              }
            >
              Buka Google Maps
            </Button>
            <Box display="flex" gap={1}>
              <Button color="inherit" onClick={() => navigate('/customers')}>
                Batal
              </Button>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Pelanggan'}
              </Button>
            </Box>
          </Box>
        </form>
      )}
    </PageShell>
  )
}

export default CustomerForm
