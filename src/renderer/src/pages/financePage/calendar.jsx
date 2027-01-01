import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconCalendarTime, IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { shortMoney } from '@renderer/pages/reportPage/shared/charts'
import { rupiah } from '@renderer/utils/format'
import { dateKey, monthKey } from '@renderer/utils/calendar'
import { canAccessFinance, useFinance } from './useFinance'

const FinanceCalendarPage = () => {
  const navigate = useNavigate()
  const finance = useFinance()
  const [month, setMonth] = useState(() => new Date())
  const [openDate, setOpenDate] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const today = dateKey(new Date())

  if (!canAccessFinance()) {
    return (
      <PageShell title="Kalender Kas Keluar">
        <Alert severity="error">Halaman ini khusus Finance, Owner, GM, atau Manager.</Alert>
      </PageShell>
    )
  }

  const byDate = {}
  finance.expenses.forEach((e) => {
    const date = e.schedule?.scheduled_date || e.date
    if (!date) return
    const paid = finance.isPaid(e)
    const day = (byDate[date] = byDate[date] || { items: [], unpaid: 0, paid: 0 })
    day.items.push({ ...e, paid })
    day[paid ? 'paid' : 'unpaid'] += e.nominal
  })

  const monthItems = Object.entries(byDate)
    .filter(([date]) => date.startsWith(monthKey(month)))
    .flatMap(([, day]) => day.items)
  const summary = (label, list, color) => (
    <Chip
      color={color}
      variant="outlined"
      label={`${label}: ${list.length} (${shortMoney(list.reduce((s, e) => s + e.nominal, 0))})`}
    />
  )

  // Kalender dimulai hari Minggu dan diisi sampai penuh satu minggu
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Array.from(
    { length: Math.ceil((first.getDay() + length) / 7) * 7 },
    (_, i) => new Date(month.getFullYear(), month.getMonth(), i - first.getDay() + 1)
  )
  const shift = (step) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1))
  const { limit } = finance

  return (
    <PageShell
      title="Kalender Kas Keluar"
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
          <Stack direction="row" alignItems="center">
            <IconButton onClick={() => shift(-1)}>
              <IconChevronLeft size={18} />
            </IconButton>
            <Typography variant="h6" minWidth={170} textAlign="center">
              {month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </Typography>
            <IconButton onClick={() => shift(1)}>
              <IconChevronRight size={18} />
            </IconButton>
            <Button onClick={() => setMonth(new Date())}>Bulan Ini</Button>
          </Stack>
        </>
      }
      actions={
        <Button
          variant="outlined"
          startIcon={<IconCalendarTime size={18} />}
          onClick={() => navigate('/finance/scheduler')}
        >
          Tampilan Scheduler
        </Button>
      }
    >
      <Stack direction="row" gap={1} mb={2} flexWrap="wrap" alignItems="center">
        {summary('Pengajuan', monthItems, 'primary')}
        {summary(
          'Terjadwal',
          monthItems.filter((e) => !e.paid),
          'warning'
        )}
        {summary(
          'Terbayar',
          monthItems.filter((e) => e.paid),
          'success'
        )}
        {limit.useLimit && limit.dailyLimit > 0 && (
          <Chip label={`Target Limit: ${rupiah(limit.dailyLimit)} / hari`} />
        )}
        {finance.loading && <CircularProgress size={20} />}
      </Stack>
      <Box display="grid" gridTemplateColumns="repeat(7, 1fr)" gap={0.75}>
        {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
          <Typography key={d} variant="caption" fontWeight={700} textAlign="center">
            {d}
          </Typography>
        ))}
        {cells.map((cell) => {
          const key = dateKey(cell)
          const day = byDate[key]
          const over = limit.useLimit && limit.dailyLimit > 0 && day?.unpaid > limit.dailyLimit
          return (
            <Box
              key={key}
              onClick={() => setOpenDate(key)}
              sx={{
                minHeight: 100,
                p: 0.75,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: key === today ? 'primary.main' : over ? 'error.main' : 'divider',
                opacity: cell.getMonth() === month.getMonth() ? 1 : 0.4,
                cursor: 'pointer',
                '&:hover': { bgcolor: 'action.hover' }
              }}
            >
              <Typography variant="caption" fontWeight={700}>
                {cell.getDate()}
              </Typography>
              {day && (
                <>
                  {day.unpaid > 0 && (
                    <Typography
                      variant="caption"
                      display="block"
                      fontWeight={700}
                      color={over ? 'error.main' : 'warning.main'}
                    >
                      {shortMoney(day.unpaid)}
                    </Typography>
                  )}
                  {day.paid > 0 && (
                    <Typography variant="caption" display="block" color="success.main">
                      ✓ {shortMoney(day.paid)}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {day.items.length} tagihan
                  </Typography>
                </>
              )}
            </Box>
          )
        })}
      </Box>

      {openDate && (
        <Dialog open onClose={() => setOpenDate(null)} maxWidth="md" fullWidth>
          <DialogTitle>Kas Keluar {openDate}</DialogTitle>
          <DialogContent dividers>
            <DataTable
              rows={byDate[openDate]?.items || []}
              empty="Tidak ada tagihan pada tanggal ini."
              columns={[
                {
                  label: 'Pengeluaran',
                  render: (r) => `${r.title} · ${r.outletName} · ${r.applicant}`
                },
                { label: 'Nominal', align: 'right', render: (r) => rupiah(r.nominal) },
                {
                  label: 'Status',
                  render: (r) => (
                    <Chip
                      size="small"
                      color={r.paid ? 'success' : 'warning'}
                      label={r.paid ? 'Telah Dibayar' : 'Terjadwal'}
                    />
                  )
                },
                {
                  label: 'Aksi',
                  align: 'center',
                  render: (r) => (
                    <Stack direction="row" gap={1} justifyContent="center">
                      {!r.paid && (
                        <Button
                          size="small"
                          color="warning"
                          onClick={() => setConfirm({ type: 'shift', item: r })}
                        >
                          Ke Besok
                        </Button>
                      )}
                      <Button size="small" onClick={() => setConfirm({ type: 'paid', item: r })}>
                        {r.paid ? 'Batalkan Bayar' : 'Tandai Dibayar'}
                      </Button>
                    </Stack>
                  )
                }
              ]}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDate(null)}>Tutup</Button>
          </DialogActions>
        </Dialog>
      )}
      {confirm && (
        <ConfirmDialog
          title={confirm.type === 'shift' ? 'Geser ke Besok' : 'Ubah Status Bayar'}
          text={`Perubahan pada "${confirm.item.title}" (${rupiah(confirm.item.nominal)}) juga disimpan di modul Pengeluaran. Lanjutkan?`}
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

export default FinanceCalendarPage
