// Struk transaksi, disamakan dengan versi web (transaction/history/Receipt.jsx).
// Isi struk disusun sekali sebagai daftar blok, lalu dipakai oleh preview/PDF
// (renderReceiptHTML) dan cetak ESC/POS (main/services/escpos.service.js).

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const num = (value) => new Intl.NumberFormat('id-ID').format(Number(value) || 0)

const dateTime = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  return isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
}

const dateOnly = (value) => {
  const date = new Date(value)
  return isNaN(date.getTime())
    ? String(value).split(' ')[0]
    : date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const clock = (value) =>
  new Date(value).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })

const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback
  } catch {
    return fallback
  }
}

/** Identitas outlet milik transaksi (bisa berbeda dari outlet yang aktif) */
export const resolveOutlet = (trx = {}) => {
  const activeGuid = localStorage.getItem('outletGuid')
  const target = String(trx.outlet_id || trx.outlet?.guid || trx.outlet?.id || activeGuid)
  const found = readJson('outlets', [])
    .map((o) => o.outlet || o)
    .find((o) => [o.guid, o.id].filter(Boolean).map(String).includes(target))
  const isActive = target === activeGuid

  const pick = (keys, storageKey) =>
    keys.map((k) => found?.[k]).find(Boolean) ||
    (isActive && localStorage.getItem(storageKey)) ||
    keys.map((k) => trx.outlet?.[k]).find(Boolean) ||
    ''
  const clean = (v) => (v === 'null' || v === 'undefined' ? '' : v)

  return {
    guid: found?.guid || trx.outlet?.guid || target,
    name: clean(pick(['outlet_name', 'name'], 'outletName')) || 'DMB',
    address: clean(pick(['outlet_address', 'address'], 'outletAddress')),
    phone: clean(pick(['outlet_phone', 'phone'], 'outletPhone')),
    email: clean(pick(['outlet_email', 'email'], 'outletEmail')),
    city: clean(pick(['city', 'outlet_city'], 'outletCity')),
    province: clean(pick(['province', 'outlet_province'], 'outletProvince')),
    country: clean(pick(['country', 'outlet_country'], 'outletCountry')),
    business_name: clean(pick(['business_name'], 'businessName')),
    logo: clean(pick(['logo', 'outlet_logo'], 'outletLogo')),
    categoryId: trx.outlet?.category_id ?? localStorage.getItem('outletCategoryId')
  }
}

const SEP = { type: 'sep' }
const DOUBLE_SEP = { type: 'sep', char: '=' }
const line = (text, style = {}) => ({ type: 'text', text: String(text), ...style })
const center = (text, style) => line(text, { align: 'center', ...style })
const info = (label, value) => ({ type: 'info', label, value: String(value) })
const row = (left, right, style = {}) => ({ type: 'row', left, right, ...style })
const money = (label, value, style) => row(label, `Rp ${num(value)}`, style)

export const buildReceiptBlocks = (trx, settings, { qrImage = '' } = {}) => {
  const s = (key, fallback = true) => settings?.[key] ?? fallback
  const outlet = resolveOutlet(trx)
  const items = trx.transaction_item || []
  const category = String(outlet.categoryId)
  const isHotel = category === '1'
  const isSpa = category === '3'
  const parts = []

  // ── Header ──
  if (s('showLogo') && outlet.logo) parts.push({ type: 'logo', src: outlet.logo })
  if (s('showBusinessName') && outlet.business_name && outlet.business_name !== outlet.name) {
    parts.push(center(outlet.business_name, { bold: true }))
  }
  if (s('showOutletName')) parts.push(center(outlet.name, { bold: true, big: true }))
  const header = [
    [s('showAddress'), outlet.address],
    [s('showCity', false), outlet.city],
    [s('showProvince', false), outlet.province],
    [s('showCountry', false), outlet.country],
    [s('showPhone'), outlet.phone],
    [s('showEmail', false), outlet.email],
    [s('customHeaderText', false), settings?.headerText]
  ]
  header.forEach(([show, text]) => show && text && parts.push(center(text)))
  parts.push(DOUBLE_SEP, center('BILL / STRUK', { bold: true }), SEP)

  // ── Info transaksi ──
  const date = isHotel ? trx.booking_date || trx.created_at : trx.created_at
  if (s('showNoteNumber')) parts.push(info('No Nota', trx.transaction_no || '-'))
  if (s('showTransactionTime')) parts.push(info('Tanggal', dateTime(date)))
  parts.push(info('Cetak', dateTime(new Date())))
  if (s('showOrderNumber') && trx.order_number) parts.push(info('No Urut', trx.order_number))
  if (s('showOrderType', false) && trx.type) parts.push(info('Tipe Order', trx.type))

  const checkIn = trx.check_in || trx.booking_date || items[0]?.check_in
  const checkOut = trx.check_out || items[0]?.check_out
  if (isHotel && checkIn) parts.push(info('Check-In', dateOnly(checkIn)))
  if (isHotel && checkOut) parts.push(info('Check-Out', dateOnly(checkOut)))
  const room = trx.no_room || trx.room_name || items[0]?.no_room
  if (room) parts.push(info(isSpa ? 'No.Kamar' : 'Kamar', room))
  if (s('showTableNumber', false) && trx.table_name) parts.push(info('No Meja', trx.table_name))

  const orderName =
    trx.order_by_name ||
    trx.order_by?.full_name ||
    trx.order_by?.name ||
    trx.created_by_name ||
    trx.cashier_name
  const cashier =
    trx.created_by_name ||
    trx.created_by?.full_name ||
    trx.created_by?.name ||
    trx.cashier_name ||
    trx.cashier?.full_name ||
    trx.cashier?.name ||
    trx.employee_name ||
    trx.user?.full_name ||
    trx.user?.name ||
    trx.user_fullname ||
    trx.user_name ||
    trx.payment?.[0]?.cashier_name ||
    trx.transaction_payment?.[0]?.cashier_name ||
    trx.order_by_name ||
    (typeof trx.created_by === 'string' && trx.created_by) ||
    '-'
  const customer = trx.customer_name || trx.guest?.[0]?.full_name || trx.reservation_name
  const servedBy = [trx, items[0] || {}]
    .flatMap((o) => [o.therapy_name, o.therapist_name, o.terapis, o.served_by])
    .find(Boolean)

  if (s('showCashierOrderName') && orderName) parts.push(info('Order', orderName))
  if (s('showCashierPaymentName')) parts.push(info('Kasir', cashier))
  if (s('showCustomer') && customer) parts.push(info('Tamu/Plg', customer))
  if (s('showServedBy') && servedBy) parts.push(info(isSpa ? 'Therapy' : 'Dilayani', servedBy))
  if (trx.no_polisi?.trim()) parts.push(info('No Polisi', trx.no_polisi))

  const explicitIn = trx.time_in || trx.jam_masuk
  const explicitOut = trx.time_out || trx.jam_keluar
  if (s('showCheckInOutTime', false) && (explicitIn || explicitOut)) {
    if (explicitIn) parts.push(info('Jam Masuk', explicitIn))
    if (explicitOut) parts.push(info('Jam Keluar', explicitOut))
  } else {
    const start = trx.checkin_time || items[0]?.checkin_time || trx.created_at
    const end =
      trx.checkout_time ||
      items[0]?.checkout_time ||
      (trx.status === 'PAID' ? trx.updated_at : null)
    const startMs = start ? new Date(start).getTime() : NaN
    const endMs = end ? new Date(end).getTime() : NaN
    const minutes = endMs > startMs ? Math.round((endMs - startMs) / 60000) : 0
    if (!isNaN(startMs)) parts.push(info('Jam Masuk', clock(start)))
    if (minutes > 0) parts.push(info('Jam Keluar', `${clock(end)} (${minutes} Menit)`))
  }
  parts.push(SEP)

  // ── Item ──
  const renderItem = (item) => {
    const qty = Number(item.qty || 1)
    const price = Number(item.price || item.sub_total || 0)
    const original = qty * price
    const total = Number(item.sub_total ?? original)
    const discNominal = Number(item.discount_nominal || 0)
    const discount =
      Number(item.discount || 0) ||
      Math.max(0, original - total) ||
      (item.discount_type === 'percentage'
        ? Math.round((original * discNominal) / 100)
        : discNominal)
    const name = [
      item.name || item.product_detail?.name || 'Item',
      item.variant_name && ` - ${item.variant_name}`,
      item.no_room && ` (Kmr ${item.no_room})`
    ]
      .filter(Boolean)
      .join('')

    const blocks = [line(name, { bold: true })]
    if (s('showExtras')) {
      ;(item.extras || []).forEach((extra) => {
        blocks.push(
          row(`+ ${extra.name}`, `${extra.qty} x Rp ${num(extra.price)}`, { indent: true })
        )
      })
    }
    const unit = s('showUnitPrice') ? ` x ${price === 0 ? 'FREE' : `Rp ${num(price)}`}` : ' x'
    blocks.push(row(`${qty}${unit}`, total === 0 ? 'FREE' : `Rp ${num(total)}`))
    if (discount > 0) {
      const percent =
        item.discount_type === 'percentage' && discNominal > 0 ? ` (${discNominal}%)` : ''
      blocks.push(row(`DISKON${percent}:`, `- Rp ${num(discount)}`, { indent: true }))
    }
    return blocks
  }

  const isExempt = (it) => Boolean(it.is_tax_exempt || it.product_detail?.is_tax_exempt)
  const exempt = items.filter(isExempt)
  const split = exempt.length > 0
  ;(split ? items.filter((it) => !isExempt(it)) : items).forEach((it) =>
    parts.push(...renderItem(it))
  )
  parts.push(SEP)

  // ── Ringkasan ──
  const tax = Number(trx.tax || 0)
  const pb2 = tax > 0 ? Math.round(tax * (0.05 / 0.1655)) : 0
  const sub = Number(trx.sub_total || 0)
  const grand = Number(trx.grand_total || 0)
  const rawDisc = Number(trx.discount || trx.discount_nominal || 0)
  const discount =
    trx.discount_type === 'percentage' && !trx.discount
      ? Math.round((sub * rawDisc) / 100)
      : rawDisc
  const discountLabel = trx.discount_type === 'percentage' ? `Diskon (${rawDisc}%)` : 'Diskon'
  const pbRows = () => {
    parts.push(money('PB2 (5%)', pb2), money('PB1 (11%)', tax - pb2))
  }

  if (split) {
    const exemptTotal = exempt.reduce(
      (sum, it) => sum + Number(it.sub_total ?? Number(it.qty || 1) * Number(it.price || 0)),
      0
    )
    const taxable = Math.max(0, sub - discount - exemptTotal)
    parts.push(money('Sub Total', taxable))
    if (discount > 0) parts.push(row(discountLabel, `- Rp ${num(discount)}`))
    if (tax > 0 && (isSpa || !trx.tax_name)) pbRows()
    parts.push(SEP, money('Total Bill', taxable + tax, { bold: true }), SEP)
    exempt.forEach((it) => parts.push(...renderItem(it)))
    parts.push(SEP, money('Total Item', exemptTotal, { bold: true }), SEP)
  } else {
    if (sub !== grand) parts.push(money('Subtotal', sub))
    if (discount > 0) parts.push(row(discountLabel, `- Rp ${num(discount)}`))
    if (Array.isArray(trx.tax_details) && trx.tax_details.length > 0) {
      trx.tax_details.forEach((t) =>
        parts.push(money(t.name || t.tax_name || 'Pajak', t.amount || t.value))
      )
    } else if (tax > 0) {
      if (isSpa || !trx.tax_name) pbRows()
      else parts.push(money(`Pajak (${trx.tax_name})`, tax))
    } else if (grand > sub) {
      parts.push(money('Pajak / Service', grand - sub))
    }
    if (trx.service_charge > 0) parts.push(money('Service', trx.service_charge))
  }

  parts.push(money(split ? 'Grand Total' : 'TOTAL', grand || sub, { bold: true, big: true }))
  if (trx.total_paid > 0) parts.push(money(trx.paid_by || 'Dibayar', trx.total_paid))
  if (trx.status === 'PAID' && trx.paid_by === 'Cash' && (trx.return_cash > 0 || split)) {
    parts.push(money('Kembali', trx.return_cash))
  }
  parts.push(SEP)

  // ── Footer ──
  if (s('showNotes') && trx.notes) parts.push(line(`Catatan: ${trx.notes}`))
  if (s('customFooterText', false)) {
    if (settings?.footerText) parts.push(center(settings.footerText))
  } else {
    parts.push(center('Terima kasih atas\nkunjungan Anda!'))
  }
  if (qrImage) {
    parts.push(center('Scan Cek Kunci / PIN Mandiri:', { bold: true }))
    parts.push({ type: 'qr', image: qrImage })
  } else if (s('customQR', false) && settings?.qrLink) {
    if (settings.qrTitle) parts.push(center(settings.qrTitle))
    parts.push(center(settings.qrLink))
  }

  return parts
}

const blockHTML = (b) => {
  const cls = [b.bold && 'bold', b.big && 'big', b.indent && 'indent', b.align]
    .filter(Boolean)
    .join(' ')
  if (b.type === 'sep') return `<div class="sep${b.char === '=' ? ' double' : ''}"></div>`
  if (b.type === 'logo') {
    return `<div class="center"><img class="logo" src="${escapeHtml(b.src)}"/></div>`
  }
  if (b.type === 'qr') return `<div class="center"><img class="qr" src="${b.image}"/></div>`
  if (b.type === 'info') {
    return `<div class="info"><span class="label">${escapeHtml(b.label)}</span><span>: ${escapeHtml(b.value)}</span></div>`
  }
  if (b.type === 'row') {
    return `<div class="row ${cls}"><span>${escapeHtml(b.left)}</span><span>${escapeHtml(b.right)}</span></div>`
  }
  return `<div class="text ${cls}">${escapeHtml(b.text)}</div>`
}

export const renderReceiptHTML = (blocks, paperSize = 'MM58') => {
  // Lebar mengikuti jumlah kolom printer thermal: 32 (58mm) atau 48 (80mm)
  const wide = paperSize === 'MM80'
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<style>
  body { margin: 0; background: #fff; }
  .rcpt { width: ${wide ? 48 : 32}ch; margin: 0 auto; padding: 4px 0; color: #000;
    font: ${wide ? 10 : 11}px/1.4 'Courier New', Courier, monospace; }
  .rcpt .center { text-align: center; }
  .rcpt .bold { font-weight: bold; }
  .rcpt .big { font-size: 1.35em; }
  .rcpt .text { white-space: pre-wrap; overflow-wrap: anywhere; }
  .rcpt .indent { padding-left: 2ch; }
  .rcpt .logo { max-width: 55%; max-height: 70px; }
  .rcpt .qr { width: 110px; }
  .rcpt .sep { border-top: 1px dashed #000; margin: 5px 0; }
  .rcpt .sep.double { border-top: 3px double #000; }
  .rcpt .info { display: flex; }
  .rcpt .info .label { width: 11ch; flex-shrink: 0; }
  .rcpt .row { display: flex; flex-wrap: wrap; justify-content: space-between; column-gap: 1ch; }
  .rcpt .row span:last-child { margin-left: auto; white-space: nowrap; }
</style>
</head>
<body><div class="rcpt">${blocks.map(blockHTML).join('')}</div></body>
</html>`
}
