import { useAxiosInstance } from '@renderer/api/axiosInstance'

const BASE = '/product-service/product-connections'

// Koneksi produk antar outlet (supplier ↔ mitra penjual)
const ConnectionService = () => {
  const api = useAxiosInstance()
  const outlet = () => localStorage.getItem('outletGuid') || ''
  const userId = () => localStorage.getItem('userId')
  const data = (res) => res.data?.data

  return {
    list: (role) =>
      api.get(`${BASE}/list`, { params: { outlet_id: outlet(), role } }).then((r) => data(r) || []),
    products: () =>
      api
        .get('/product-service/warehouse/products', { params: { outlet_id: outlet() } })
        .then((r) => data(r) || []),
    outlets: () => api.get(`${BASE}/outlets`).then((r) => data(r) || []),
    partnerKey: () =>
      api.get(`${BASE}/partner-key`, { params: { outlet_id: outlet() } }).then(data),
    regenerateKey: () =>
      api
        .post(`${BASE}/partner-key/regenerate`, { outlet_id: outlet(), user_id: userId() })
        .then(data),
    report: (params) =>
      api.get(`${BASE}/report`, { params: { outlet_id: outlet(), ...params } }).then(data),
    create: (payload) =>
      api.post(BASE, { source_outlet_id: outlet(), ...payload, user_id: userId() }),
    update: (guid, payload) => api.put(`${BASE}/${guid}`, payload),
    settle: (guids, mode) =>
      api.post(`${BASE}/settle`, { settlement_guids: guids, mode, user_id: userId() }).then(data)
  }
}

export default ConnectionService
