/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import { IconArrowUpRight } from '@tabler/icons-react'
import { useNavigate } from 'react-router-dom'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import SettingService from '@renderer/services/settingService'
import { outletId, rupiah } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { ReloadButton, Stats } from '@renderer/pages/reportPage/shared/components'
import { usePaged, useReport } from '@renderer/pages/reportPage/shared/hooks'

const BANKS = [
  'BCA',
  'Mandiri',
  'BNI',
  'BRI',
  'BSI',
  'CIMB Niaga',
  'Permata',
  'Danamon',
  'BTN',
  'OCBC',
  'Panin',
  'Maybank'
]
const EMPTY = { amount: '', bank: '', account: '' }

const isPending = (r) => String(r.status).toUpperCase() === 'PENDING'
const isFailed = (r) => /FAIL|REJECT|CANCEL|EXPIRE/i.test(String(r.status))
const amountOf = (r) => Number(r.result || r.nominal || 0)
const referenceOf = (r) =>
  `${r.type === 'OUT' ? 'WD' : 'TRX'}-${String(r.id || '')
    .substring(0, 8)
    .toUpperCase()}`

const StatusChip = ({ row }) => (
  <Chip
    size="small"
    color={isPending(row) ? 'warning' : isFailed(row) ? 'error' : 'success'}
    label={row.status || 'completed'}
  />
)

const BalancePage = () => {
  const service = SettingService()
  const notify = useNotify()
  const navigate = useNavigate()
  const [tab, setTab] = useState(0)
  const [detail, setDetail] = useState(null)
  const [form, setForm] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    async () => {
      const [balance, contract, history] = await Promise.all([
        service.getBalance(outletId()),
        service.getContract(outletId()).catch(() => null),
        service.getBalanceHistory(outletId())
      ])
      return {
        balance: Number(balance?.data?.current_balance || 0),
        contract: contract?.data,
        history: history?.data || []
      }
    },
    [],
    { enabled: Boolean(outletId()), errorText: 'Gagal memuat saldo' }
  )

  const balance = data?.balance || 0
  const history = data?.history || []
  const incomes = history.filter((h) => h.type === 'IN' || h.type === 'INCOME')
  const payouts = history.filter((h) => h.type === 'OUT')
  const sum = (list) => list.reduce((s, r) => s + amountOf(r), 0)
  const done = (list) => list.filter((r) => !isPending(r) && !isFailed(r))
  const paged = usePaged(tab === 0 ? incomes : payouts, 10)
  const contract = data?.contract
  const fee = contract
    ? contract.type_fee === 'percentage'
      ? `Komisi DMB ${contract.service_fee || 0}% per transaksi`
      : `Komisi DMB ${rupiah(contract.service_fee)} per transaksi`
    : 'Saldo booking masuk setelah rekon admin'

  const set = (patch) => {
    setConfirming(false)
    setForm((f) => ({ ...f, ...patch }))
  }
  const nominal = Number(form?.amount || 0)
  const valid = form && nominal > 0 && nominal <= balance && form.bank && form.account

  const withdraw = async () => {
    if (!confirming) return setConfirming(true)
    setBusy(true)
    try {
      await service.requestPayout({
        merchant_id: outletId(),
        nominal,
        bank_name: form.bank,
        account_number: form.account
      })
      notify.success('Permintaan penarikan dana berhasil dikirim')
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal mengajukan penarikan')
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <PageShell
      title="Saldo Outlet"
      actions={
        <>
          <ReloadButton onClick={reload} loading={loading} />
          <Button
            variant="contained"
            color="secondary"
            startIcon={<IconArrowUpRight size={18} />}
            disabled={loading || balance <= 0}
            onClick={() => {
              setConfirming(false)
              setForm(EMPTY)
            }}
          >
            Tarik Dana
          </Button>
        </>
      }
    >
      <Stats
        items={[
          ['Saldo Tersedia', rupiah(balance), fee, 'primary.main'],
          ['Total Pemasukan', rupiah(sum(done(incomes))), null, 'success.main'],
          ['Total Penarikan', rupiah(sum(done(payouts))), null, 'error.main'],
          ['Penarikan Pending', rupiah(sum(payouts.filter(isPending))), null, 'warning.main']
        ]}
      />
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="History Pemasukan" />
        <Tab label="History Penarikan" />
      </Tabs>
      <DataTable
        columns={[
          { label: 'Waktu', render: (r) => r.created_at || '-' },
          { label: 'Referensi', render: referenceOf },
          {
            label: 'Keterangan',
            render: (r) => (r.type === 'OUT' ? r.bank_name || 'Penarikan Dana' : 'Booking Revenue')
          },
          { label: 'Jumlah', align: 'right', render: (r) => rupiah(amountOf(r)) },
          { label: 'Status', align: 'center', render: (r) => <StatusChip row={r} /> },
          {
            label: 'Aksi',
            align: 'right',
            render: (r) => (
              <Button size="small" onClick={() => setDetail(r)}>
                Detail
              </Button>
            )
          }
        ]}
        rows={paged.rows}
        loading={loading}
        empty="Belum ada riwayat"
        pagination={paged.pagination}
      />

      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {detail?.type === 'OUT' ? 'Detail Penarikan Dana' : 'Detail Pemasukan Booking'}
        </DialogTitle>
        {detail && (
          <DialogContent dividers>
            <Typography variant="h5" fontWeight={700} mb={2}>
              {rupiah(amountOf(detail))}
            </Typography>
            {[
              ['Nomor Referensi', referenceOf(detail)],
              ['Waktu', detail.created_at],
              ['Status', detail.status],
              ['Nominal Kotor', rupiah(detail.nominal)],
              ['Biaya Layanan', rupiah(detail.service_fee)],
              ['ID Transaksi', detail.trx_id]
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <Typography key={label} variant="body2" display="flex" gap={2} mb={0.75}>
                  <span style={{ flex: 1 }}>{label}</span>
                  <b>{value}</b>
                </Typography>
              ))}
          </DialogContent>
        )}
        <DialogActions>
          {detail?.trx_id && (
            <Button onClick={() => navigate(`/transaction/detail/${detail.trx_id}`)}>
              Lihat Transaksi
            </Button>
          )}
          <Button onClick={() => setDetail(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Tarik Dana</DialogTitle>
        {form && (
          <DialogContent dividers>
            <Stack gap={2}>
              <TextField
                label="Jumlah Penarikan (Rp)"
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value.replace(/\D/g, '') })}
                error={nominal > balance}
                helperText={`Saldo tersedia: ${rupiah(balance)}`}
              />
              <TextField
                select
                label="Nama Bank"
                value={form.bank}
                onChange={(e) => set({ bank: e.target.value })}
              >
                {BANKS.map((bank) => (
                  <MenuItem key={bank} value={bank}>
                    {bank}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Nomor Rekening"
                value={form.account}
                onChange={(e) => set({ account: e.target.value.replace(/\D/g, '') })}
              />
              {confirming && (
                <Typography color="warning.main">
                  Kirim {rupiah(nominal)} ke {form.bank} {form.account}? Periksa lagi, lalu tekan
                  Ya, Ajukan.
                </Typography>
              )}
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={withdraw} disabled={busy || !valid}>
            {confirming ? 'Ya, Ajukan' : 'Ajukan Penarikan'}
          </Button>
        </DialogActions>
      </Dialog>
    </PageShell>
  )
}

export default BalancePage
