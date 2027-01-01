/* eslint-disable react/prop-types */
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
  Grid,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import { angka, rupiah } from '@renderer/utils/format'
import { Stats } from '@renderer/pages/reportPage/shared/components'
import { SLIP_DEDUCTIONS, SLIP_EARNINGS, printFinanceReport, printSlip } from './print'

const EARNING_FIELDS = [
  ['commission', 'Komisi / Insentif'],
  ['overtime', 'Lembur'],
  ['other_earnings', 'Lain-lain']
]
const DEDUCTION_FIELDS = [
  ['cashbond', 'Cashbond'],
  ['uniform_depo', 'Depo Seragam'],
  ['salary_depo', 'Depo Gaji'],
  ['unpaid_bill', 'Bill Gantung'],
  ['cashier_minus', 'Minus Kasir'],
  ['other_deductions', 'Potongan Lain']
]

export const EditDialog = ({ row, setRow, onSave, busy }) => {
  if (!row) return null
  const money = ([key, label]) => (
    <Grid key={key} size={{ xs: 12, sm: 4 }}>
      <TextField
        fullWidth
        label={label}
        value={`Rp ${angka(row[key] || 0)}`}
        onChange={(e) => setRow({ ...row, [key]: Number(e.target.value.replace(/\D/g, '')) })}
      />
    </Grid>
  )
  return (
    <Dialog open onClose={() => !busy && setRow(null)} maxWidth="md" fullWidth>
      <DialogTitle>Input Manual Payroll: {row.employee_name}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={12}>
            <Typography color="primary">Penerimaan</Typography>
          </Grid>
          {EARNING_FIELDS.map(money)}
          <Grid size={12}>
            <Typography color="error">Potongan</Typography>
          </Grid>
          {DEDUCTION_FIELDS.map(money)}
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              label="Status"
              value={row.status || 'pending'}
              onChange={(e) => setRow({ ...row, status: e.target.value })}
            >
              <MenuItem value="pending">pending</MenuItem>
              <MenuItem value="published">published</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setRow(null)} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={onSave} disabled={busy}>
          Simpan Perubahan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const Line = ({ label, value, bold }) => (
  <Stack direction="row" justifyContent="space-between">
    <Typography variant="body2" fontWeight={bold ? 700 : 400}>
      {label}
    </Typography>
    <Typography variant="body2" fontWeight={bold ? 700 : 400}>
      {rupiah(value)}
    </Typography>
  </Stack>
)

export const SlipDialog = ({ slip, onClose }) => {
  if (!slip) return null
  const { header, earnings, deductions } = slip
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle align="center">SLIP GAJI</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2">
          <b>{header.employee_name}</b> • {header.position}
        </Typography>
        <Typography variant="body2" mb={2}>
          Periode {header.period} • Tgl cetak {header.date}
        </Typography>
        <Typography fontWeight={700}>PENERIMAAN</Typography>
        {SLIP_EARNINGS.map(([key, label]) => (
          <Line key={key} label={label} value={earnings[key]} />
        ))}
        <Line label="Total Penerimaan" value={earnings.total} bold />
        <Typography fontWeight={700} mt={2}>
          POTONGAN
        </Typography>
        {SLIP_DEDUCTIONS.map(([key, label]) => (
          <Line key={key} label={label} value={deductions[key]} />
        ))}
        {(slip.late_detail?.details || []).map((d, i) => (
          <Typography key={i} variant="caption" display="block" color="error" pl={2}>
            • {d.date || '-'}: {d.minutes}m ({d.check_in || '-'}) —{' '}
            {d.is_free_pass ? 'Dispensasi' : rupiah(d.deduction)}
          </Typography>
        ))}
        <Line label="Total Potongan" value={deductions.total} bold />
        <Typography variant="h5" color="primary" align="right" mt={2}>
          THP {rupiah(slip.net_salary)}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => printSlip(slip)}>Cetak</Button>
        <Button variant="contained" onClick={onClose}>
          Tutup
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const HeadRow = ({ labels }) => (
  <TableHead>
    <TableRow>
      {labels.map((label) => (
        <TableCell key={label}>{label}</TableCell>
      ))}
    </TableRow>
  </TableHead>
)

export const ReportDialog = ({ report, onClose }) => {
  if (!report) return null
  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        Laporan Transfer Finance - {report.period} • Total {rupiah(report.total_transfer)}
      </DialogTitle>
      <DialogContent dividers>
        <Table size="small">
          <HeadRow
            labels={['Nama', 'Alias', 'Bank', 'No. Rekening', 'Atas Nama', 'Gaji Bersih', 'Status']}
          />
          <TableBody>
            {(report.details || []).map((r, i) => (
              <TableRow key={i}>
                <TableCell>{r.name}</TableCell>
                <TableCell>{r.alias}</TableCell>
                <TableCell>{r.bank}</TableCell>
                <TableCell>{r.account_number}</TableCell>
                <TableCell>{r.account_name}</TableCell>
                <TableCell>{rupiah(r.net_salary)}</TableCell>
                <TableCell>{r.status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tutup</Button>
        <Button variant="contained" onClick={() => printFinanceReport(report)}>
          Cetak / Simpan PDF
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const PreviewDialog = ({ open, data, period, busy, onClose, onGenerate }) => {
  if (!open) return null
  const rows = data?.employees || data?.items || []
  const ready = data?.ready_to_generate || 0
  return (
    <Dialog open onClose={() => !busy && onClose()} maxWidth="lg" fullWidth>
      <DialogTitle>Preview Estimasi Payroll • {period}</DialogTitle>
      <DialogContent dividers>
        {!data ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {data.zero_salary_count > 0 && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                {data.zero_salary_count} karyawan dengan gaji pokok Rp 0 akan dilewati.
              </Alert>
            )}
            {!ready && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Tidak ada karyawan yang siap digenerate. Atur gaji pokok dulu, atau payroll periode
                ini sudah dibuat.
              </Alert>
            )}
            <Stats
              items={[
                [
                  'Total Karyawan',
                  data.total_employees,
                  `${ready} siap • ${data.already_generated || 0} sudah ada`
                ],
                ['Total Gaji Pokok', rupiah(data.total_basic_salary)],
                ['Estimasi Tunjangan', rupiah(data.total_allowance)],
                ['Estimasi Gaji Bersih', rupiah(data.total_net_salary)]
              ]}
            />
            <TableContainer sx={{ maxHeight: 360 }}>
              <Table size="small" stickyHeader>
                <HeadRow
                  labels={[
                    'No',
                    'Nama',
                    'Jabatan',
                    'Gaji Pokok',
                    'Hadir',
                    'Tunjangan',
                    'Pot. Telat',
                    'Estimasi Net',
                    'Status'
                  ]}
                />
                <TableBody>
                  {rows.map((e, i) => (
                    <TableRow key={e.employee_id || i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{e.employee_name}</TableCell>
                      <TableCell>{e.position}</TableCell>
                      <TableCell>
                        {e.basic_salary > 0 ? rupiah(e.basic_salary) : 'Rp 0 (belum diatur)'}
                      </TableCell>
                      <TableCell>{e.total_hadir} hari</TableCell>
                      <TableCell>{rupiah(e.total_allowance)}</TableCell>
                      <TableCell>{rupiah(e.late_deduction)}</TableCell>
                      <TableCell>{rupiah(e.estimated_net_salary)}</TableCell>
                      <TableCell>
                        <Chip size="small" label={e.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={onGenerate} disabled={busy || !ready}>
          {busy ? 'Memproses...' : `Konfirmasi & Generate (${ready} karyawan)`}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
