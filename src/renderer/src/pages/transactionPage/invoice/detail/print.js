import { angka, tanggal } from '@renderer/utils/format'
import { escapeHtml as h } from '@renderer/utils/printDocument'

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas'
]

const words = (n) => {
  if (n < 12) return SATUAN[n]
  if (n < 20) return `${words(n - 10)} Belas`
  if (n < 100) return `${words(Math.floor(n / 10))} Puluh ${words(n % 10)}`
  if (n < 200) return `Seratus ${words(n - 100)}`
  if (n < 1000) return `${words(Math.floor(n / 100))} Ratus ${words(n % 100)}`
  if (n < 2000) return `Seribu ${words(n - 1000)}`
  if (n < 1e6) return `${words(Math.floor(n / 1000))} Ribu ${words(n % 1000)}`
  if (n < 1e9) return `${words(Math.floor(n / 1e6))} Juta ${words(n % 1e6)}`
  if (n < 1e12) return `${words(Math.floor(n / 1e9))} Miliar ${words(n % 1e9)}`
  return `${words(Math.floor(n / 1e12))} Triliun ${words(n % 1e12)}`
}

export const terbilang = (value) => {
  const n = Math.floor(Number(value) || 0)
  return `${n === 0 ? 'Nol' : words(n)} Rupiah`.replace(/\s+/g, ' ').trim()
}

export const invoiceSummary = (invoice) => {
  const transactions = invoice.transaction || []
  const type = invoice.discount_type || transactions[0]?.discount_type
  const nominal =
    parseFloat(invoice.discount_nominal) || parseFloat(transactions[0]?.discount_nominal) || 0
  const discount =
    type === 'percentage'
      ? (parseFloat(invoice.sum_sub_total || 0) * nominal) / 100
      : type === 'nominal'
        ? nominal
        : 0
  const lines = transactions.flatMap((trx) =>
    (trx.transaction_item || []).map((item) => ({ ...item, no_so: trx.transaction_no }))
  )
  return {
    lines,
    totalItem: lines.reduce((sum, item) => sum + (parseInt(item.qty, 10) || 0), 0),
    discount,
    discountLabel: `Diskon (${type === 'percentage' ? `${nominal}%` : 'Nominal'})`,
    notes:
      invoice.notes ||
      transactions
        .map((t) => t.notes)
        .filter(Boolean)
        .join(', ')
  }
}

export const invoiceA4Html = (invoice) => {
  const s = invoiceSummary(invoice)
  const rows = s.lines
    .map(
      (item, i) => `<tr><td>${i + 1}</td><td>${h(item.name)}</td><td>${h(item.qty)}</td>
        <td>${h(item.satuan || 'pcs')}</td><td class="right">${angka(item.price)}</td>
        <td class="right">${angka(item.sub_total)}</td><td>${h(item.no_so)}</td></tr>`
    )
    .join('')
  const total = (label, value) => `<tr><td>${label}</td><td class="right">${value}</td></tr>`
  const sign = ['Dibuat Oleh :', 'Diperiksa Oleh :', 'Disetujui Oleh :']
  return `<div class="cols"><table class="plain" style="width:auto">
      <tr><td><b>${h(invoice.from_company_name)}</b></td></tr>
      <tr><td>${h(invoice.from_company_phone)}</td></tr>
      <tr><td>${h(invoice.from_company_address)}</td></tr>
      <tr><td><br/>Pelanggan</td></tr><tr><td><b>${h(invoice.to_company_name)}</b></td></tr>
      <tr><td>${h(invoice.to_company_phone)}</td></tr>
      <tr><td>${h(invoice.to_company_address)}</td></tr>
    </table><div><h2>Nota Penjualan</h2><table class="plain">
      <tr><td>Nomor Faktur</td><td>: ${h(invoice.invoice_number)}</td></tr>
      <tr><td>Tanggal Faktur</td><td>: ${h(tanggal(invoice.transaction_date))}</td></tr>
      <tr><td>Tanggal Jatuh Tempo</td><td>: ${h(tanggal(invoice.due_date))}</td></tr>
    </table>${invoice.status === 'PAID' ? '<h2 style="text-align:center">LUNAS</h2>' : ''}
    </div></div>
    <table class="grid"><thead><tr><th>No.</th><th>Nama Barang</th><th>Qty</th><th>Unit</th>
      <th>Harga / unit</th><th>Jumlah</th><th>No. SO</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="cols" style="margin-top:12px"><div><b>Catatan</b><br/>${h(s.notes)}<br/><br/>
      <b>Terbilang</b><br/>${terbilang(invoice.sum_grand_total)}</div>
    <table class="plain" style="width:auto">
      ${total('Total Item', s.totalItem)}
      ${total('Sub Total', angka(invoice.sum_sub_total))}
      ${total(s.discountLabel, angka(s.discount))}
      ${total('PPN', angka(invoice.sum_tax))}
      ${total('<b>Total Faktur</b>', `<b>${angka(invoice.sum_grand_total)}</b>`)}
    </table></div>
    <table class="grid sign"><thead><tr>${sign.map((t) => `<th>${t}</th>`).join('')}</tr></thead>
      <tbody><tr>${sign.map(() => '<td></td>').join('')}</tr></tbody></table>`
}

export const invoiceThermalBlocks = (invoice) => {
  const s = invoiceSummary(invoice)
  const center = (text, style) => ({ type: 'text', align: 'center', text, ...style })
  const row = (left, right, style) => ({ type: 'row', left, right, ...style })
  const sep = { type: 'sep' }
  return [
    center(localStorage.getItem('outletName') || '', { bold: true, big: true }),
    center(localStorage.getItem('outletPhone') || ''),
    sep,
    center('Nota Penjualan', { bold: true }),
    { type: 'info', label: 'No Faktur', value: invoice.invoice_number || '-' },
    { type: 'info', label: 'Tgl Faktur', value: tanggal(invoice.transaction_date) },
    { type: 'info', label: 'Jth Tempo', value: tanggal(invoice.due_date) },
    { type: 'info', label: 'Pelanggan', value: invoice.to_company_name || '-' },
    sep,
    ...s.lines.flatMap((item) => [
      { type: 'text', text: item.name || '-' },
      row(`${item.qty} x ${angka(item.price)}`, angka(item.sub_total))
    ]),
    sep,
    row('Total Item', String(s.totalItem)),
    row('Sub Total', angka(invoice.sum_sub_total)),
    row(s.discountLabel, angka(s.discount)),
    row('PPN', angka(invoice.sum_tax)),
    row('Total Faktur', angka(invoice.sum_grand_total), { bold: true }),
    sep,
    ...['Dibuat oleh', 'Diperiksa Oleh', 'Disetujui Oleh', 'Diterima Oleh'].flatMap((role) => [
      center(role),
      { type: 'text', text: '\n\n' },
      center('(..................)')
    ]),
    center('Pelanggan')
  ]
}
