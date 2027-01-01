import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { outletId } from '@renderer/utils/format'

// Breakfast, reservasi tamu, dan pesanan OTA (selalu online, tanpa cache)
const BookingService = () => {
  const api = useAxiosInstance()
  const get = async (url, params) => (await api.get(url, { params })).data

  return {
    getBreakfasts: (params) => get('/trx-service/transaction-breakfast/', params),
    // Garis miring ganda mengikuti endpoint yang dipakai web
    getBreakfast: async (guid) =>
      (await get(`/trx-service/transaction-breakfast/detail//${guid}`)).data,

    // Kasir wajib dibuka (bila diatur di outlet) sebelum membuat pesanan kamar
    isCashierBlocked: async () => {
      try {
        const detail = await get(`/product-service/outlet-detail/${outletId()}`, {
          outlet_id: outletId()
        })
        if (!detail?.outlet?.is_required_open_cashier) return false
      } catch {
        return false
      }
      try {
        const session = await get(
          `/trx-service/outlet-session/check/${outletId()}/user/${localStorage.getItem('userId')}`
        )
        return !(session?.data && session.data !== 'outlet session not found')
      } catch {
        return true
      }
    },

    getRoomTypes: async () =>
      (await get('/product-service/v2/products-has-rooms', { outlet_id: outletId() })).data || [],
    // Kamar vacant clean pada rentang tanggal
    getVacantRooms: async (productId, checkIn, checkOut) => {
      const res = await get('/product-service/rooms', {
        product_id: productId,
        check_in: checkIn,
        check_out: checkOut
      })
      return (res.data || []).filter(
        (room) =>
          Number(room?.status_id) === 6 ||
          String(room?.status?.code || '')
            .trim()
            .toUpperCase() === 'VC'
      )
    },
    getRatePlans: async (productId, checkIn, checkOut) => {
      const base = await get('/product-service/rate-plan', { product_id: productId, limit: 100 })
      const plans = Array.isArray(base.data) ? base.data : []
      try {
        const res = await api.post('/product-service/rate-plan/interval', {
          product_id: productId,
          start_date: checkIn,
          end_date: checkOut
        })
        const payload = res.data?.data
        const interval = Array.isArray(payload) ? payload : payload?.rate_plans || []
        const byId = new Map(interval.map((plan) => [String(plan.id), plan]))
        return plans.map((plan) => ({ ...plan, ...byId.get(String(plan.id)) }))
      } catch {
        return plans
      }
    },
    getRatePlanCalendar: async (planGuid, startDate, endDate) => {
      const res = await get(`/product-service/rate-plan-price/calendar/${planGuid}`, {
        start_date: startDate,
        end_date: endDate
      })
      const data = res.data || {}
      const selected = data.selected_rate_plan_price
      return {
        entries: Array.isArray(data.calendar) ? data.calendar : selected ? [selected] : [],
        defaultPrice: Number(data.selected_price ?? data.rate_plan?.default_price ?? 0)
      }
    },

    getCustomers: async (search) =>
      (
        await get('/merchant/customer', {
          ps: 10,
          outlet_id: outletId(),
          ...(search && { search })
        })
      ).data || [],
    getBanks: async () =>
      (await get('/payment-service/list-payment', { outlet_id: outletId() })).data || [],

    createReservation: async (body) => (await api.post('/merchant/new-transaction', body)).data,
    createChannelOrder: async (body) =>
      (await api.post('/trx-service/add-transaction-v3', body)).data
  }
}

export default BookingService
