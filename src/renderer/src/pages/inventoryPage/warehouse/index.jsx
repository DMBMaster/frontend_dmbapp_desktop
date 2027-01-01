import { useState } from 'react'
import { Chip, Tab, Tabs, useTheme } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import WarehouseService from '@renderer/services/warehouseService'
import DashboardTab from './DashboardTab'
import MasterTab from './MasterTab'
import StockTab from './StockTab'
import TransferTab from './TransferTab'

const TABS = [
  'Dashboard Gudang',
  'Master Gudang & Rak',
  'Stok & Segregasi',
  'Transfer Antar Gudang',
  'Riwayat Mutasi'
]

const WarehousePage = () => {
  const theme = useTheme()
  const service = WarehouseService()
  const [tab, setTab] = useState(0)

  const { data, loading, reload } = useReport(
    async () => {
      // Satu bagian yang gagal tidak menggagalkan bagian lain
      const [dashboard, warehouses, products, logs] = await Promise.all(
        [
          service.getDashboard(),
          service.getWarehouses(),
          service.getProducts(),
          service.getLogs()
        ].map((p) => p.catch(() => null))
      )
      return {
        dashboard,
        warehouses: warehouses || [],
        products: products || [],
        logs: logs || []
      }
    },
    [],
    { errorText: 'Gagal memuat data manajemen gudang' }
  )

  const shared = {
    warehouses: data?.warehouses || [],
    products: data?.products || [],
    onChanged: reload
  }

  return (
    <PageShell title="Manajemen Gudang (WMS)">
      <Tabs value={tab} onChange={(_e, value) => setTab(value)} variant="scrollable" sx={{ mb: 2 }}>
        {TABS.map((label) => (
          <Tab key={label} label={label} />
        ))}
      </Tabs>
      {tab === 0 && (
        <DashboardTab theme={theme} dashboard={data?.dashboard} loading={loading} onTab={setTab} />
      )}
      {tab === 1 && <MasterTab {...shared} loading={loading} />}
      {tab === 2 && <StockTab {...shared} />}
      {tab === 3 && <TransferTab {...shared} />}
      {tab === 4 && (
        <DataTable
          loading={loading}
          rows={data?.logs || []}
          empty="Belum ada riwayat mutasi gudang."
          columns={[
            { label: 'Waktu', render: (r) => new Date(r.created_at).toLocaleString('id-ID') },
            { label: 'Gudang', key: 'warehouse_name' },
            { label: 'Bin', render: (r) => r.bin_code || 'Umum' },
            { label: 'Produk', render: (r) => r.product_name || r.product_guid },
            {
              label: 'Tipe',
              render: (r) => <Chip size="small" variant="outlined" label={r.type} />
            },
            {
              label: 'Perubahan',
              align: 'right',
              render: (r) => (Number(r.qty_change) > 0 ? `+${r.qty_change}` : r.qty_change)
            },
            { label: 'Referensi', render: (r) => r.reference_no || '-' },
            { label: 'Catatan', render: (r) => r.notes || '-' }
          ]}
        />
      )}
    </PageShell>
  )
}

export default WarehousePage
