import { useEffect, useMemo, useRef, useState } from 'react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import CartService from '@renderer/services/cartService'
import ProductService from '@renderer/services/productService'
import PosService from '@renderer/services/posService'
import MediaService from '@renderer/services/mediaService'
import { useNetworkStore } from '@renderer/store/networkStore'
import { useDiscounts } from './useDiscounts'
import { useSavedBills } from './useSavedBills'
import { calculateTotals, isTaxEnabled } from '../utils/posLogic'

const EMPTY_PAYMENT = {
  method: 'Cash',
  amountPaid: '',
  bankRecipient: '',
  senderName: '',
  referenceNumber: '',
  cardType: '',
  approvalCode: '',
  traceNumber: '',
  uploadImage: null,
  attachmentUrl: ''
}

const PAYMENT_LABEL = {
  Cash: 'Cash',
  bank_transfer: 'Transfer',
  debit_credit: 'Debit/Credit',
  qris: 'QRIS'
}

const dayString = (offset = 0) =>
  new Date(Date.now() + offset * 86400000).toISOString().split('T')[0]

const currentOutlet = () => {
  try {
    return JSON.parse(localStorage.getItem('selectedOutlet') || '{}') || {}
  } catch {
    return {}
  }
}

export const useCreateTransaction = () => {
  const notifier = useNotifier()
  const cartService = CartService()
  const productService = ProductService()
  const posService = PosService()
  const mediaService = MediaService()
  const isOnline = useNetworkStore((state) => state.isOnline)

  const [loading, setLoading] = useState({})
  const setBusy = (key, value) => setLoading((prev) => ({ ...prev, [key]: value }))

  // Data master
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [searchProduct, setSearchProduct] = useState('')
  const [customers, setCustomers] = useState([])
  const [searchCustomer, setSearchCustomer] = useState('')
  const [employees, setEmployees] = useState([])
  const [bankOptions, setBankOptions] = useState([])
  const [rooms, setRooms] = useState([])
  const [commissionActive, setCommissionActive] = useState(false)
  const [outletSetting, setOutletSetting] = useState(null)

  // Keranjang
  const [cartItems, setCartItems] = useState([])
  const [subTotal, setSubTotal] = useState(0)
  const [grandTotal, setGrandTotal] = useState(0)

  // Data pesanan
  const [customer, setCustomer] = useState(null)
  const [customerName, setCustomerName] = useState('')
  const [room, setRoom] = useState(null)
  const [selectedEmployees, setSelectedEmployees] = useState([])
  const [notes, setNotes] = useState('')
  const [notesInternal, setNotesInternal] = useState('')
  const [payment, setPayment] = useState(EMPTY_PAYMENT)
  const setPaymentField = (key, value) => setPayment((prev) => ({ ...prev, [key]: value }))

  // Cegah transaksi terkirim dua kali (Enter / klik beruntun)
  const submitting = useRef(false)

  // Dialog
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [receiptData, setReceiptData] = useState(null)

  const warn = (description) =>
    notifier.show({ message: 'Periksa Kembali', description, severity: 'warning' })
  const fail = (error, fallback) =>
    notifier.show({
      message: 'Gagal',
      description: error?.response?.data?.message || error?.message || fallback,
      severity: 'error'
    })

  const fetchCart = async () => {
    setBusy('cart', true)
    try {
      const result = await cartService.getCart()
      setCartItems(result?.items || [])
      setSubTotal(result?.sub_total || 0)
      setGrandTotal(result?.grand_total || 0)
    } catch (error) {
      console.error('Error fetching cart:', error)
    } finally {
      setBusy('cart', false)
    }
  }

  const discounts = useDiscounts({ cart: cartItems, grandTotal })

  const saved = useSavedBills({
    fetchCart,
    onLoaded: (detail) => {
      discounts.resetDiscounts()
      if (detail.reservation_name) setCustomerName(detail.reservation_name)
      if (detail.notes) setNotes(detail.notes)
    }
  })

  const taxEnabled = useMemo(() => {
    const outlet = currentOutlet()
    return isTaxEnabled({
      outletSetting,
      outletGuid: localStorage.getItem('outletGuid'),
      categoryId: localStorage.getItem('outletCategoryId'),
      categoryName: outlet.category
    })
  }, [outletSetting])

  const totals = calculateTotals({
    cart: cartItems,
    grandTotal,
    itemDiscounts: discounts.itemDiscounts,
    discountType: discounts.discountType,
    discountAmount: discounts.discountAmount,
    voucher: discounts.appliedVoucher,
    taxEnabled,
    products
  })

  const paidNumber = Number(String(payment.amountPaid).replace(/\D/g, '')) || 0
  const change = Math.max(0, paidNumber - totals.payable)

  const resetOrder = () => {
    discounts.resetDiscounts()
    setCustomer(null)
    setCustomerName('')
    setRoom(null)
    setSelectedEmployees([])
    setNotes('')
    setNotesInternal('')
    setPayment(EMPTY_PAYMENT)
  }

  // ── Keranjang ─────────────────────────────────────────────
  const addToCart = async (product, { qty = 1, satuan = null, variants = [] } = {}) => {
    setBusy('addToCart', true)
    try {
      const response = await cartService.addToCart(
        {
          product_id: product.guid || product.id,
          outlet_id: localStorage.getItem('outletGuid'),
          check_in: dayString(0),
          check_out: dayString(1),
          qty,
          note: '',
          ...(customer?.id && { customer_id: customer.id }),
          ...(room && { no_room: [room.guid] }),
          product_satuan_id: satuan?.id || null,
          ...(variants.length > 0 && { variants })
        },
        {
          name: product.name || product.product_name || 'Produk',
          price: satuan?.price || product.price_walkin || product.price || 0,
          satuan_name: satuan?.satuan?.name || product.satuan_detail?.name || '',
          satuan_id: satuan?.id || null,
          customer_name: customer?.full_name || customerName || '-'
        }
      )
      await fetchCart()
      notifier.show({
        message: response?.offline ? 'Tersimpan Offline' : 'Sukses',
        description: `${product.name || product.product_name} ditambahkan ke keranjang`,
        severity: 'success'
      })
      return true
    } catch (error) {
      fail(error, 'Gagal menambahkan ke keranjang')
      return false
    } finally {
      setBusy('addToCart', false)
    }
  }

  const removeItem = async (item) => {
    try {
      const result = await cartService.removeCartItem(item.cart_items_id || item.id)
      if (result?.offline && result.status === 'error') warn(result.message)
    } catch (error) {
      fail(error, 'Gagal menghapus item')
    }
    await fetchCart()
  }

  const updateQty = async (item, qty) => {
    if (qty <= 0) return removeItem(item)
    setBusy('updateQty', true)
    try {
      const result = await cartService.updateCartQty(item.cart_items_id || item.id, qty)
      if (result?.offline && result.status === 'error') warn(result.message)
    } catch (error) {
      fail(error, 'Gagal memperbarui jumlah item')
    } finally {
      await fetchCart()
      setBusy('updateQty', false)
    }
  }

  // ── Bukti bayar ───────────────────────────────────────────
  const uploadProof = async (file) => {
    setPayment((prev) => ({ ...prev, uploadImage: file, attachmentUrl: '' }))
    setBusy('upload', true)
    try {
      const result = await mediaService.uploadReceipt(file)
      if (!result.url) return warn(result.message)
      setPaymentField('attachmentUrl', result.url)
    } catch (error) {
      fail(error, 'Gagal mengupload bukti pembayaran')
    } finally {
      setBusy('upload', false)
    }
  }

  // ── Checkout ──────────────────────────────────────────────
  const validate = (status) => {
    if (cartItems.length === 0) return 'Keranjang masih kosong'
    // Bill lama harus dicek dan dihapus di server
    if (saved.resumedBill && !isOnline) return 'Bill tersimpan hanya bisa diselesaikan saat online'
    if (discounts.discountType === 'voucher' && !discounts.appliedVoucher) {
      return 'Silakan validasi voucher terlebih dahulu'
    }
    if (status !== 'PAID') return null

    const { method, bankRecipient, senderName, referenceNumber } = payment
    if (method === 'Cash') {
      if (paidNumber <= 0) return 'Nominal pembayaran tunai wajib diisi'
      if (paidNumber < totals.payable) return 'Nominal tunai kurang dari total tagihan'
    }
    if (method === 'bank_transfer' && (!bankRecipient || !senderName || !referenceNumber)) {
      return 'Lengkapi bank penerima, nama pengirim, dan nomor referensi'
    }
    if (
      method === 'debit_credit' &&
      (!payment.cardType || !payment.approvalCode || !payment.traceNumber || !referenceNumber)
    ) {
      return 'Lengkapi jenis kartu, approval code, trace number, dan nomor referensi'
    }
    return null
  }

  const buildPayload = (status) => {
    const name = payment.senderName || customer?.full_name || customerName || '-'
    const amount = parseFloat(discounts.discountAmount) || 0
    const discountLabel =
      discounts.discountName &&
      amount > 0 &&
      `Diskon: ${discounts.discountName} (${
        discounts.discountType === 'percentage'
          ? `${amount}%`
          : `Rp ${amount.toLocaleString('id-ID')}`
      })`

    return {
      type: 'WALK IN',
      payment_method: status === 'SUBMIT' ? 'cashless' : payment.method,
      name,
      billing_name: name,
      bank_name: payment.method === 'bank_transfer' ? payment.bankRecipient : '',
      attachment: payment.attachmentUrl ? payment.uploadImage?.name || '' : '',
      refference_id: payment.referenceNumber,
      no_appr: payment.approvalCode,
      no_trace: payment.traceNumber,
      notes,
      notes_internal: [
        notesInternal,
        customer?.is_employee && `Transaksi Karyawan: ${customer.full_name}`,
        discountLabel
      ]
        .filter(Boolean)
        .join(' | '),
      ...(customer && {
        customer_id: customer.id || customer.guid,
        customer_name: customer.full_name || ''
      }),
      status,
      ...(selectedEmployees.length > 0 && {
        employee_id: selectedEmployees.map((e) => e.guid)
      }),
      ...(discounts.discountType &&
        amount > 0 && {
          discount_type: discounts.discountType,
          discount_nominal: amount
        }),
      ...(Object.keys(discounts.itemDiscounts).length > 0 && {
        item_discounts: Object.values(discounts.itemDiscounts)
      }),
      ...(discounts.bonusItems.length > 0 && { bonus_items: discounts.bonusItems }),
      ...(totals.tax > 0 && { val_tax: totals.tax }),
      is_repeat: false
    }
  }

  // Data struk saat detail transaksi belum bisa diambil (offline / gagal)
  const localReceipt = (created) => ({
    ...created,
    transaction_no: created?.transaction_no || '',
    created_at: created?.created_at || new Date().toISOString(),
    status: 'PAID',
    customer_name: customer?.full_name || customerName || 'Umum',
    created_by_name: localUserName(),
    no_room: room?.room_no,
    notes,
    sub_total: subTotal,
    discount: totals.itemDiscountTotal + totals.orderDiscountTotal,
    tax: totals.tax,
    grand_total: totals.payable,
    paid_by: PAYMENT_LABEL[payment.method],
    total_paid: payment.method === 'Cash' ? paidNumber : totals.payable,
    return_cash: payment.method === 'Cash' ? change : 0,
    transaction_item: [
      ...cartItems.map((item) => ({
        name: item.product_name,
        qty: item.qty,
        price: item.price,
        sub_total: item.qty * item.price
      })),
      ...discounts.bonusItems.map((b) => ({
        name: `BONUS: ${b.product_name}`,
        qty: b.qty,
        price: 0,
        sub_total: 0
      }))
    ]
  })

  const submit = async (status) => {
    if (submitting.current) return
    const problem = validate(status)
    if (problem) return warn(problem)

    submitting.current = true
    setBusy('submit', true)
    try {
      if (saved.resumedBill) {
        if (!(await saved.isStillOpen(saved.resumedBill))) {
          saved.setResumedBill(null)
          return
        }
      }

      const payload = buildPayload(status)

      if (discounts.discountType === 'voucher') {
        const result = await cartService.consumeVoucher(discounts.appliedVoucher.voucher_code)
        if (result?.offline) return warn(result.message)
      }

      const response = await cartService.checkout(payload)
      const created = response?.results || response?.data || {}

      notifier.show({
        message: response?.offline ? 'Tersimpan Offline' : 'Sukses',
        description:
          status === 'SUBMIT'
            ? 'Bill berhasil disimpan (belum bayar).'
            : response?.offline
              ? 'Transaksi akan disinkronkan saat online.'
              : 'Transaksi berhasil dibuat.',
        severity: 'success'
      })

      let receipt = null
      if (status === 'PAID') {
        receipt = localReceipt(created)
        const guid = created.guid || created.transaction_guid
        if (guid && isOnline) {
          try {
            receipt = (await posService.getTransaction(guid)) || receipt
          } catch (error) {
            console.warn('Detail struk gagal dimuat:', error.message)
          }
        }
      }

      await saved.closeResumedBill()
      setPaymentOpen(false)
      resetOrder()
      setReceiptData(receipt)
      await fetchCart()
      await saved.fetchBills({ silent: true })
    } catch (error) {
      fail(error, 'Gagal memproses transaksi')
    } finally {
      submitting.current = false
      setBusy('submit', false)
    }
  }

  // ── Muat data ─────────────────────────────────────────────
  useEffect(() => {
    const load = async (key, request, apply) => {
      setBusy(key, true)
      try {
        apply(await request())
      } catch (error) {
        console.error(`Gagal memuat ${key}:`, error)
      } finally {
        setBusy(key, false)
      }
    }

    fetchCart()
    load('categories', cartService.getCategories, (r) => setCategories(r.data || []))
    load('employees', cartService.getEmployees, (r) => setEmployees(r.data || []))
    load('banks', cartService.getBankOptions, (r) => setBankOptions(r.data || []))
    load('rooms', posService.getOrderRooms, setRooms)
    load('commission', cartService.getCommissionStatus, setCommissionActive)
    load('outletSetting', posService.getOutletSetting, (r) => setOutletSetting(r || null))
  }, [])

  useEffect(() => {
    const timer = setTimeout(async () => {
      setBusy('products', true)
      try {
        const response = await productService.getProducts({
          outletId: localStorage.getItem('outletGuid') || '',
          stock: true,
          sale: true,
          p: 1,
          ps: 200,
          ...(searchProduct && { search: searchProduct })
        })
        let list = response.data || []
        // Cache offline tidak mendukung pencarian server
        if (response.offline && searchProduct) {
          const keyword = searchProduct.toLowerCase()
          list = list.filter((p) =>
            [p.name, p.barcode, p.product_code].some((v) =>
              String(v || '')
                .toLowerCase()
                .includes(keyword)
            )
          )
        }
        setProducts(list)
      } catch (error) {
        console.error('Error fetching products:', error)
      } finally {
        setBusy('products', false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchProduct])

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const response = await cartService.getCustomers({
          p: 1,
          ps: 20,
          ...(searchCustomer && { search: searchCustomer })
        })
        setCustomers(response.data || [])
      } catch (error) {
        console.error('Error fetching customers:', error)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchCustomer])

  // Pelanggan + karyawan dalam satu pilihan, sama seperti web
  const customerOptions = useMemo(
    () => [
      ...employees.map((e) => ({
        id: e.guid || e.id,
        full_name: e.name || e.employee_name || e.full_name || '',
        phone: e.phone || '',
        is_employee: true
      })),
      ...customers.map((c) => ({
        ...c,
        id: c.guid || c.id,
        full_name: c.full_name || c.name || '',
        phone: c.phone || '',
        is_employee: false
      }))
    ],
    [customers, employees]
  )

  const findCustomerByCode = async (code) => {
    const value = code.trim().toLowerCase()
    const digits = value.replace(/\D/g, '')
    const match = (c) =>
      [c.id, c.guid, c.no_identity, c.email].some((v) => v && String(v).toLowerCase() === value) ||
      (digits && String(c.phone || '').replace(/\D/g, '') === digits)

    let found = customerOptions.find(match)
    if (!found) {
      const response = await cartService.getCustomers({ search: code.trim() })
      const list = response.data || []
      // Hanya ambil hasil server bila cocok persis atau cuma satu
      const hit = list.find(match) || (list.length === 1 ? list[0] : null)
      if (hit) {
        found = { ...hit, id: hit.guid || hit.id, full_name: hit.full_name || hit.name || '' }
      }
    }
    if (found) setCustomer(found)
    return found
  }

  return {
    isOnline,
    loading,
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchProduct,
    setSearchProduct,
    customerOptions,
    setSearchCustomer,
    findCustomerByCode,
    employees,
    bankOptions,
    rooms,
    commissionActive,
    cartItems,
    subTotal,
    totals,
    customer,
    setCustomer,
    customerName,
    setCustomerName,
    room,
    setRoom,
    selectedEmployees,
    setSelectedEmployees,
    notes,
    setNotes,
    notesInternal,
    setNotesInternal,
    payment,
    setPaymentField,
    paidNumber,
    change,
    uploadProof,
    addToCart,
    updateQty,
    removeItem,
    submit,
    paymentOpen,
    setPaymentOpen,
    receiptData,
    setReceiptData,
    discounts,
    saved
  }
}

const localUserName = () => {
  try {
    return JSON.parse(localStorage.getItem('userLogin') || '{}')?.user?.full_name || ''
  } catch {
    return ''
  }
}
