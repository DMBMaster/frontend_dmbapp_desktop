import { useAxiosInstance } from '@renderer/api/axiosInstance'

// Laporan analitik yang mengikuti web (selalu online, tanpa cache)
const InsightReportService = () => {
  const api = useAxiosInstance()
  const get = async (url, params) => (await api.get(url, { params })).data

  return {
    getOutlets: () => get('/user-service/me/outlets', { user_id: localStorage.getItem('userId') }),
    getRevenueSummary: (params) => get('/trx-service/reports/revenue-summary', params),
    getByChannel: (params) => get('/trx-service/reports/group-by-channel', params),
    getByProduct: (params) => get('/trx-service/reports/group-by-product', params),
    getHotelHistory: (params) => get('/trx-service/v3/history-transaction', params),
    getOutletTransactions: (params) => get('/trx-service/merchant/outlet/transactions-v2', params),
    getRoomSales: (params) => get('/trx-service/stats/hotel/room-sales', params),
    getTableSales: (params) => get('/trx-service/stats/table-sales', params),
    getCheckinHours: (params) => get('/trx-service/stats/hotel/checkin-hours', params),
    getReservationHistory: (params) => get('/trx-service/stats/hotel/reservation-history', params),
    getFrontOffice: (params) => get('/trx-service/stats/hotel/front-office', params),
    getHousekeeping: (params) => get('/product-service/report/housekeeping', params),
    getMaintenanceKpi: (params) => get('/product-service/report/maintenance-kpi', params),
    getLateness: (params) => get('/attendance/report-lateness', params),
    getBreakfast: (params) => get('/trx-service/transaction-breakfast/report', params),
    getPrintLogs: (params) => get('/trx-service/transaction/print-log', params),
    getTaxTransactions: async (params) => {
      try {
        return await get('/trx-service/transactions-v2', params)
      } catch (error) {
        if (error?.response?.status !== 404) throw error
        return get('/trx-service/merchant/outlet/transactions-v2', params)
      }
    }
  }
}

export default InsightReportService
