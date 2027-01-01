import { useAxiosInstance } from '@renderer/api/axiosInstance'
import { outletId } from '@renderer/utils/format'

// Pelanggan, night audit, penerimaan barang, penawaran supplier, terminal kasir
const OperationService = () => {
  const api = useAxiosInstance()
  const blob = { responseType: 'blob' }

  // Pelanggan
  const getCustomers = async (params) => (await api.get('/merchant/customer', { params })).data
  const getCustomer = async (id) => (await api.get(`/merchant/customer/${id}`)).data?.data
  const createCustomer = async (body) => (await api.post('/merchant/customer', body)).data
  const updateCustomer = async (id, body) => (await api.put(`/merchant/customer/${id}`, body)).data
  const deleteCustomer = async (id) => api.delete(`/merchant/customer/${id}`)
  const exportCustomers = async () =>
    (await api.post(`/merchant/customer-export?outlet_id=${outletId()}`, {}, blob)).data
  const exportSelectedCustomers = async (guids) =>
    (await api.post(`/merchant/customer-selected-export?outlet_id=${outletId()}`, { guids }, blob))
      .data
  const importCustomers = async (file) => {
    const form = new FormData()
    form.append('file', file)
    form.append('outlet_id', outletId())
    return api.post('/merchant/customer/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }

  // Night audit
  const getAuditPreview = async (date) =>
    (await api.get('/trx-service/night-audit/preview', { params: { outlet_id: outletId(), date } }))
      .data?.data
  const getAuditHistory = async (date) =>
    (await api.get('/trx-service/night-audit', { params: { outlet_id: outletId(), date } })).data
      ?.data
  const runAudit = async (date, transactionIds) =>
    api.post('/trx-service/night-audit', {
      outlet_id: outletId(),
      date,
      ...(transactionIds.length ? { transaction_ids: transactionIds } : {})
    })
  const moveAuditDate = async (targetDate, transactionIds) =>
    api.post('/trx-service/night-audit/move-date', {
      outlet_id: outletId(),
      transaction_ids: transactionIds,
      target_date: targetDate
    })

  // Penerimaan barang (goods receipt)
  const getReceives = async (params) =>
    (await api.get('/product-service/v2/stock-transaction', { params })).data
  const createReceive = async (body) => api.post('/product-service/stock-transaction', body)
  const getReceiveOptions = async () => {
    const list = (request) => request.then((res) => res.data?.data || []).catch(() => [])
    const [products, suppliers, preOrders] = await Promise.all([
      list(
        api.get('/product-service/v2/products', {
          params: { outletId: outletId(), is_inventory: 1, ps: 300 }
        })
      ),
      list(api.get(`/product-service/v2/suplier/outlet/${outletId()}`)),
      list(api.get('/product-service/pre-order', { params: { outlet_id: outletId(), ps: 100 } }))
    ])
    return { products, suppliers, preOrders }
  }
  const uploadReceipt = async (file) => {
    const form = new FormData()
    form.append('files', file)
    const res = await api.post('/media-service/upload/receipt', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return res.data?.data?.download?.actual || res.data?.data?.url || ''
  }

  // Penawaran supplier
  const getQuotations = async (status) =>
    (
      await api.get('/product-service/purchase-quotations', {
        params: { outlet_id: outletId(), status }
      })
    ).data?.data
  const approveQuotation = async (id) =>
    api.post(`/product-service/purchase-quotations/${id}/approve`, {})

  // Terminal kasir
  const getTerminals = async () =>
    (await api.get('/merchant/pos-terminal', { params: { outlet_id: outletId() } })).data?.data
  const saveTerminal = async (body, guid) =>
    guid
      ? api.put(`/merchant/pos-terminal/${guid}`, body)
      : api.post('/merchant/pos-terminal', body)
  const deleteTerminal = async (guid) => api.delete(`/merchant/pos-terminal/${guid}`)

  return {
    getCustomers,
    getCustomer,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    exportCustomers,
    exportSelectedCustomers,
    importCustomers,
    getAuditPreview,
    getAuditHistory,
    runAudit,
    moveAuditDate,
    getReceives,
    createReceive,
    getReceiveOptions,
    uploadReceipt,
    getQuotations,
    approveQuotation,
    getTerminals,
    saveTerminal,
    deleteTerminal
  }
}

export default OperationService
