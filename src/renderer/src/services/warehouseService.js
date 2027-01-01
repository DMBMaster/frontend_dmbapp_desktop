import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { outletId } from '@renderer/utils/format'

// Manajemen gudang (selalu online)
const WarehouseService = () => {
  const api = useAxiosInstance()
  const url = '/product-service/warehouse'
  const get = async (path, params) => (await api.get(url + path, { params })).data?.data

  return {
    getDashboard: () => get('/dashboard'),
    getWarehouses: async () => (await get('/list')) || [],
    getProducts: async () => (await get('/products', { outlet_id: outletId() })) || [],
    getLogs: async () => (await get('/logs')) || [],
    saveWarehouse: (guid, body) => (guid ? api.put(`${url}/${guid}`, body) : api.post(url, body)),
    disableWarehouse: (guid) => api.delete(`${url}/${guid}`),
    getBins: async (guid) => (await get(`/${guid}/bins`)) || [],
    addBin: (guid, body) => api.post(`${url}/${guid}/bins`, body),
    deleteBin: (id) => api.delete(`${url}/bins/${id}`),
    getStocks: async (params) => (await get('/stocks', params)) || [],
    adjustStock: (body) => api.post(`${url}/stocks/adjust`, body),
    getTransfers: async (status) => (await get('/transfers', status ? { status } : {})) || [],
    createTransfer: (body) => api.post(`${url}/transfers`, body),
    sendTransfer: (guid) => api.post(`${url}/transfers/${guid}/send`, {}),
    receiveTransfer: (guid, items) => api.post(`${url}/transfers/${guid}/receive`, { items }),
    duplicateTransfer: (guid) => api.post(`${url}/transfers/${guid}/duplicate`, {})
  }
}

export default WarehouseService
