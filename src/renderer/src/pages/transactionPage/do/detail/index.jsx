/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Box,
  Button,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import { IconPrinter, IconReceipt } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { tanggal } from '@renderer/utils/format'
import { escapeHtml as h, printDocument } from '@renderer/utils/printDocument'
import {
  loadPrinterSettings,
  printBlocks
} from '@renderer/pages/transactionPage/create/utils/printer'
import DoStatus from '../status'

const doDate = (order) => tanggal(order.date_created?.date || order.date_created)

const a4Html = (order) => {
  const inv = order.invoice || {}
  const rows = (order.products || [])
    .map(
      (p, i) => `<tr><td>${i + 1}</td><td>${h(p.product_detail?.product_name)}</td>
        <td>${h(p.product_detail?.qty)}</td><td>${h(p.product_detail?.satuan || 'Pcs')}</td>
        <td>${h(p.notes)}</td></tr>`
    )
    .join('')
  const sign = ['Issued by', 'Approved by', 'Delivered by', 'Received by']
  return `<h2>Delivery Order ( Surat Jalan )</h2>
    <div class="cols"><table class="plain">
      <tr><td>${h(inv.from_company_name)}</td></tr><tr><td>${h(inv.from_company_phone)}</td></tr>
      <tr><td>${h(inv.from_company_address)}</td></tr><tr><td><br/><b>Pelanggan</b></td></tr>
      <tr><td>${h(inv.to_company_name)}</td></tr><tr><td>${h(inv.to_company_phone)}</td></tr>
      <tr><td>${h(inv.to_company_address)}</td></tr>
      <tr><td>Alamat Lengkap : ${h(order.address)}</td></tr>
    </table><table class="plain" style="width:auto">
      <tr><td>Nomor DO</td><td>: ${h(order.no)}</td></tr>
      <tr><td>Tanggal DO</td><td>: ${h(doDate(order))}</td></tr>
      <tr><td>No Faktur</td><td>: ${h(inv.invoice_number)}</td></tr>
    </table></div>
    <table class="grid"><thead><tr><th>No.</th><th>Nama Item</th><th>Qty</th><th>Unit</th>
      <th>Remark</th></tr></thead><tbody>${rows}</tbody></table>
    <br/><table class="grid sign"><thead><tr>${sign.map((s) => `<th>${s}</th>`).join('')}</tr></thead>
      <tbody><tr>${sign.map(() => '<td></td>').join('')}</tr>
      <tr>${sign.map(() => '<td style="height:auto">Nama :<br/>Tanggal :</td>').join('')}</tr>
      </tbody></table>`
}

const thermalBlocks = (order) => {
  const center = (text, style) => ({ type: 'text', align: 'center', text, ...style })
  const sep = { type: 'sep' }
  return [
    center(localStorage.getItem('outletName') || '', { bold: true, big: true }),
    center(localStorage.getItem('outletPhone') || ''),
    sep,
    center('Surat Jalan ( DO )', { bold: true }),
    { type: 'info', label: 'No DO', value: order.no || '-' },
    { type: 'info', label: 'No Faktur', value: order.invoice?.invoice_number || '-' },
    { type: 'info', label: 'Tgl DO', value: doDate(order) },
    { type: 'info', label: 'Pelanggan', value: order.invoice?.to_company_name || '-' },
    sep,
    ...(order.products || []).map((p) => ({
      type: 'text',
      text: `${p.product_detail?.qty} x ${p.product_detail?.product_name}`
    })),
    sep,
    ...['Admin', 'Verifikator', 'Pengirim', 'Penerima'].flatMap((role) => [
      center(role),
      { type: 'text', text: '\n\n' },
      center('(..................)')
    ])
  ]
}

const Party = ({ label, name, extra }) => (
  <Grid size={{ xs: 12, md: 6 }}>
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography fontWeight={700}>{name || '-'}</Typography>
      <Typography variant="body2">{extra}</Typography>
    </Paper>
  </Grid>
)

export const DeliveryOrderDetailPage = () => {
  const { id } = useParams()
  const service = TradeService()
  const notifier = useNotifier()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    service
      .getDeliveryOrder(id)
      .then(setOrder)
      .catch((error) => console.error('Gagal memuat DO:', error))
      .finally(() => setLoading(false))
  }, [id])

  const thermal = async () => {
    const printer = loadPrinterSettings()
    const result = await printBlocks(thermalBlocks(order), printer, printer.paperSize || 'MM58')
    if (!result.success) {
      notifier.show({ message: 'Gagal', description: result.error, severity: 'error' })
    }
  }

  return (
    <PageShell title={`Detail Surat Jalan ${order?.no || ''}`}>
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !order ? (
        <Typography textAlign="center" py={6}>
          Surat jalan tidak ditemukan
        </Typography>
      ) : (
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h6"># {order.no}</Typography>
              <Typography variant="body2" color="text.secondary">
                {doDate(order)}
              </Typography>
            </Box>
            <DoStatus status={order.status} />
          </Stack>
          <Grid container spacing={2}>
            <Party label="From" name={order.invoice?.from_company_name} />
            <Party label="To" name={order.invoice?.to_company_name} extra={order.address} />
          </Grid>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nama</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell>No. Faktur</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(order.products || []).map((p, i) => (
                <TableRow key={p.id || i}>
                  <TableCell>{p.product_detail?.product_name}</TableCell>
                  <TableCell align="right">{p.product_detail?.qty}</TableCell>
                  <TableCell>{p.product_detail?.satuan || 'Pcs'}</TableCell>
                  <TableCell>{order.invoice?.invoice_number}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button variant="outlined" startIcon={<IconReceipt size={16} />} onClick={thermal}>
              Cetak Surat Jalan Thermal
            </Button>
            <Button
              variant="contained"
              startIcon={<IconPrinter size={16} />}
              onClick={() => printDocument(`Surat Jalan - ${order.no || ''}`, a4Html(order))}
            >
              Cetak Surat Jalan
            </Button>
          </Stack>
        </Stack>
      )}
    </PageShell>
  )
}
