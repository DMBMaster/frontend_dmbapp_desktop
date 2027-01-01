/* eslint-disable react/prop-types */
import { Button, Grid } from '@mui/material'
import DataTable from '@renderer/components/shared/DataTable'
import { Charts, Section, Stats } from '@renderer/pages/reportPage/shared/components'
import { bars, donut } from '@renderer/pages/reportPage/shared/charts'
import { angka, rupiah } from '@renderer/utils/format'

const DashboardTab = ({ theme, dashboard, loading, onTab }) => {
  const summary = dashboard?.summary || {}
  const active = (dashboard?.by_warehouse || []).filter(
    (w) => Number(w.inventory_value) > 0 || Number(w.qty_available) > 0
  )
  const goTo = (label, tab) => (
    <Button size="small" onClick={() => onTab(tab)}>
      {label}
    </Button>
  )

  return (
    <>
      <Stats
        items={[
          [
            'Total Nilai Persediaan',
            rupiah(summary.total_inventory_value),
            `${summary.total_warehouses || 0} gudang aktif · ${summary.total_skus || 0} SKU`
          ],
          [
            'Stok Available',
            angka(summary.total_available),
            `Committed: ${angka(summary.total_committed)}`,
            'success.main'
          ],
          [
            'Stok In-Transit',
            angka(summary.total_in_transit),
            `${summary.pending_transfers || 0} transfer aktif / draft`,
            'primary.main'
          ],
          [
            'Reorder Alert',
            `${summary.low_stock_count || 0} SKU`,
            `Rusak / Karantina: ${angka(summary.total_damaged)}`,
            'error.main'
          ]
        ]}
      />
      <Charts
        loading={loading}
        items={[
          {
            title: 'Nilai Persediaan per Gudang',
            size: 7,
            ...bars(
              theme,
              active.map((w) => w.name),
              [
                {
                  name: 'Nilai Persediaan',
                  data: active.map((w) => Number(w.inventory_value || 0))
                }
              ]
            )
          },
          {
            title: 'Segregasi Status Stok',
            size: 5,
            ...donut(
              theme,
              ['Available', 'Committed', 'In-Transit', 'Damaged'],
              [
                summary.total_available,
                summary.total_committed,
                summary.total_in_transit,
                summary.total_damaged
              ].map((v) => Number(v || 0)),
              angka
            )
          }
        ]}
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Peringatan Minimum Stok" action={goTo('Lihat Stok', 2)}>
            <DataTable
              rows={dashboard?.low_stocks || []}
              empty="Semua stok aman di atas batas minimum."
              columns={[
                { label: 'Produk', render: (r) => `${r.product_name} (${r.product_code || '-'})` },
                { label: 'Gudang / Bin', render: (r) => `${r.warehouse_name} / ${r.bin_code}` },
                { label: 'Available', align: 'right', key: 'qty_available' },
                { label: 'Min', align: 'right', key: 'min_stock' }
              ]}
            />
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Aktivitas Mutasi Terakhir" action={goTo('Semua Log', 4)}>
            <DataTable
              rows={dashboard?.recent_logs || []}
              empty="Belum ada aktivitas mutasi gudang."
              columns={[
                { label: 'Produk', render: (r) => r.product_name || r.product_guid },
                { label: 'Gudang', key: 'warehouse_name' },
                { label: 'Tipe', key: 'type' },
                { label: 'Qty', align: 'right', key: 'qty_change' }
              ]}
            />
          </Section>
        </Grid>
      </Grid>
    </>
  )
}

export default DashboardTab
