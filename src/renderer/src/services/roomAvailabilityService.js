import { useAxiosInstanceCM } from '@renderer/api/axiosInstanceCM'

const RoomAvailabilityService = () => {
  const axiosInstance = useAxiosInstanceCM()

  /**
   * Upsert bulk room availability (allotment)
   * POST /room-availabilities/bulk
   * Body: { product_id, outlet_id, property_id, allotment_type, availabilities: [...] }
   */
  const createBulkRoomAvailabilityPlan = async (data) => {
    const response = await axiosInstance.post('/room-availabilities/bulk', data)
    return response.data
  }

  const getRoomAvailabilityPlan = async (params = {}) => {
    const response = await axiosInstance.get('room-availabilities', { params })
    return response.data
  }

  const getDetailRoomAvailabilityPlan = async (id) => {
    const response = await axiosInstance.get(`room-availabilities/${id}`)
    return response.data
  }

  const updateRoomAvailabilityPlan = async (id, data) => {
    const response = await axiosInstance.put(`room-availabilities/${id}`, data)
    return response.data
  }

  const createRoomAvailabilityPlan = async (data) => {
    const response = await axiosInstance.post('room-availabilities', data)
    return response.data
  }

  return {
    getRoomAvailabilityPlan,
    getDetailRoomAvailabilityPlan,
    updateRoomAvailabilityPlan,
    createBulkRoomAvailabilityPlan,
    createRoomAvailabilityPlan
  }
}

export default RoomAvailabilityService
