/* eslint-disable react/prop-types */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { IconCalendarEvent, IconCheck, IconListCheck, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { Section } from '@renderer/pages/reportPage/shared/components'
import { useNotify } from '@renderer/utils/useNotify'
import { rupiah, angka } from '@renderer/utils/format'
import { dateKey } from '@renderer/utils/calendar'
import { addDays, canAccessFinance, useFinance } from './useFinance'

const PRIORITY = {
  1: ['error', 'Prioritas 1 (Wajib Hari Ini)'],
  2: ['warning', 'Prioritas 2 (Sedang)'],
  3: ['default', 'Prioritas 3 (Bisa Ditunda)']
}
const STATUS = {
  scheduled: ['primary', 'Terjadwal'],
  deferred: ['warning', 'Digeser'],
  paid: ['success', 'Telah Dibayar']
}

const chip = ([color, label]) => <Chip size="small" color={color} label={label} />

const Picker = ({ expenses, date: initialDate, onClose, onSave }) => {
  const [selected, setSelected] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('ALL')
  const [date, setDate] = useState(initialDate)
  const [priority, setPriority] = useState('2')
  const categories = [...new Set(expenses.map((e) => e.category))]
  const keyword = search.toLowerCase()
  const rows = expenses.filter(
    (e) =>
      (category === 'ALL' || e.category === category) &&
      `${e.title} ${e.applicant} ${e.category} ${e.outletName}`.toLowerCase().includes(keyword)
  )
  const toggle = (guid) =>
    setSelected((prev) => (prev.includes(guid) ? prev.filter((g) => g !== guid) : [...prev, guid]))

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Pilih Tagihan dari Pengeluaran</DialogTitle>
      <DialogContent dividers>
        <Stack direction="row" gap={1.5} mb={2}>
          <TextField
            fullWidth
            size="small"
            placeholder="Cari deskripsi, pemohon, atau kategori..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <TextField
            select
            size="small"
            label="Kategori"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="ALL">Semua Kategori</MenuItem>
            {categories.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        <DataTable
          rows={rows}
          empty="Tidak ada tagihan"
          columns={[
            {
              label: '',
              key: 'check',
              render: (r) => (
                <Checkbox checked={selected.includes(r.guid)} onChange={() => toggle(r.guid)} />
              )
            },
            { label: 'Tgl', key: 'date' },
            { label: 'Outlet', key: 'outletName' },
            { label: 'Keperluan', key: 'title' },
            { label: 'Kategori', key: 'category' },
            { label: 'Nominal', align: 'right', render: (r) => rupiah(r.nominal) }
          ]}
        />
        <Stack direction="row" gap={1.5} mt={2}>
          <TextField
            type="date"
            size="small"
            label="Jadwalkan untuk Tanggal Pencairan"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ minWidth: 260 }}
          />
          <TextField
            select
            size="small"
            label="Tingkat Prioritas Kas"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            sx={{ minWidth: 260 }}
          >
            {Object.entries(PRIORITY).map(([value, [, label]]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button
          variant="contained"
          disabled={!selected.length || !date}
          onClick={() => onSave(selected, date, priority)}
        >
          Jadwalkan {selected.length} Tagihan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const FinanceSchedulerPage = () => {
  const navigate = useNavigate()
  const notify = useNotify()
  const finance = useFinance()
  const today = dateKey(new Date())
  const [date, setDate] = useState(today)
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [picking, setPicking] = useState(false)
  const [confirm, setConfirm] = useState(null)

  if (!canAccessFinance()) {
    return (
      <PageShell title="Disbursement Scheduler">
        <Alert severity="error">Halaman ini khusus Finance, Owner, GM, atau Manager.</Alert>
      </PageShell>
    )
  }

  const { limit, expenses, isPaid } = finance
  const dayItems = expenses
    .filter((e) => e.schedule?.scheduled_date === date)
    .map((e) => ({ ...e, status: isPaid(e) ? 'paid' : e.schedule.status }))
  const keyword = search.toLowerCase()
  const rows = dayItems.filter(
    (e) =>
      (status === 'ALL' || e.status === status) &&
      `${e.title} ${e.applicant} ${e.category} ${e.outletName}`.toLowerCase().includes(keyword)
  )
  const total = dayItems.reduce((sum, e) => sum + e.nominal, 0)
  const paidTotal = dayItems.filter((e) => e.status === 'paid').reduce((s, e) => s + e.nominal, 0)
  const over = limit.useLimit && total > limit.dailyLimit
  const queue = expenses.filter((e) => !isPaid(e))

  const autoShift = () => {
    const unpaid = dayItems.filter((e) => e.status !== 'paid')
    let sum = unpaid.reduce((acc, e) => acc + e.nominal, 0)
    if (sum <= limit.dailyLimit) return notify.success('Kas keluar masih dalam batas limit')
    const moving = [...unpaid]
      .sort((a, b) => Number(b.schedule.priority) - Number(a.schedule.priority))
      .filter((e) => {
        if (sum <= limit.dailyLimit || e.schedule.priority === '1') return false
        sum -= e.nominal
        return true
      })
    if (!moving.length) {
      return notify.warning('Semua tagihan berprioritas 1. Geser manual bila perlu.')
    }
    const next = addDays(date, 1)
    finance.saveSchedules(
      Object.assign({}, ...moving.map((e) => finance.deferred(e, next, `Auto-shift ke ${next}`)))
    )
    notify.success(`${moving.length} tagihan digeser ke ${next}`)
  }

  return (
    <PageShell
      title="Disbursement Scheduler"
      toolbar={
        <>
          <TextField
            select
            size="small"
            label="Outlet"
            value={finance.outlet}
            onChange={(e) => finance.setOutlet(e.target.value)}
            sx={{ minWidth: 240 }}
          >
            <MenuItem value="all">Semua Outlet</MenuItem>
            {finance.outlets.map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            type="date"
            size="small"
            label="Tanggal Jadwal Bayar"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Button onClick={() => setDate(today)}>Hari Ini</Button>
          <Button onClick={() => setDate(addDays(today, 1))}>Besok</Button>
        </>
      }
      actions={
        <>
          <Button
            variant="outlined"
            startIcon={<IconCalendarEvent size={18} />}
            onClick={() => navigate('/finance/calendar')}
          >
            Tampilan Kalender
          </Button>
          <Button
            variant="contained"
            startIcon={<IconListCheck size={18} />}
            onClick={() => setPicking(true)}
          >
            Pilih dari Pengeluaran
          </Button>
        </>
      }
    >
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" gap={3} alignItems="center" flexWrap="wrap">
          <FormControlLabel
            control={
              <Switch
                checked={limit.useLimit}
                onChange={(e) => finance.setLimit({ ...limit, useLimit: e.target.checked })}
              />
            }
            label="Target limit harian"
          />
          {limit.useLimit && (
            <TextField
              size="small"
              label="Limit (Rp)"
              value={angka(limit.dailyLimit)}
              onChange={(e) =>
                finance.setLimit({
                  ...limit,
                  dailyLimit: Number(e.target.value.replace(/\D/g, ''))
                })
              }
            />
          )}
          <Stack flex={1} minWidth={240}>
            <Typography variant="h5" color={over ? 'error.main' : 'success.main'}>
              Total Terjadwal: {rupiah(total)}
            </Typography>
            {limit.useLimit && limit.dailyLimit > 0 && (
              <>
                <LinearProgress
                  variant="determinate"
                  color={over ? 'error' : 'success'}
                  value={Math.min(100, (total / limit.dailyLimit) * 100)}
                />
                <Typography variant="caption">
                  {over
                    ? `+${rupiah(total - limit.dailyLimit)} Overlimit`
                    : `Sisa ${rupiah(limit.dailyLimit - total)}`}
                </Typography>
              </>
            )}
          </Stack>
          {over && (
            <Button color="error" variant="outlined" onClick={autoShift}>
              Auto-Geser Kelebihan ke Besok
            </Button>
          )}
        </Stack>
      </Paper>

      <Section
        title={`Rencana Kas Keluar: ${date} · ${dayItems.length} tagihan · Dibayar ${rupiah(paidTotal)}`}
        action={
          <Stack direction="row" gap={1}>
            <TextField
              select
              size="small"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="ALL">Semua</MenuItem>
              {Object.entries(STATUS).map(([value, [, label]]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              placeholder="Cari tagihan/vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Stack>
        }
      >
        <DataTable
          loading={finance.loading}
          rows={rows}
          empty={`Belum ada pengeluaran yang dijadwalkan untuk tanggal ${date}.`}
          columns={[
            {
              label: 'Pengeluaran & Pemohon',
              render: (r) => (
                <>
                  <Typography variant="body2" fontWeight={700}>
                    {r.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {r.outletName} · {r.applicant} {r.date && `· Diajukan ${r.date}`}
                  </Typography>
                </>
              )
            },
            { label: 'Kategori', key: 'category' },
            { label: 'Nominal', align: 'right', render: (r) => rupiah(r.nominal) },
            {
              label: 'Prioritas',
              render: (r) => chip(PRIORITY[r.schedule.priority] || PRIORITY[2])
            },
            { label: 'Status', render: (r) => chip(STATUS[r.status] || STATUS.scheduled) },
            { label: 'Catatan', render: (r) => r.schedule.notes || '-' },
            {
              label: 'Aksi Finance',
              align: 'center',
              render: (r) => (
                <Stack direction="row" gap={0.5} justifyContent="center">
                  {r.status !== 'paid' && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      onClick={() => setConfirm({ type: 'shift', item: r })}
                    >
                      Ke Besok
                    </Button>
                  )}
                  <Tooltip
                    title={r.status === 'paid' ? 'Batalkan Status Bayar' : 'Tandai Telah Dibayar'}
                  >
                    <IconButton
                      color={r.status === 'paid' ? 'success' : 'default'}
                      onClick={() => setConfirm({ type: 'paid', item: r })}
                    >
                      <IconCheck size={18} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Keluarkan dari Jadwal">
                    <IconButton
                      color="error"
                      onClick={() => finance.saveSchedules({ [r.guid]: null })}
                    >
                      <IconTrash size={18} />
                    </IconButton>
                  </Tooltip>
                </Stack>
              )
            }
          ]}
        />
      </Section>

      <Section
        title={`Antrean Pengeluaran (${queue.length} tagihan)`}
        action={
          <Button size="small" onClick={finance.reload}>
            Segarkan Data
          </Button>
        }
      >
        <DataTable
          loading={finance.loading}
          rows={queue.slice(0, 25)}
          empty="Tidak ada antrean pengeluaran yang perlu dijadwalkan."
          columns={[
            { label: 'Tgl Pengajuan', key: 'date' },
            { label: 'Outlet', key: 'outletName' },
            { label: 'Keperluan', key: 'title' },
            { label: 'Pemohon', key: 'applicant' },
            { label: 'Kategori', key: 'category' },
            { label: 'Nominal', align: 'right', render: (r) => rupiah(r.nominal) },
            {
              label: 'Status Pengajuan',
              render: (r) =>
                chip(
                  r.serverStatus === 1
                    ? ['warning', 'Pending']
                    : r.serverStatus === 2
                      ? ['success', 'Approved']
                      : ['default', `Status ${r.serverStatus}`]
                )
            },
            {
              label: 'Jadwalkan Kas',
              align: 'center',
              render: (r) => (
                <Stack direction="row" gap={1} justifyContent="center">
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => finance.saveSchedules(finance.scheduled(r.guid, date))}
                  >
                    + Hari Ini
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() =>
                      finance.saveSchedules(finance.scheduled(r.guid, addDays(date, 1)))
                    }
                  >
                    + Besok
                  </Button>
                </Stack>
              )
            }
          ]}
        />
      </Section>

      {picking && (
        <Picker
          expenses={queue}
          date={date}
          onClose={() => setPicking(false)}
          onSave={(guids, target, priority) => {
            finance.saveSchedules(
              Object.assign({}, ...guids.map((g) => finance.scheduled(g, target, priority)))
            )
            setPicking(false)
            notify.success(`${guids.length} tagihan dijadwalkan ke ${target}`)
          }}
        />
      )}
      {confirm && (
        <ConfirmDialog
          title={confirm.type === 'shift' ? 'Geser ke Besok' : 'Ubah Status Bayar'}
          text={
            confirm.type === 'shift'
              ? `Tanggal pengeluaran "${confirm.item.title}" juga diubah di modul Pengeluaran. Lanjutkan?`
              : `Status pengeluaran "${confirm.item.title}" (${rupiah(confirm.item.nominal)}) diubah di modul Pengeluaran. Lanjutkan?`
          }
          onConfirm={() => {
            const run = confirm.type === 'shift' ? finance.shiftToTomorrow : finance.togglePaid
            run(confirm.item)
            setConfirm(null)
          }}
          onClose={() => setConfirm(null)}
        />
      )}
    </PageShell>
  )
}

export default FinanceSchedulerPage
