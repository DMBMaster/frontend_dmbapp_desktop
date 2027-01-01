import { useState } from 'react'
import { Button } from '@mui/material'
import { IconPlus } from '@tabler/icons-react'
import TrackerService from '@renderer/services/trackerService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { rupiah, angka, tanggal } from '@renderer/utils/format'
import FormDialog from './FormDialog'

const productName = (p) => p.name_product || p.product_name || p.name

const TrackerConsumptionPage = () => {
  const service = TrackerService()
  const [adding, setAdding] = useState(false)
  const { data, loading, reload } = useReport(() => service.getConsumptions(), [], {
    initial: [],
    errorText: 'Gagal memuat pemakaian'
  })
  const options = useReport(
    async () => {
      const [products, locations, items] = await Promise.all([
        service.getProducts(),
        service.getSubLocations(),
        service.getItems({ ps: 100 })
      ])
      return { products, locations, items: items.rows }
    },
    [],
    {
      enabled: adding,
      initial: { products: [], locations: [], items: [] },
      errorText: 'Gagal memuat pilihan'
    }
  )
  const { products = [], locations = [], items = [] } = options.data || {}

  return (
    <PageShell
      title="Konsumsi Material & HPP"
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setAdding(true)}
        >
          Catat Pemakaian
        </Button>
      }
    >
      <DataTable
        loading={loading}
        rows={data || []}
        empty="Belum ada catatan pemakaian"
        columns={[
          { label: 'Tanggal', render: (r) => tanggal(r.date) },
          {
            label: 'Material / Produk',
            render: (r) => (r.product ? productName(r.product) : `Produk ID: ${r.product_id}`)
          },
          {
            label: 'Lokasi / Item',
            render: (r) =>
              `${r.sub_location?.name || '-'}${r.tracker_item ? ` (${r.tracker_item.name})` : ''}`
          },
          { label: 'Qty Pakai', align: 'right', render: (r) => angka(r.qty_consumed) },
          { label: 'Total Biaya', align: 'right', render: (r) => rupiah(r.total_cost) }
        ]}
      />
      {adding && (
        <FormDialog
          title="Catat Pemakaian Material"
          fields={[
            {
              key: 'product_id',
              label: 'Material / Produk (Pakan, Obat, dll)',
              required: true,
              options: products.map((p) => [p.id, `${productName(p)} (Stok: ${p.stock ?? 0})`])
            },
            { key: 'qty_consumed', label: 'Jumlah Dipakai', type: 'number', required: true },
            {
              key: 'sub_location_id',
              label: 'Dialokasikan ke Lokasi (kosong = Umum)',
              options: locations.map((l) => [l.id, l.name])
            },
            {
              key: 'tracker_item_id',
              label: 'Atau Spesifik ke Item (opsional)',
              options: items.map((i) => [i.id, i.name])
            },
            { key: 'notes', label: 'Catatan (Misal: Pemupukan Pagi)' }
          ]}
          success="Pemakaian dicatat dan stok dipotong"
          onSubmit={service.createConsumption}
          onDone={reload}
          onClose={() => setAdding(false)}
        />
      )}
    </PageShell>
  )
}

export default TrackerConsumptionPage
