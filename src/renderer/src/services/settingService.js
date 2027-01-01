import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { useAxiosInstanceB } from '@renderer/api/axiosInstanceB'

// Pengaturan yang mengikuti web (selalu online, tanpa cache)
const SettingService = () => {
  const api = useAxiosInstance()
  const apiB = useAxiosInstanceB()
  const get = async (url, params) => (await api.get(url, { params })).data

  return {
    getEmployees: (params) => get('/product-service/employee', params),
    getModules: () => get('/user-service/module', { p: 1, ps: 200 }),
    getRoles: () => get('/user-service/role', { p: 1, ps: 200 }),
    getUserRole: (userId, outlet) => get(`/user-service/user-role/v2/${userId}/${outlet}`),
    createRole: (body) => api.post('/user-service/role', body),
    updateRole: (guid, body) => api.put(`/user-service/role/${guid}`, body),
    saveUserRole: (guid, body) =>
      guid
        ? api.put(`/user-service/user-role/${guid}`, body)
        : api.post('/user-service/user-role', body),

    getApprovals: async (params) => (await apiB.get('/expense-approval-setting', { params })).data,
    saveApproval: (id, body) =>
      id
        ? apiB.put(`/expense-approval-setting/${id}`, body)
        : apiB.post('/expense-approval-setting', body),
    deleteApproval: (id) => apiB.delete(`/expense-approval-setting/${id}`),
    getExpenseCategories: async (outlet) =>
      (
        await apiB.get('/expenses-category', {
          params: { outletId: outlet, page: 1, limit: 100, ps: 100 }
        })
      ).data,

    getRooms: (params) => get('/product-service/v2/rooms', params),
    getRoomProducts: (outlet) =>
      get('/product-service/v2/products-has-rooms', { outlet_id: outlet }),
    saveRoom: (guid, body) =>
      guid
        ? api.put(`/product-service/rooms/${guid}`, body)
        : api.post('/product-service/rooms', body),
    deleteRoom: (guid) => api.delete(`/product-service/rooms/${guid}`),
    requestRoomPin: (body) => api.post('/product-service/codepin/request-password', body),
    uploadRoomPhoto: async (file) => {
      const body = new FormData()
      body.append('files', file)
      const res = await api.post('/media-service/upload/rooms', body, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      return res.data.data.download.actual
    },
    markRoomClean: (roomId, files) =>
      api.put(`/product-service/rooms/${roomId}`, { status_id: 6, file: files }),
    reportRoomBroken: (body) => api.post('/product-service/rooms-broken/update', body),

    getRatePlans: async (params) => (await apiB.get('/rate-plan', { params })).data,
    saveRatePlan: (id, body) =>
      id ? apiB.put(`/rate-plan/${id}`, body) : apiB.post('/rate-plan', body),
    deleteRatePlan: (id) => apiB.delete(`/rate-plan/${id}`),

    getGateway: (outlet) => get(`/product-service/outlet-payment-gateway/${outlet}`),
    saveGateway: (outlet, body) =>
      api.post(`/product-service/outlet-payment-gateway/${outlet}`, body),
    testGateway: (body) =>
      api.post('/product-service/outlet-payment-gateway/test-connection', body),
    getXenditApplication: (outlet) =>
      get('/product-service/xenplatform/application/my', { outlet_id: outlet }),
    submitXenditApplication: (body) => api.post('/product-service/xenplatform/application', body),

    getOutletDetail: (outlet) =>
      get(`/product-service/outlet-detail/${outlet}`, { outlet_id: outlet }),
    saveOutlet: (outlet, body) => api.post(`/product-service/outlet/${outlet}`, body),
    saveOutletSetting: (body) => api.post('/product-service/outlet-setting', body),
    getLateTiers: (outlet) => get('/attendance/late-penalty-tiers', { outlet_id: outlet }),
    saveLateTiers: (body) => api.post('/attendance/late-penalty-tiers', body),

    getSmartLockPins: (params) => get('/product-service/codepin', params),

    getReferralSettings: () => get('/trx-service/referral/settings'),
    getReferralCommissions: () => get('/trx-service/referral/commissions'),
    saveReferralSetting: (guid, body) =>
      guid
        ? api.put(`/trx-service/referral/settings/${guid}`, body)
        : api.post('/trx-service/referral/settings', body),
    deleteReferralSetting: (guid) => api.delete(`/trx-service/referral/settings/${guid}`),

    getBanks: (params) => get('/payment-service/list-payment', params),
    saveBank: (guid, body) =>
      guid
        ? api.put(`/payment-service/list-payment/${guid}`, body)
        : api.post('/payment-service/list-payment', body),
    deleteBank: (guid) => api.delete(`/payment-service/list-payment/${guid}`),
    uploadImage: async (file) => {
      const body = new FormData()
      body.append('files', file)
      const res = await api.post('/media-service/upload/receipt', body, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      const url = res.data?.data?.download?.actual
      if (!url) throw new Error('Gagal mengunggah gambar')
      return url
    },

    getBalance: (merchantId) => get('/merchant/balance', { merchant_id: merchantId }),
    getContract: (merchantId) => get(`/merchant/contract/${merchantId}`),
    getBalanceHistory: async (merchantId) =>
      (await api.post('/merchant/balance/history', { merchant_id: merchantId, order_by: 'DESC' }))
        .data,
    requestPayout: (body) => api.post('/merchant/balance/pay-out', body),

    getPlans: () => get('/merchant/subcription'),
    getPlanFeatures: () => get('/merchant/get-subcription/feature'),
    getActiveSubscription: (merchantId) =>
      get('/merchant/merchant-feature', { merchant_id: merchantId, status: 'ACTIVE' }),
    subscribe: async (body) => (await api.post('/merchant/merchant-feature', body)).data,
    extendSubscription: async (body) => (await api.post('/merchant/subcription-extends', body)).data
  }
}

export default SettingService
