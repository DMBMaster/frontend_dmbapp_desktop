import { useAxiosInstanceCM } from '@renderer/api/axiosInstanceCM'

const RatePlanPriceService = () => {
  const axiosInstance = useAxiosInstanceCM()

  /**
   * Upsert bulk rate plan prices
   * POST /rate-plan-prices/bulk
   * Body: { property_id, rate_plan_id, prices: [{ date, price, stop_sell, min_stay, availability }] }
   */
  const createBulkRatePlanPricePlan = async (data) => {
    const response = await axiosInstance.post('/rate-plan-prices/bulk', data)
    return response.data
  }

  const getRatePlanPricePlan = async (params = {}) => {
    const response = await axiosInstance.get('/rate-plan-prices', { params })
    return response.data
  }

  const getDetailRatePlanPricePlan = async (id) => {
    const response = await axiosInstance.get(`/rate-plan-prices/${id}`)
    return response.data
  }

  const updateRatePlanPricePlan = async (id, data) => {
    const response = await axiosInstance.put(`/rate-plan-prices/${id}`, data)
    return response.data
  }

  const createRatePlanPricePlan = async (data) => {
    const response = await axiosInstance.post('/rate-plan-prices', data)
    return response.data
  }

  return {
    getRatePlanPricePlan,
    getDetailRatePlanPricePlan,
    updateRatePlanPricePlan,
    createBulkRatePlanPricePlan,
    createRatePlanPricePlan
  }
}

export default RatePlanPriceService
