import { renderReceiptHTML } from '../components/receiptTemplate'

const STORAGE_KEY = 'pos_printer_settings'
const DEFAULTS = { mode: 'windows', printerName: '', ip: '', port: 9100, paperSize: '', cut: true }

export const loadPrinterSettings = () => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

export const savePrinterSettings = (settings) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))

/** Cetak blok struk sebagai ESC/POS; lewat driver bila sistem tidak mendukung */
export const printBlocks = async (blocks, printer, paperSize) => {
  try {
    const result = await window.api.printEscpos({ blocks, printer: { ...printer, paperSize } })
    if (!result?.unsupported) return result
    return await window.api.printOrderReceipt({
      contentHTML: renderReceiptHTML(blocks, paperSize),
      paperSize,
      copies: 1
    })
  } catch (error) {
    return { success: false, error: error.message }
  }
}
