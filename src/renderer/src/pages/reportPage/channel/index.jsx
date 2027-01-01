import InsightReportService from '@renderer/services/insightReportService'
import GroupedSales from '../shared/GroupedSales'

const ReportChannelPage = () => {
  const service = InsightReportService()
  return (
    <GroupedSales
      title="Penjualan per Channel"
      fetcher={service.getByChannel}
      labelKey="extranet"
      itemLabel="Channel"
      qtyLabel="Kamar"
      filename="laporan-channel"
    />
  )
}

export default ReportChannelPage
