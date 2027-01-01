import { useAxiosInstance } from '@renderer/api/axiosInstance'

// Endpoint halaman Voucher, Cicilan, dan lanjutan transaksi
const TradeService = () => {
  const api = useAxiosInstance()
  const body = (res) => res.data
  const outlet = () => localStorage.getItem('outletGuid') || ''

  return {
    // ── Voucher ──
    getVouchers: () =>
      api
        .get('/product-service/v2/vouchers', { params: { merchant_id: outlet() } })
        .then((r) => r.data?.data?.data || []),
    createVoucher: (payload) => api.post('/product-service/v2/vouchers', payload).then(body),
    updateVoucher: (id, payload) =>
      api.put(`/product-service/v2/vouchers/${id}`, payload).then(body),
    deleteVoucher: (id) => api.delete(`/product-service/v2/vouchers/${id}`).then(body),
    getOutletDetail: () =>
      api.get(`/product-service/outlet-detail/${outlet()}`).then((r) => r.data?.data),
    getProducts: (params) =>
      api
        .get('/product-service/products', {
          params: { outletId: outlet(), p: 1, ps: 100, ...params }
        })
        .then((r) => (Array.isArray(r.data?.data) ? r.data.data : [])),

    // ── Pengembalian ──
    getRefunds: (params) => api.get('/product-service/v2/product-refund', { params }).then(body),
    searchTransactions: (params) =>
      api
        .get('/trx-service/merchant/outlet/transactions-v2', {
          params: { p: 1, ps: 10, outlet_id: outlet(), ob: 'created_at', d: 'DESC', ...params }
        })
        .then((r) => r.data?.data || []),
    getProductsV2: () =>
      api
        .get('/product-service/v2/products', { params: { outletId: outlet(), ps: 200 } })
        .then((r) => r.data?.data || []),
    uploadReceipt: (file) => {
      const form = new FormData()
      form.append('files', file)
      return api
        .post('/media-service/upload/receipt', form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        .then((r) => r.data?.data?.download?.actual)
    },

    // ── Surat Jalan ──
    getDeliveryOrders: (params) => api.get('/trx-service/v2/delivery-order', { params }).then(body),
    getDeliveryOrder: (guid) =>
      api.get(`/trx-service/delivery-order/${guid}`).then((r) => r.data?.data),
    createDeliveryOrder: (payload) => api.post('/trx-service/delivery-order', payload).then(body),
    // Sama dengan web: penyelesaian DO lewat product-service
    finishDeliveryOrder: (guid) =>
      api.put(`/product-service/delivery-order/${guid}`, { status: 2 }).then(body),
    getEmployees: () =>
      api
        .get('/product-service/employee', { params: { outlet_id: outlet() } })
        .then((r) => r.data?.data || []),
    searchInvoices: (search) =>
      api
        .get('/trx-service/v2/invoice', {
          params: { p: 1, ps: 10, outlet_id: outlet(), ...(search && { search }) }
        })
        .then((r) => r.data?.data || []),
    getInvoiceDetail: (guid) =>
      api.get(`/trx-service/v2/invoice/${guid}`).then((r) => r.data?.data),

    // ── Faktur ──
    getInvoices: (params) => api.get('/trx-service/v2/invoice', { params }).then(body),
    generateInvoiceNumber: () =>
      api
        .get('/trx-service/invoice/generate', { params: { outlet_id: outlet() } })
        .then((r) => r.data?.invoice_number),
    getInvoiceableTransactions: () =>
      api
        .get('/trx-service/invoice/list-trx', { params: { outlet_id: outlet() } })
        .then((r) => r.data?.data || []),
    getCustomers: () =>
      api
        .get('/merchant/customer', { params: { outlet_id: outlet() } })
        .then((r) => r.data?.data || []),
    createInvoice: (payload) => {
      const form = new FormData()
      Object.entries(payload).forEach(([key, value]) => {
        if (Array.isArray(value)) value.forEach((v) => form.append(`${key}[]`, v))
        else if (value !== null && value !== undefined) form.append(key, value)
      })
      return api
        .post('/trx-service/invoice', form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        .then(body)
    },
    createInvoiceInstalment: (invoiceId, tenor) => {
      const form = new FormData()
      form.append('tenor_cicilan', tenor)
      form.append('invoice_id', invoiceId)
      return api.post('/trx-service/invoices/instalment', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
    },
    updateInvoice: (guid, payload) => api.put(`/trx-service/invoice/${guid}`, payload).then(body),
    deleteInvoice: (guid) => api.delete(`/trx-service/invoice/${guid}`).then(body),

    // ── Kunjungan ──
    getVisits: (params) => api.get('/merchant/visit-sales', { params }).then(body),
    getVisitSchedules: (params) => api.get('/merchant/visit-sales-schedule', { params }).then(body),
    createVisitSchedule: (payload) => {
      const form = new FormData()
      Object.entries(payload).forEach(([key, value]) => form.append(key, value ?? ''))
      return api
        .post('/merchant/visit-sales-schedule', form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        .then(body)
    },

    // ── Cicilan ──
    getInstalments: (params) => api.get('/trx-service/instalment', { params }).then(body),
    payInstalment: (payload) => api.post('/trx-service/instalment/paid', payload).then(body)
  }
}

export default TradeService
