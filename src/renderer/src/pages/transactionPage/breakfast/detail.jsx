/* eslint-disable react/prop-types */
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, Grid, Paper, Stack, Typography } from '@mui/material'
import { IconPrinter } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import BookingService from '@renderer/services/bookingService'
import { loadPrinterSettings, printBlocks } from '../create/utils/printer'
import { useNotify } from '@renderer/utils/useNotify'
import { rupiah, tanggal } from '@renderer/utils/format'

const waktu = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (isNaN(date.getTime())) return String(value)
  return date.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
}

const voucherBlocks = (breakfast) => {
  const item = breakfast.transaction_item || {}
  const text = (value, style) => ({ type: 'text', text: String(value), ...style })
  const info = (label, value) => ({ type: 'info', label, value: String(value) })
  const claimed = breakfast.claim_status === 'claimed'
  return [
    text('BREAKFAST VOUCHER', { align: 'center', bold: true }),
    text(localStorage.getItem('outletPhone') || '', { align: 'center' }),
    { type: 'sep' },
    info('Voucher', breakfast.voucher_code || 'N/A'),
    info('Booking ID', item.booking_id || '-'),
    info('Transaksi', item.transaction?.transaction_no || '-'),
    info('Tamu', item.account_name || '-'),
    info('Tipe', item.name || '-'),
    info('Tanggal', tanggal(breakfast.breakfast_date)),
    info('Pax', `${breakfast.pax} / Claimed: ${breakfast.claimed_pax || 0}`),
    info('Harga', rupiah(item.price)),
    info('Status', claimed ? 'CLAIMED' : 'UNCLAIMED'),
    ...(claimed ? [info('Claimed', waktu(breakfast.claimed_at))] : []),
    ...(breakfast.verified_by_user
      ? [info('Verifikasi', breakfast.verified_by_user.full_name)]
      : []),
    { type: 'sep' },
    text('Thank you!', { align: 'center' })
  ]
}

const Card = ({ title, rows }) => (
  <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
    <Typography variant="h6" mb={1.5}>
      {title}
    </Typography>
    {rows.map(([label, value]) => (
      <Typography key={label} variant="body2" mb={0.75}>
        <strong>{label}:</strong> {value || '-'}
      </Typography>
    ))}
  </Paper>
)

const BreakfastDetailPage = () => {
  const { slug } = useParams()
  const navigate = useNavigate()
  const notify = useNotify()
  const service = BookingService()
  const { data: breakfast, loading } = useReport(() => service.getBreakfast(slug), [slug], {
    errorText: 'Gagal memuat voucher breakfast'
  })

  const item = breakfast?.transaction_item || {}
  const trx = item.transaction
  const user = breakfast?.verified_by_user
  const claimed = breakfast?.claim_status === 'claimed'

  const print = async () => {
    const printer = loadPrinterSettings()
    const result = await printBlocks(voucherBlocks(breakfast), printer, printer.paperSize || 'MM58')
    if (!result?.success) notify.error(null, result?.error || 'Gagal mencetak voucher')
  }

  return (
    <PageShell
      title="Breakfast Voucher"
      actions={
        <>
          <Button color="inherit" onClick={() => navigate('/transaction/breakfast')}>
            Kembali ke Daftar
          </Button>
          <Button
            variant="contained"
            startIcon={<IconPrinter size={18} />}
            disabled={!breakfast}
            onClick={print}
          >
            Cetak Voucher
          </Button>
        </>
      }
    >
      {!breakfast ? (
        <Typography align="center" color="text.secondary" py={5}>
          {loading ? 'Memuat...' : 'Data breakfast tidak ditemukan'}
        </Typography>
      ) : (
        <Stack spacing={2}>
          <Box display="flex" gap={1} flexWrap="wrap" alignItems="center">
            <Chip
              color={claimed ? 'success' : 'warning'}
              label={claimed ? 'Claimed' : 'Unclaimed'}
            />
            {trx && <Chip variant="outlined" label={trx.status} />}
            {breakfast.voucher_code && <Chip label={`Kode: ${breakfast.voucher_code}`} />}
            <Typography variant="caption" color="text.secondary">
              ID: {breakfast.id} | GUID: {breakfast.guid}
            </Typography>
          </Box>
          {claimed && (
            <Alert severity="success">
              Voucher sudah diklaim pada {waktu(breakfast.claimed_at)}
              {user && ` oleh ${user.full_name}`}
            </Alert>
          )}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Card
                title="Informasi Booking"
                rows={[
                  ['Booking ID', item.booking_id],
                  ['No. Transaksi', trx?.transaction_no],
                  ['Tipe Transaksi', item.transaction_type],
                  ['Tipe Order', trx?.type_order],
                  ['Extranet', trx?.extranet],
                  ['Pembayaran', trx?.paid_by],
                  ['Dibuat', waktu(breakfast.created_at)],
                  ['Diubah', waktu(breakfast.updated_at)]
                ]}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Card
                title="Informasi Tamu"
                rows={[
                  ['Nama Tamu', item.account_name],
                  ['No. Akun', item.account_no],
                  ['Tipe Kamar', item.name],
                  ['No. Kamar', item.no_room],
                  ['Check In', waktu(item.check_in)],
                  ['Check Out', waktu(item.check_out)],
                  ['Tanggal Kunjungan', waktu(item.visit_date)],
                  ['Dewasa', item.adult_qty],
                  ['Anak', item.child_qty]
                ]}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Card
                title="Verifikasi"
                rows={
                  claimed && user
                    ? [
                        ['Diverifikasi Oleh', user.full_name],
                        ['Username', user.username],
                        ['Email', user.email],
                        ['Telepon', user.phone],
                        ['Waktu Klaim', waktu(breakfast.claimed_at)],
                        ['Login Terakhir', waktu(user.last_login?.date)]
                      ]
                    : [['Status', 'Voucher belum diklaim']]
                }
              />
            </Grid>
          </Grid>
          <DataTable
            rows={[breakfast]}
            columns={[
              { label: 'Tanggal', key: 'date', render: (r) => tanggal(r.breakfast_date) },
              { label: 'Total Pax', key: 'pax' },
              { label: 'Pax Diklaim', key: 'claimed', render: (r) => r.claimed_pax || 0 },
              { label: 'Harga/Pax', key: 'price', render: () => rupiah(item.price) },
              { label: 'Sub Total', key: 'sub', render: () => rupiah(item.sub_total) },
              {
                label: 'Total',
                key: 'total',
                render: (r) => rupiah((item.price || 0) * r.pax)
              }
            ]}
          />
          {trx && (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Card
                  title="Ringkasan Transaksi"
                  rows={[
                    ['Sub Total', rupiah(trx.sub_total)],
                    ['Diskon', rupiah(trx.discount_nominal)],
                    ['Pajak', rupiah(trx.tax)],
                    ['Grand Total', rupiah(trx.grand_total)]
                  ]}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Card
                  title="Pembayaran"
                  rows={[
                    ['Tunai Dibayar', rupiah(trx.paid_cash)],
                    ['Kembalian', rupiah(trx.return_cash)],
                    ['Refund', rupiah(trx.refund_amount)],
                    ['Komisi', rupiah(trx.total_comission)],
                    ['Catatan', trx.notes]
                  ]}
                />
              </Grid>
            </Grid>
          )}
        </Stack>
      )}
    </PageShell>
  )
}

export default BreakfastDetailPage
