import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { outletId } from '@renderer/utils/format'

// Out of Order dan Work Order (selalu online)
const HousekeepingService = () => {
  const api = useAxiosInstance()
  const url = '/product-service/out-of-order'
  const get = async (path, params) => (await api.get(path, { params })).data

  return {
    getOrders: (params) => get(url, { ...params, outlet_id: outletId() }),
    getEmployees: async () =>
      (await get('/product-service/employee', { p: 1, ps: 200, outlet_id: outletId() })).data || [],
    setStatus: (guid, status, notes) => api.put(url, { out_of_order_id: guid, status, notes }),
    pushManager: (guid) => api.post(`${url}/push-manager`, { out_of_order_id: guid }),
    assignHandler: (body) => api.post(`${url}/handle`, body),
    uploadPhoto: async (file) => {
      const body = new FormData()
      body.append('files', file)
      const res = await api.post('/media-service/upload/rooms', body, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      return res.data.data.download.actual
    },
    getWorkOrders: (orderGuid) => get(`${url}/work-order`, { out_of_order_id: orderGuid }),
    createWorkOrder: (body) => api.post(`${url}/work-order`, body),
    updateWorkOrder: (body) => api.put(`${url}/work-order`, body)
  }
}

export default HousekeepingService
