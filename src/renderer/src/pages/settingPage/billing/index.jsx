/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material'
import { IconCheck, IconX } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import SettingService from '@renderer/services/settingService'
import { useConfigStore } from '@renderer/store/configProvider'
import { outletId, rupiah, tanggal } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const ADDON_CM_PER_ROOM = 35000
const ADDON_RM_FLAT = 250000

// Sama dengan deteksi hotel di web
const isHotelOutlet = () => {
  if (['1', '2', '3'].includes(localStorage.getItem('outletCategoryId') || '')) return true
  let text = ''
  for (const key of ['outletCategory', 'outletBusinessType', 'category_name', 'business_type']) {
    text += ` ${localStorage.getItem(key) || ''}`
  }
  try {
    const outlet = JSON.parse(localStorage.getItem('selectedOutlet') || '{}')
    text += ` ${outlet.category_name || ''} ${outlet.outletCategory?.category_name || ''}`
  } catch {
    // abaikan data outlet yang rusak
  }
  return /hotel|akomodasi|penginapan|pms|villa|resort|homestay|lodging/i.test(text)
}

const featuresOf = (plan) =>
  plan.features
    ? plan.features.map((f) => f.feature_name || f.description || f)
    : String(plan.description || '')
        .split('\n')
        .filter(Boolean)

const includesChannel = (plan) =>
  `${plan.name || ''} ${plan.description || ''}`.toLowerCase().includes('channel')

const hotelPrice = (plan, rooms, bundle, cm, rm) => {
  const multiplier = rooms > 10 ? 1 + Math.floor((rooms - 10) / 10) * 0.05 : 1
  let price = Number(plan.price || 0) * multiplier
  if (bundle === 'bundling') price *= 0.8
  if (cm && !includesChannel(plan)) price += ADDON_CM_PER_ROOM * rooms
  if (rm) price += ADDON_RM_FLAT
  return Math.round(price)
}

const userLogin = () => {
  try {
    return JSON.parse(localStorage.getItem('userLogin') || '{}')?.user || {}
  } catch {
    return {}
  }
}

const BillingPage = () => {
  const service = SettingService()
  const notify = useNotify()
  const salesNumber = useConfigStore((s) => s.config?.sales_whatsapp)
  const [hotel] = useState(isHotelOutlet)
  const [rooms, setRooms] = useState(10)
  const [bundle, setBundle] = useState('non-bundling')
  const [addonCM, setAddonCM] = useState(false)
  const [addonRM, setAddonRM] = useState(false)
  const [checkout, setCheckout] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading } = useReport(
    async () => {
      const [plans, features, active] = await Promise.all([
        service.getPlans(),
        service.getPlanFeatures().catch(() => null),
        service.getActiveSubscription(outletId()).catch(() => null)
      ])
      return {
        plans: plans?.data || [],
        features: features?.data || [],
        active: active?.data?.[0]
      }
    },
    [],
    { errorText: 'Gagal memuat paket langganan' }
  )

  const plans = data?.plans || []
  const columns = data?.features || []
  const active = data?.active
  const activeId = active?.subcription_id || active?.feature_id
  const compare = Object.values(
    columns.reduce((map, sub) => {
      ;(sub.feature || []).forEach((f) => {
        const key = f.guid || f.feature_name
        map[key] ??= { key, name: f.feature_name, category: f.module_name || 'Umum' }
        map[key][sub.guid] = true
      })
      return map
    }, {})
  ).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))

  const open = (plan, extend) => {
    if (!plan) return
    const user = userLogin()
    setCheckout({
      plan,
      extend,
      billing_name: user.full_name || '',
      phone: user.phone || '',
      email: user.email || '',
      channel: 'XENDIT_INVOICES'
    })
  }
  const set = (patch) => setCheckout((c) => ({ ...c, ...patch }))

  const pay = async () => {
    const { plan, extend, ...form } = checkout
    if (!form.billing_name || !form.phone || !form.email) {
      return notify.warning('Lengkapi informasi penagihan')
    }
    setBusy(true)
    try {
      const send = extend ? service.extendSubscription : service.subscribe
      const res = await send({
        ...form,
        subcription_id: plan.guid,
        is_trial: false,
        merchant_id: outletId()
      })
      if (res?.payments?.invoice_url) {
        window.open(res.payments.invoice_url, '_blank')
        notify.success('Halaman pembayaran dibuka di browser')
      } else {
        notify.success('Permintaan diproses. Silakan cek invoice pembayaran Anda.')
      }
      setCheckout(null)
    } catch (error) {
      notify.error(error, 'Gagal memproses pembayaran langganan')
    } finally {
      setBusy(false)
    }
  }

  const contact = (plan, price) => {
    const addons = [
      addonCM && !includesChannel(plan) && 'Channel Manager',
      addonRM && 'Rate Manager'
    ].filter(Boolean)
    const text =
      `Halo, saya tertarik dengan paket ${plan.name}` +
      (addons.length ? ` + Add-on ${addons.join(', ')}` : '') +
      ` (Est. ${rupiah(price)}/bln untuk ${rooms} kamar). Mohon info lebih lanjut.`
    window.open(`https://wa.me/${salesNumber}?text=${encodeURIComponent(text)}`, '_blank')
  }

  return (
    <PageShell title="Langganan & Tagihan">
      {active && !hotel ? (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          action={
            <Button
              variant="contained"
              onClick={() => open(plans.find((p) => p.guid === activeId) || plans[0], true)}
            >
              Perpanjang
            </Button>
          }
        >
          <b>{active.name || active.feature_names || 'Paket aktif'}</b> ({active.status || 'ACTIVE'}
          ) berlaku hingga {tanggal(active.expired)}
        </Alert>
      ) : (
        !loading && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {hotel
              ? 'Outlet terdeteksi sebagai Hotel/PMS. Aktivasi paket dilakukan lewat tim sales.'
              : 'Outlet belum berlangganan paket premium.'}
          </Alert>
        )
      )}

      {hotel && (
        <Stack direction="row" gap={2} mb={2} flexWrap="wrap" alignItems="center">
          <TextField
            size="small"
            type="number"
            label="Jumlah Kamar"
            value={rooms}
            onChange={(e) => setRooms(Math.max(0, parseInt(e.target.value) || 0))}
            sx={{ width: 140 }}
          />
          <ToggleButtonGroup
            size="small"
            exclusive
            value={bundle}
            onChange={(_e, v) => v && setBundle(v)}
          >
            <ToggleButton value="non-bundling">Non Bundling</ToggleButton>
            <ToggleButton value="bundling">Bundling (Diskon 20%)</ToggleButton>
          </ToggleButtonGroup>
          <FormControlLabel
            label={`Channel Manager OTA (+${rupiah(ADDON_CM_PER_ROOM)}/kamar/bln)`}
            control={<Checkbox checked={addonCM} onChange={(e) => setAddonCM(e.target.checked)} />}
          />
          <FormControlLabel
            label={`Rate / Revenue Manager (+${rupiah(ADDON_RM_FLAT)}/bln)`}
            control={<Checkbox checked={addonRM} onChange={(e) => setAddonRM(e.target.checked)} />}
          />
        </Stack>
      )}

      <Grid container spacing={2} mb={3}>
        {plans.map((plan) => {
          const current = !hotel && activeId === plan.guid
          const price = hotel ? hotelPrice(plan, rooms, bundle, addonCM, addonRM) : plan.price
          return (
            <Grid key={plan.guid || plan.name} size={{ xs: 12, md: 4 }}>
              <Card variant="outlined" sx={{ height: '100%', borderWidth: current ? 2 : 1 }}>
                <CardContent
                  sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 1 }}
                >
                  {current && (
                    <Chip size="small" color="primary" label="Paket Aktif" sx={{ width: 110 }} />
                  )}
                  <Typography variant="h5" fontWeight={700}>
                    {plan.name}
                  </Typography>
                  <Typography variant="h4" fontWeight={800}>
                    {rupiah(price)}
                    <Typography component="span" color="text.secondary">
                      /{!hotel && plan.duration_type === 'yearly' ? 'tahun' : 'bulan'}
                    </Typography>
                  </Typography>
                  <Stack gap={0.75} flexGrow={1} my={1}>
                    {featuresOf(plan).map((f, i) => (
                      <Typography key={i} variant="body2" display="flex" gap={1}>
                        <IconCheck size={16} /> {f}
                      </Typography>
                    ))}
                  </Stack>
                  {!hotel && (
                    <Button
                      variant={current ? 'outlined' : 'contained'}
                      onClick={() => open(plan, current)}
                    >
                      {current ? 'Perpanjang Paket' : 'Beli / Upgrade'}
                    </Button>
                  )}
                  {hotel && salesNumber && (
                    <Button variant="contained" onClick={() => contact(plan, price)}>
                      Hubungi Sales
                    </Button>
                  )}
                </CardContent>
              </Card>
            </Grid>
          )
        })}
      </Grid>

      <Typography variant="h6" fontWeight={700} mb={1}>
        Perbandingan Fitur Paket
      </Typography>
      <DataTable
        columns={[
          { label: 'Fitur', render: (r) => r.name },
          { label: 'Modul', render: (r) => r.category },
          ...columns.map((c) => ({
            key: c.guid,
            label: c.name,
            align: 'center',
            render: (r) =>
              r[c.guid] ? (
                <IconCheck size={18} color="#10b981" />
              ) : (
                <IconX size={18} color="#ef4444" />
              )
          }))
        ]}
        rows={compare}
        loading={loading}
        rowKey={(r) => r.key}
      />

      <Dialog
        open={Boolean(checkout)}
        onClose={() => !busy && setCheckout(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Konfirmasi Pembayaran</DialogTitle>
        {checkout && (
          <DialogContent dividers>
            <Stack gap={2}>
              <Typography>
                {checkout.extend ? 'Perpanjang' : 'Paket'} <b>{checkout.plan.name}</b>, total{' '}
                <b>{rupiah(checkout.plan.price)}</b>
              </Typography>
              <TextField
                label="Nama Lengkap"
                value={checkout.billing_name}
                onChange={(e) => set({ billing_name: e.target.value })}
              />
              <TextField
                label="Nomor Telepon"
                value={checkout.phone}
                onChange={(e) => set({ phone: e.target.value })}
              />
              <TextField
                label="Email"
                type="email"
                value={checkout.email}
                onChange={(e) => set({ email: e.target.value })}
              />
              <TextField
                select
                label="Metode Pembayaran"
                value={checkout.channel}
                onChange={(e) => set({ channel: e.target.value })}
              >
                <MenuItem value="XENDIT_INVOICES">Pembayaran Online (Xendit)</MenuItem>
              </TextField>
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setCheckout(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={pay} disabled={busy}>
            {busy ? 'Memproses...' : 'Bayar'}
          </Button>
        </DialogActions>
      </Dialog>
    </PageShell>
  )
}

export default BillingPage
