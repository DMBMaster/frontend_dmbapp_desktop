/* eslint-disable react/prop-types */
import { useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import { QRCodeSVG } from 'qrcode.react'
import PageShell from '@renderer/components/shared/PageShell'
import SettingService from '@renderer/services/settingService'
import { outletId } from '@renderer/utils/format'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const DEFAULT_TIERS = [
  { min_minutes: 0, max_minutes: 1, amount: 10000, label: '<= 1 menit', is_active: true },
  { min_minutes: 1, max_minutes: 30, amount: 20000, label: '2-30 menit', is_active: true },
  { min_minutes: 30, max_minutes: 60, amount: 30000, label: '31-60 menit', is_active: true },
  { min_minutes: 60, max_minutes: null, amount: 30000, label: '> 60 menit', is_active: true }
]
const SETTING_KEYS = [
  'distance',
  'dispensation',
  'check_in',
  'check_out',
  'max_checkout',
  'min_checkin',
  'price_early_checkin',
  'price_late_checkout',
  'stock_reduce_type'
]
const SWATCHES = ['#5D87FF', '#0074BA', '#763EBD', '#0A7EA4', '#FA896B', '#13DEB9', '#1e293b']

const compressImage = async (file) => {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / bitmap.width, 600 / bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8))
  return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: blob.type }) : file
}

const MerchantSettingPage = () => {
  const service = SettingService()
  const notify = useNotify()
  const isHotel = localStorage.getItem('outletCategoryId') === '1'
  const fileInput = useRef(null)
  const [tab, setTab] = useState(0)
  const [form, setForm] = useState(null)
  const [tiers, setTiers] = useState(DEFAULT_TIERS)
  const [busy, setBusy] = useState('')

  const {
    data: outlet,
    loading,
    reload
  } = useReport(
    async () => {
      const o = (await service.getOutletDetail(outletId()))?.outlet
      if (!o) throw new Error('Data outlet kosong')
      const s = o.setting || {}
      setForm({
        ...Object.fromEntries(SETTING_KEYS.map((k) => [k, s[k] ?? ''])),
        distance: s.distance ?? 10,
        auto_invoice: Boolean(s.auto_invoice),
        opening_hours: o.opening_hours || '00:00',
        closing_hours: o.closing_hours || '00:00',
        is_open: Boolean(o.is_open ?? true),
        is_required_open_cashier: Boolean(o.is_required_open_cashier),
        penalty_no_open_cashier: Number(o.penalty_no_open_cashier) || 0,
        penalty_no_receipt: Number(o.penalty_no_receipt) || 0,
        max_vc_tolerance_minutes: Number(o.max_vc_tolerance_minutes) || 30,
        penalty_late_vc: Number(o.penalty_late_vc) || 0,
        allow_fo_bypass_vc: o.allow_fo_bypass_vc !== false,
        theme_color: o.theme_color || '#5D87FF',
        secondary_color: o.secondary_color || '#49BEFF',
        banner_image: o.banner_image || '',
        booking_instructions: o.booking_instructions || ''
      })
      return o
    },
    [],
    { errorText: 'Gagal memuat data outlet' }
  )
  const lateTiers = useReport(
    async () => {
      const list = (await service.getLateTiers(outletId()))?.data?.tiers
      if (list?.length) {
        setTiers(
          list.map((t) => ({
            ...t,
            is_active: [true, 'true', 1, '1', undefined].includes(t.is_active)
          }))
        )
      }
      return true
    },
    [],
    { errorText: 'Gagal memuat tarif keterlambatan' }
  )

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setTier = (index, patch) =>
    setTiers((list) => list.map((t, i) => (i === index ? { ...t, ...patch } : t)))

  const run = async (key, action, message) => {
    setBusy(key)
    try {
      await action()
      notify.success(message)
    } catch (error) {
      notify.error(error, 'Gagal menyimpan')
    } finally {
      setBusy('')
    }
  }

  const saveOutlet = () => {
    const keys = [
      'opening_hours',
      'closing_hours',
      'is_open',
      'is_required_open_cashier',
      'penalty_no_open_cashier',
      'penalty_no_receipt',
      'max_vc_tolerance_minutes',
      'penalty_late_vc',
      'allow_fo_bypass_vc',
      'theme_color',
      'secondary_color',
      'banner_image',
      'booking_instructions'
    ]
    run(
      'outlet',
      () => service.saveOutlet(outletId(), Object.fromEntries(keys.map((k) => [k, form[k]]))),
      'Pengaturan outlet tersimpan'
    )
  }

  const saveSetting = () =>
    run(
      'setting',
      () =>
        service.saveOutletSetting({
          outlet_id: outletId(),
          ...Object.fromEntries(SETTING_KEYS.map((k) => [k, form[k]])),
          auto_invoice: form.auto_invoice
        }),
      'Pengaturan tersimpan'
    )

  const uploadBanner = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return notify.warning('Pilih file gambar')
    if (file.size > 10 * 1024 * 1024) return notify.warning('Ukuran gambar maksimal 10 MB')
    await run(
      'banner',
      async () => {
        const url = await service.uploadImage(await compressImage(file))
        if (!url) throw new Error('URL gambar tidak diterima')
        set({ banner_image: url })
      },
      'Banner terupload. Klik Simpan agar diterapkan.'
    )
  }

  const storeUrl = `https://store.dnamurahbanget.com/outlet/${outlet?.guid || outletId()}`
  const scanText = String(outlet?.category_id) === '1' ? 'Scan to Reservation' : 'Scan to Order'

  const printQr = () => {
    const svg = renderToStaticMarkup(
      <QRCodeSVG
        xmlns="http://www.w3.org/2000/svg"
        value={storeUrl}
        size={360}
        level="H"
        includeMargin
      />
    )
    printDocument(
      `QR Walkin - ${outlet.outlet_name}`,
      `<div style="text-align:center;padding-top:30px">
        <h1 style="font-size:40px">${escapeHtml(outlet.outlet_name)}</h1>
        <h2 style="margin-bottom:32px">${scanText}</h2>
        ${svg}
        <h3>Powered by www.dmbapp.com</h3>
      </div>`
    )
  }

  const field = (key, label, props = {}, size = 6) => (
    <Grid size={{ xs: 12, md: size }}>
      <TextField
        fullWidth
        label={label}
        value={form[key] ?? ''}
        onChange={(e) =>
          set({ [key]: props.type === 'number' ? Number(e.target.value) : e.target.value })
        }
        {...props}
        slotProps={{ inputLabel: { shrink: true } }}
      />
    </Grid>
  )

  const toggle = (key, label) => (
    <Grid size={12}>
      <FormControlLabel
        label={label}
        control={
          <Switch checked={Boolean(form[key])} onChange={(e) => set({ [key]: e.target.checked })} />
        }
      />
    </Grid>
  )

  const section = (title) => (
    <Grid size={12}>
      <Typography variant="h6" mt={1}>
        {title}
      </Typography>
    </Grid>
  )

  const saveButton = (key, label, onClick) => (
    <Stack direction="row" justifyContent="flex-end" mt={3}>
      <Button variant="contained" onClick={onClick} disabled={Boolean(busy)}>
        {busy === key ? 'Menyimpan...' : label}
      </Button>
    </Stack>
  )

  const ready = !loading && form && outlet

  return (
    <PageShell title="Pengaturan Merchant">
      {!ready ? (
        <Box display="flex" justifyContent="center" py={6}>
          {loading ? <CircularProgress /> : <Button onClick={reload}>Muat ulang data</Button>}
        </Box>
      ) : (
        <>
          <Tabs value={tab} onChange={(_e, v) => setTab(v)} variant="scrollable" sx={{ mb: 3 }}>
            {[
              'Informasi',
              'Standee QR Walkin',
              'Lainnya',
              'Waktu Operasional & SOP',
              'Tema & Booking Engine',
              'Keuangan'
            ].map((label) => (
              <Tab key={label} label={label} />
            ))}
          </Tabs>

          {tab === 0 && (
            <Grid container spacing={2}>
              {[
                ['Nama Merchant', outlet.outlet_name, 12],
                ['Email (internal)', outlet.email, 6],
                ['Telepon / WhatsApp (internal)', outlet.phone, 6],
                ['Alamat', outlet.address, 12]
              ].map(([label, value, size]) => (
                <Grid key={label} size={{ xs: 12, md: size }}>
                  <TextField
                    fullWidth
                    label={label}
                    value={value || '-'}
                    slotProps={{ input: { readOnly: true } }}
                  />
                </Grid>
              ))}
            </Grid>
          )}

          {tab === 1 && (
            <Card variant="outlined" sx={{ maxWidth: 520, mx: 'auto' }}>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4">{outlet.outlet_name}</Typography>
                <Typography variant="h6" mb={2}>
                  {scanText}
                </Typography>
                <Box display="inline-block" bgcolor="#fff" p={1}>
                  <QRCodeSVG value={storeUrl} size={240} level="H" includeMargin />
                </Box>
                <Typography variant="caption" display="block" sx={{ wordBreak: 'break-all' }}>
                  {storeUrl}
                </Typography>
                <Button variant="contained" onClick={printQr} sx={{ mt: 2 }}>
                  Cetak Standee
                </Button>
              </CardContent>
            </Card>
          )}

          {tab === 2 && (
            <>
              <Grid container spacing={2}>
                {isHotel && section('Property')}
                {isHotel && field('check_in', 'Check In', { type: 'time' })}
                {isHotel && field('check_out', 'Check Out', { type: 'time' })}
                {isHotel && field('min_checkin', 'Max Check In', { type: 'time' })}
                {isHotel && field('max_checkout', 'Max Check Out', { type: 'time' })}
                {isHotel &&
                  field('price_early_checkin', 'Harga Early Check In', { type: 'number' })}
                {isHotel &&
                  field('price_late_checkout', 'Harga Late Check Out', { type: 'number' })}
                {section('Presensi')}
                {field('distance', 'Radius (meter)', { type: 'number' })}
                {field('dispensation', 'Waktu Dispensasi (menit)', { type: 'number' })}
                {outlet.lat && outlet.long && (
                  <Grid size={12}>
                    <Button
                      onClick={() =>
                        window.open(
                          `https://www.google.com/maps?q=${outlet.lat},${outlet.long}`,
                          '_blank'
                        )
                      }
                    >
                      Lihat lokasi outlet di Google Maps
                    </Button>
                  </Grid>
                )}
                {field(
                  'stock_reduce_type',
                  'Pengurangan Stok',
                  {
                    select: true,
                    children: [
                      ['transaction', 'Transaksi'],
                      ['invoice', 'Faktur'],
                      ['do', 'Surat Jalan']
                    ].map(([id, text]) => (
                      <MenuItem key={id} value={id}>
                        {text}
                      </MenuItem>
                    ))
                  },
                  4
                )}
              </Grid>
              {saveButton('setting', 'Simpan', saveSetting)}
            </>
          )}

          {tab === 3 && (
            <>
              <Grid container spacing={2}>
                {field('opening_hours', 'Waktu Buka', { type: 'time' })}
                {field('closing_hours', 'Waktu Tutup', { type: 'time' })}
                {toggle('is_open', 'Outlet aktif (matikan untuk tutup sementara)')}
                {toggle('is_required_open_cashier', 'Wajib buka kasir sebelum transaksi')}
                {section('SOP & Potongan Gaji Kasir (per shift)')}
                {field('penalty_no_open_cashier', 'Denda tidak buka/tutup kasir (Rp)', {
                  type: 'number'
                })}
                {field('penalty_no_receipt', 'Denda tidak cetak struk (Rp)', { type: 'number' })}
                {isHotel && section('Front Office & Housekeeping (Toleransi VC)')}
                {isHotel &&
                  toggle('allow_fo_bypass_vc', 'Izinkan FO check-in kamar tanpa status VC')}
                {isHotel &&
                  field('max_vc_tolerance_minutes', 'Batas toleransi VC (menit)', {
                    type: 'number'
                  })}
                {isHotel &&
                  field('penalty_late_vc', 'Denda keterlambatan VC HK (Rp)', { type: 'number' })}
              </Grid>
              {saveButton('outlet', 'Simpan', saveOutlet)}

              <Typography variant="h6" mt={3}>
                Denda Keterlambatan Absensi (Bertingkat)
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Dihitung otomatis saat generate payroll. 4x keterlambatan ≤15 menit pertama per
                bulan tetap mendapat dispensasi.
              </Typography>
              <Grid container spacing={2} mt={0.5}>
                {tiers.map((tier, i) => (
                  <Grid key={i} size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card variant="outlined" sx={{ opacity: tier.is_active ? 1 : 0.65 }}>
                      <CardContent>
                        <FormControlLabel
                          label={`Tingkat ${i + 1}`}
                          control={
                            <Switch
                              checked={Boolean(tier.is_active)}
                              onChange={(e) => setTier(i, { is_active: e.target.checked })}
                            />
                          }
                        />
                        <Stack gap={1.5} mt={1}>
                          {[
                            ['min_minutes', 'Min (menit)'],
                            ['max_minutes', 'Maks (menit)'],
                            ['amount', 'Nominal Denda (Rp)']
                          ].map(([key, label]) => (
                            <TextField
                              key={key}
                              size="small"
                              type="number"
                              label={label}
                              value={tier[key] ?? ''}
                              helperText={
                                key === 'max_minutes' && tier[key] === null ? 'Kosong = dst' : ''
                              }
                              onChange={(e) =>
                                setTier(i, {
                                  [key]:
                                    key === 'max_minutes' && e.target.value === ''
                                      ? null
                                      : Number(e.target.value)
                                })
                              }
                            />
                          ))}
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
              <Stack direction="row" justifyContent="flex-end" mt={2}>
                <Button
                  variant="contained"
                  color="secondary"
                  disabled={Boolean(busy) || !lateTiers.data || lateTiers.loading}
                  onClick={() =>
                    run(
                      'tiers',
                      () => service.saveLateTiers({ outlet_id: outletId(), tiers }),
                      'Tarif keterlambatan tersimpan'
                    )
                  }
                >
                  {busy === 'tiers' ? 'Menyimpan...' : 'Simpan Tarif Keterlambatan'}
                </Button>
              </Stack>
            </>
          )}

          {tab === 4 && (
            <>
              <Grid container spacing={2}>
                {[
                  ['theme_color', 'Warna Primer (HEX)'],
                  ['secondary_color', 'Warna Sekunder (HEX)']
                ].map(([key, label]) => (
                  <Grid key={key} size={{ xs: 12, md: 6 }}>
                    <Stack direction="row" gap={1} alignItems="center">
                      <input
                        type="color"
                        value={form[key]}
                        onChange={(e) => set({ [key]: e.target.value })}
                        style={{ width: 48, height: 48, border: 0, background: 'none' }}
                      />
                      <TextField
                        fullWidth
                        label={label}
                        value={form[key]}
                        onChange={(e) => set({ [key]: e.target.value })}
                      />
                    </Stack>
                    {key === 'theme_color' && (
                      <Stack direction="row" gap={1} mt={1}>
                        {SWATCHES.map((hex) => (
                          <Box
                            key={hex}
                            onClick={() => set({ theme_color: hex })}
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              bgcolor: hex,
                              cursor: 'pointer'
                            }}
                          />
                        ))}
                      </Stack>
                    )}
                  </Grid>
                ))}
                <Grid size={12}>
                  <input
                    ref={fileInput}
                    hidden
                    type="file"
                    accept="image/*"
                    onChange={uploadBanner}
                  />
                  <Stack direction="row" gap={1} mb={1}>
                    <Button
                      variant="outlined"
                      disabled={Boolean(busy)}
                      onClick={() => fileInput.current.click()}
                    >
                      {busy === 'banner' ? 'Mengupload...' : 'Upload Banner'}
                    </Button>
                    {form.banner_image && (
                      <Button color="error" onClick={() => set({ banner_image: '' })}>
                        Hapus Banner
                      </Button>
                    )}
                  </Stack>
                  {form.banner_image && (
                    <Box
                      component="img"
                      src={form.banner_image}
                      alt="Banner toko"
                      sx={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 2 }}
                    />
                  )}
                </Grid>
                {field(
                  'booking_instructions',
                  'Petunjuk / Kebijakan Booking untuk Pelanggan',
                  { multiline: true, rows: 3 },
                  12
                )}
              </Grid>
              {saveButton('outlet', 'Simpan Pengaturan Tema', saveOutlet)}
            </>
          )}

          {tab === 5 && (
            <>
              <Grid container spacing={2}>
                {toggle('auto_invoice', 'Buat invoice otomatis saat transaksi baru')}
              </Grid>
              <Typography variant="body2" color="text.secondary">
                Jika aktif, setiap transaksi baru otomatis membuat faktur yang terhubung (dan ikut
                sinkron bila dibatalkan).
              </Typography>
              {saveButton('setting', 'Simpan Pengaturan Keuangan', saveSetting)}
            </>
          )}
        </>
      )}
    </PageShell>
  )
}

export default MerchantSettingPage
