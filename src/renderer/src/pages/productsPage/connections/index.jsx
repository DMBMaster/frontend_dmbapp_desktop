/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import { IconCash, IconCopy, IconEdit, IconKey, IconPlus, IconRefresh } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import ConnectionService from '@renderer/services/connectionService'
import { errorMessage, outletId, rupiah } from '@renderer/utils/format'
import { CreateConnectionDialog, EditConnectionDialog } from './components/ConnectionDialogs'

const EMPTY_SUMMARY = {
  total_transactions: 0,
  total_qty: 0,
  total_selling: 0,
  total_supply: 0,
  total_margin: 0,
  unsettled_supply: 0,
  settled_supply: 0
}

const Summary = ({ label, value, note }) => (
  <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h5" fontWeight={800}>
          {rupiah(value)}
        </Typography>
        <Typography variant="caption">{note}</Typography>
      </CardContent>
    </Card>
  </Grid>
)

export const ProductConnectionsPage = () => {
  const service = ConnectionService()
  const notifier = useNotifier()
  const outletName = localStorage.getItem('outletName') || 'Outlet Aktif'

  const [tab, setTab] = useState(0)
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState('all')
  const [connections, setConnections] = useState([])
  const [products, setProducts] = useState([])
  const [outlets, setOutlets] = useState([])
  const [partnerKey, setPartnerKey] = useState(null)
  const [report, setReport] = useState(null)
  const [filter, setFilter] = useState({ role: 'all', status: '', start_date: '', end_date: '' })
  const [selected, setSelected] = useState([])
  const [dialog, setDialog] = useState(null) // {type, data}
  const [busy, setBusy] = useState(false)

  const notify = (description, severity = 'info') =>
    notifier.show({ message: 'Koneksi Outlet', description, severity })

  const load = async () => {
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v))
    const results = await Promise.allSettled([
      service.list(role),
      service.products(),
      service.outlets(),
      service.partnerKey(),
      service.report(params)
    ])
    const setters = [setConnections, setProducts, setOutlets, setPartnerKey, setReport]
    results.forEach((r, i) => r.status === 'fulfilled' && setters[i](r.value ?? null))
    setSelected([])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [role, filter])

  const run = async (action, success, fallback) => {
    setBusy(true)
    try {
      const result = await action()
      notify(typeof success === 'function' ? success(result) : success, 'success')
      setDialog(null)
      await load()
    } catch (error) {
      notify(errorMessage(error, fallback), 'error')
    } finally {
      setBusy(false)
    }
  }

  const summary = report?.summary || EMPTY_SUMMARY
  const setF = (key) => (e) => setFilter((p) => ({ ...p, [key]: e.target.value }))
  const toggle = (guid) =>
    setSelected((p) => (p.includes(guid) ? p.filter((g) => g !== guid) : [...p, guid]))

  const connectionColumns = [
    { label: 'Supplier', render: (c) => c.source_outlet_name || c.source_outlet_guid },
    { label: 'Mitra Penjual', render: (c) => c.partner_outlet_name || c.partner_outlet_guid },
    {
      label: 'Produk',
      render: (c) => (
        <>
          <Typography variant="body2" fontWeight={600}>
            {c.source_product_name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {c.source_product_code || '-'}
          </Typography>
        </>
      )
    },
    { label: 'Harga Supplier', align: 'right', render: (c) => rupiah(c.supply_price) },
    { label: 'Terjual', align: 'right', render: (c) => `${Number(c.total_qty_sold || 0)}x` },
    { label: 'Total Hak Supplier', align: 'right', render: (c) => rupiah(c.total_supply) },
    {
      label: 'Status',
      align: 'center',
      render: (c) => (
        <Chip
          size="small"
          color={c.status === 'active' ? 'success' : 'default'}
          label={c.status === 'active' ? 'Aktif' : 'Nonaktif'}
        />
      )
    },
    {
      label: 'Aksi',
      align: 'center',
      render: (c) => (
        <IconButton size="small" onClick={() => setDialog({ type: 'edit', data: c })}>
          <IconEdit size={16} />
        </IconButton>
      )
    }
  ]

  const reportColumns = [
    {
      key: 'check',
      label: '',
      render: (r) => (
        <Checkbox
          size="small"
          disabled={r.settlement_status === 'settled'}
          checked={selected.includes(r.guid)}
          onChange={() => toggle(r.guid)}
        />
      )
    },
    { label: 'Tanggal', render: (r) => new Date(r.created_at).toLocaleString('id-ID') },
    { label: 'No. Trx Partner', render: (r) => r.partner_no_facture || '-' },
    { label: 'No. Trx Penyedia (Mirror)', render: (r) => r.mirror_no_facture || '-' },
    {
      label: 'Penyedia ↔ Partner',
      render: (r) => `${r.source_outlet_name} ↔ ${r.partner_outlet_name}`
    },
    { label: 'Produk', key: 'product_name' },
    { label: 'Qty', key: 'qty', align: 'right' },
    { label: 'Omzet Jual', align: 'right', render: (r) => rupiah(r.total_selling) },
    { label: 'Hak Penyedia', align: 'right', render: (r) => rupiah(r.total_supply) },
    { label: 'Untung Partner', align: 'right', render: (r) => rupiah(r.total_margin) },
    {
      label: 'Status',
      align: 'center',
      render: (r) => (
        <Chip
          size="small"
          color={r.settlement_status === 'settled' ? 'success' : 'warning'}
          label={
            r.settlement_status === 'settled'
              ? `Settle (${r.settlement_ref || 'OK'})`
              : 'Belum Settle'
          }
        />
      )
    }
  ]

  const settle = (mode) =>
    run(
      () => service.settle(selected, mode),
      (d) => `Berhasil settle ${d?.settled_count || 0} transaksi (Ref: ${d?.settlement_ref})`,
      'Gagal memproses settlement'
    )

  return (
    <PageShell title={`Pengaturan Koneksi Supplier — ${outletName}`}>
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Daftar Koneksi" />
        <Tab label="Secret Key Mitra" />
        <Tab label="Laporan & Settlement" />
      </Tabs>

      {tab === 0 && (
        <>
          <Stack direction="row" spacing={1.5} mb={2}>
            <TextField
              select
              size="small"
              label="Peran"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="all">Semua Koneksi</MenuItem>
              <MenuItem value="source">Sebagai Supplier</MenuItem>
              <MenuItem value="partner">Sebagai Mitra Penjual</MenuItem>
            </TextField>
            <Button startIcon={<IconRefresh size={16} />} onClick={load}>
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<IconPlus size={16} />}
              sx={{ ml: 'auto !important' }}
              onClick={() => setDialog({ type: 'create' })}
            >
              Hubungkan ke Mitra
            </Button>
          </Stack>
          <DataTable
            columns={connectionColumns}
            rows={connections || []}
            loading={loading}
            empty="Belum ada koneksi supplier & mitra."
          />
        </>
      )}

      {tab === 1 && (
        <Stack spacing={2} maxWidth={640}>
          <Typography variant="h6">Partner Secret Key — {outletName}</Typography>
          <Typography variant="body2" color="text.secondary">
            Berikan key ini hanya kepada outlet penyedia yang diizinkan menghubungkan produk ke
            outlet Anda.
          </Typography>
          <Alert severity="info">
            Tanpa Secret Key ini, outlet lain tidak dapat memasukkan atau menghubungkan produk ke
            katalog POS outlet Anda.
          </Alert>
          <TextField
            label="Partner Secret Key Aktif"
            value={partnerKey?.secret_key || (loading ? 'Memuat...' : '-')}
            InputProps={{ readOnly: true }}
          />
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              startIcon={<IconCopy size={16} />}
              disabled={!partnerKey?.secret_key}
              onClick={() => {
                navigator.clipboard.writeText(partnerKey.secret_key)
                notify('Partner Secret Key disalin ke clipboard', 'success')
              }}
            >
              Salin
            </Button>
            <Button
              variant="outlined"
              color="warning"
              startIcon={<IconKey size={16} />}
              onClick={() => setDialog({ type: 'key' })}
            >
              Regenerate
            </Button>
          </Stack>
        </Stack>
      )}

      {tab === 2 && (
        <>
          <Grid container spacing={1.5} mb={2}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Peran Outlet"
                value={filter.role}
                onChange={setF('role')}
              >
                <MenuItem value="all">Semua (Penyedia & Partner)</MenuItem>
                <MenuItem value="source">Sebagai Penyedia (Hak Saldo Masuk)</MenuItem>
                <MenuItem value="partner">Sebagai Partner (Kewajiban Setor)</MenuItem>
              </TextField>
            </Grid>
            {[
              ['start_date', 'Dari Tanggal'],
              ['end_date', 'Sampai Tanggal']
            ].map(([key, label]) => (
              <Grid key={key} size={{ xs: 6, sm: 3 }}>
                <TextField
                  type="date"
                  fullWidth
                  size="small"
                  label={label}
                  value={filter[key]}
                  onChange={setF(key)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            ))}
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Status Settlement"
                value={filter.status}
                onChange={setF('status')}
              >
                <MenuItem value="">Semua Status</MenuItem>
                <MenuItem value="unsettled">Belum Settle</MenuItem>
                <MenuItem value="settled">Sudah Settle</MenuItem>
              </TextField>
            </Grid>
            <Summary
              label="Total Omzet Penjualan Partner"
              value={summary.total_selling}
              note={`${summary.total_transactions} transaksi (${summary.total_qty} item)`}
            />
            <Summary
              label="Total Hak Penyedia (Harga Supply)"
              value={summary.total_supply}
              note={`Sudah Settle: ${rupiah(summary.settled_supply)}`}
            />
            <Summary
              label="Total Margin / Untung Partner"
              value={summary.total_margin}
              note="Akumulasi selisih harga jual - supply"
            />
            <Summary
              label="Belum Settle (Menunggu Saldo)"
              value={summary.unsettled_supply}
              note="Siap dicairkan ke Saldo Outlet / Manual"
            />
          </Grid>
          <Stack direction="row" spacing={1} mb={1.5} alignItems="center">
            <Typography variant="subtitle1" fontWeight={700} flex={1}>
              Rincian Transaksi & Settlement Supplier
            </Typography>
            <Button
              variant="contained"
              startIcon={<IconCash size={16} />}
              disabled={!selected.length}
              onClick={() => setDialog({ type: 'settle', data: 'xendit_transfer' })}
            >
              Transfer ke Saldo Outlet ({selected.length})
            </Button>
            <Button
              variant="outlined"
              disabled={!selected.length}
              onClick={() => setDialog({ type: 'settle', data: 'manual' })}
            >
              Tandai Settle Manual ({selected.length})
            </Button>
          </Stack>
          <DataTable
            columns={reportColumns}
            rows={report?.items || []}
            loading={loading}
            empty="Belum ada transaksi koneksi antar outlet."
          />
        </>
      )}

      {dialog?.type === 'create' && (
        <CreateConnectionDialog
          products={products || []}
          outlets={(outlets || []).filter((o) => o.guid !== outletId())}
          notify={notify}
          onClose={() => setDialog(null)}
          onSubmit={(payload) =>
            run(
              () => service.create(payload),
              'Produk berhasil dihubungkan ke mitra!',
              'Gagal membuat koneksi produk'
            )
          }
        />
      )}
      {dialog?.type === 'edit' && (
        <EditConnectionDialog
          connection={dialog.data}
          onClose={() => setDialog(null)}
          onSubmit={(guid, payload) =>
            run(
              () => service.update(guid, payload),
              'Koneksi produk diperbarui',
              'Gagal memperbarui koneksi'
            )
          }
        />
      )}
      {dialog?.type === 'key' && (
        <ConfirmDialog
          title="Buat Secret Key Baru?"
          text="Key lama otomatis tidak berlaku lagi."
          color="warning"
          confirmLabel="Regenerate"
          loading={busy}
          onClose={() => setDialog(null)}
          onConfirm={() =>
            run(
              service.regenerateKey,
              'Partner Secret Key baru berhasil dibuat',
              'Gagal memperbarui Partner Secret Key'
            )
          }
        />
      )}
      {dialog?.type === 'settle' && (
        <ConfirmDialog
          title={dialog.data === 'manual' ? 'Tandai Settle Manual?' : 'Transfer ke Saldo Outlet?'}
          text={`${selected.length} transaksi akan di-settle. Tindakan ini tidak bisa dibatalkan.`}
          confirmLabel="Proses"
          loading={busy}
          onClose={() => setDialog(null)}
          onConfirm={() => settle(dialog.data)}
        />
      )}
    </PageShell>
  )
}
