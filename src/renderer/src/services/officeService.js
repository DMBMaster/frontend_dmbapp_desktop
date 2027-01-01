import { useAxiosInstance } from '@renderer/api/axiosInstance'

const XENPLATFORM = '/product-service/xenplatform/office/applications'

const OfficeService = () => {
  const api = useAxiosInstance()
  const get = async (url, params) => (await api.get(url, { params })).data

  return {
    getApplications: (params) => get(XENPLATFORM, params),
    approveApplication: (id, body) => api.post(`${XENPLATFORM}/${id}/approve`, body),
    rejectApplication: (id, body) => api.post(`${XENPLATFORM}/${id}/reject`, body),
    getTargets: (params) => get('/trx-service/monthlytarget', params),
    saveTarget: (guid, body) =>
      guid
        ? api.put(`/trx-service/monthlytarget/${guid}`, body)
        : api.post('/trx-service/monthlytarget', body),
    getRooms: (params) => get('/product-service/v2/rooms', params),
    getStays: (params) => get('/trx-service/v4/history-transaction', params),
    // Beberapa template diunduh dengan POST, mengikuti web
    downloadTemplate: async (url, method) =>
      (await api.request({ url, method, responseType: 'blob' })).data,
    getStockBalance: (params) => get('/product-service/product-list-stock', params),
    getGroupOmset: (params) => get('/trx-service/dnagroup', params)
  }
}

export default OfficeService
