import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material'
import { IconCopy, IconEye, IconEyeOff } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import SettingService from '@renderer/services/settingService'
import { errorMessage, outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import XenditOnboarding from './XenditOnboarding'

const PaymentGatewayPage = () => {
  const service = SettingService()
  const notify = useNotify()
  const [form, setForm] = useState(null)
  const [visible, setVisible] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [busy, setBusy] = useState('')

  const { data, loading, reload } = useReport(
    async () => {
      const d = (await service.getGateway(outletId()))?.data || {}
      // Nilai Midtrans & DOKU tidak ditampilkan (sama seperti web), tapi ikut dikirim ulang
      setForm({
        is_active: Boolean(d.is_active),
        xendit_secret_key: d.xendit_secret_key || '',
        xendit_public_key: d.xendit_public_key || '',
        xendit_callback_token: d.xendit_callback_token || '',
        midtrans_server_key: d.midtrans_server_key || '',
        midtrans_client_key: d.midtrans_client_key || '',
        midtrans_merchant_id: d.midtrans_merchant_id || '',
        midtrans_is_production: Boolean(d.midtrans_is_production),
        doku_client_id: d.doku_client_id || '',
        doku_secret_key: d.doku_secret_key || '',
        doku_is_production: Boolean(d.doku_is_production)
      })
      return d
    },
    [],
    { errorText: 'Gagal memuat konfigurasi payment gateway' }
  )

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const webhook =
    data?.webhook_xendit_url || 'https://api.dmbapp.cloud/payment-service/xendit/callback'

  const test = async () => {
    setBusy('test')
    setTestResult(null)
    try {
      const res = await service.testGateway({
        outlet_id: outletId(),
        provider: 'XENDIT',
        secret_key: form.xendit_secret_key,
        client_id: '',
        is_production: false
      })
      setTestResult({ ok: true, message: res.data?.message || 'Koneksi berhasil' })
    } catch (error) {
      setTestResult({ ok: false, message: errorMessage(error, 'Gagal terhubung ke gateway') })
    } finally {
      setBusy('')
    }
  }

  const save = async () => {
    setBusy('save')
    try {
      await service.saveGateway(outletId(), {
        provider: form.is_active ? 'XENDIT' : 'DEFAULT',
        ...form
      })
      notify.success('Konfigurasi payment gateway tersimpan')
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan konfigurasi')
    } finally {
      setBusy('')
    }
  }

  const copy = async () => {
    await navigator.clipboard.writeText(webhook)
    notify.success('URL webhook disalin')
  }

  return (
    <PageShell title="Payment Gateway Outlet">
      {loading || !form || !data ? (
        <Box display="flex" justifyContent="center" py={6}>
          {loading ? (
            <CircularProgress />
          ) : (
            <Button onClick={reload}>Muat ulang konfigurasi</Button>
          )}
        </Box>
      ) : (
        <Stack gap={2}>
          <Alert severity={form.is_active ? 'success' : 'info'}>
            <FormControlLabel
              control={
                <Switch
                  checked={form.is_active}
                  onChange={(e) => set({ is_active: e.target.checked })}
                />
              }
              label={form.is_active ? 'Gunakan akun custom outlet' : 'Gunakan default sistem'}
            />
            <Typography variant="body2">
              {form.is_active
                ? 'Transaksi diproses ke akun payment gateway milik outlet.'
                : 'Transaksi memakai gateway terpusat sistem.'}{' '}
              Berlaku setelah disimpan.
            </Typography>
          </Alert>

          <XenditOnboarding service={service} />

          <Card variant="outlined">
            <CardContent>
              <Stack gap={2}>
                <Typography variant="h6">Konfigurasi Akun Xendit</Typography>
                {testResult && (
                  <Alert severity={testResult.ok ? 'success' : 'error'}>{testResult.message}</Alert>
                )}
                <TextField
                  label="Secret API Key"
                  type={visible ? 'text' : 'password'}
                  value={form.xendit_secret_key}
                  onChange={(e) => set({ xendit_secret_key: e.target.value })}
                  placeholder={
                    data.has_xendit_secret
                      ? 'Tersimpan (ketik untuk mengganti)'
                      : 'xnd_development_...'
                  }
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setVisible((v) => !v)}>
                            {visible ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                          </IconButton>
                        </InputAdornment>
                      )
                    }
                  }}
                />
                <TextField
                  label="Public API Key"
                  value={form.xendit_public_key}
                  onChange={(e) => set({ xendit_public_key: e.target.value })}
                />
                <TextField
                  label="Callback Verification Token"
                  value={form.xendit_callback_token}
                  onChange={(e) => set({ xendit_callback_token: e.target.value })}
                />
                <TextField
                  label="Webhook Callback URL (salin ke dashboard Xendit)"
                  value={webhook}
                  slotProps={{
                    input: {
                      readOnly: true,
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={copy}>
                            <IconCopy size={18} />
                          </IconButton>
                        </InputAdornment>
                      )
                    }
                  }}
                />
                <Stack direction="row" justifyContent="flex-end" gap={1}>
                  <Button onClick={test} disabled={Boolean(busy)}>
                    {busy === 'test' ? 'Menguji...' : 'Test Koneksi API'}
                  </Button>
                  <Button variant="contained" onClick={save} disabled={Boolean(busy)}>
                    {busy === 'save' ? 'Menyimpan...' : 'Simpan Konfigurasi'}
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      )}
    </PageShell>
  )
}

export default PaymentGatewayPage
