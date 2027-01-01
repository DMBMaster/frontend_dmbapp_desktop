import { useAxiosInstance } from '@renderer/api/axiosInstance'

// Harga dinamis walk-in (rate plan) dan harga khusus aplikasi DMB
const PricingService = () => {
  const api = useAxiosInstance()
  const outlet = () => localStorage.getItem('outletGuid') || ''

  return {
    getRooms: () =>
      api
        .get('/product-service/v2/products-has-rooms', { params: { outlet_id: outlet() } })
        .then((r) => (Array.isArray(r.data?.data) ? r.data.data : [])),

    getRatePlans: async (productId) => {
      try {
        const res = await api.get('/product-service/rate-plan', {
          params: { product_id: productId, limit: 100 }
        })
        return Array.isArray(res.data?.data) ? res.data.data : []
      } catch {
        const res = await api.post('/product-service/get-rate-plan', { product_id: productId })
        return Array.isArray(res.data?.data) ? res.data.data : []
      }
    },

    getRatePlanCalendar: (ratePlanId, params) =>
      api
        .get(`/product-service/rate-plan-price/calendar/${ratePlanId}`, { params })
        .then((r) => r.data?.data?.calendar || r.data?.calendar || []),

    saveRatePlanCalendar: (ratePlanId, entries) =>
      api.post(`/product-service/rate-plan-price/calendar/${ratePlanId}`, { entries }),

    getDmbPrices: (productId, month) =>
      api
        .get('/rooms/product-price', { params: { product_id: productId, month } })
        .then((r) => (Array.isArray(r.data?.data) ? r.data.data : [])),

    saveDmbPrices: (productId, price) =>
      api.post('/rooms/product-price', { product_id: productId, outlet_id: outlet(), price })
  }
}

export default PricingService
