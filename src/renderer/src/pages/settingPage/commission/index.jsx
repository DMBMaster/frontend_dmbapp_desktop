import { useState } from 'react'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField
} from '@mui/material'
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import SettingService from '@renderer/services/settingService'
import { rupiah } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { Stats } from '@renderer/pages/reportPage/shared/components'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const OUTLET = 'OUTLET_REGISTRATION'
const SALES = 'TRANSACTION_SALES'

const valueText = (item) =>
  Number(item.commission_type) === 1 ? rupiah(item.commission_value) : `${item.commission_value}%`

const newRule = (type) => ({
  name: type === OUTLET ? 'Komisi Pendaftaran Outlet Baru' : 'Komisi Sales Transaksi',
  type,
  commission_type: type === OUTLET ? 1 : 2,
  commission_value: type === OUTLET ? 100000 : 5,
  min_transaction: 0,
  max_commission: 0,
  description: '',
  is_active: true
})

const CommissionSettingPage = () => {
  const service = SettingService()
  const notify = useNotify()
  const [tab, setTab] = useState(0)
  const [form, setForm] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    async () => {
      const [settings, commissions] = await Promise.all([
        service.getReferralSettings(),
        service.getReferralCommissions()
      ])
      return { settings: settings?.data || [], commissions: commissions?.data || [] }
    },
    [],
    { errorText: 'Gagal memuat pengaturan komisi' }
  )

  const settings = data?.settings || []
  const commissions = data?.commissions || []
  const type = tab === 0 ? OUTLET : SALES
  const firstOf = (t) => {
    const item = settings.find((s) => s.type === t)
    return item ? valueText(item) : 'Belum diatur'
  }
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const save = async () => {
    if (!form.name.trim()) return notify.warning('Nama aturan komisi harus diisi')
    setBusy(true)
    try {
      const { guid, ...body } = form
      await service.saveReferralSetting(guid, body)
      notify.success('Pengaturan komisi tersimpan')
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan pengaturan komisi')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await service.deleteReferralSetting(removing.guid)
      notify.success('Aturan komisi dihapus')
      setRemoving(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus aturan komisi')
    } finally {
      setBusy(false)
    }
  }

  const edit = (item) =>
    setForm({
      guid: item.guid,
      name: item.name || '',
      type: item.type,
      commission_type: Number(item.commission_type),
      commission_value: Number(item.commission_value),
      min_transaction: Number(item.min_transaction || 0),
      max_commission: Number(item.max_commission || 0),
      description: item.description || '',
      is_active: Boolean(item.is_active)
    })

  return (
    <PageShell
      title="Komisi & Referral"
      actions={
        tab < 2 && (
          <Button
            variant="contained"
            startIcon={<IconPlus size={18} />}
            onClick={() => setForm(newRule(type))}
          >
            Tambah Aturan
          </Button>
        )
      }
    >
      <Stats
        items={[
          ['Komisi Pendaftaran Outlet', firstOf(OUTLET), null, 'primary.main'],
          ['Komisi Sales Transaksi', firstOf(SALES), null, 'success.main'],
          [
            'Total Komisi Terakumulasi',
            rupiah(commissions.reduce((s, c) => s + Number(c.commission_amount || 0), 0)),
            null,
            'warning.main'
          ]
        ]}
      />
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Komisi Pendaftaran Outlet" />
        <Tab label="Komisi Sales Transaksi" />
        <Tab label="Riwayat Komisi" />
      </Tabs>

      {tab < 2 ? (
        <DataTable
          columns={[
            { label: 'Nama Aturan', render: (r) => <b>{r.name}</b> },
            {
              label: 'Tipe Nilai',
              render: (r) =>
                Number(r.commission_type) === 1 ? 'Nominal Tetap (Rp)' : 'Persentase (%)'
            },
            { label: 'Besaran Komisi', render: valueText },
            ...(tab === 1
              ? [{ label: 'Min. Transaksi', render: (r) => rupiah(r.min_transaction) }]
              : []),
            { label: 'Keterangan', render: (r) => r.description || '-' },
            {
              label: 'Status',
              render: (r) => (
                <Chip
                  size="small"
                  color={Number(r.is_active) ? 'success' : 'default'}
                  label={Number(r.is_active) ? 'Aktif' : 'Nonaktif'}
                />
              )
            },
            {
              label: 'Aksi',
              align: 'right',
              render: (r) => (
                <>
                  <IconButton color="primary" onClick={() => edit(r)}>
                    <IconEdit size={18} />
                  </IconButton>
                  <IconButton color="error" onClick={() => setRemoving(r)}>
                    <IconTrash size={18} />
                  </IconButton>
                </>
              )
            }
          ]}
          rows={settings.filter((s) => s.type === type)}
          loading={loading}
          empty="Belum ada aturan komisi"
        />
      ) : (
        <DataTable
          columns={[
            { label: 'Tanggal', render: (c) => new Date(c.created_at).toLocaleString('id-ID') },
            {
              label: 'Tipe',
              render: (c) => (c.type === OUTLET ? 'Pendaftaran Outlet' : 'Transaksi Sales')
            },
            { label: 'Penerima Komisi', render: (c) => c.referrer_name || c.referrer_id || '-' },
            { label: 'Objek / Outlet', render: (c) => c.referred_outlet_name || c.notes || '-' },
            { label: 'Nominal Komisi', render: (c) => rupiah(c.commission_amount) },
            { label: 'Status', render: (c) => <Chip size="small" label={c.status || '-'} /> }
          ]}
          rows={commissions}
          loading={loading}
          empty="Belum ada riwayat komisi"
        />
      )}

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{form?.guid ? 'Edit' : 'Tambah'} Aturan Komisi</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Stack gap={2}>
              <TextField
                select
                label="Tipe Target Komisi"
                value={form.type}
                onChange={(e) => set({ type: e.target.value })}
              >
                <MenuItem value={OUTLET}>Pendaftaran Outlet Baru (Referral Outlet)</MenuItem>
                <MenuItem value={SALES}>Transaksi Sales / Kasir (Sales ID)</MenuItem>
              </TextField>
              <TextField
                label="Nama Aturan"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <TextField
                select
                label="Metode Perhitungan"
                value={form.commission_type}
                onChange={(e) => set({ commission_type: Number(e.target.value) })}
              >
                <MenuItem value={1}>Nominal Tetap (Rp)</MenuItem>
                <MenuItem value={2}>Persentase (%)</MenuItem>
              </TextField>
              <TextField
                type="number"
                label={form.commission_type === 1 ? 'Besaran Komisi (Rp)' : 'Besaran Komisi (%)'}
                value={form.commission_value}
                onChange={(e) => set({ commission_value: e.target.value })}
              />
              {form.type === SALES && (
                <TextField
                  type="number"
                  label="Minimal Transaksi (Rp, opsional)"
                  value={form.min_transaction}
                  onChange={(e) => set({ min_transaction: e.target.value })}
                />
              )}
              <TextField
                label="Keterangan"
                multiline
                rows={2}
                value={form.description}
                onChange={(e) => set({ description: e.target.value })}
              />
              <FormControlLabel
                label="Status Aktif"
                control={
                  <Switch
                    checked={form.is_active}
                    onChange={(e) => set({ is_active: e.target.checked })}
                  />
                }
              />
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={save} disabled={busy}>
            Simpan Aturan
          </Button>
        </DialogActions>
      </Dialog>
      {removing && (
        <ConfirmDialog
          title="Hapus Aturan Komisi"
          text={`Hapus aturan "${removing.name}"?`}
          confirmLabel="Hapus"
          color="error"
          loading={busy}
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}

export default CommissionSettingPage
