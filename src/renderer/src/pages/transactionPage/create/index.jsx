import {
  ToggleButton,
  ToggleButtonGroup,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  Divider,
  Stack,
  IconButton,
  Select,
  Dialog,
  DialogActions,
  DialogContent,
  Alert,
  FormControl,
  InputLabel,
  Autocomplete,
  CircularProgress,
  DialogTitle,
  DialogContentText,
  Paper,
  Chip,
  Badge,
  Tooltip,
  InputAdornment,
  FormHelperText
} from '@mui/material'
import {
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconTrash,
  IconMinus,
  IconPlus,
  IconSearch,
  IconUser,
  IconShoppingCart,
  IconCash,
  IconCreditCard,
  IconBuildingBank,
  IconQrcode,
  IconDiscount,
  IconUserCheck,
  IconHome,
  IconNotes,
  IconPrinter,
  IconX
} from '@tabler/icons-react'

import Breadcrumb from '@renderer/components/ui/breadcrumb/Breadcrumb'
import { useNavigate } from 'react-router-dom'
import { useCreateTransaction } from './hook/useCreateTransaction'
import { formatRupiah, getImgUrl } from '@renderer/utils/myFunctions'
import { useMemo, useState } from 'react'

// ================================
// BREADCRUMB CONFIG
// ================================
const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Transaksi' }, { title: 'Buat Transaksi' }]

// ================================
// MAIN COMPONENT
// ================================
export const CreateTransactionPage = () => {
  const navigate = useNavigate()
  const [viewMode, setViewMode] = useState('v1')

  const {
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
    productSatuanList,

    // Cart
    cartItems,
    subTotal,
    finalGrandTotal,
    rooms,
    setSelectedRoomId,
    selectedRoomId,

    // Customer
    customer,
    setCustomer,
    customerName,
    setCustomerName,
    setSearchTermCustomer,

    // Product selection
    selectedProduct,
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

    // Employee
    selectedEmployees,
    setSelectedEmployees,

    // Discount
    discountType,
    discountAmount,
    handleDiscountTypeChange,
    handleDiscountAmountChange,
    voucherCode,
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
    setPageSize
  } = useCreateTransaction()

  const [productKeyword, setProductKeyword] = useState('')
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  // POS quick variant / satuan modal
  const [variantModalOpen, setVariantModalOpen] = useState(false)
  const [activeProductForVariant, setActiveProductForVariant] = useState(null)
  const [variantSatuan, setVariantSatuan] = useState(null)
  const [variantQty, setVariantQty] = useState(1)

  // Room / table selector dialog
  const [roomDialogOpen, setRoomDialogOpen] = useState(false)

  const handleProductClick = (product) => {
    const satuans = (product.product_satuan || []).filter((s) => !s.deleted_at)
    const hasSatuans = satuans.length > 0
    const hasVariants = product.is_sub_product || (product.variants && product.variants.length > 0)

    if (hasSatuans || hasVariants) {
      setActiveProductForVariant(product)
      setVariantSatuan(hasSatuans ? satuans[0] : null)
      setVariantQty(1)
      setVariantModalOpen(true)
    } else {
      handleAddToCartFromPOS(product, 1, null)
    }
  }

  const handleConfirmVariantAdd = () => {
    if (activeProductForVariant) {
      handleAddToCartFromPOS(
        activeProductForVariant,
        variantQty,
        variantSatuan ? variantSatuan.id : null
      )
      setVariantModalOpen(false)
      setActiveProductForVariant(null)
      setVariantSatuan(null)
      setVariantQty(1)
    }
  }

  const variantGroups = useMemo(() => selectedProduct?.variants || [], [selectedProduct])
  const requiredVariantGroups = useMemo(
    () => variantGroups.filter((variant) => variant.is_required),
    [variantGroups]
  )
  const missingRequiredVariants = useMemo(
    () =>
      requiredVariantGroups.filter(
        (variant) => !selectedVariants[variant.id] && selectedVariants[variant.id] !== 0
      ),
    [requiredVariantGroups, selectedVariants]
  )
  const hasIncompleteRequiredVariants = missingRequiredVariants.length > 0
  const selectedVariantCount = useMemo(
    () => variantGroups.filter((variant) => Boolean(selectedVariants[variant.id])).length,
    [variantGroups, selectedVariants]
  )

  const filteredProductCards = useMemo(() => {
    let list = products
    const keyword = (productKeyword || '').toLowerCase()
    if (keyword) list = list.filter((item) => (item?.name || '').toLowerCase().includes(keyword))
    if (selectedCategory !== 'ALL') {
      list = list.filter(
        (item) =>
          item.category_id === selectedCategory ||
          item.category_id === parseInt(selectedCategory, 10) ||
          item.category?.id === selectedCategory
      )
    }
    return list
  }, [products, productKeyword, selectedCategory])

  const resolveProductImage = (product) => {
    const rawImage = product?.images || product?.image || product?.product_detail?.image || ''
    if (!rawImage) return ''
    if (/^https?:\/\//i.test(rawImage)) return rawImage
    return getImgUrl(rawImage)
  }

  const formatCartVariants = (variants) => {
    if (!variants) return ''

    if (Array.isArray(variants)) {
      return variants
        .map((item) => (typeof item === 'string' ? item : item?.name || item?.label || ''))
        .map((item) => item.trim())
        .filter(Boolean)
        .join(', ')
    }

    if (typeof variants === 'string') {
      return variants
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .join(', ')
    }

    return ''
  }

  const isAddDisabled =
    !selectedProduct || quantity <= 0 || loading.addToCart || hasIncompleteRequiredVariants

  const isCheckoutDisabled = useMemo(() => {
    if (loading.submit || cartItems.length === 0) return true
    if (paymentMethod === 'bank_transfer' && status === 'PAID') {
      if (!referenceNumber || !senderName || !bankRecipient) return true
    }
    if (paymentMethod === 'debit_credit' && status === 'PAID') {
      if (!cardType || !approvalCode || !traceNumber || !referenceNumber) return true
    }
    if (paymentMethod === 'Cash' && status === 'PAID') {
      if (!amountPaid || Number(amountPaid) <= 0) return true
    }
    return false
  }, [
    loading.submit,
    cartItems.length,
    paymentMethod,
    status,
    referenceNumber,
    senderName,
    bankRecipient,
    cardType,
    approvalCode,
    traceNumber,
    amountPaid
  ])

  const PAYMENT_ICONS = {
    Cash: <IconCash size={18} />,
    bank_transfer: <IconBuildingBank size={18} />,
    debit_credit: <IconCreditCard size={18} />,
    qris: <IconQrcode size={18} />
  }

  const PAYMENT_LABELS = {
    Cash: 'Cash',
    bank_transfer: 'Transfer',
    debit_credit: 'Debit/Credit',
    qris: 'QRIS'
  }

  return (
    <Box>
      {/* Network Status Alert */}
      {!isOnline && (
        <Alert severity="info" sx={{ mb: 2 }}>
          📴 Anda sedang offline. Transaksi tetap bisa dilakukan dan akan disinkronisasi otomatis
          saat kembali online.
        </Alert>
      )}

      {/* Breadcrumb + Mode Toggle */}

      <Breadcrumb showBackButton={true} title="Buat Transaksi" items={BCrumb}>
        <ToggleButtonGroup
          color="primary"
          value={viewMode}
          exclusive
          onChange={(_event, nextMode) => {
            if (nextMode) setViewMode(nextMode)
          }}
          size="small"
          sx={{ bgcolor: 'background.paper', borderRadius: 2, boxShadow: 1 }}
        >
          <ToggleButton value="v1" sx={{ px: 2.5, fontWeight: 600 }}>
            Tampilan Lama
          </ToggleButton>
          <ToggleButton value="v2" sx={{ px: 2.5, fontWeight: 600 }}>
            🖥️ Mode POS
          </ToggleButton>
        </ToggleButtonGroup>
      </Breadcrumb>

      {/* ================================================================
          V2 — POS LAYOUT
      ================================================================ */}
      {viewMode === 'v2' && (
        <>
          <Grid container spacing={2} sx={{ height: 'calc(100vh - 200px)', minHeight: 600 }}>
            {/* ── LEFT PANEL : Product Grid ── */}
            <Grid
              size={{ xs: 12, lg: 8 }}
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              {/* Top bar: search + category filter */}
              <Paper sx={{ p: 2, borderRadius: 2 }}>
                <Stack spacing={1.5}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="h5" fontWeight={800}>
                        Point of Sale
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="Cari produk..."
                        value={productKeyword}
                        onChange={(e) => {
                          setProductKeyword(e.target.value)
                          setSearchTermProduct(e.target.value)
                        }}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <IconSearch size={16} />
                            </InputAdornment>
                          )
                        }}
                      />
                    </Grid>
                  </Grid>

                  {/* Category filter pills */}
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ overflowX: 'auto', pb: 0.5, '::-webkit-scrollbar': { height: 4 } }}
                  >
                    <Chip
                      label="Semua"
                      onClick={() => setSelectedCategory('ALL')}
                      color={selectedCategory === 'ALL' ? 'primary' : 'default'}
                      variant={selectedCategory === 'ALL' ? 'filled' : 'outlined'}
                    />
                    {categories.map((cat) => {
                      const isSelected =
                        selectedCategory === cat.id || selectedCategory === cat.guid
                      return (
                        <Chip
                          key={cat.id || cat.guid}
                          label={cat.name || cat.category_name}
                          onClick={() => setSelectedCategory(cat.id || cat.guid)}
                          color={isSelected ? 'primary' : 'default'}
                          variant={isSelected ? 'filled' : 'outlined'}
                        />
                      )
                    })}
                  </Stack>
                </Stack>
              </Paper>

              {/* Product cards */}
              <Paper
                sx={{
                  p: 2,
                  borderRadius: 2,
                  flex: 1,
                  overflowY: 'auto',
                  minHeight: 0
                }}
              >
                {loading.products ? (
                  <Box py={6} textAlign="center">
                    <CircularProgress size={32} />
                    <Typography variant="body2" mt={1} color="text.secondary">
                      Memuat produk...
                    </Typography>
                  </Box>
                ) : filteredProductCards.length > 0 ? (
                  <Grid container spacing={1.5}>
                    {filteredProductCards.map((product) => {
                      const imgUrl = resolveProductImage(product)
                      return (
                        <Grid
                          size={{ xs: 6, sm: 4, md: 3 }}
                          key={product.guid || product.id || product.name}
                        >
                          <Card
                            sx={{
                              height: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              borderRadius: 2,
                              border: '1px solid',
                              borderColor: 'divider',
                              transition: 'all 0.15s ease',
                              '&:hover': {
                                borderColor: 'primary.light',
                                boxShadow: 3,
                                transform: 'translateY(-2px)'
                              }
                            }}
                          >
                            <Box
                              sx={{
                                height: 100,
                                bgcolor: imgUrl ? 'transparent' : 'grey.100',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: '8px 8px 0 0',
                                overflow: 'hidden'
                              }}
                            >
                              {imgUrl ? (
                                <img
                                  src={imgUrl}
                                  alt={product.name}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  onError={(e) => {
                                    e.target.style.display = 'none'
                                    e.target.parentNode.innerHTML = `<span style="font-size:2rem">📦</span>`
                                  }}
                                />
                              ) : (
                                <Typography variant="h3" sx={{ opacity: 0.4 }}>
                                  📦
                                </Typography>
                              )}
                            </Box>
                            <CardContent
                              sx={{
                                p: 1.5,
                                flexGrow: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between'
                              }}
                            >
                              <Box>
                                <Tooltip title={product.name} placement="top">
                                  <Typography
                                    variant="caption"
                                    fontWeight={600}
                                    display="block"
                                    noWrap
                                    lineHeight={1.3}
                                  >
                                    {product.name}
                                  </Typography>
                                </Tooltip>
                                <Typography
                                  variant="caption"
                                  color="primary.main"
                                  fontWeight={700}
                                  display="block"
                                  mt={0.5}
                                >
                                  {formatRupiah(product.price_walkin || product.price || 0)}
                                </Typography>
                              </Box>
                              <Button
                                variant="contained"
                                fullWidth
                                size="small"
                                onClick={() => handleProductClick(product)}
                                sx={{ mt: 1, fontWeight: 700, borderRadius: 1.5 }}
                              >
                                {product.is_sub_product ||
                                (product.variants && product.variants.length > 0) ||
                                (product.product_satuan || []).filter((s) => !s.deleted_at).length >
                                  0
                                  ? 'Pilih Varian'
                                  : 'Tambah'}
                              </Button>
                            </CardContent>
                          </Card>
                        </Grid>
                      )
                    })}
                  </Grid>
                ) : (
                  <Box py={6} textAlign="center">
                    <Typography variant="h3" sx={{ opacity: 0.3 }}>
                      🔍
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mt={1}>
                      Produk tidak ditemukan
                    </Typography>
                  </Box>
                )}
              </Paper>
            </Grid>

            {/* ── RIGHT PANEL : Cart + Checkout ── */}
            <Grid
              size={{ xs: 12, lg: 4 }}
              sx={{ display: 'flex', flexDirection: 'column', gap: 2, minHeight: 0 }}
            >
              {/* Cart header */}
              <Paper
                sx={{
                  p: 2,
                  borderRadius: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                  minHeight: 0,
                  overflow: 'hidden'
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <IconShoppingCart size={18} />
                    <Typography variant="subtitle1" fontWeight={700}>
                      Keranjang
                    </Typography>
                    {cartItems.length > 0 && (
                      <Badge badgeContent={cartItems.length} color="primary" />
                    )}
                  </Stack>
                  {cartItems.length > 0 && (
                    <Typography variant="caption" color="text.secondary">
                      {cartItems.length} item
                    </Typography>
                  )}
                </Stack>

                {/* Customer selector */}
                <Box mb={1.5}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    mb={0.5}
                  >
                    <IconUser size={13} /> Pelanggan (Opsional)
                  </Typography>
                  <Autocomplete
                    size="small"
                    value={customer}
                    onChange={(_event, newValue) => setCustomer(newValue)}
                    onInputChange={(_event, value) => setSearchTermCustomer(value)}
                    options={customers}
                    getOptionLabel={(option) => option.full_name || option.name || ''}
                    isOptionEqualToValue={(option, value) => option.id === value.id}
                    loading={loading.customers}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        placeholder="Pilih pelanggan..."
                        size="small"
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {loading.customers && <CircularProgress color="inherit" size={14} />}
                              {params.InputProps.endAdornment}
                            </>
                          )
                        }}
                      />
                    )}
                  />
                </Box>

                {/* Room / Table selector — opens dialog */}
                <Box mb={1.5}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    mb={0.5}
                  >
                    <IconHome size={13} /> Meja / Kamar
                  </Typography>
                  <Box
                    p={1}
                    borderRadius={1.5}
                    bgcolor="background.default"
                    border="1px dashed"
                    borderColor="divider"
                    sx={{ cursor: 'pointer' }}
                    onClick={() => setRoomDialogOpen(true)}
                  >
                    <Typography
                      variant="caption"
                      color={selectedRoomId ? 'textPrimary' : 'text.secondary'}
                      fontWeight={selectedRoomId ? 700 : 400}
                      noWrap
                    >
                      {selectedRoomId
                        ? `Meja/Kamar: ${rooms.find((r) => r.guid === selectedRoomId || r.id === selectedRoomId)?.room_no || rooms.find((r) => r.guid === selectedRoomId || r.id === selectedRoomId)?.name || 'Terpilih'}`
                        : 'Klik untuk pilih meja / kamar...'}
                    </Typography>
                  </Box>
                </Box>

                {/* Cart items list */}
                <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
                  {loading.cart ? (
                    <Box py={4} textAlign="center">
                      <CircularProgress size={24} />
                    </Box>
                  ) : cartItems.length > 0 ? (
                    <Stack spacing={1}>
                      {cartItems.map((row, index) => (
                        <Box
                          key={row.cart_items_id || index}
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'background.default'
                          }}
                        >
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="flex-start"
                          >
                            <Box flex={1} minWidth={0} pr={1}>
                              <Typography variant="caption" fontWeight={700} display="block" noWrap>
                                {row.product_name}
                              </Typography>
                              <Stack direction="row" spacing={0.5} alignItems="center" mt={0.25}>
                                <Stack
                                  direction="row"
                                  alignItems="center"
                                  spacing={0.25}
                                  sx={{ mr: 0.5 }}
                                >
                                  <IconButton
                                    size="small"
                                    onClick={() => handleUpdateCartQty(row, row.qty - 1)}
                                    sx={{
                                      border: '1px solid',
                                      borderColor: 'divider',
                                      borderRadius: 1,
                                      p: 0.15
                                    }}
                                  >
                                    <IconMinus size={12} />
                                  </IconButton>
                                  <Typography variant="caption" fontWeight={700} sx={{ px: 0.5 }}>
                                    {row.qty}
                                  </Typography>
                                  <IconButton
                                    size="small"
                                    onClick={() => handleUpdateCartQty(row, row.qty + 1)}
                                    sx={{
                                      border: '1px solid',
                                      borderColor: 'divider',
                                      borderRadius: 1,
                                      p: 0.15
                                    }}
                                  >
                                    <IconPlus size={12} />
                                  </IconButton>
                                </Stack>
                                <Typography variant="caption" color="text.secondary">
                                  × {formatRupiah(row.price)}
                                </Typography>
                                {row._offline && (
                                  <Chip
                                    label="Offline"
                                    size="small"
                                    color="warning"
                                    sx={{ height: 16, fontSize: 10 }}
                                  />
                                )}
                              </Stack>
                              {formatCartVariants(row.variants) && (
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  display="block"
                                  mt={0.25}
                                >
                                  Varian: {formatCartVariants(row.variants)}
                                </Typography>
                              )}
                            </Box>
                            <Stack alignItems="flex-end" spacing={0.5}>
                              <Typography variant="caption" fontWeight={700} color="primary.main">
                                {formatRupiah(row.qty * row.price)}
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={() => handleDeleteClick(row)}
                                color="error"
                                sx={{ p: 0.25 }}
                              >
                                <IconTrash size={14} />
                              </IconButton>
                            </Stack>
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  ) : (
                    <Box py={4} textAlign="center">
                      <Typography variant="h3" sx={{ opacity: 0.25 }}>
                        🛒
                      </Typography>
                      <Typography variant="body2" color="text.secondary" mt={1}>
                        Keranjang masih kosong
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Klik produk untuk menambahkan
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* Subtotal summary */}
                {cartItems.length > 0 && (
                  <>
                    <Divider sx={{ my: 1.5 }} />
                    <Stack spacing={0.5}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="text.secondary">
                          Subtotal
                        </Typography>
                        <Typography variant="body2">{formatRupiah(subTotal)}</Typography>
                      </Stack>
                      {discountType && discountAmount && (
                        <Stack direction="row" justifyContent="space-between">
                          <Typography variant="body2" color="text.secondary">
                            Diskon
                          </Typography>
                          <Typography variant="body2" color="error.main">
                            -{' '}
                            {discountType === 'percentage'
                              ? `${discountAmount}%`
                              : formatRupiah(discountAmount)}
                          </Typography>
                        </Stack>
                      )}
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="subtitle2" fontWeight={700}>
                          Total
                        </Typography>
                        <Typography variant="h6" fontWeight={800} color="primary.main">
                          {formatRupiah(finalGrandTotal)}
                        </Typography>
                      </Stack>
                      <Button
                        variant="contained"
                        fullWidth
                        size="large"
                        onClick={() => setCheckoutOpen(true)}
                        disabled={isCheckoutDisabled}
                        startIcon={loading.submit ? null : <IconShoppingCart size={18} />}
                        sx={{ mt: 1, fontWeight: 800, borderRadius: 2, py: 1.1 }}
                      >
                        {loading.submit ? (
                          <CircularProgress size={20} color="inherit" />
                        ) : (
                          `Bayar Sekarang (${formatRupiah(finalGrandTotal)})`
                        )}
                      </Button>
                    </Stack>
                  </>
                )}
              </Paper>
            </Grid>
          </Grid>

          {/* Quick variant / satuan modal */}
          <Dialog
            open={variantModalOpen}
            onClose={() => setVariantModalOpen(false)}
            maxWidth="xs"
            fullWidth
            PaperProps={{ sx: { borderRadius: 3 } }}
          >
            <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>Pilih Satuan / Varian</DialogTitle>
            <DialogContent>
              {activeProductForVariant && (
                <Box pt={1}>
                  <Typography variant="subtitle1" fontWeight={700} mb={1}>
                    {activeProductForVariant.name || activeProductForVariant.product_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                    Pilih jenis satuan atau varian yang ingin ditambahkan ke pesanan.
                  </Typography>

                  {(activeProductForVariant.product_satuan || []).filter((s) => !s.deleted_at)
                    .length > 0 && (
                    <Stack spacing={1} mb={2.5}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary">
                        PILIHAN SATUAN:
                      </Typography>
                      {activeProductForVariant.product_satuan
                        .filter((s) => !s.deleted_at)
                        .map((s) => (
                          <Box
                            key={s.id}
                            onClick={() => setVariantSatuan(s)}
                            p={1.5}
                            borderRadius={2}
                            border="1px solid"
                            borderColor={variantSatuan?.id === s.id ? 'primary.main' : 'divider'}
                            bgcolor={variantSatuan?.id === s.id ? 'primary.50' : 'background.paper'}
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                            sx={{ cursor: 'pointer' }}
                          >
                            <Typography
                              variant="body2"
                              fontWeight={variantSatuan?.id === s.id ? 700 : 500}
                            >
                              {s.satuan?.name || 'Satuan'}
                            </Typography>
                            <Typography variant="body2" fontWeight={700} color="primary.main">
                              {formatRupiah(
                                s.price ||
                                  activeProductForVariant.price_walkin ||
                                  activeProductForVariant.price
                              )}
                            </Typography>
                          </Box>
                        ))}
                    </Stack>
                  )}

                  <Box display="flex" justifyContent="space-between" alignItems="center" mt={2}>
                    <Typography variant="body2" fontWeight={600}>
                      Jumlah:
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <IconButton
                        size="small"
                        onClick={() => setVariantQty(Math.max(1, variantQty - 1))}
                        sx={{ border: '1px solid', borderColor: 'divider' }}
                      >
                        <IconMinus fontSize="small" />
                      </IconButton>
                      <Typography
                        variant="body1"
                        fontWeight={700}
                        sx={{ minWidth: 30, textAlign: 'center' }}
                      >
                        {variantQty}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => setVariantQty(variantQty + 1)}
                        sx={{ border: '1px solid', borderColor: 'divider' }}
                      >
                        <IconPlus fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Box>
                </Box>
              )}
            </DialogContent>
            <DialogActions sx={{ p: 2.5 }}>
              <Button onClick={() => setVariantModalOpen(false)} color="inherit">
                Batal
              </Button>
              <Button
                variant="contained"
                onClick={handleConfirmVariantAdd}
                disabled={loading.addToCart}
              >
                {loading.addToCart ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  `Tambahkan (${variantQty})`
                )}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Room / Table selector dialog */}
          <Dialog
            open={roomDialogOpen}
            onClose={() => setRoomDialogOpen(false)}
            maxWidth="xs"
            fullWidth
            PaperProps={{ sx: { borderRadius: 3 } }}
          >
            <DialogTitle sx={{ fontWeight: 800 }}>Pilih Kamar / Meja</DialogTitle>
            <DialogContent>
              <Box pt={1}>
                <Autocomplete
                  value={
                    rooms.find((r) => r.guid === selectedRoomId || r.id === selectedRoomId) || null
                  }
                  onChange={(_event, newValue) => {
                    setSelectedRoomId(newValue ? newValue.guid || newValue.id : null)
                    setRoomDialogOpen(false)
                  }}
                  options={rooms}
                  getOptionLabel={(option) => {
                    if (option.customer_name)
                      return `Kamar ${option.room_no} (${option.customer_name})`
                    return `Kamar / Meja ${option.room_no || option.name || ''}`
                  }}
                  isOptionEqualToValue={(option, value) =>
                    (option.guid || option.id) === (value.guid || value.id)
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Cari nomor kamar / tamu..."
                      fullWidth
                      size="small"
                    />
                  )}
                />
              </Box>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
              <Button
                onClick={() => {
                  setSelectedRoomId(null)
                  setRoomDialogOpen(false)
                }}
                color="inherit"
              >
                Reset / Kosongkan
              </Button>
              <Button onClick={() => setRoomDialogOpen(false)} variant="contained" color="primary">
                Tutup
              </Button>
            </DialogActions>
          </Dialog>

          {/* Payment / Checkout modal */}
          <Dialog
            open={checkoutOpen}
            onClose={() => setCheckoutOpen(false)}
            maxWidth="sm"
            fullWidth
            PaperProps={{ sx: { borderRadius: 3 } }}
          >
            <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>Pembayaran</DialogTitle>
            <DialogContent dividers sx={{ pb: 2 }}>
              <Stack spacing={2}>
                {/* Total summary */}
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'primary.50',
                    border: '1px solid',
                    borderColor: 'primary.light'
                  }}
                >
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Subtotal
                    </Typography>
                    <Typography variant="body2">{formatRupiah(subTotal)}</Typography>
                  </Stack>
                  {discountType && discountAmount && (
                    <Stack direction="row" justifyContent="space-between" mt={0.5}>
                      <Typography variant="body2" color="text.secondary">
                        Diskon / Voucher
                      </Typography>
                      <Typography variant="body2" color="error.main" fontWeight={700}>
                        - {formatRupiah(Math.max(0, subTotal - finalGrandTotal))}
                      </Typography>
                    </Stack>
                  )}
                  <Divider sx={{ my: 1 }} />
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1" fontWeight={800}>
                      Total Belanja
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="primary.main">
                      {formatRupiah(finalGrandTotal)}
                    </Typography>
                  </Stack>
                </Box>

                {/* Customer name fallback */}
                {!customer && (
                  <TextField
                    fullWidth
                    size="small"
                    label="Nama Pelanggan"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <IconUser size={15} />
                        </InputAdornment>
                      )
                    }}
                  />
                )}

                {/* Employee */}
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    mb={0.5}
                  >
                    <IconUserCheck size={13} /> Karyawan
                  </Typography>
                  <Autocomplete
                    multiple
                    size="small"
                    value={selectedEmployees}
                    onChange={(_event, newValue) => setSelectedEmployees(newValue)}
                    options={employees}
                    getOptionLabel={(option) => option.employee_name || ''}
                    isOptionEqualToValue={(option, value) => option.guid === value.guid}
                    loading={loading.employees}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        placeholder="Pilih karyawan"
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {loading.employees && <CircularProgress color="inherit" size={14} />}
                              {params.InputProps.endAdornment}
                            </>
                          )
                        }}
                      />
                    )}
                  />
                </Box>

                {/* Discount */}
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    mb={0.5}
                  >
                    <IconDiscount size={13} /> Diskon
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <FormControl size="small" sx={{ minWidth: 140 }}>
                      <Select value={discountType} onChange={handleDiscountTypeChange} displayEmpty>
                        <MenuItem value="">
                          <em>Tanpa diskon</em>
                        </MenuItem>
                        <MenuItem value="percentage">% Persen</MenuItem>
                        <MenuItem value="nominal">Rp Nominal</MenuItem>
                        <MenuItem value="voucher">Voucher Diskon</MenuItem>
                      </Select>
                    </FormControl>
                    {discountType === 'voucher' ? (
                      <Stack direction="row" spacing={1} sx={{ flex: 1 }}>
                        <TextField
                          size="small"
                          placeholder="Masukkan kode voucher"
                          value={voucherCode}
                          onChange={handleVoucherCodeChange}
                          sx={{ flex: 1 }}
                        />
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={handleApplyVoucher}
                          disabled={!!appliedVoucher}
                        >
                          {appliedVoucher ? 'Terkunci' : 'Terapkan'}
                        </Button>
                      </Stack>
                    ) : (
                      discountType && (
                        <TextField
                          size="small"
                          flex={1}
                          placeholder={discountType === 'percentage' ? '0–100' : 'Nominal'}
                          value={discountAmount}
                          onChange={handleDiscountAmountChange}
                          type="number"
                          sx={{ flex: 1 }}
                        />
                      )
                    )}
                  </Stack>
                  {appliedVoucher && (
                    <Typography
                      variant="caption"
                      color="success.main"
                      display="block"
                      mt={0.5}
                      fontWeight={600}
                    >
                      ✓ {appliedVoucher.voucher_code} ({discountAmount}
                      {appliedVoucher.type === 'percentage' ? '%' : ' Rp'})
                    </Typography>
                  )}
                </Box>

                {/* Payment method */}
                <Box>
                  <Typography variant="caption" color="text.secondary" mb={0.5} display="block">
                    Metode Pembayaran
                  </Typography>
                  <Stack direction="row" spacing={1} mb={1.5}>
                    {['Cash', 'bank_transfer', 'debit_credit', 'qris'].map((m) => (
                      <Button
                        key={m}
                        size="small"
                        variant={paymentMethod === m ? 'contained' : 'outlined'}
                        onClick={() => handlePaymentMethodChange({ target: { value: m } })}
                        startIcon={PAYMENT_ICONS[m]}
                        sx={{ flex: 1, borderRadius: 3, fontSize: 11, fontWeight: 700 }}
                      >
                        {PAYMENT_LABELS[m]}
                      </Button>
                    ))}
                  </Stack>
                  <FormControl fullWidth size="small">
                    <InputLabel>Status Pembayaran</InputLabel>
                    <Select value={status} onChange={handleStatusChange} label="Status Pembayaran">
                      {paymentMethod === 'Cash' && <MenuItem value="SUBMIT">Belum Bayar</MenuItem>}
                      <MenuItem value="PAID">Sudah Bayar</MenuItem>
                    </Select>
                  </FormControl>
                </Box>

                {/* Bank transfer fields */}
                {paymentMethod === 'bank_transfer' && status === 'PAID' && (
                  <Stack spacing={1.5}>
                    <TextField
                      size="small"
                      fullWidth
                      label="No. Referensi"
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      required
                    />
                    <TextField
                      size="small"
                      fullWidth
                      label="Nama Pengirim"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      required
                    />
                    <FormControl fullWidth size="small" required>
                      <InputLabel>Bank Penerima</InputLabel>
                      <Select
                        value={bankRecipient}
                        onChange={(e) => setBankRecipient(e.target.value)}
                        label="Bank Penerima"
                      >
                        {bankOptions.map((bank) => (
                          <MenuItem key={bank.id} value={bank.account_no}>
                            {bank.name} – {bank.account_no}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <Box
                      {...getRootProps()}
                      sx={{
                        p: 2,
                        textAlign: 'center',
                        border: '2px dashed',
                        borderColor: uploadImage ? 'success.main' : 'primary.main',
                        borderRadius: 2,
                        bgcolor: uploadImage ? 'success.50' : 'primary.50',
                        cursor: 'pointer'
                      }}
                    >
                      <input {...getInputProps()} />
                      {uploadImage ? (
                        <Typography variant="caption" color="success.main" fontWeight={600}>
                          ✓ {uploadImage.name}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="primary.main">
                          Klik atau drag bukti transfer
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                )}

                {/* Debit/Credit fields */}
                {paymentMethod === 'debit_credit' && status === 'PAID' && (
                  <Stack spacing={1.5}>
                    <FormControl fullWidth size="small" required>
                      <InputLabel>Tipe Kartu</InputLabel>
                      <Select
                        value={cardType}
                        onChange={(e) => setCardType(e.target.value)}
                        label="Tipe Kartu"
                      >
                        <MenuItem value="debit">Debit</MenuItem>
                        <MenuItem value="credit">Kredit</MenuItem>
                      </Select>
                    </FormControl>
                    <TextField
                      size="small"
                      fullWidth
                      label="Approval Code"
                      value={approvalCode}
                      onChange={(e) => setApprovalCode(e.target.value)}
                      required
                    />
                    <TextField
                      size="small"
                      fullWidth
                      label="Trace Number"
                      value={traceNumber}
                      onChange={(e) => setTraceNumber(e.target.value)}
                      required
                    />
                    <TextField
                      size="small"
                      fullWidth
                      label="No. Referensi"
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      required
                    />
                  </Stack>
                )}

                {/* Cash amount paid */}
                {paymentMethod === 'Cash' && status === 'PAID' && (
                  <Box>
                    <TextField
                      fullWidth
                      size="small"
                      label="Jumlah Bayar"
                      value={amountPaid}
                      onChange={handleAmountPaidChange}
                      onKeyPress={(e) => {
                        if (!/[0-9]/.test(e.key)) e.preventDefault()
                      }}
                      InputProps={{
                        startAdornment: <InputAdornment position="start">Rp</InputAdornment>
                      }}
                    />
                    {change > 0 && (
                      <Stack direction="row" justifyContent="space-between" mt={1} px={0.5}>
                        <Typography variant="caption" color="text.secondary">
                          Kembalian
                        </Typography>
                        <Typography variant="subtitle2" color="success.main" fontWeight={700}>
                          {formatRupiah(change)}
                        </Typography>
                      </Stack>
                    )}
                  </Box>
                )}

                {/* Notes */}
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    mb={0.5}
                  >
                    <IconNotes size={13} /> Catatan
                  </Typography>
                  <Stack spacing={1}>
                    <TextField
                      size="small"
                      fullWidth
                      multiline
                      rows={2}
                      label="Catatan Pelanggan"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      multiline
                      rows={2}
                      label="Catatan Internal"
                      value={notesInternal}
                      onChange={(e) => setNotesInternal(e.target.value)}
                    />
                  </Stack>
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 2.5 }}>
              <Button onClick={() => setCheckoutOpen(false)} color="inherit">
                Batal
              </Button>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                size="large"
                onClick={async () => {
                  await handleSubmit()
                  setCheckoutOpen(false)
                }}
                disabled={isCheckoutDisabled}
                sx={{ borderRadius: 2, fontWeight: 700, py: 1.5 }}
              >
                {loading.submit ? (
                  <CircularProgress size={22} color="inherit" />
                ) : (
                  `Bayar Sekarang · ${formatRupiah(finalGrandTotal)}`
                )}
              </Button>
            </DialogActions>
          </Dialog>
        </>
      )}

      {/* ================================================================
          V1 — ORIGINAL LAYOUT
      ================================================================ */}
      <Grid container spacing={3} sx={{ display: viewMode === 'v1' ? 'flex' : 'none' }}>
        {/* ================================
            CUSTOMER & PRODUCT SELECTION
        ================================ */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            {/* Customer Selection */}
            <Grid container spacing={2} mb={2}>
              <Grid size={{ xs: 12, md: 9 }}>
                <Autocomplete
                  value={customer}
                  onChange={(_event, newValue) => setCustomer(newValue)}
                  onInputChange={(_event, value) => setSearchTermCustomer(value)}
                  options={customers}
                  getOptionLabel={(option) => option.full_name || ''}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  loading={loading.customers}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Customer"
                      fullWidth
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {loading.customers && <CircularProgress color="inherit" size={20} />}
                            {params.InputProps.endAdornment}
                          </>
                        )
                      }}
                    />
                  )}
                  noOptionsText={loading.customers ? 'Mencari...' : 'Pelanggan tidak ditemukan'}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <Typography variant="body2" color="text.secondary" mt={2}>
                  Telepon: {customer?.phone || '-'}
                </Typography>
              </Grid>
            </Grid>

            {/* Product Selection */}
            <Box mt={2} p={2} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
              <Grid container spacing={2} alignItems="center">
                {/* Product Autocomplete */}
                <Grid size={{ xs: 12, md: 3 }}>
                  <Autocomplete
                    value={selectedProduct}
                    onChange={handleProductChange}
                    onInputChange={(_event, value) => setSearchTermProduct(value)}
                    options={products}
                    getOptionLabel={(option) => option.name || ''}
                    isOptionEqualToValue={(option, value) => option.id === value.id}
                    loading={loading.products}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Pilih Produk"
                        fullWidth
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {loading.products && <CircularProgress color="inherit" size={20} />}
                              {params.InputProps.endAdornment}
                            </>
                          )
                        }}
                      />
                    )}
                    noOptionsText={loading.products ? 'Mencari...' : 'Produk tidak ditemukan'}
                  />
                </Grid>

                {/* Price */}
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField label="Harga" value={formatRupiah(price)} fullWidth disabled />
                </Grid>

                {/* Product Name */}
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField
                    label="Nama Item"
                    value={selectedProduct?.name || ''}
                    fullWidth
                    disabled
                  />
                </Grid>

                {/* Quantity */}
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField
                    label="Jumlah"
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    fullWidth
                    inputProps={{ min: 1 }}
                  />
                </Grid>

                {/* Satuan */}
                <Grid size={{ xs: 6, md: 2 }}>
                  {isSatuanReadonly ? (
                    <TextField label="Satuan" value={satuanName} fullWidth disabled />
                  ) : (
                    <Autocomplete
                      value={productSatuanList.find((item) => item.id === selectedSatuanId) || null}
                      onChange={handleSatuanChange}
                      options={productSatuanList}
                      getOptionLabel={(option) => option.satuan?.name || ''}
                      isOptionEqualToValue={(option, value) => option.id === value?.id}
                      renderInput={(params) => (
                        <TextField {...params} label="Pilih Satuan" fullWidth />
                      )}
                    />
                  )}
                </Grid>

                {/* Variants V1 */}
                {variantGroups.length > 0 && (
                  <Grid size={{ xs: 12 }}>
                    <Box
                      sx={{
                        p: 2,
                        border: '1px dashed',
                        borderColor: hasIncompleteRequiredVariants ? 'warning.main' : 'divider',
                        borderRadius: 2,
                        bgcolor: hasIncompleteRequiredVariants ? 'warning.50' : 'background.paper'
                      }}
                    >
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={1}
                        justifyContent="space-between"
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        mb={1.5}
                      >
                        <Typography variant="subtitle2" fontWeight={700}>
                          Pilihan Varian Produk
                        </Typography>
                        <Stack direction="row" spacing={0.75}>
                          <Chip
                            label={`${selectedVariantCount}/${variantGroups.length} dipilih`}
                            size="small"
                            color={selectedVariantCount > 0 ? 'primary' : 'default'}
                          />
                          {requiredVariantGroups.length > 0 && (
                            <Chip
                              label={`${requiredVariantGroups.length} wajib`}
                              size="small"
                              color={hasIncompleteRequiredVariants ? 'warning' : 'success'}
                              variant={hasIncompleteRequiredVariants ? 'filled' : 'outlined'}
                            />
                          )}
                        </Stack>
                      </Stack>

                      {hasIncompleteRequiredVariants && (
                        <Alert severity="warning" sx={{ mb: 1.5 }}>
                          Pilih varian wajib:{' '}
                          {missingRequiredVariants.map((item) => item.name).join(', ')}
                        </Alert>
                      )}

                      <Grid container spacing={2}>
                        {variantGroups.map((variantGroup) => {
                          const isRequired = Boolean(variantGroup.is_required)
                          const value = selectedVariants[variantGroup.id] || ''
                          const hasError = isRequired && !value

                          return (
                            <Grid key={variantGroup.id} size={{ xs: 12, md: 4 }}>
                              <FormControl fullWidth error={hasError}>
                                <InputLabel>
                                  {variantGroup.name}
                                  {isRequired ? ' *' : ''}
                                </InputLabel>
                                <Select
                                  value={value}
                                  onChange={(e) =>
                                    setSelectedVariants((prev) => ({
                                      ...prev,
                                      [variantGroup.id]: e.target.value || null
                                    }))
                                  }
                                  label={variantGroup.name + (isRequired ? ' *' : '')}
                                >
                                  {!isRequired && (
                                    <MenuItem value="">
                                      <em>Tidak ada</em>
                                    </MenuItem>
                                  )}
                                  {variantGroup.items.map((item) => (
                                    <MenuItem key={item.id} value={item.id}>
                                      {item.name}
                                      {item.price > 0 ? ` (+${formatRupiah(item.price)})` : ''}
                                    </MenuItem>
                                  ))}
                                </Select>
                                <FormHelperText>
                                  {hasError
                                    ? 'Wajib dipilih'
                                    : isRequired
                                      ? 'Varian wajib'
                                      : 'Varian opsional'}
                                </FormHelperText>
                              </FormControl>
                            </Grid>
                          )
                        })}
                      </Grid>
                    </Box>
                  </Grid>
                )}

                {/* Add Button */}
                <Grid size={{ xs: 12, md: 1 }}>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleAddToCart}
                    disabled={isAddDisabled}
                    fullWidth
                    sx={{ height: 56 }}
                  >
                    {loading.addToCart ? <CircularProgress size={24} color="inherit" /> : 'Tambah'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Paper>
        </Grid>

        {/* ================================
            CART TABLE
        ================================ */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ borderRadius: 2 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>No</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Item</TableCell>
                    <TableCell>Satuan</TableCell>
                    <TableCell>Harga</TableCell>
                    <TableCell>Jumlah</TableCell>
                    <TableCell>Total</TableCell>
                    <TableCell align="center">Aksi</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading.cart ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center">
                        <CircularProgress size={24} />
                      </TableCell>
                    </TableRow>
                  ) : cartItems.length > 0 ? (
                    cartItems.map((row, index) => (
                      <TableRow key={row.cart_items_id || index}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>{row.customer_name || '-'}</TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <span>{row.product_name}</span>
                            {row._offline && (
                              <Chip
                                label="Offline"
                                size="small"
                                color="warning"
                                variant="outlined"
                              />
                            )}
                          </Stack>
                          {formatCartVariants(row.variants) && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              display="block"
                              mt={0.5}
                            >
                              Varian: {formatCartVariants(row.variants)}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.product_satuan?.satuan?.name ||
                            row.product?.satuan_detail?.name ||
                            '-'}
                        </TableCell>
                        <TableCell>{formatRupiah(row.price)}</TableCell>
                        <TableCell>{row.qty}</TableCell>
                        <TableCell>{formatRupiah(row.qty * row.price)}</TableCell>
                        <TableCell align="center">
                          <Button
                            variant="contained"
                            color="warning"
                            size="small"
                            onClick={() => handleDeleteClick(row)}
                            startIcon={<IconTrash size={16} />}
                          >
                            Hapus
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} align="center">
                        <Typography color="text.secondary">Keranjang kosong</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Pagination */}
            <Divider />
            <Stack direction="row" justifyContent="space-between" p={2} alignItems="center">
              <Typography variant="body2">{cartItems.length} Items</Typography>

              <Stack direction="row" gap={1} alignItems="center">
                <IconButton onClick={() => setPage(1)} disabled={page === 1} size="small">
                  <IconChevronsLeft size={18} />
                </IconButton>
                <IconButton onClick={() => setPage(page - 1)} disabled={page === 1} size="small">
                  <IconChevronLeft size={18} />
                </IconButton>
                <Typography variant="body2">Page {page}</Typography>
                <IconButton onClick={() => setPage(page + 1)} size="small">
                  <IconChevronRight size={18} />
                </IconButton>
                <IconButton onClick={() => setPage(page + 1)} size="small">
                  <IconChevronsRight size={18} />
                </IconButton>
              </Stack>

              <Stack direction="row" alignItems="center" gap={1}>
                <Typography variant="body2">Rows per page:</Typography>
                <Select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  size="small"
                >
                  {[10, 15, 20, 25].map((size) => (
                    <MenuItem key={size} value={size}>
                      {size}
                    </MenuItem>
                  ))}
                </Select>
              </Stack>
            </Stack>
          </Paper>
        </Grid>

        {/* ================================
            PAYMENT SECTION
        ================================ */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            {/* Customer Name (if no customer selected) */}
            {!customer && (
              <Box mb={3}>
                <Typography variant="h6" gutterBottom>
                  Pelanggan
                </Typography>
                <TextField
                  fullWidth
                  label="Nama Pelanggan"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  variant="outlined"
                />
              </Box>
            )}

            {/* Employee Selection */}
            <Box mb={3}>
              <Typography variant="h6" gutterBottom>
                Karyawan
              </Typography>
              <Autocomplete
                multiple
                value={selectedEmployees}
                onChange={(_event, newValue) => setSelectedEmployees(newValue)}
                options={employees}
                getOptionLabel={(option) => option.employee_name || ''}
                isOptionEqualToValue={(option, value) => option.guid === value.guid}
                loading={loading.employees}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Pilih Karyawan"
                    fullWidth
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loading.employees && <CircularProgress color="inherit" size={20} />}
                          {params.InputProps.endAdornment}
                        </>
                      )
                    }}
                  />
                )}
              />
            </Box>

            {/* Discount Section */}
            <Box mb={3}>
              <Typography variant="h6" gutterBottom>
                Diskon Pesanan
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 12 }}>
                  <FormControl fullWidth>
                    <InputLabel>Pilih Diskon</InputLabel>
                    <Select
                      value={discountType}
                      onChange={handleDiscountTypeChange}
                      label="Pilih Diskon"
                    >
                      <MenuItem value="">
                        <em>Tidak ada diskon</em>
                      </MenuItem>
                      <MenuItem value="percentage">Diskon Persen</MenuItem>
                      <MenuItem value="nominal">Diskon Nominal</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                {discountType && (
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      label={
                        discountType === 'nominal'
                          ? 'Besar Diskon (Nominal)'
                          : 'Besar Diskon (Persentase)'
                      }
                      value={discountAmount}
                      onChange={handleDiscountAmountChange}
                      type="number"
                      placeholder={`Masukkan diskon ${discountType === 'nominal' ? 'nominal' : '%'}`}
                    />
                  </Grid>
                )}
              </Grid>
            </Box>

            {/* Payment Method */}
            <Box mb={3}>
              <Typography variant="h6" gutterBottom>
                Pembayaran
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Metode Pembayaran</InputLabel>
                    <Select
                      value={paymentMethod}
                      onChange={handlePaymentMethodChange}
                      label="Metode Pembayaran"
                    >
                      <MenuItem value="Cash">Cash</MenuItem>
                      <MenuItem value="bank_transfer">Transfer</MenuItem>
                      <MenuItem value="debit_credit">Debit/Credit</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Status Pembayaran</InputLabel>
                    <Select value={status} onChange={handleStatusChange} label="Status Pembayaran">
                      {paymentMethod === 'Cash' && <MenuItem value="SUBMIT">Belum Bayar</MenuItem>}
                      <MenuItem value="PAID">Sudah Bayar</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </Box>

            {/* Bank Transfer Fields */}
            {paymentMethod === 'bank_transfer' && status === 'PAID' && (
              <Box mb={3}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      label="Nomor Referensi"
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      label="Nama Pengirim"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <FormControl fullWidth required>
                      <InputLabel>Bank Penerima</InputLabel>
                      <Select
                        value={bankRecipient}
                        onChange={(e) => setBankRecipient(e.target.value)}
                        label="Bank Penerima"
                      >
                        {bankOptions.map((bank) => (
                          <MenuItem key={bank.id} value={bank.account_no}>
                            {bank.name} - {bank.account_no}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="body2" mb={1}>
                      Bukti Struk
                    </Typography>
                    <Box
                      {...getRootProps()}
                      sx={{
                        p: 3,
                        textAlign: 'center',
                        border: '2px dashed',
                        borderColor: 'primary.main',
                        borderRadius: 2,
                        bgcolor: 'primary.light',
                        cursor: 'pointer'
                      }}
                    >
                      <input {...getInputProps()} />
                      <Typography color="primary">
                        Drag & drop file atau klik untuk memilih
                      </Typography>
                    </Box>
                    {uploadImage && (
                      <Box mt={2} textAlign="center">
                        <Typography variant="body2">File: {uploadImage.name}</Typography>
                        <img
                          src={URL.createObjectURL(uploadImage)}
                          alt="Preview"
                          style={{ maxWidth: 300, height: 'auto', marginTop: 8 }}
                        />
                      </Box>
                    )}
                  </Grid>
                </Grid>
              </Box>
            )}

            {/* Debit/Credit Fields */}
            {paymentMethod === 'debit_credit' && status === 'PAID' && (
              <Box mb={3}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 3 }}>
                    <FormControl fullWidth required>
                      <InputLabel>Tipe Kartu</InputLabel>
                      <Select
                        value={cardType}
                        onChange={(e) => setCardType(e.target.value)}
                        label="Tipe Kartu"
                      >
                        <MenuItem value="debit">Debit</MenuItem>
                        <MenuItem value="credit">Kredit</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, md: 3 }}>
                    <TextField
                      fullWidth
                      label="Approval Code"
                      value={approvalCode}
                      onChange={(e) => setApprovalCode(e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 3 }}>
                    <TextField
                      fullWidth
                      label="Trace Number"
                      value={traceNumber}
                      onChange={(e) => setTraceNumber(e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 3 }}>
                    <TextField
                      fullWidth
                      label="Nomor Referensi"
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      required
                    />
                  </Grid>
                </Grid>
              </Box>
            )}

            {/* Notes */}
            <Grid container spacing={2} mb={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Catatan Pelanggan"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Catatan Internal"
                  value={notesInternal}
                  onChange={(e) => setNotesInternal(e.target.value)}
                />
              </Grid>
            </Grid>

            {/* Cash Payment Amount */}
            {paymentMethod === 'Cash' && status === 'PAID' && (
              <Grid container spacing={2} mb={3}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Jumlah Bayar"
                    value={amountPaid}
                    onKeyPress={(event) => {
                      if (!/[0-9]/.test(event.key)) event.preventDefault()
                    }}
                    onChange={handleAmountPaidChange}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="h6" color="text.secondary">
                    Kembalian:
                  </Typography>
                  <Typography variant="h5" color="primary">
                    {formatRupiah(change)}
                  </Typography>
                </Grid>
              </Grid>
            )}

            {/* Totals */}
            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="body1" color="text.secondary">
                  Sub Total:
                </Typography>
                <Typography variant="h6">{formatRupiah(subTotal)}</Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography variant="body1" color="text.secondary">
                  Total Belanja:
                </Typography>
                <Typography variant="h5" color="primary" fontWeight={700}>
                  {formatRupiah(finalGrandTotal)}
                </Typography>
              </Grid>
            </Grid>

            {/* Submit Button */}
            <Box mt={3} textAlign="right">
              <Button
                variant="contained"
                color="primary"
                size="large"
                onClick={handleSubmit}
                disabled={loading.submit || cartItems.length === 0}
              >
                {loading.submit ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Proses Sekarang'
                )}
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* [REMOVED - V2 checkout is now integrated in the right panel above]
      {viewMode === 'v2' && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12 }}>
            <Paper sx={{ p: 3, borderRadius: 2 }}>
              {!customer && (
                <Box mb={3}>
                  <Typography variant="h6" gutterBottom>
                    Pelanggan
                  </Typography>
                  <TextField
                    fullWidth
                    label="Nama Pelanggan"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    variant="outlined"
                  />
                </Box>
              )}

              <Box mb={3}>
                <Typography variant="h6" gutterBottom>
                  Karyawan
                </Typography>
                <Autocomplete
                  multiple
                  value={selectedEmployees}
                  onChange={(_event, newValue) => setSelectedEmployees(newValue)}
                  options={employees}
                  getOptionLabel={(option) => option.employee_name || ''}
                  isOptionEqualToValue={(option, value) => option.guid === value.guid}
                  loading={loading.employees}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Pilih Karyawan"
                      fullWidth
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {loading.employees && <CircularProgress color="inherit" size={20} />}
                            {params.InputProps.endAdornment}
                          </>
                        )
                      }}
                    />
                  )}
                />
              </Box>

              <Box mb={3}>
                <Typography variant="h6" gutterBottom>
                  Diskon Pesanan
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 12 }}>
                    <FormControl fullWidth>
                      <InputLabel>Pilih Diskon</InputLabel>
                      <Select
                        value={discountType}
                        onChange={handleDiscountTypeChange}
                        label="Pilih Diskon"
                      >
                        <MenuItem value="">
                          <em>Tidak ada diskon</em>
                        </MenuItem>
                        <MenuItem value="percentage">Diskon Persen</MenuItem>
                        <MenuItem value="nominal">Diskon Nominal</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  {discountType && (
                    <Grid size={{ xs: 12, md: 6 }}>
                      <TextField
                        fullWidth
                        label={
                          discountType === 'nominal'
                            ? 'Besar Diskon (Nominal)'
                            : 'Besar Diskon (Persentase)'
                        }
                        value={discountAmount}
                        onChange={handleDiscountAmountChange}
                        type="number"
                        placeholder={`Masukkan diskon ${discountType === 'nominal' ? 'nominal' : '%'}`}
                      />
                    </Grid>
                  )}
                </Grid>
              </Box>

              <Box mb={3}>
                <Typography variant="h6" gutterBottom>
                  Pembayaran
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Metode Pembayaran</InputLabel>
                      <Select
                        value={paymentMethod}
                        onChange={handlePaymentMethodChange}
                        label="Metode Pembayaran"
                      >
                        <MenuItem value="Cash">Cash</MenuItem>
                        <MenuItem value="bank_transfer">Transfer</MenuItem>
                        <MenuItem value="debit_credit">Debit/Credit</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Status Pembayaran</InputLabel>
                      <Select
                        value={status}
                        onChange={handleStatusChange}
                        label="Status Pembayaran"
                      >
                        {paymentMethod === 'Cash' && (
                          <MenuItem value="SUBMIT">Belum Bayar</MenuItem>
                        )}
                        <MenuItem value="PAID">Sudah Bayar</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </Box>

              {paymentMethod === 'bank_transfer' && status === 'PAID' && (
                <Box mb={3}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <TextField
                        fullWidth
                        label="Nomor Referensi"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        required
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <TextField
                        fullWidth
                        label="Nama Pengirim"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        required
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <FormControl fullWidth required>
                        <InputLabel>Bank Penerima</InputLabel>
                        <Select
                          value={bankRecipient}
                          onChange={(e) => setBankRecipient(e.target.value)}
                          label="Bank Penerima"
                        >
                          {bankOptions.map((bank) => (
                            <MenuItem key={bank.id} value={bank.account_no}>
                              {bank.name} - {bank.account_no}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="body2" mb={1}>
                        Bukti Struk
                      </Typography>
                      <Box
                        {...getRootProps()}
                        sx={{
                          p: 3,
                          textAlign: 'center',
                          border: '2px dashed',
                          borderColor: 'primary.main',
                          borderRadius: 2,
                          bgcolor: 'primary.light',
                          cursor: 'pointer'
                        }}
                      >
                        <input {...getInputProps()} />
                        <Typography color="primary">
                          Drag & drop file atau klik untuk memilih
                        </Typography>
                      </Box>
                      {uploadImage && (
                        <Box mt={2} textAlign="center">
                          <Typography variant="body2">File: {uploadImage.name}</Typography>
                          <img
                            src={URL.createObjectURL(uploadImage)}
                            alt="Preview"
                            style={{ maxWidth: 300, height: 'auto', marginTop: 8 }}
                          />
                        </Box>
                      )}
                    </Grid>
                  </Grid>
                </Box>
              )}

              {paymentMethod === 'debit_credit' && status === 'PAID' && (
                <Box mb={3}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 3 }}>
                      <FormControl fullWidth required>
                        <InputLabel>Tipe Kartu</InputLabel>
                        <Select
                          value={cardType}
                          onChange={(e) => setCardType(e.target.value)}
                          label="Tipe Kartu"
                        >
                          <MenuItem value="debit">Debit</MenuItem>
                          <MenuItem value="credit">Kredit</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                      <TextField
                        fullWidth
                        label="Approval Code"
                        value={approvalCode}
                        onChange={(e) => setApprovalCode(e.target.value)}
                        required
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                      <TextField
                        fullWidth
                        label="Trace Number"
                        value={traceNumber}
                        onChange={(e) => setTraceNumber(e.target.value)}
                        required
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                      <TextField
                        fullWidth
                        label="Nomor Referensi"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        required
                      />
                    </Grid>
                  </Grid>
                </Box>
              )}

              <Grid container spacing={2} mb={3}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Catatan Pelanggan"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Catatan Internal"
                    value={notesInternal}
                    onChange={(e) => setNotesInternal(e.target.value)}
                  />
                </Grid>
              </Grid>

              {paymentMethod === 'Cash' && status === 'PAID' && (
                <Grid container spacing={2} mb={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      label="Jumlah Bayar"
                      value={amountPaid}
                      onKeyPress={(event) => {
                        if (!/[0-9]/.test(event.key)) event.preventDefault()
                      }}
                      onChange={handleAmountPaidChange}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="h6" color="text.secondary">
                      Kembalian:
                    </Typography>
                    <Typography variant="h5" color="primary">
                      {formatRupiah(change)}
                    </Typography>
                  </Grid>
                </Grid>
              )}

              <Divider sx={{ my: 2 }} />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="body1" color="text.secondary">
                    Sub Total:
                  </Typography>
                  <Typography variant="h6">{formatRupiah(subTotal)}</Typography>
                </Grid>
                <Grid xs={12} md={6}>
                  <Typography variant="body1" color="text.secondary">
                    Total Belanja:
                  </Typography>
                  <Typography variant="h5" color="primary" fontWeight={700}>
                    {formatRupiah(finalGrandTotal)}
                  </Typography>
                </Grid>
              </Grid>

              <Box mt={3} textAlign="right">
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  onClick={handleSubmit}
                  disabled={loading.submit || cartItems.length === 0}
                >
                  {loading.submit ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Proses Sekarang'
                  )}
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}
      */}

      {/* ================================================================
          PRINT PREVIEW DIALOG
      ================================================================ */}
      <Dialog
        open={printPreviewDialog.open}
        onClose={() => {
          setPrintPreviewDialog({ open: false, dataToprint: null })
          navigate('/transaction/history')
        }}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Stack direction="row" spacing={1} alignItems="center">
              <IconPrinter size={20} />
              <Typography variant="subtitle1" fontWeight={700}>
                Preview Struk
              </Typography>
            </Stack>
            <IconButton
              size="small"
              onClick={() => {
                setPrintPreviewDialog({ open: false, dataToprint: null })
                navigate('/transaction/history')
              }}
            >
              <IconX size={18} />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, bgcolor: '#f5f5f5' }}>
          {/* Thermal receipt preview using iframe */}
          {printPreviewDialog.dataToprint && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                py: 2,
                px: 1,
                overflowY: 'auto',
                maxHeight: '60vh'
              }}
            >
              <Box
                sx={{
                  bgcolor: '#fff',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
                  borderRadius: 1,
                  width: 300,
                  p: 0,
                  overflow: 'hidden'
                }}
              >
                <iframe
                  srcDoc={printPreviewDialog.dataToprint.contentHTML}
                  style={{
                    width: '100%',
                    border: 'none',
                    display: 'block',
                    minHeight: 480
                  }}
                  title="Struk Preview"
                  onLoad={(e) => {
                    // Auto-resize iframe to content height
                    try {
                      const h = e.target.contentDocument?.body?.scrollHeight
                      if (h) e.target.style.height = h + 24 + 'px'
                    } catch (error) {
                      console.log(error)
                    }
                  }}
                />
              </Box>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            variant="outlined"
            color="inherit"
            fullWidth
            onClick={() => {
              setPrintPreviewDialog({ open: false, dataToprint: null })
              navigate('/transaction/history')
            }}
          >
            Lewati
          </Button>
          <Button
            variant="contained"
            color="primary"
            fullWidth
            startIcon={<IconPrinter size={16} />}
            onClick={async () => {
              try {
                if (printPreviewDialog.dataToprint) {
                  const result = await window.api.printOrderReceipt(printPreviewDialog.dataToprint)
                  if (!result?.success) {
                    console.error('Print receipt gagal:', result?.error || 'Unknown error')
                  }
                }
              } catch (error) {
                console.error('Print receipt error:', error)
              }

              setPrintPreviewDialog({ open: false, dataToprint: null })
              navigate('/transaction/history')
            }}
          >
            Print Struk
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onClose={handleCancelDelete}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus item {deleteDialog.item?.product_name} dari keranjang?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelDelete}>Batal</Button>
          <Button onClick={handleConfirmDelete} color="error" autoFocus>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
