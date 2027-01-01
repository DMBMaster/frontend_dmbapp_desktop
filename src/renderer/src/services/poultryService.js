import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { outletId } from '@renderer/utils/format'

const BASE = '/farm-service/farm'

// Peternakan ayam (periode/flock). Data ternak lain memakai farmService.
const PoultryService = () => {
  const api = useAxiosInstance()
  const data = (res) => res.data?.data
  const list = (res) => {
    const value = data(res)
    return Array.isArray(value) ? value : value ? [value] : []
  }

  return {
    getFlocks: async () => list(await api.get(`${BASE}/outlets/${outletId()}/flocks`)),
    getActiveFlocks: async () => list(await api.get(`${BASE}/outlets/${outletId()}/flocks/active`)),
    createFlock: (body) => api.post(`${BASE}/outlets/${outletId()}/flocks`, body),
    setFlockStatus: (id, status) => api.put(`${BASE}/flocks/${id}/status`, { status }),
    harvest: async (id, body) => data(await api.post(`${BASE}/flocks/${id}/harvest`, body)),
    saveHarvestReceipt: (id, body) => api.post(`${BASE}/flocks/${id}/harvest-receipts`, body),
    getStatistics: async (flockId) =>
      data(
        await api.get(`${BASE}/outlets/${outletId()}/statistics`, {
          params: flockId ? { flock_id: flockId } : {}
        })
      ),

    getDailyRecords: async (flockId) =>
      list(await api.get(`${BASE}/flocks/${flockId}/daily-records`)),
    createDailyRecord: (flockId, body) => api.post(`${BASE}/flocks/${flockId}/daily-records`, body),
    updateDailyRecord: (id, body) => api.put(`${BASE}/daily-records/${id}`, body),
    removeDailyRecord: (id) => api.delete(`${BASE}/daily-records/${id}`),
    getTemplate: async () =>
      (await api.get(`${BASE}/daily-records/template`, { responseType: 'blob' })).data,
    importRecords: (flockId, file) => {
      const body = new FormData()
      body.append('file', file)
      return api.post(`${BASE}/flocks/${flockId}/daily-records/import`, body, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
    },

    getFeedReceipts: async (flockId) =>
      list(await api.get(`${BASE}/flocks/${flockId}/feed-receipts`)),
    createFeedReceipt: (flockId, body) => api.post(`${BASE}/flocks/${flockId}/feed-receipts`, body),

    getProducts: async () =>
      list(await api.get('/product-service/v2/products', { params: { outlet_id: outletId() } }))
  }
}

export default PoultryService
