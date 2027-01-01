import { useState } from 'react'
import { Button, MenuItem, TextField } from '@mui/material'
import { IconFileSpreadsheet, IconPrinter, IconRefresh } from '@tabler/icons-react'
import DataTable from '@renderer/components/shared/DataTable'
import PageShell from '@renderer/components/shared/PageShell'
import { useOutlets, usePaged, useReport } from '@renderer/pages/reportPage/shared/hooks'
import OfficeService from '@renderer/services/officeService'
import { angka, outletId, today } from '@renderer/utils/format'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'
import { downloadBlob } from '@renderer/utils/useNotify'

const satuanName = (item) =>
  item.satuan?.name ||
  (typeof item.satuan === 'string' && item.satuan) ||
  item.product_satuan
    ?.map((s) => s.satuan?.name)
    .filter(Boolean)
    .join('/') ||
  'PCS'

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`

const StockPrintPage = () => {
  const service = OfficeService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(() => outletId() || 'all')

  const { data, loading, reload } = useReport(
    async () => {
      const res = await service.getStockBalance({
        ...(outlet !== 'all' && { outlet_id: outlet }),
        ob: 'product_name',
        d: 'ASC'
      })
      return Array.isArray(res?.data) ? res.data : []
    },
    [outlet],
    { initial: [], errorText: 'Gagal memuat saldo stok produk' }
  )
  const paged = usePaged(data)

  const outletName =
    outlet === 'all' ? 'Semua Outlet' : outlets.find((o) => o.id === outlet)?.name || 'Outlet'
  const rows = data.map((item, index) => [
    index + 1,
    item.product_code || '-',
    item.product_name,
    satuanName(item),
    Number(item.stock) || 0
  ])
  const headers = ['No', 'Kode Produk', 'Nama Produk', 'Satuan', 'Stok Akhir']

  const exportCsv = () => {
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n')
    // BOM agar Excel membaca UTF-8
    downloadBlob(`\ufeff${csv}`, `saldo_stok_${outletName.replace(/\W+/g, '_')}_${today()}.csv`)
  }

  const print = () => {
    const head = headers.map((h) => `<th>${h}</th>`).join('')
    const body = rows
      .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
      .join('')
    printDocument(
      'Saldo Stok Akhir',
      `<h2>${escapeHtml(outletName)}</h2>
       <p>Laporan Saldo Stok Akhir Produk &amp; Inventaris<br/>
       Dicetak pada: ${new Date().toLocaleString('id-ID')}</p>
       <table class="grid"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
    )
  }

  return (
    <PageShell
      title="Cetak Saldo Stok Akhir"
      toolbar={
        <TextField
          select
          size="small"
          label="Outlet"
          value={outlets.length ? outlet : 'all'}
          onChange={(e) => setOutlet(e.target.value)}
          sx={{ minWidth: 240 }}
        >
          <MenuItem value="all">Semua Outlet</MenuItem>
          {outlets.map((o) => (
            <MenuItem key={o.id} value={o.id}>
              {o.name}
            </MenuItem>
          ))}
        </TextField>
      }
      actions={
        <>
          <Button startIcon={<IconRefresh size={18} />} onClick={reload} disabled={loading}>
            Muat Ulang
          </Button>
          <Button
            variant="outlined"
            startIcon={<IconFileSpreadsheet size={18} />}
            onClick={exportCsv}
            disabled={loading || !data.length}
          >
            Export CSV
          </Button>
          <Button
            variant="contained"
            startIcon={<IconPrinter size={18} />}
            onClick={print}
            disabled={loading || !data.length}
          >
            Cetak
          </Button>
        </>
      }
    >
      <DataTable
        loading={loading}
        rows={paged.rows}
        pagination={paged.pagination}
        empty="Tidak ada data produk"
        columns={[
          { label: 'No', render: (_row, index) => paged.offset + index + 1 },
          { label: 'Kode Produk', render: (row) => row.product_code || '-' },
          { label: 'Nama Produk', key: 'product_name' },
          { label: 'Satuan', render: satuanName },
          { label: 'Stok Akhir', align: 'right', render: (row) => angka(Number(row.stock) || 0) }
        ]}
      />
    </PageShell>
  )
}

export default StockPrintPage
