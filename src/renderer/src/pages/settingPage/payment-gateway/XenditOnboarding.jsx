/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Grid,
  MenuItem,
  TextField,
  Typography
} from '@mui/material'
import { outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const BANKS = [
  ['BCA', 'BCA (Bank Central Asia)'],
  ['MANDIRI', 'Bank Mandiri'],
  ['BRI', 'BRI (Bank Rakyat Indonesia)'],
  ['BNI', 'BNI (Bank Negara Indonesia)'],
  ['BSI', 'BSI (Bank Syariah Indonesia)'],
  ['CIMB', 'CIMB Niaga'],
  ['PERMATA', 'Bank Permata'],
  ['DANAMON', 'Bank Danamon'],
  ['BTPN', 'Bank BTPN / Jenius'],
  ['OCBC', 'OCBC NISP'],
  ['PANIN', 'Panin Bank'],
  ['OTHER', 'Bank Lainnya']
]
const BUSINESS_TYPES = [
  'Hotel / Penginapan / Villa',
  'Retail / Minimarket / Toko',
  'Restoran / Cafe / F&B',
  'Jasa / Layanan',
  'Hiburan / Rekreasi',
  'Lainnya'
]
const IDENTITY_TYPES = [
  ['KTP', 'KTP'],
  ['NPWP', 'NPWP'],
  ['PASSPORT', 'Paspor']
]
const EMPTY = {
  business_name: '',
  business_type: BUSINESS_TYPES[0],
  email: '',
  phone: '',
  address: '',
  owner_name: '',
  identity_type: 'KTP',
  identity_number: '',
  identity_image: '',
  bank_name: 'BCA',
  bank_account_number: '',
  bank_account_holder: ''
}
const REQUIRED = [
  ['business_name', 'Nama usaha'],
  ['email', 'Email operasional'],
  ['phone', 'Nomor telepon / WhatsApp'],
  ['owner_name', 'Nama pemilik / PIC'],
  ['identity_number', 'Nomor identitas'],
  ['bank_account_number', 'Nomor rekening'],
  ['bank_account_holder', 'Nama pemilik rekening']
]

const profileFromOutlet = async (service) => {
  const outlet = (await service.getOutletDetail(outletId()).catch(() => null))?.outlet || {}
  let user = {}
  try {
    user = JSON.parse(localStorage.getItem('userLogin') || '{}')?.user || {}
  } catch {
    user = {}
  }
  let address = outlet.address || ''
  if (outlet.city && !address.toLowerCase().includes(outlet.city.toLowerCase())) {
    address += (address ? ', ' : '') + outlet.city
  }
  return {
    business_name:
      outlet.business_name || outlet.outlet_name || localStorage.getItem('outletName') || '',
    email: outlet.email || user.email || '',
    phone: outlet.phone || user.phone || '',
    address,
    owner_name: user.full_name || outlet.owner_name || ''
  }
}

const XenditOnboarding = ({ service }) => {
  const notify = useNotify()
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    async () => {
      const app = (await service.getXenditApplication(outletId()))?.data?.application || null
      if (app) {
        setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, app[k] || EMPTY[k]])))
      } else {
        const profile = await profileFromOutlet(service)
        setForm((f) => ({ ...f, ...profile }))
      }
      return { app }
    },
    [],
    { errorText: 'Gagal memuat status pengajuan Xendit' }
  )
  const app = data?.app

  if (loading || !data) return null

  const submit = async () => {
    const missing = REQUIRED.find(([key]) => !String(form[key]).trim())
    if (missing) return notify.warning(`${missing[1]} wajib diisi`)
    setBusy(true)
    try {
      const res = await service.submitXenditApplication({
        ...form,
        sub_account_type: 'MANAGED',
        outlet_id: outletId(),
        outlet_name: localStorage.getItem('outletName') || form.business_name
      })
      notify.success(res.data?.message || 'Pengajuan aktivasi berhasil dikirim')
      setEditing(false)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal mengirim pengajuan')
    } finally {
      setBusy(false)
    }
  }

  const syncProfile = async () => {
    const profile = await profileFromOutlet(service)
    setForm((f) => ({ ...f, ...profile }))
    notify.success('Data disinkronkan dari profil outlet')
  }

  if (app?.status === 'APPROVED') {
    return (
      <Alert severity="success">
        <b>Akun Pembayaran Xendit Aktif (Managed DMB)</b>
        <br />
        Sub-Account ID: {app.sub_account_id || '-'} • {app.business_name} • {app.bank_name}{' '}
        {app.bank_account_number} a/n {app.bank_account_holder}
        {app.approved_at && ` • Disetujui ${new Date(app.approved_at).toLocaleString('id-ID')}`}
      </Alert>
    )
  }

  if (['PENDING', 'REJECTED'].includes(app?.status) && !editing) {
    const pending = app.status === 'PENDING'
    return (
      <Alert
        severity={pending ? 'warning' : 'error'}
        action={
          <Button color="inherit" onClick={() => setEditing(true)}>
            {pending ? 'Perbarui Data' : 'Perbaiki Pengajuan'}
          </Button>
        }
      >
        <b>{pending ? 'Pengajuan sedang ditinjau Tim Office' : 'Pengajuan perlu diperbaiki'}</b>
        <br />
        {pending
          ? `${app.business_name} • ${app.owner_name} (${app.phone}) • ${app.bank_name} ${app.bank_account_number} a/n ${app.bank_account_holder}`
          : `Catatan: ${app.notes || 'Mohon lengkapi atau perbaiki data identitas/rekening.'}`}
      </Alert>
    )
  }

  const field = (key, label, size = 6, options, props = {}) => (
    <Grid size={{ xs: 12, md: size }}>
      <TextField
        fullWidth
        size="small"
        label={label}
        select={Boolean(options)}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        {...props}
      >
        {options?.map(([id, text]) => (
          <MenuItem key={id} value={id}>
            {text}
          </MenuItem>
        ))}
      </TextField>
    </Grid>
  )

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6">
          {editing ? 'Perbarui Pengajuan Akun Pembayaran' : 'Aktivasi Pembayaran Xendit'}
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Sub-account dikelola DMB (Managed) untuk menerima QRIS & Virtual Account tanpa API key.
        </Typography>
        <Grid container spacing={2}>
          {field('business_name', 'Nama Bisnis / Usaha *')}
          {field(
            'business_type',
            'Jenis Usaha',
            6,
            BUSINESS_TYPES.map((t) => [t, t])
          )}
          {field('email', 'Email Operasional *', 6, null, { type: 'email' })}
          {field('phone', 'Telepon / WhatsApp *')}
          {field('address', 'Alamat Lengkap', 12)}
          {field('owner_name', 'Nama Penanggung Jawab *')}
          {field('identity_type', 'Jenis ID', 2, IDENTITY_TYPES)}
          {field('identity_number', 'Nomor NIK / NPWP *', 4)}
          {field('bank_name', 'Bank Penerima *', 4, BANKS)}
          {field('bank_account_number', 'Nomor Rekening *', 4)}
          {field('bank_account_holder', 'Nama Pemilik Rekening *', 4)}
        </Grid>
        <Grid container justifyContent="flex-end" gap={1} mt={2}>
          {editing && <Button onClick={() => setEditing(false)}>Batal</Button>}
          <Button onClick={syncProfile}>Tarik Ulang Profil Outlet</Button>
          <Button variant="contained" onClick={submit} disabled={busy}>
            {busy ? 'Mengirim...' : editing ? 'Simpan & Kirim Perubahan' : 'Kirim Pengajuan'}
          </Button>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default XenditOnboarding
