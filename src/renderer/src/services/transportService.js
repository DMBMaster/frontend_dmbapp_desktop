import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { outletId } from '@renderer/utils/format'

const BASE = '/trx-service/transport'

const TransportService = () => {
  const api = useAxiosInstance()
  const scope = () => (outletId() ? { outlet_id: outletId() } : {})
  const get = async (path, params) => (await api.get(`${BASE}${path}`, { params })).data?.data
  const create = (path, body) => api.post(`${BASE}${path}`, { ...body, ...scope() })
  const remove = (path) => api.delete(`${BASE}${path}`, { params: scope() })

  return {
    getRoutes: async () => (await get('/routes', scope())) || [],
    createRoute: (body) => create('/routes', body),
    removeRoute: (id) => remove(`/routes/${id}`),
    getTrips: async (params) => (await get('/trips', { ...params, ...scope() })) || [],
    createTrip: (body) => create('/trips', body),
    removeTrip: (id) => remove(`/trips/${id}`),
    getTripSeats: (id) => get(`/trips/${id}/seat-layout`),
    getLayouts: async () => (await get('/layouts', scope())) || [],
    getLayout: (id) => get(`/layouts/${id}`),
    createLayout: (body) => create('/layouts', body),
    updateLayout: (id, body) => api.put(`${BASE}/layouts/${id}`, { ...body, ...scope() }),
    removeLayout: (id) => remove(`/layouts/${id}`),
    lockSeats: (body) => api.post(`${BASE}/seats/lock`, body),
    bookSeats: (body) => api.post(`${BASE}/seats/book`, body),
    getCities: async () => (await api.get('/user-service/regencies')).data?.data || []
  }
}

export default TransportService
