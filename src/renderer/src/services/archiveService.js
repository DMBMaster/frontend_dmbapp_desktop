import { useAxiosInstance } from '@renderer/api/axiosInstance'

const BASE = '/archive-service'

// Server E-Arsip ada di API utama (web mengaksesnya lewat proxy /api/archive-service)
const ArchiveService = () => {
  const api = useAxiosInstance()
  const list = async (path, params) => {
    const res = await api.get(`${BASE}${path}`, { params })
    return { rows: res.data?.data || [], meta: res.data?.meta || {} }
  }

  return {
    getSummary: async () => (await api.get(`${BASE}/summary`)).data?.data || {},
    getCategories: async (type) => (await list('/categories', { type, ps: 100 })).rows,
    getDepartments: async () => (await list('/departments', { ps: 100 })).rows,
    getMails: (params) => list('/mails', params),
    saveMail: (body, id) =>
      id ? api.put(`${BASE}/mails/${id}`, body) : api.post(`${BASE}/mails`, body),
    removeMail: (id) => api.delete(`${BASE}/mails/${id}`),
    getDispositions: (params) => list('/dispositions', params),
    createDisposition: (body) => api.post(`${BASE}/dispositions`, body),
    followUp: (id, body) => api.patch(`${BASE}/dispositions/${id}/follow-up`, body),
    getEmployees: async () =>
      (await api.get('/product-service/employee', { params: { ps: 150 } })).data?.data || []
  }
}

export default ArchiveService
