import { rupiah } from '@renderer/utils/format'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'

export const SLIP_EARNINGS = [
  ['basic_salary', 'Gaji Pokok'],
  ['commission', 'Komisi/Insentif'],
  ['allowance', 'Makan/Transport'],
  ['overtime', 'Lembur']
]
export const SLIP_DEDUCTIONS = [
  ['cashbond', 'Cashbond'],
  ['late', 'Terlambat'],
  ['absent', 'Absen'],
  ['uniform_depo', 'Depo Seragam'],
  ['salary_depo', 'Depo Gaji']
]

const lines = (source, list) =>
  list
    .map(
      ([key, label]) => `<tr><td>${label}</td><td class="right">${rupiah(source[key])}</td></tr>`
    )
    .join('')

export const printSlip = (slip) => {
  const { header, earnings, deductions } = slip
  const late = (slip.late_detail?.details || [])
    .map(
      (d) =>
        `<tr><td>• ${escapeHtml(d.date || '-')}: ${escapeHtml(d.minutes)}m (${escapeHtml(d.check_in || '-')})</td><td class="right">${d.is_free_pass ? 'Dispensasi (Rp 0)' : rupiah(d.deduction)}</td></tr>`
    )
    .join('')
  printDocument(
    `Slip Gaji - ${header.employee_name}`,
    `<h2 style="text-align:center">SLIP GAJI</h2>
     <div class="cols">
       <div>Nama: <b>${escapeHtml(header.employee_name)}</b><br>Jabatan: ${escapeHtml(header.position)}</div>
       <div class="right">Periode: ${escapeHtml(header.period)}<br>Tgl Cetak: ${escapeHtml(header.date)}</div>
     </div>
     <h3>PENERIMAAN</h3>
     <table class="grid">${lines(earnings, SLIP_EARNINGS)}
       <tr><th>Total Penerimaan</th><th class="right">${rupiah(earnings.total)}</th></tr></table>
     <h3>POTONGAN</h3>
     <table class="grid">${lines(deductions, SLIP_DEDUCTIONS)}${late}
       <tr><th>Total Potongan</th><th class="right">${rupiah(deductions.total)}</th></tr></table>
     <h2 class="right">GAJI BERSIH (THP): ${rupiah(slip.net_salary)}</h2>`
  )
}

export const printFinanceReport = (report) =>
  printDocument(
    `Laporan Transfer ${report.period}`,
    `<h2>Laporan Transfer Finance - Periode ${escapeHtml(report.period)}</h2>
     <table class="grid"><tr><th>Nama Karyawan</th><th>Alias</th><th>Bank</th><th>No. Rekening</th><th>Nama di Rekening</th><th>Gaji Bersih</th><th>Status</th></tr>
     ${(report.details || [])
       .map(
         (r) =>
           `<tr>${[r.name, r.alias, r.bank, r.account_number, r.account_name]
             .map((v) => `<td>${escapeHtml(v)}</td>`)
             .join(
               ''
             )}<td class="right">${rupiah(r.net_salary)}</td><td>${escapeHtml(r.status)}</td></tr>`
       )
       .join('')}
     </table><h3 class="right">Total: ${rupiah(report.total_transfer)}</h3>`
  )
