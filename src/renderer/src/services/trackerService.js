import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { outletId } from '@renderer/utils/format'

const BASE = '/product-service/tracker'

const TrackerService = () => {
  const api = useAxiosInstance()
  const list = async (path, params) => {
    const res = await api.get(path, { params: { outlet_id: outletId(), ...params } })
    return { rows: res.data?.data || [], meta: res.data?.meta || {} }
  }
  const create = (path, body) => api.post(path, { ...body, outlet_id: outletId() })

  return {
    getItems: (params) => list(`${BASE}/items`, params),
    createItem: (body) => create(`${BASE}/items`, body),
    removeItem: (guid) => api.delete(`${BASE}/items/${guid}`),
    exportItems: async (type, params) =>
      (
        await api.get(`${BASE}/items/export/${type}`, {
          params: { outlet_id: outletId(), ...params },
          responseType: 'blob'
        })
      ).data,
    getTransactions: (params) => list(`${BASE}/transactions`, params),
    writeOff: (body) =>
      create(`${BASE}/transactions`, { ...body, type: 'WRITE_OFF', from_outlet_id: outletId() }),
    transform: (body) => api.post(`${BASE}/transform`, body),

    getSubLocations: async () => (await list(`${BASE}/sub-locations`, { ps: 100 })).rows,
    createSubLocation: (body) => create(`${BASE}/sub-locations`, body),

    getTasks: async () => (await list(`${BASE}/tasks`, { ps: 100 })).rows,
    createTask: (body) => create(`${BASE}/tasks`, body),
    updateTask: (guid, body) => api.put(`${BASE}/tasks/${guid}`, body),
    removeTask: (guid) => api.delete(`${BASE}/tasks/${guid}`),

    getConsumptions: async () => (await list(`${BASE}/consumption`, { ps: 100 })).rows,
    createConsumption: (body) => create(`${BASE}/consumption`, body),
    getProducts: async () => (await list('/product-service/v2/products', { ps: 500 })).rows
  }
}

export default TrackerService
