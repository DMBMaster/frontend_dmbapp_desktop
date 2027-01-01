import { formatRupiah } from '@renderer/utils/myFunctions'

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const getDefaultSettings = () => ({
  paperSize: 'MM58',
  showBusinessName: true,
  showOutletName: true,
  showAddress: true,
  showCity: false,
  showProvince: false,
  showCountry: false,
  showEmail: false,
  showPhone: false,
  customHeaderText: false,
  headerText: '',
  showNoteNumber: true,
  showTransactionTime: true,
  showOrderNumber: true,
  showCashierPaymentName: true,
  showCustomer: true,
  showOrderType: false,
  showTableNumber: false,
  showUnitPrice: true,
  showNotes: true,
  customFooterText: false,
  footerText: ''
})

/**
 * Build thermal-style Check-Out (CO) receipt HTML.
 *
 * order shape:
 *   transactionNo, createdAt, bookingDate, outletCategoryId,
 *   cashierName, reservationName, noPolisi,
 *   outletName, businessName, outletAddress, city, province, country, email, phone,
 *   items: [{ name, qty, price, subTotal }],
 *   subTotal, discountNominal, grandTotal,
 *   status, paidBy, paidCash, returnCash,
 *   printCount, lastPrintedBy, lastPrintedAt
 */
export const buildCOReceiptHTML = (order, receiptSettings = {}) => {
  const settings = { ...getDefaultSettings(), ...(receiptSettings || {}) }
  const paperWidth = settings.paperSize === 'MM80' ? 360 : 280

  const toNumber = (value) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }

  const fmtNum = (amount) => formatRupiah(toNumber(amount))

  const sumRow = (label, value, bold = false) =>
    `<div class="sum-row${bold ? ' sum-bold' : ''}"><span class="sum-label">${label}</span><span class="sum-colon">:</span><span class="sum-value">${value}</span></div>`

  // Header lines
  const headerLines = []
  if (settings.customHeaderText && settings.headerText) {
    headerLines.push(
      `<div class="header-addr">${escapeHtml(settings.headerText).replace(/\n/g, '<br/>')}</div>`
    )
  } else {
    if (settings.showBusinessName && order.businessName) {
      headerLines.push(`<div class="header-name">${escapeHtml(order.businessName)}</div>`)
    }
    if (settings.showOutletName && order.outletName) {
      headerLines.push(`<div class="header-addr">${escapeHtml(order.outletName)}</div>`)
    }
    if (settings.showAddress && order.outletAddress) {
      headerLines.push(`<div class="header-addr">${escapeHtml(order.outletAddress)}</div>`)
    }
    if (settings.showCity && order.city) {
      headerLines.push(`<div class="header-addr">${escapeHtml(order.city)}</div>`)
    }
    if (settings.showProvince && order.province) {
      headerLines.push(`<div class="header-addr">${escapeHtml(order.province)}</div>`)
    }
    if (settings.showCountry && order.country) {
      headerLines.push(`<div class="header-addr">${escapeHtml(order.country)}</div>`)
    }
    if (settings.showEmail && order.email) {
      headerLines.push(`<div class="header-addr">${escapeHtml(order.email)}</div>`)
    }
    if (settings.showPhone && order.phone) {
      headerLines.push(`<div class="header-addr">${escapeHtml(order.phone)}</div>`)
    }
  }

  // Transaction date: hotel (outletCategoryId=1) uses bookingDate, others use createdAt
  const rawDate =
    order.outletCategoryId === '1' || order.outletCategoryId === 1
      ? order.bookingDate || order.createdAt
      : order.createdAt || order.bookingDate
  const dateObj = rawDate ? new Date(rawDate) : new Date()
  const waktuStr = dateObj.toLocaleString('id-ID')

  // Info rows
  const infoRows = []
  if (settings.showNoteNumber && order.transactionNo) {
    infoRows.push(
      `<div class="info-row"><span class="info-label">No Nota</span><span class="info-colon">:</span><span>${escapeHtml(order.transactionNo)}</span></div>`
    )
  }
  if (settings.showTransactionTime) {
    infoRows.push(
      `<div class="info-row"><span class="info-label">Waktu</span><span class="info-colon">:</span><span>${waktuStr}</span></div>`
    )
  }
  if (settings.showCashierPaymentName && order.cashierName) {
    infoRows.push(
      `<div class="info-row"><span class="info-label">Kasir</span><span class="info-colon">:</span><span>${escapeHtml(order.cashierName)}</span></div>`
    )
  }
  if (settings.showCustomer && order.reservationName) {
    infoRows.push(
      `<div class="info-row"><span class="info-label">Customer</span><span class="info-colon">:</span><span>${escapeHtml(order.reservationName)}</span></div>`
    )
  }
  if (order.noPolisi && String(order.noPolisi).trim()) {
    infoRows.push(
      `<div class="info-row"><span class="info-label">No Polisi</span><span class="info-colon">:</span><span>${escapeHtml(order.noPolisi)}</span></div>`
    )
  }

  // Items HTML
  const items = Array.isArray(order.items) ? order.items : []
  const itemsHTML =
    items.length > 0
      ? items
          .map(
            (item) => `
        <div class="item-block">
          <div class="item-row">
            <span class="item-name">${escapeHtml(item.name)}</span>
          </div>
          <div class="item-row">
            <span class="item-qty">${toNumber(item.qty)}</span>
            <span style="flex:1;font-size:10px;color:#555"> x ${fmtNum(item.price)}</span>
            <span class="item-price">${fmtNum(item.subTotal ?? toNumber(item.qty) * toNumber(item.price))}</span>
          </div>
        </div>`
          )
          .join('')
      : `<div class="empty-items">Tidak ada item</div>`

  // Summary HTML
  let summaryHTML = ''
  summaryHTML += sumRow('Sub Total', fmtNum(order.subTotal))
  summaryHTML += sumRow('Diskon', fmtNum(order.discountNominal ?? 0))
  summaryHTML += `<div class="sep-dash"></div>`
  summaryHTML += sumRow('Grand Total', fmtNum(order.grandTotal), true)
  if (order.status === 'PAID' && order.paidBy === 'Cash') {
    summaryHTML += `<div class="sep-dash"></div>`
    summaryHTML += sumRow('Bayar', fmtNum(order.paidCash))
    summaryHTML += sumRow('Kembalian', fmtNum(order.returnCash ?? 0), true)
  }

  // Footer text
  const footerText =
    settings.customFooterText && settings.footerText
      ? settings.footerText
      : 'Terima kasih atas kunjungan Anda'

  // Print count info
  const printCountHTML =
    order.printCount > 0
      ? `<div style="font-size:9px;color:#666;font-style:italic;margin-bottom:4px;">Terakhir dicetak: ${escapeHtml(order.lastPrintedBy || '')} (${order.lastPrintedAt ? new Date(order.lastPrintedAt).toLocaleString('id-ID') : '-'})<br/>Total Cetak: ${order.printCount}x</div>`
      : ''

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    font-size: 12px;
    color: #111;
    background: #fff;
    width: ${paperWidth}px;
    padding: 12px 8px;
  }
  .header-name { font-size: 14px; font-weight: bold; text-align: center; margin-bottom: 2px; }
  .header-addr { font-size: 11px; text-align: center; line-height: 1.4; }
  .section-title { font-weight: bold; text-align: center; letter-spacing: 2px; margin: 4px 0; }
  .sep-dash { border-top: 1px dashed #333; margin: 6px 0; }
  .sep-bold { border-top: 2px solid #111; margin: 6px 0; }
  .info-row { display: flex; font-size: 11px; margin: 2px 0; }
  .info-label { min-width: 90px; }
  .info-colon { margin: 0 4px; }
  .item-block { margin: 4px 0; }
  .item-row { display: flex; align-items: flex-start; font-size: 11px; }
  .item-qty { min-width: 20px; font-weight: bold; }
  .item-name { flex: 1; font-weight: bold; word-break: break-word; }
  .item-price { min-width: 80px; text-align: right; font-weight: bold; }
  .empty-items { text-align: center; font-style: italic; color: #999; }
  .sum-row { display: flex; margin: 2px 0; font-size: 11px; }
  .sum-label { flex: 1; text-align: right; }
  .sum-colon { margin: 0 6px; }
  .sum-value { min-width: 90px; text-align: right; }
  .sum-bold { font-weight: bold; font-size: 12px; }
  .footer-section { text-align: center; margin-top: 10px; font-size: 11px; line-height: 1.6; }
</style>
</head>
<body>
  ${headerLines.length > 0 ? headerLines.join('') : `<div class="header-name">${escapeHtml(order.outletName || 'OUTLET')}</div>`}
  <div class="sep-bold"></div>
  <div class="section-title">CHECK OUT</div>
  <div class="sep-bold"></div>

  ${infoRows.join('')}

  <div class="sep-bold"></div>

  <div class="items-section">
    ${itemsHTML}
  </div>

  <div class="sep-bold"></div>

  <div class="summary-section">
    ${summaryHTML}
  </div>

  <div class="sep-bold"></div>
  <div class="footer-section">
    ${printCountHTML}
    ${escapeHtml(footerText).replace(/\n/g, '<br/>')}
  </div>
</body>
</html>`
}
