import InsightReportService from '@renderer/services/insightReportService'
import GroupedSales from '../shared/GroupedSales'

const ReportProductPage = () => {
  const service = InsightReportService()
  return (
    <GroupedSales
      title="Penjualan per Produk"
      fetcher={service.getByProduct}
      labelKey="product_name"
      itemLabel="Produk"
      qtyLabel="Jumlah"
      filename="laporan-produk"
    />
  )
}

export default ReportProductPage
