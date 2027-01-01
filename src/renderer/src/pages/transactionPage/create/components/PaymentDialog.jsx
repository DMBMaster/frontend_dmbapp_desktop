/* eslint-disable react/prop-types */
import {
  Autocomplete,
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
  TextField,
  Typography
} from '@mui/material'
import {
  IconBuildingBank,
  IconCash,
  IconCreditCard,
  IconQrcode,
  IconUpload
} from '@tabler/icons-react'
import { useDropzone } from 'react-dropzone'
import { formatRupiah } from '@renderer/utils/myFunctions'

const METHODS = [
  { id: 'Cash', label: 'Tunai', icon: IconCash },
  { id: 'bank_transfer', label: 'Transfer Bank', icon: IconBuildingBank },
  { id: 'debit_credit', label: 'Debit / Kredit', icon: IconCreditCard },
  { id: 'qris', label: 'QRIS', icon: IconQrcode }
]
const QUICK_CASH = [20000, 50000, 100000, 200000, 500000]

const ProofUpload = ({ file, uploading, onUpload }) => {
  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'image/*': [] },
    multiple: false,
    onDrop: (files) => files[0] && onUpload(files[0])
  })

  return (
    <Box
      {...getRootProps()}
      sx={{
        p: 2,
        border: '1px dashed',
        borderColor: 'divider',
        borderRadius: 2,
        textAlign: 'center',
        cursor: 'pointer'
      }}
    >
      <input {...getInputProps()} />
      {uploading ? <CircularProgress size={20} /> : <IconUpload size={20} />}
      <Typography variant="body2" color="text.secondary">
        {file ? file.name : 'Upload bukti pembayaran (opsional)'}
      </Typography>
    </Box>
  )
}

const PaymentDialog = ({ pos }) => {
  const { payment, setPaymentField, totals, loading } = pos
  const total = totals.payable

  const field = (key, label, props = {}) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={payment[key]}
      onChange={(e) => setPaymentField(key, e.target.value)}
      {...props}
    />
  )

  const setCash = (value) => {
    const digits = String(value).replace(/\D/g, '')
    setPaymentField('amountPaid', digits ? String(Number(digits)) : '')
  }

  return (
    <Dialog open onClose={() => pos.setPaymentOpen(false)} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" fontWeight={800}>
              Pembayaran
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Pilih metode dan lengkapi rincian transaksi
            </Typography>
          </Box>
          <Box textAlign="right">
            <Typography variant="caption" color="text.secondary">
              TOTAL TAGIHAN
            </Typography>
            <Typography variant="h4" fontWeight={800} color="primary.main">
              {formatRupiah(total)}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2}>
          {METHODS.map(({ id, label, icon: Icon }) => (
            <Grid key={id} size={{ xs: 6, sm: 3 }}>
              <Button
                fullWidth
                variant={payment.method === id ? 'contained' : 'outlined'}
                onClick={() => setPaymentField('method', id)}
                sx={{ py: 1.5, flexDirection: 'column', gap: 0.5 }}
              >
                <Icon size={22} />
                {label}
              </Button>
            </Grid>
          ))}

          {payment.method === 'Cash' && (
            <>
              <Grid size={12}>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Chip label="Uang Pas" color="primary" onClick={() => setCash(total)} />
                  {QUICK_CASH.filter((v) => v >= total).map((v) => (
                    <Chip key={v} label={formatRupiah(v)} onClick={() => setCash(v)} />
                  ))}
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  autoFocus
                  label="Uang Diterima"
                  value={payment.amountPaid ? formatRupiah(payment.amountPaid) : ''}
                  onChange={(e) => setCash(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && pos.submit('PAID')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Box sx={{ p: 1.5, bgcolor: 'grey.100', borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    {pos.paidNumber < total ? 'Kurang' : 'Kembalian'}
                  </Typography>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color={pos.paidNumber < total ? 'error.main' : 'success.main'}
                  >
                    {formatRupiah(pos.paidNumber < total ? total - pos.paidNumber : pos.change)}
                  </Typography>
                </Box>
              </Grid>
            </>
          )}

          {payment.method === 'bank_transfer' && (
            <>
              <Grid size={{ xs: 12, sm: 4 }}>
                {field('bankRecipient', 'Bank Tujuan *', {
                  select: true,
                  children: pos.bankOptions.map((bank) => (
                    <MenuItem key={bank.guid || bank.id} value={bank.name || bank.bank_name}>
                      {bank.name || bank.bank_name}
                    </MenuItem>
                  ))
                })}
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>{field('senderName', 'Nama Pengirim *')}</Grid>
              <Grid size={{ xs: 12, sm: 4 }}>{field('referenceNumber', 'Nomor Referensi *')}</Grid>
            </>
          )}

          {payment.method === 'debit_credit' && (
            <>
              <Grid size={{ xs: 12, sm: 6 }}>
                {field('cardType', 'Jenis Kartu (BCA/Mandiri/Visa/Master) *')}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>{field('approvalCode', 'Approval Code *')}</Grid>
              <Grid size={{ xs: 12, sm: 6 }}>{field('traceNumber', 'Trace Number *')}</Grid>
              <Grid size={{ xs: 12, sm: 6 }}>{field('referenceNumber', 'Nomor Referensi *')}</Grid>
            </>
          )}

          {payment.method !== 'Cash' && (
            <Grid size={12}>
              <ProofUpload
                file={payment.uploadImage}
                uploading={loading.upload}
                onUpload={pos.uploadProof}
              />
            </Grid>
          )}

          <Grid size={12}>
            <Autocomplete
              multiple
              size="small"
              value={pos.selectedEmployees}
              options={pos.employees}
              onChange={(_e, value) => pos.setSelectedEmployees(value)}
              getOptionLabel={(o) => o.employee_name || o.name || ''}
              isOptionEqualToValue={(a, b) => a.guid === b.guid}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label={pos.commissionActive ? 'Penerima Komisi Penjualan' : 'Karyawan'}
                />
              )}
            />
          </Grid>

          {!pos.customer && (
            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                label="Nama Pelanggan"
                value={pos.customerName}
                onChange={(e) => pos.setCustomerName(e.target.value)}
              />
            </Grid>
          )}
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="Catatan Pelanggan"
              value={pos.notes}
              onChange={(e) => pos.setNotes(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="Catatan Internal"
              value={pos.notesInternal}
              onChange={(e) => pos.setNotesInternal(e.target.value)}
            />
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={() => pos.setPaymentOpen(false)}>
          Batal
        </Button>
        <Button
          variant="contained"
          color="success"
          size="large"
          disabled={loading.submit || loading.upload}
          onClick={() => pos.submit('PAID')}
        >
          {loading.submit ? <CircularProgress size={22} color="inherit" /> : 'Proses Pembayaran'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default PaymentDialog
