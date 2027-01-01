import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { useAxiosInstanceB } from '@renderer/api/axiosInstanceB'

// Data widget dashboard yang mengikuti web (selalu online, tanpa cache)
const DashboardWidgetService = () => {
  const api = useAxiosInstance()
  const apiB = useAxiosInstanceB()

  const getOutlets = async () => {
    const res = await api.get('/user-service/me/outlets', {
      params: { user_id: localStorage.getItem('userId') }
    })
    return res.data
  }

  const getOutletPerformance = async (body) =>
    (await api.post('/trx-service/v2/dashboard/outlet-performance', body)).data?.data || []

  const getPaymentMethods = async (body) =>
    (await api.post('/trx-service/v2/dashboard/payment-method', body)).data?.data || null

  const getStockTransactions = async (params) =>
    (await api.get('/product-service/v2/stock-transaction', { params })).data?.data || []

  const getTrackerItems = async (params) =>
    (await api.get('/product-service/tracker/items', { params })).data?.data || []

  const getExpenseDashboard = async (params) =>
    (await apiB.get('/expenses/dashboard', { params })).data?.data || null

  return {
    getOutlets,
    getOutletPerformance,
    getPaymentMethods,
    getStockTransactions,
    getTrackerItems,
    getExpenseDashboard
  }
}

export default DashboardWidgetService
