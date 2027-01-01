/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QRCodeSVG } from 'qrcode.react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@mui/material'
import { IconFileTypePdf, IconPrinter } from '@tabler/icons-react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import ReceiptService from '@renderer/services/receiptService'
import PosService from '@renderer/services/posService'
import { buildTransactionReceiptHTML, resolveOutlet } from './receiptTemplate'

const countKey = (id) => `receipt_print_count_${id}`

// Catatan cetak lokal + backend, sama seperti web
const recordPrint = (posService, trx, trxId, count) => {
  localStorage.setItem(countKey(trxId), String(count))

  let user = {}
  try {
    user = JSON.parse(localStorage.getItem('userLogin') || '{}')?.user || {}
  } catch {
    user = {}
  }
  const cashier = user.full_name || 'Kasir'

  let logs = {}
  try {
    logs = JSON.parse(localStorage.getItem('dmb_print_logs') || '{}')
  } catch {
    logs = {}
  }
  const now = new Date().toISOString()
  logs[trxId] = {
    count,
    lastPrintedAt: now,
    transaction_no: trx.transaction_no || '-',
    outlet_id: trx.outlet_id || localStorage.getItem('outletGuid'),
    cashier,
    customer: trx.reservation_name || trx.customer_name || '-',
    grand_total: trx.grand_total || 0,
    history: [...(logs[trxId]?.history || []), { timestamp: now, cashier, type: 'Struk Thermal' }]
  }
  localStorage.setItem('dmb_print_logs', JSON.stringify(logs))

  if (trx.guid) {
    posService
      .logPrint(trx.guid, {
        user_id: localStorage.getItem('userId'),
        user_full_name: cashier
      })
      .catch((error) => console.warn('Log cetak gagal:', error.message))
  }
}

const ReceiptDialog = ({ trx, onClose }) => {
  const notifier = useNotifier()
  const receiptService = ReceiptService()
  const posService = PosService()

  const trxId = String(trx.guid || trx.id || trx.transaction_no || '')
  const [settings, setSettings] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [count, setCount] = useState(() => Number(localStorage.getItem(countKey(trxId)) || 0))

  useEffect(() => {
    const load = async () => {
      try {
        const res = await receiptService.getReceiptSettings({
          merchant_id: resolveOutlet(trx).guid
        })
        setSettings(res?.data || receiptService.getCachedReceiptSettings())
      } catch {
        setSettings(receiptService.getCachedReceiptSettings())
      }
    }
    load()
  }, [])

  const limit = settings?.printLimit ? Number(settings.maxPrintCount) || 1 : 0
  const limitReached = limit > 0 && count >= limit
  const codepin = trx.codepin_guid || trx.transaction_item?.[0]?.codepin_guid

  const html =
    settings === undefined
      ? ''
      : buildTransactionReceiptHTML(trx, settings, {
          qrSvg: codepin
            ? renderToStaticMarkup(
                <QRCodeSVG value={`https://satu.dmbapp.cloud/guest-pin/${codepin}`} size={90} />
              )
            : ''
        })

  const notifyError = (description) =>
    notifier.show({ message: 'Gagal', description, severity: 'error' })

  const print = async () => {
    setBusy(true)
    try {
      const result = await window.api.printOrderReceipt({
        contentHTML: html,
        paperSize: settings?.paperSize || 'MM58',
        copies: 1
      })
      if (!result?.success) return notifyError(result?.error || 'Gagal mencetak struk')

      if (trxId) {
        recordPrint(posService, trx, trxId, count + 1)
        setCount(count + 1)
      }
    } catch (error) {
      notifyError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const savePdf = async () => {
    setBusy(true)
    try {
      const result = await window.api.saveReceiptPdf({
        html,
        paperSize: settings?.paperSize || 'MM58',
        fileName: `Struk-${trx.transaction_no || 'DMB'}.pdf`
      })
      if (!result?.success && !result?.canceled) notifyError(result?.error)
    } catch (error) {
      notifyError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Preview Struk</DialogTitle>
      <DialogContent dividers sx={{ bgcolor: 'grey.100' }}>
        {limit > 0 && (
          <Alert severity={limitReached ? 'error' : 'info'} sx={{ mb: 1.5 }}>
            {limitReached
              ? `Batas cetak struk tercapai (${count}/${limit} kali).`
              : `Batasan cetak: ${count}/${limit} kali`}
          </Alert>
        )}
        {html ? (
          <Box
            component="iframe"
            title="Preview Struk"
            srcDoc={html}
            onLoad={(e) => {
              const height = e.target.contentDocument?.body?.scrollHeight
              if (height) e.target.style.height = `${height + 16}px`
            }}
            sx={{
              display: 'block',
              width: settings?.paperSize === 'MM80' ? 300 : 220,
              minHeight: 360,
              mx: 'auto',
              border: 'none',
              bgcolor: '#fff',
              boxShadow: 2
            }}
          />
        ) : (
          <Box textAlign="center" py={6}>
            <CircularProgress />
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Tutup
        </Button>
        <Button
          variant="outlined"
          startIcon={<IconFileTypePdf size={16} />}
          disabled={!html || busy}
          onClick={savePdf}
        >
          Simpan PDF
        </Button>
        <Button
          variant="contained"
          startIcon={<IconPrinter size={16} />}
          disabled={!html || busy || limitReached}
          onClick={print}
        >
          Print
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ReceiptDialog
