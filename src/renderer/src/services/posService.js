import { useAxiosInstance } from '@renderer/api/axiosInstance'

// Endpoint tambahan POS: bill tersimpan, promo produk, kamar in-house, log cetak
const PosService = () => {
  const axiosInstance = useAxiosInstance()
  const getOutletGuid = () => localStorage.getItem('outletGuid') || ''

  const getSavedBills = async () => {
    const outletId = getOutletGuid()
    const res = await axiosInstance.get('/trx-service/merchant/outlet/transactions-v2', {
      params: {
        outlet_id: outletId,
        status: 'SUBMIT',
        p: 1,
        ps: 50,
        ob: 'created_at',
        d: 'DESC'
      }
    })
    const list = res.data?.data || res.data?.results || []
    if (!Array.isArray(list)) return []
    return list
      .filter((b) => String(b.merchant_id || b.outlet_id || '') === String(outletId))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  }

  const getTransaction = async (guid) => {
    const res = await axiosInstance.get(`/trx-service/transaction/${guid}`)
    return res.data?.data || null
  }

  const deleteTransaction = async (guid) => {
    await axiosInstance.delete(`/trx-service/transaction/${guid}`)
  }

  const logPrint = async (guid, payload) => {
    try {
      await axiosInstance.post(`/trx-service/v2/transaction/${guid}/log-print`, payload)
    } catch {
      await axiosInstance.post(`/trx-service/transaction/${guid}/log-print`, payload)
    }
  }

  const getOutletSetting = async () => {
    const res = await axiosInstance.get(`/product-service/outlet-setting/outlet/${getOutletGuid()}`)
    const data = res.data?.data || res.data?.results || res.data
    return Array.isArray(data) ? data[0] : data
  }

  /** Daftar produk/tipe kamar, dipakai untuk nama produk pada promo */
  const getDiscountableProducts = async () => {
    let list = []
    try {
      const res = await axiosInstance.get('/product-service/v2/products-has-rooms', {
        params: { outlet_id: getOutletGuid() }
      })
      const raw = res.data
      list = raw?.data || raw?.products || raw?.items || raw
    } catch (error) {
      console.warn('products-has-rooms gagal:', error?.message)
    }
    if (Array.isArray(list) && list.length > 0) return list

    const res = await axiosInstance.get('/product-service/v2/products', {
      params: { outletId: getOutletGuid(), ps: 200 }
    })
    const raw = res.data
    const all = raw?.data || raw?.products || raw
    return Array.isArray(all) ? all : []
  }

  const getProductDiscounts = async () => {
    const res = await axiosInstance.get(
      `/product-service/discount-product/outlet/${getOutletGuid()}`
    )
    return Array.isArray(res.data?.data) ? res.data.data : []
  }

  const createProductDiscount = async (payload) => {
    const res = await axiosInstance.post('/product-service/discount-product', payload)
    return res.data
  }

  const updateProductDiscount = async (id, payload) => {
    const res = await axiosInstance.put(`/product-service/discount-product/${id}`, payload)
    return res.data
  }

  /** Kamar yang sedang check-in; jika kosong pakai seluruh kamar outlet */
  const getOrderRooms = async () => {
    let inHouse = []
    try {
      const res = await axiosInstance.get('/merchant/fo-dashboard/bookings', {
        params: {
          outlet_id: getOutletGuid(),
          view: 'in-house',
          date: new Date().toISOString().split('T')[0],
          ps: 100,
          p: 1
        }
      })
      inHouse = (Array.isArray(res.data?.data) ? res.data.data : [])
        .map((booking) => {
          const item = booking.transaction_item?.[0] || booking.items?.[0] || {}
          const active =
            ['CHECKIN', 'PAID', 'CONFIRMED'].includes(booking.status) ||
            item.reservation_status === 'IN-HOUSE'
          if (!active) return null

          const roomNo =
            item.room_number ||
            booking.room ||
            booking.room_no ||
            item.room ||
            booking.rooms?.[0]?.room_no ||
            ''
          return {
            guid: String(item.room_id || booking.room_id || booking.guid || booking.id),
            room_no: roomNo ? String(roomNo) : `Kamar (ID: ${booking.id})`,
            customer_name:
              booking.account_name || booking.customer_name || booking.customer?.full_name || '',
            status_name: 'In-House'
          }
        })
        .filter(Boolean)
    } catch (error) {
      console.warn('Booking in-house gagal dimuat:', error?.message)
    }
    if (inHouse.length > 0) return inHouse

    const res = await axiosInstance.get('/product-service/v2/rooms', {
      params: { outlet_id: getOutletGuid() }
    })
    return (res.data?.data || []).map((room) => ({
      guid: String(room.guid || room.id),
      room_no: String(room.room_no || room.name || ''),
      customer_name: '',
      status_name: room.status?.name || 'Kamar'
    }))
  }

  return {
    getSavedBills,
    getTransaction,
    deleteTransaction,
    logPrint,
    getOutletSetting,
    getDiscountableProducts,
    getProductDiscounts,
    createProductDiscount,
    updateProductDiscount,
    getOrderRooms
  }
}

export default PosService
