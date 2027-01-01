import { useCallback, useEffect, useState } from 'react'
import { useDropzone } from 'react-dropzone'
// Services
import CartService from '@renderer/services/cartService'
import ProductService from '@renderer/services/productService'
import ReceiptService from '@renderer/services/receiptService'
import { useNetworkStore } from '@renderer/store/networkStore'
import { formatRupiah, parseCurrencyToNumber } from '@renderer/utils/myFunctions'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import MediaService from '@renderer/services/mediaService'
import { buildReceiptHTML } from '../components/printTransaction'

export const useCreateTransaction = () => {
  const notifier = useNotifier()

  // Services
  const cartService = CartService()
  const mediaService = MediaService()
  const productService = ProductService()
  const receiptService = ReceiptService()

  // Network status
  const isOnline = useNetworkStore((state) => state.isOnline)

  // ================================
  // STATE MANAGEMENT
  // ================================

  // Loading states
  const [loading, setLoading] = useState(false)

  // Master data
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [customers, setCustomers] = useState([])
  const [employees, setEmployees] = useState([])
  const [bankOptions, setBankOptions] = useState([])
  const [rooms, setRooms] = useState([])
  const [productSatuanList, setProductSatuanList] = useState([])
  // Cart data
  const [cartItems, setCartItems] = useState([])
  const [subTotal, setSubTotal] = useState(0)
  const [grandTotal, setGrandTotal] = useState(0)
  const [finalGrandTotal, setFinalGrandTotal] = useState(0)

  // Customer selection
  const [customer, setCustomer] = useState(null)
  const [customerName, setCustomerName] = useState('')
  const [searchTermCustomer, setSearchTermCustomer] = useState('')

  // Product selection
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [searchTermProduct, setSearchTermProduct] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [price, setPrice] = useState(0)
  const [selectedSatuanId, setSelectedSatuanId] = useState(null)
  const [isSatuanReadonly, setIsSatuanReadonly] = useState(false)
  const [satuanName, setSatuanName] = useState('')
  const [selectedVariants, setSelectedVariants] = useState({})

  // Room selection (for hotel/kos)
  const [selectedRoomId, setSelectedRoomId] = useState(null)

  // Employee selection
  const [selectedEmployees, setSelectedEmployees] = useState([])
  const [commissionActive, setCommissionActive] = useState(false)

  // Discount
  const [discountType, setDiscountType] = useState('')
  const [discountAmount, setDiscountAmount] = useState('')
  const [voucherCode, setVoucherCode] = useState('')
  const [appliedVoucher, setAppliedVoucher] = useState(null)

  // Payment
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [status, setStatus] = useState('SUBMIT')
  const [amountPaid, setAmountPaid] = useState('')
  const [change, setChange] = useState(0)

  // Bank Transfer fields
  const [referenceNumber, setReferenceNumber] = useState('')
  const [senderName, setSenderName] = useState('')
  const [bankRecipient, setBankRecipient] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')
  const [uploadImage, setUploadImage] = useState(null)

  // Debit/Credit fields
  const [cardType, setCardType] = useState('')
  const [approvalCode, setApprovalCode] = useState('')
  const [traceNumber, setTraceNumber] = useState('')

  // Notes
  const [notes, setNotes] = useState('')
  const [notesInternal, setNotesInternal] = useState('')

  // Delete confirmation dialog
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    item: null
  })

  // Print preview dialog
  const [printPreviewDialog, setPrintPreviewDialog] = useState({
    open: false,
    dataToprint: null
  })
  const [receiptSettings, setReceiptSettings] = useState(null)

  // Pagination
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const getTodayDate = () => {
    return new Date().toISOString().split('T')[0]
  }

  const getTomorrowDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  }

  const getMerchantId = () => localStorage.getItem('outletGuid') || localStorage.getItem('outletId')

  const getReceiptSettingsSafe = useCallback(() => {
    const cachedSettings = receiptService.getCachedReceiptSettings()
    if (cachedSettings) return cachedSettings

    return {
      paperSize: 'MM58',
      printLimit: false,
      maxPrintCount: 1,
      showBusinessName: true,
      showOutletName: true,
      showAddress: true,
      showPhone: false,
      showCustomer: true,
      showCashierPaymentName: true,
      showTransactionTime: true,
      showUnitPrice: true,
      showNotes: true,
      customFooterText: false,
      footerText: ''
    }
  }, [receiptService])

  const fetchReceiptSettingsForPrint = useCallback(async () => {
    const cachedSettings = receiptService.getCachedReceiptSettings()

    if (!isOnline) {
      setReceiptSettings(cachedSettings || getReceiptSettingsSafe())
      return
    }

    try {
      const response = await receiptService.getReceiptSettings({
        merchant_id: getMerchantId() || undefined
      })
      setReceiptSettings(response?.data || cachedSettings || getReceiptSettingsSafe())
    } catch (error) {
      console.error('Error fetching receipt settings for print:', error)
      setReceiptSettings(cachedSettings || getReceiptSettingsSafe())
    }
  }, [getReceiptSettingsSafe, isOnline, receiptService])

  // ================================
  // DATA FETCHING
  // ================================

  const fetchCart = useCallback(async () => {
    setLoading((prev) => ({ ...prev, cart: true }))
    try {
      const result = await cartService.getCart()
      if (result) {
        setCartItems(result.items)
        setSubTotal(result.sub_total)
        setGrandTotal(result.grand_total)
      } else {
        setCartItems([])
        setSubTotal(0)
        setGrandTotal(0)
      }
    } catch (error) {
      console.error('Error fetching cart:', error)
    } finally {
      setLoading((prev) => ({ ...prev, cart: false }))
    }
  }, [])

  const fetchProducts = useCallback(async () => {
    setLoading((prev) => ({ ...prev, products: true }))
    try {
      const params = {
        p: 1,
        ps: 20,
        outletId: localStorage.getItem('outletGuid') || '',
        ...(searchTermProduct && { search: searchTermProduct })
      }
      const response = await productService.getProductsV2(params)
      setProducts(response.data || [])
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading((prev) => ({ ...prev, products: false }))
    }
  }, [searchTermProduct])

  const fetchCategories = useCallback(async () => {
    setLoading((prev) => ({ ...prev, categories: true }))
    try {
      const response = await cartService.getCategories()
      setCategories(response.data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    } finally {
      setLoading((prev) => ({ ...prev, categories: false }))
    }
  }, [])

  const fetchCustomers = useCallback(async () => {
    setLoading((prev) => ({ ...prev, customers: true }))
    try {
      const params = {
        p: 1,
        ps: 20,
        ...(searchTermCustomer && { search: searchTermCustomer })
      }
      const response = await cartService.getCustomers(params)
      setCustomers(response.data || [])
    } catch (error) {
      console.error('Error fetching customers:', error)
    } finally {
      setLoading((prev) => ({ ...prev, customers: false }))
    }
  }, [searchTermCustomer])

  const fetchEmployees = useCallback(async () => {
    setLoading((prev) => ({ ...prev, employees: true }))
    try {
      const response = await cartService.getEmployees()
      setEmployees(response.data || [])
    } catch (error) {
      console.error('Error fetching employees:', error)
    } finally {
      setLoading((prev) => ({ ...prev, employees: false }))
    }
  }, [])

  const fetchBankOptions = useCallback(async () => {
    setLoading((prev) => ({ ...prev, banks: true }))
    try {
      const response = await cartService.getBankOptions()
      setBankOptions(response.data || [])
    } catch (error) {
      console.error('Error fetching bank options:', error)
    } finally {
      setLoading((prev) => ({ ...prev, banks: false }))
    }
  }, [])

  const fetchRooms = useCallback(async () => {
    setLoading((prev) => ({ ...prev, rooms: true }))
    try {
      const response = await cartService.getRooms()
      setRooms(response.data || [])
    } catch (error) {
      console.error('Error fetching rooms:', error)
    } finally {
      setLoading((prev) => ({ ...prev, rooms: false }))
    }
  }, [])

  const fetchCommissionStatus = useCallback(async () => {
    try {
      const isActive = await cartService.getCommissionStatus()
      setCommissionActive(isActive)
    } catch (error) {
      console.error('Error checking commission status:', error)
    }
  }, [])

  // ================================
  // PRODUCT HANDLERS
  // ================================

  const handleProductChange = (_event, newValue) => {
    setSelectedProduct(newValue)
    setSelectedVariants({})
    if (newValue) {
      setPrice(newValue.price_walkin || newValue.price)

      // Handle product satuan
      if (newValue.product_satuan && newValue.product_satuan.length > 0) {
        // Filter out deleted items
        const filteredSatuan = newValue.product_satuan.filter((item) => !item.deleted_at)

        // Add default satuan
        const defaultSatuan = {
          id: 999,
          satuan: {
            id: 999,
            name: newValue.satuan_detail?.name || ''
          }
        }
        filteredSatuan.push(defaultSatuan)

        setProductSatuanList(filteredSatuan)
        setSelectedSatuanId(999)
        setIsSatuanReadonly(false)
      } else {
        setSatuanName(newValue.satuan_detail?.name || '')
        setIsSatuanReadonly(true)
        setProductSatuanList([])
      }
    } else {
      // Reset all product-related fields
      setPrice(0)
      setSatuanName('')
      setIsSatuanReadonly(false)
      setProductSatuanList([])
      setSelectedSatuanId(null)
    }
  }

  const handleSatuanChange = (_event, newValue) => {
    if (newValue) {
      setSatuanName(newValue.satuan?.name || '')
      setSelectedSatuanId(newValue.id)
    } else {
      setSatuanName('')
      setSelectedSatuanId(null)
    }
  }

  // ================================
  // CART HANDLERS
  // ================================

  const handleAddToCart = async () => {
    if (!selectedProduct) {
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `Pilih produk terlebih dahulu`,
        severity: 'warning'
      })
      return
    }

    if (quantity <= 0) {
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `Jumlah harus lebih dari 0`,
        severity: 'warning'
      })
      return
    }

    setLoading((prev) => ({ ...prev, addToCart: true }))
    try {
      const payload = {
        product_id: selectedProduct.guid,
        check_in: getTodayDate(),
        check_out: getTomorrowDate(),
        qty: quantity,
        note: '',
        ...(customer?.id && { customer_id: customer.id }),
        ...(selectedRoomId && { no_room: [selectedRoomId] }),
        product_satuan_id: selectedSatuanId === 999 ? null : selectedSatuanId,
        variants: Object.values(selectedVariants).filter(Boolean)
      }

      // Build product info for offline display
      const productInfo = {
        name: selectedProduct.name || selectedProduct.product_name || 'Produk',
        price: price || selectedProduct.price_walkin || selectedProduct.price || 0,
        satuan_name: satuanName || selectedProduct.satuan_detail?.name || '',
        satuan_id: selectedSatuanId === 999 ? null : selectedSatuanId,
        customer_name: customer?.full_name || customerName || '-'
      }

      const response = await cartService.addToCart(payload, productInfo)
      console.log(response.offline)

      // Refresh cart (works for both online and offline)
      await fetchCart()

      // Reset product selection
      setSelectedProduct(null)
      setQuantity(1)
      setPrice(0)
      setSelectedSatuanId(null)
      setSelectedRoomId(null)
      setSelectedVariants({})

      if (response.offline) {
        notifier.show({
          message: 'Tersimpan Offline',
          description: `Produk ditambahkan ke keranjang lokal. Akan disinkronisasi saat online.`,
          severity: 'success'
        })
      } else {
        notifier.show({
          message: 'Sukses',
          description: `Produk berhasil ditambahkan ke keranjang`,
          severity: 'success'
        })
      }
    } catch (error) {
      console.error('Error adding to cart:', error)
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `${error?.response?.data?.message || 'Gagal menambahkan produk ke keranjang'}`,
        severity: 'error'
      })
    } finally {
      setLoading((prev) => ({ ...prev, addToCart: false }))
    }
  }

  const handleAddToCartFromPOS = async (product, qty = 1, satuanId = null) => {
    if (!product) return

    setLoading((prev) => ({ ...prev, addToCart: true }))
    try {
      const payload = {
        product_id: product.guid || product.id,
        check_in: getTodayDate(),
        check_out: getTomorrowDate(),
        qty,
        note: '',
        ...(customer?.id && { customer_id: customer.id }),
        ...(selectedRoomId && { no_room: [selectedRoomId] }),
        product_satuan_id: satuanId === 999 ? null : satuanId
      }

      const productInfo = {
        name: product.name || product.product_name || 'Produk',
        price: product.price_walkin || product.price || 0,
        satuan_name: satuanId ? '' : product.satuan_detail?.name || '',
        satuan_id: satuanId === 999 ? null : satuanId,
        customer_name: customer?.full_name || customerName || '-'
      }

      const response = await cartService.addToCart(payload, productInfo)

      await fetchCart()

      if (response.offline) {
        notifier.show({
          message: 'Tersimpan Offline',
          description: `Produk ditambahkan ke keranjang lokal. Akan disinkronisasi saat online.`,
          severity: 'success'
        })
      } else {
        notifier.show({
          message: 'Sukses',
          description: `Produk berhasil ditambahkan ke keranjang`,
          severity: 'success'
        })
      }
    } catch (error) {
      console.error('Error adding product to cart:', error)
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `${error?.response?.data?.message || 'Gagal menambahkan produk ke keranjang'}`,
        severity: 'error'
      })
    } finally {
      setLoading((prev) => ({ ...prev, addToCart: false }))
    }
  }

  const handleUpdateCartQty = async (item, newQty) => {
    if (newQty <= 0) {
      handleDeleteClick(item)
      return
    }

    setLoading((prev) => ({ ...prev, updateQty: true }))
    try {
      const result = await cartService.updateCartQty(item.cart_items_id, newQty)
      await fetchCart()

      if (result?.offline && result?.status === 'error') {
        notifier.show({
          message: 'Tidak Tersedia',
          description: result.message || 'Ubah qty item server tidak tersedia saat offline.',
          severity: 'warning'
        })
      } else {
        notifier.show({
          message: 'Sukses',
          description: 'Kuantitas berhasil diperbarui',
          severity: 'success'
        })
      }
    } catch (error) {
      console.error('Error updating cart qty:', error)
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `${error?.response?.data?.message || 'Gagal memperbarui kuantitas item'}`,
        severity: 'error'
      })
    } finally {
      setLoading((prev) => ({ ...prev, updateQty: false }))
    }
  }

  const handleDeleteClick = (item) => {
    setDeleteDialog({ open: true, item })
  }

  const handleConfirmDelete = async () => {
    if (!deleteDialog.item) return

    setLoading((prev) => ({ ...prev, deleteItem: true }))
    try {
      const result = await cartService.removeCartItem(deleteDialog.item.cart_items_id)
      await fetchCart()

      if (result.offline && result.status === 'error') {
        notifier.show({
          message: 'Tidak Tersedia',
          description: result.message || 'Hapus item server tidak tersedia saat offline.',
          severity: 'warning'
        })
      } else {
        notifier.show({
          message: 'Sukses',
          description: `Item berhasil dihapus dari keranjang`,
          severity: 'success'
        })
      }
    } catch (error) {
      console.error('Error deleting cart item:', error)
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `${error?.response?.data?.message || 'Gagal menghapus item dari keranjang'}`,
        severity: 'error'
      })
    } finally {
      setLoading((prev) => ({ ...prev, deleteItem: false }))
      setDeleteDialog({ open: false, item: null })
    }
  }

  const handleCancelDelete = () => {
    setDeleteDialog({ open: false, item: null })
  }

  // ================================
  // PAYMENT HANDLERS
  // ================================

  const handlePaymentMethodChange = (event) => {
    setPaymentMethod(event.target.value)
  }

  const handleStatusChange = (event) => {
    setStatus(event.target.value)
  }

  const handleAmountPaidChange = (event) => {
    const onlyNumber = (event.target.value || '').replace(/\D/g, '')

    if (onlyNumber === '') {
      setAmountPaid('')
      setChange(0)
      return
    }

    const normalizedNumber = onlyNumber.replace(/^0+(?=\d)/, '')

    // Keep raw numeric source for arithmetic, only format for display.
    const paidAmount = Number(normalizedNumber || 0)
    const formattedValue = formatRupiah(String(paidAmount), 0)
    const changeAmount = paidAmount - finalGrandTotal

    setAmountPaid(formattedValue)
    setChange(changeAmount > 0 ? changeAmount : 0)
  }

  const handleDiscountTypeChange = (event) => {
    setDiscountType(event.target.value)
    setDiscountAmount('')
    setVoucherCode('')
    setAppliedVoucher(null)
  }

  const handleDiscountAmountChange = (event) => {
    const value = event.target.value

    if (isNaN(Number(value)) && value !== '') return

    if (discountType === 'percentage') {
      const numValue = parseFloat(value)
      if (numValue > 100) {
        setDiscountAmount('100')
      } else {
        setDiscountAmount(value)
      }
    } else {
      setDiscountAmount(value)
    }
  }

  const handleVoucherCodeChange = (event) => {
    setVoucherCode(event.target.value)
    setAppliedVoucher(null)
    setDiscountAmount('')
  }

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) {
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `Masukkan kode voucher terlebih dahulu`,
        severity: 'warning'
      })
      return
    }

    try {
      const result = await cartService.validateVoucher(voucherCode.trim())
      const v = result?.data
      if (!v) {
        notifier.show({
          message: 'Terjadi Kesalahan',
          description: 'Voucher tidak valid',
          severity: 'error'
        })
        return
      }
      setAppliedVoucher(v)
      setDiscountAmount(v.value != null ? String(v.value) : '')
      notifier.show({
        message: 'Sukses',
        description: 'Voucher berhasil diaplikasikan',
        severity: 'success'
      })
    } catch (error) {
      console.error('Error applying voucher:', error)
      setAppliedVoucher(null)
      setDiscountAmount('')
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: error?.response?.data?.message || 'Voucher tidak valid',
        severity: 'error'
      })
    }
  }

  // ================================
  // FILE UPLOAD (DROPZONE)
  // ================================

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'image/*': [] },
    onDrop: async (acceptedFiles) => {
      if (acceptedFiles.length === 0) return

      const file = acceptedFiles[0]
      setUploadImage(file)

      try {
        const result = await mediaService.uploadReceipt(file)
        setAttachmentUrl(result.url)
        notifier.show({
          message: 'Sukses',
          description: 'Bukti berhasil diupload',
          severity: 'success'
        })
      } catch (error) {
        console.error('Error uploading file:', error)
        notifier.show({
          message: 'Terjadi Kesalahan',
          description: 'Gagal mengupload bukti transfer',
          severity: 'error'
        })
      }
    }
  })

  // ================================
  // CHECKOUT
  // ================================

  const validateCheckout = () => {
    if (cartItems.length === 0) {
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `Keranjang masih kosong`,
        severity: 'warning'
      })
      return false
    }

    if (paymentMethod === 'Cash' && status === 'PAID') {
      if (!amountPaid || parseCurrencyToNumber(amountPaid) <= 0) {
        notifier.show({
          message: 'Terjadi Kesalahan',
          description: `Jumlah bayar harus lebih dari 0`,
          severity: 'warning'
        })
        return false
      }
    }

    if (paymentMethod === 'bank_transfer' && status === 'PAID') {
      if (!referenceNumber || !senderName || !bankRecipient) {
        notifier.show({
          message: 'Terjadi Kesalahan',
          description: `Lengkapi data transfer bank`,
          severity: 'warning'
        })
        return false
      }
    }

    if (paymentMethod === 'debit_credit' && status === 'PAID') {
      if (!cardType || !approvalCode || !traceNumber || !referenceNumber) {
        notifier.show({
          message: 'Terjadi Kesalahan',
          description: `Lengkapi data kartu debit/kredit`,
          severity: 'warning'
        })
        return false
      }
    }

    if (discountType === 'voucher' && !appliedVoucher) {
      notifier.show({
        message: 'Terjadi Kesalahan',
        description: `Silakan validasi voucher terlebih dahulu`,
        severity: 'warning'
      })
      return false
    }

    return true
  }

  const buildPrintPayloadFromCart = (checkoutResponse = {}) => {
    const receiptConfig = receiptSettings || getReceiptSettingsSafe()
    const transactionNo =
      checkoutResponse?.data?.note_number ||
      checkoutResponse?.data?.order_number ||
      checkoutResponse?.data?.invoice_no ||
      checkoutResponse?.results?.note_number ||
      checkoutResponse?.results?.order_number ||
      checkoutResponse?.results?.invoice_no ||
      ''

    const transactionDate =
      checkoutResponse?.data?.created_at ||
      checkoutResponse?.results?.created_at ||
      new Date().toISOString()

    const items = cartItems.map((item) => ({
      productName: item.product_name,
      quantity: item.qty,
      price: Number(item.price || 0),
      variants: (item.variants || '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
        .join(', '),
      notes: item.note || ''
    }))

    const discountValue =
      discountType === 'nominal'
        ? Number(discountAmount || 0)
        : discountType === 'percentage'
          ? (subTotal * Number(discountAmount || 0)) / 100
          : discountType === 'voucher' && appliedVoucher?.type === 'percentage'
            ? (subTotal * Number(discountAmount || 0)) / 100
            : Number(discountAmount || 0)

    const grandTotalFinal = finalGrandTotal || grandTotal
    const paid =
      paymentMethod === 'Cash' && status === 'PAID'
        ? parseCurrencyToNumber(amountPaid)
        : grandTotalFinal
    const changeVal =
      paymentMethod === 'Cash' && status === 'PAID' ? Math.max(0, paid - grandTotalFinal) : 0

    const paymentLabel =
      paymentMethod === 'Cash'
        ? 'Cash'
        : paymentMethod === 'bank_transfer'
          ? 'Transfer'
          : paymentMethod === 'qris'
            ? 'QRIS'
            : 'Debit/Credit'

    return {
      businessName:
        localStorage.getItem('merchantName') || localStorage.getItem('outletName') || '',
      outletName: localStorage.getItem('outletName') || 'Outlet',
      outletAddress: localStorage.getItem('outletAddress') || '',
      phone: localStorage.getItem('outletPhone') || '',
      city: localStorage.getItem('outletCity') || '',
      province: localStorage.getItem('outletProvince') || '',
      country: localStorage.getItem('outletCountry') || '',
      email: localStorage.getItem('outletEmail') || '',
      invoiceNo: transactionNo,
      orderNumber: transactionNo,
      invoiceDate: transactionDate,
      orderType: 'WALK IN',
      customerName: customer?.full_name || customerName || 'Umum',
      cashierName: localStorage.getItem('userName') || '',
      items,
      totalAmount: subTotal,
      discount: discountValue,
      tax: 0,
      grandTotal: grandTotalFinal,
      paymentMethod: paymentLabel,
      amountPaid: paid,
      change: changeVal,
      notes: notes || '',
      footer: receiptConfig?.footerText || 'Thank You For Coming !!!'
    }
  }

  const handleSubmit = async () => {
    if (!validateCheckout()) return

    setLoading((prev) => ({ ...prev, submit: true }))
    try {
      const payload = {
        type: 'WALK IN',
        payment_method: status === 'SUBMIT' ? 'cashless' : paymentMethod,
        name: senderName || customer?.full_name || customerName || '-',
        billing_name: senderName || customer?.full_name || customerName || '-',
        bank_name: paymentMethod === 'bank_transfer' ? bankRecipient : '',
        attachment: attachmentUrl ? uploadImage?.name || '' : '',
        refference_id: referenceNumber || '',
        no_appr: approvalCode || '',
        no_trace: traceNumber || '',
        notes: notes || '',
        notes_internal: notesInternal || '',
        status: status,
        is_repeat: false
      }

      // Add employee IDs if selected
      if (selectedEmployees.length > 0) {
        payload.employee_id = selectedEmployees.map((emp) => emp.guid)
      }

      // Add discount if applied
      if (discountType && discountAmount) {
        payload.discount_type = discountType
        payload.discount_nominal = parseFloat(discountAmount) || 0
      }

      // Consume voucher before checkout
      if (discountType === 'voucher' && appliedVoucher) {
        try {
          await cartService.consumeVoucher(appliedVoucher.voucher_code)
        } catch (error) {
          console.error('Error consuming voucher:', error)
          notifier.show({
            message: 'Terjadi Kesalahan',
            description: `Gagal menerapkan voucher: ${error?.response?.data?.message || error.message}`,
            severity: 'error'
          })
          return
        }
      }

      const checkoutResponse = await cartService.checkout(payload)
      notifier.show({
        message: !isOnline ? 'Tersimpan Offline' : 'Sukses',
        description: !isOnline
          ? 'Transaksi tersimpan offline. Akan disinkronisasi saat online.'
          : 'Transaksi berhasil dibuat',
        severity: 'success'
      })

      const activeReceiptSettings = receiptSettings || getReceiptSettingsSafe()
      const printOrder = buildPrintPayloadFromCart(checkoutResponse)
      const maxPrintCount = Number(activeReceiptSettings?.maxPrintCount || 1)
      const copies = activeReceiptSettings?.printLimit ? Math.max(1, maxPrintCount) : 1

      const dataToprint = {
        header1: '',
        header2: '',
        header3: '',
        contentHTML: buildReceiptHTML(printOrder, activeReceiptSettings),
        footer1: '',
        footer2: '',
        paperSize: activeReceiptSettings?.paperSize || 'MM58',
        copies,
        receiptSettings: activeReceiptSettings
      }

      // Open preview dialog — user can choose to print or skip
      setPrintPreviewDialog({ open: true, dataToprint, printOrder })
    } catch (error) {
      console.error('Error submitting transaction:', error)
      const errorMessage =
        error?.response?.data?.message ||
        (error instanceof Error ? error.message : 'Gagal membuat transaksi')
      notifier.show({
        message: 'Gagal',
        description: errorMessage,
        severity: 'error'
      })
    } finally {
      setLoading((prev) => ({ ...prev, submit: false }))
    }
  }

  // ================================
  // EFFECTS
  // ================================

  // Calculate final grand total with discount
  useEffect(() => {
    if (!grandTotal || !discountType || !discountAmount) {
      setFinalGrandTotal(grandTotal)
      return
    }

    let updatedGrandTotal = grandTotal
    const discountValue = parseFloat(discountAmount)

    if (discountType === 'voucher' && appliedVoucher) {
      if (appliedVoucher.type === 'nominal') {
        updatedGrandTotal = grandTotal - discountValue
      } else {
        updatedGrandTotal = grandTotal - grandTotal * (discountValue / 100)
      }
    } else if (discountType === 'percentage' && discountValue >= 0 && discountValue <= 100) {
      updatedGrandTotal = grandTotal - grandTotal * (discountValue / 100)
    } else if (discountType === 'nominal' && discountValue >= 0 && discountValue <= grandTotal) {
      updatedGrandTotal = grandTotal - discountValue
    }

    setFinalGrandTotal(updatedGrandTotal)
  }, [grandTotal, discountType, discountAmount, appliedVoucher])

  // Fetch products when search term changes
  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchProducts()
    }, 300)
    return () => clearTimeout(debounce)
  }, [searchTermProduct])

  // Fetch customers when search term changes
  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchCustomers()
    }, 300)
    return () => clearTimeout(debounce)
  }, [searchTermCustomer])

  // Initial data fetch
  useEffect(() => {
    fetchCart()
    fetchEmployees()
    fetchBankOptions()
    fetchRooms()
    fetchCategories()
    fetchCommissionStatus()
    fetchReceiptSettingsForPrint()
  }, [])

  // ================================
  // RETURN VALUES
  // ================================

  return {
    // Network status
    isOnline,

    // Loading states
    loading,

    // Master data
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    customers,
    employees,
    bankOptions,
    rooms,
    productSatuanList,

    // Cart
    cartItems,
    subTotal,
    grandTotal,
    finalGrandTotal,
    fetchCart,

    // Customer
    customer,
    setCustomer,
    customerName,
    setCustomerName,
    searchTermCustomer,
    setSearchTermCustomer,

    // Product selection
    selectedProduct,
    searchTermProduct,
    setSearchTermProduct,
    quantity,
    setQuantity,
    price,
    satuanName,
    selectedSatuanId,
    isSatuanReadonly,
    handleProductChange,
    handleSatuanChange,
    selectedVariants,
    setSelectedVariants,

    // Room
    selectedRoomId,
    setSelectedRoomId,

    // Employee
    selectedEmployees,
    setSelectedEmployees,
    commissionActive,

    // Discount
    discountType,
    discountAmount,
    handleDiscountTypeChange,
    handleDiscountAmountChange,
    voucherCode,
    setVoucherCode,
    appliedVoucher,
    handleVoucherCodeChange,
    handleApplyVoucher,

    // Payment
    paymentMethod,
    status,
    amountPaid,
    change,
    handlePaymentMethodChange,
    handleStatusChange,
    handleAmountPaidChange,

    // Bank Transfer
    referenceNumber,
    setReferenceNumber,
    senderName,
    setSenderName,
    bankRecipient,
    setBankRecipient,
    uploadImage,
    getRootProps,
    getInputProps,

    // Debit/Credit
    cardType,
    setCardType,
    approvalCode,
    setApprovalCode,
    traceNumber,
    setTraceNumber,

    // Notes
    notes,
    setNotes,
    notesInternal,
    setNotesInternal,

    // Cart actions
    handleAddToCart,
    handleAddToCartFromPOS,
    handleUpdateCartQty,
    handleDeleteClick,
    handleConfirmDelete,
    handleCancelDelete,
    deleteDialog,

    // Checkout
    handleSubmit,

    // Print preview
    printPreviewDialog,
    setPrintPreviewDialog,

    // Pagination
    page,
    setPage,
    pageSize,
    setPageSize,

    // Utilities
    formatRupiah
  }
}
