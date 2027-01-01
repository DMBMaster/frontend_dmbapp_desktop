/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Box,
  Button,
  CircularProgress,
  Divider,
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
import { angka, tanggal } from '@renderer/utils/format'
import { printDocument } from '@renderer/utils/printDocument'
import {
  loadPrinterSettings,
  printBlocks
} from '@renderer/pages/transactionPage/create/utils/printer'
import InvoiceStatus from '../status'
import { invoiceA4Html, invoiceSummary, invoiceThermalBlocks } from './print'

const Party = ({ label, name, lines }) => (
  <Grid size={{ xs: 12, md: 6 }}>
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography fontWeight={700}>{name || '-'}</Typography>
      {lines.filter(Boolean).map((line, i) => (
        <Typography key={i} variant="body2">
          {line}
        </Typography>
      ))}
    </Paper>
  </Grid>
)

const Total = ({ label, value, bold }) => (
  <Stack direction="row" justifyContent="space-between">
    <Typography fontWeight={bold ? 800 : 400}>{label}</Typography>
    <Typography fontWeight={bold ? 800 : 600}>{value}</Typography>
  </Stack>
)

export const InvoiceDetailPage = () => {
  const { id } = useParams()
  const service = TradeService()
  const notifier = useNotifier()
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    service
      .getInvoiceDetail(id)
      .then(setInvoice)
      .catch((error) => console.error('Gagal memuat faktur:', error))
      .finally(() => setLoading(false))
  }, [id])

  const thermal = async () => {
    const printer = loadPrinterSettings()
    const result = await printBlocks(
      invoiceThermalBlocks(invoice),
      printer,
      printer.paperSize || 'MM58'
    )
    if (!result.success) {
      notifier.show({ message: 'Gagal', description: result.error, severity: 'error' })
    }
  }

  const summary = invoice && invoiceSummary(invoice)

  return (
    <PageShell title={`Detail Faktur ${invoice?.invoice_number || ''}`}>
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !invoice ? (
        <Typography textAlign="center" py={6}>
          Faktur tidak ditemukan
        </Typography>
      ) : (
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h6"># {invoice.invoice_number}</Typography>
              <Typography variant="body2" color="text.secondary">
                {tanggal(invoice.transaction_date)}
              </Typography>
            </Box>
            <InvoiceStatus status={invoice.status} />
          </Stack>
          <Grid container spacing={2}>
            <Party
              label="From"
              name={invoice.from_company_name}
              lines={[
                invoice.from_company_email,
                invoice.from_company_address,
                invoice.from_company_phone
              ]}
            />
            <Party
              label="To"
              name={invoice.to_company_name}
              lines={[
                invoice.to_company_email,
                invoice.to_company_address,
                invoice.to_company_phone
              ]}
            />
          </Grid>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nama</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell align="right">Harga / unit</TableCell>
                <TableCell align="right">Sub Total</TableCell>
                <TableCell>No. SO</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {summary.lines.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell align="right">{item.qty}</TableCell>
                  <TableCell>{item.satuan ?? 'Pcs'}</TableCell>
                  <TableCell align="right">{angka(item.price)}</TableCell>
                  <TableCell align="right">{angka(item.sub_total)}</TableCell>
                  <TableCell>{item.no_so}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Stack spacing={0.5} sx={{ ml: 'auto !important', minWidth: 300 }}>
            <Total label="Sub Total:" value={angka(invoice.sum_sub_total)} />
            {summary.discount > 0 && (
              <Total label={`${summary.discountLabel}:`} value={angka(summary.discount)} />
            )}
            <Total label="VAT:" value={angka(invoice.sum_tax)} />
            <Divider />
            <Total label="Grand Total:" value={angka(invoice.sum_grand_total)} bold />
          </Stack>
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button variant="outlined" startIcon={<IconReceipt size={16} />} onClick={thermal}>
              Print Thermal
            </Button>
            <Button
              variant="contained"
              startIcon={<IconPrinter size={16} />}
              onClick={() =>
                printDocument(`Faktur - ${invoice.invoice_number || ''}`, invoiceA4Html(invoice))
              }
            >
              Cetak Invoice
            </Button>
          </Stack>
        </Stack>
      )}
    </PageShell>
  )
}
