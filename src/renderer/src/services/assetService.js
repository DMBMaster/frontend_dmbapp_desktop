import { useAxiosInstance } from '@renderer/api/axiosInstance'

const BASE = '/product-service/inventaris'

const AssetService = () => {
  const api = useAxiosInstance()
  const list = (res) => res.data?.data || res.data?.results || []

  return {
    getAssets: async (params) => {
      const res = await api.get(BASE, { params })
      return { rows: list(res), meta: res.data?.meta || {} }
    },
    getAsset: async (guid) => (await api.get(`${BASE}/scan/${guid}`)).data?.data,
    getAssetDetail: async (guid) => (await api.get(`${BASE}/${guid}`)).data?.data,
    createAsset: (body) => api.post(BASE, body),
    updateAsset: (guid, body) => api.put(`${BASE}/${guid}`, body),
    removeAsset: (guid) => api.delete(`${BASE}/${guid}`),
    exportAssets: async (type, params) =>
      (await api.get(`${BASE}/export/${type}`, { params, responseType: 'blob' })).data,
    importAssets: (body) =>
      api.post(`${BASE}/import`, body, { headers: { 'Content-Type': 'multipart/form-data' } }),

    getMaintenances: async (guid) => {
      const res = await api.get(`${BASE}/${guid}/maintenance`)
      return {
        rows: res.data?.data?.maintenances || [],
        totalCost: res.data?.data?.total_cost || 0
      }
    },
    addMaintenance: (guid, body) => api.post(`${BASE}/${guid}/maintenance`, body),

    getCategories: async (params) => {
      const res = await api.get(`${BASE}-category`, { params })
      return { rows: list(res), meta: res.data?.meta || {} }
    },
    createCategory: (body) => api.post(`${BASE}-category`, body),

    getTransfers: async (params) => {
      const res = await api.get(`${BASE}-transfers`, { params })
      return { rows: list(res), meta: res.data?.meta || {} }
    },
    createTransfer: (body) => api.post(`${BASE}-transfers`, body),
    decideTransfer: (guid, body) => api.put(`${BASE}-transfers/${guid}/approve`, body),

    getProducts: async (outletId) => {
      const res = await api.get('/product-service/products', {
        params: { all: 'true', outletId: outletId || 'all', ps: 500 }
      })
      return list(res)
    },
    getEmployees: async (outlets) => {
      const results = await Promise.all(
        outlets.map((o) =>
          api
            .get('/product-service/employee', { params: { outlet_id: o.id } })
            .then((res) => list(res).map((e) => ({ ...e, outlet_guid: o.id, outlet_name: o.name })))
            .catch(() => [])
        )
      )
      return results.flat()
    },
    getRooms: async (outletId) =>
      list(await api.get('/product-service/rooms', { params: { outlet_id: outletId, ps: 200 } })),
    getRoomWorkOrders: async () =>
      list(await api.get('/product-service/out-of-order/work-order', { params: { ps: 100 } }))
  }
}

export default AssetService
