// Aturan bisnis POS (diskon, promo, bonus, pajak). Disamakan dengan versi web
// (DMB_Front_Web: transaction/create). Tanpa React agar mudah diuji.

// Outlet SPA yang selalu dikenakan pajak, sama seperti di web
const SPA_OUTLET_GUID = '845182db-c726-41cb-9d00-1440d08ef48a'

export const DEFAULT_GROUP_DISCOUNTS = [
  {
    id: '1',
    group_name: 'Corporate / Perusahaan',
    discount_type: 'percentage',
    discount_value: 15,
    min_quantity: 1,
    note: 'Diskon kerjasama instansi / corporate partner',
    is_active: true
  },
  {
    id: '2',
    group_name: 'Member VIP / Gold',
    discount_type: 'percentage',
    discount_value: 10,
    min_quantity: 1,
    note: 'Diskon loyalitas tamu VIP',
    is_active: true
  },
  {
    id: '3',
    group_name: 'Komunitas & Event',
    discount_type: 'nominal',
    discount_value: 50000,
    min_quantity: 3,
    note: 'Booking rombongan minimal 3 kamar',
    is_active: true
  },
  {
    id: '4',
    group_name: 'Karyawan / Internal',
    discount_type: 'percentage',
    discount_value: 25,
    min_quantity: 1,
    note: 'Diskon khusus staf dan keluarga',
    is_active: true
  }
]

export const groupDiscountKey = (outletGuid) => `dmb_group_discounts_${outletGuid}`

export const formatIDR = (value) => `Rp ${Number(value || 0).toLocaleString('id-ID')}`

export const cartKey = (item) =>
  String(item.cart_items_id || item.id || item.product_id || item.guid)

export const activeSatuans = (product) =>
  (product.product_satuan || []).filter((s) => !s.deleted_at)

export const needsOptions = (product) =>
  activeSatuans(product).length > 0 || product.variants?.length > 0

const cartProductIds = (item) =>
  [item.product_id, item.product_guid, item.product?.guid, item.product?.id]
    .filter(Boolean)
    .map(String)

/** Apakah item keranjang adalah produk yang dimaksud promo */
export const matchesPromo = (promo, item) => {
  const ids = cartProductIds(item)
  if ([promo.productGuid, promo.productId].some((id) => id && ids.includes(String(id)))) {
    return true
  }

  const cartName = String(item.product_name || item.name || '')
    .trim()
    .toLowerCase()
  const promoName = String(promo.productName || '')
    .trim()
    .toLowerCase()
  if (!cartName || !promoName) return false

  return (
    cartName === promoName ||
    cartName.startsWith(`${promoName} (`) ||
    cartName.startsWith(`${promoName} - `)
  )
}

export const findPromoItem = (promo, cart) => cart.find((item) => matchesPromo(promo, item))

/** Pesan jika syarat minimal promo belum terpenuhi, selain itu null */
export const promoRequirementError = (promo, item, cartTotal) => {
  const name = promo.promo_name || promo.name
  if (promo.min_qty && Number(item.qty || 1) < promo.min_qty) {
    return `Promo "${name}" membutuhkan minimal beli ${promo.min_qty} item.`
  }
  if (promo.min_subtotal && cartTotal < promo.min_subtotal) {
    return `Promo "${name}" membutuhkan minimal belanja ${formatIDR(promo.min_subtotal)}.`
  }
  return null
}

export const toItemDiscount = (promo, item) => ({
  cart_items_id: item.cart_items_id || item.id,
  product_guid: item.product_id || item.product_guid || item.guid,
  discount_type: promo.type || 'nominal',
  discount_nominal: Number(promo.value || 0),
  promo_name: promo.promo_name || promo.name,
  allow_cashier_edit: Boolean(promo.allow_cashier_edit),
  promo_key: promo.key
})

export const isBonusOutOfStock = (bonus) =>
  Boolean(bonus.is_inventory) && Number(bonus.stock ?? 0) < Number(bonus.qty || 1)

export const toBonusItem = (bonus, promo) => ({
  product_guid: bonus.product_guid,
  product_name: bonus.product_name,
  qty: Number(bonus.qty || 1),
  promo_name: promo.promo_name || promo.name,
  promo_key: promo.key
})

export const lineTotal = (item) => Number(item.qty || 1) * Number(item.price || 0)

export const lineDiscount = (item, rule) => {
  if (!rule) return 0
  const total = lineTotal(item)
  const value = Number(rule.discount_nominal || 0)
  if (rule.discount_type === 'percentage') return total * (Math.min(100, value) / 100)
  return Math.min(total, value)
}

const orderDiscount = (base, discountType, discountAmount, voucher) => {
  const value = parseFloat(discountAmount)
  if (!discountType || !value || value < 0) return 0

  const type = discountType === 'voucher' ? voucher?.type : discountType
  if (discountType === 'voucher' && !voucher) return 0
  if (type === 'percentage') return value <= 100 ? base * (value / 100) : 0
  if (discountType === 'voucher') return Math.min(base, value)
  return value <= base ? value : 0
}

export const isTaxEnabled = ({ outletSetting, outletGuid, categoryId, categoryName }) =>
  Boolean(outletSetting?.is_tax) ||
  String(categoryId) === '3' ||
  String(categoryName || '').toUpperCase() === 'SPA' ||
  outletGuid === SPA_OUTLET_GUID

/**
 * Hitung seluruh total pesanan.
 * Urutan: diskon per item → diskon pesanan → PB2 5% → PB1 11% (dari DPP + PB2).
 */
export const calculateTotals = ({
  cart,
  grandTotal,
  itemDiscounts = {},
  discountType,
  discountAmount,
  voucher,
  taxEnabled,
  products = []
}) => {
  const itemDiscountTotal = cart.reduce(
    (sum, item) => sum + lineDiscount(item, itemDiscounts[cartKey(item)]),
    0
  )
  const afterItems = Math.max(0, Number(grandTotal || 0) - itemDiscountTotal)
  const orderDiscountTotal = orderDiscount(afterItems, discountType, discountAmount, voucher)
  const netTotal = Math.max(0, afterItems - orderDiscountTotal)

  let pb2 = 0
  let pb1 = 0
  if (taxEnabled && netTotal > 0) {
    const exempt = cart.reduce((sum, item) => {
      const product = products.find((p) =>
        [p.guid, p.id].filter(Boolean).map(String).includes(String(item.product_id))
      )
      if (!item.is_tax_exempt && !product?.is_tax_exempt) return sum
      return sum + Math.max(0, lineTotal(item) - lineDiscount(item, itemDiscounts[cartKey(item)]))
    }, 0)
    const taxable = Math.max(0, netTotal - exempt)
    pb2 = Math.round(taxable * 0.05)
    pb1 = Math.round((taxable + pb2) * 0.11)
  }

  return {
    itemDiscountTotal,
    orderDiscountTotal,
    netTotal,
    pb2,
    pb1,
    tax: pb2 + pb1,
    payable: netTotal + pb2 + pb1
  }
}

const dateOnly = (value) => String(value || '').split('T')[0]

/** Diskon produk dari API → daftar promo aktif hari ini */
export const toActivePromos = (discounts, products, today) =>
  discounts.reduce((list, d, idx) => {
    const start = dateOnly(d.start_date)
    const end = dateOnly(d.end_date)
    if ((start && today < start) || (end && today > end)) return list

    const key = d.product_guid || d.product_id
    const matched = products.find((p) =>
      [p.product_guid, p.guid, p.id]
        .filter(Boolean)
        .map(String)
        .some((id) => id === String(d.product_guid) || id === String(d.product_id))
    )
    const productName =
      d.product_name ||
      d.product?.product_name ||
      d.product?.name ||
      matched?.product_name ||
      matched?.name ||
      `Diskon Produk #${idx + 1}`

    list.push({
      key: `disc_prod_${d.guid || d.id || key || idx}`,
      productId: d.product_id,
      productGuid: d.product_guid,
      name: d.promo_name || productName,
      productName,
      promo_name: d.promo_name || productName,
      description: d.description || '',
      type: d.discount_type || 'nominal',
      value: Number(d.discount || 0),
      apply_mode: d.apply_mode || 'manual',
      // Harga coret di kartu produk: data lama tanpa apply_mode dianggap otomatis
      showOnCard: (d.apply_mode || 'auto') !== 'manual',
      allow_cashier_edit: Boolean(d.allow_cashier_edit),
      min_qty: Number(d.min_qty || 1),
      min_subtotal: Number(d.min_subtotal || 0),
      bonus_products: Array.isArray(d.bonus_products) ? d.bonus_products : [],
      category: 'product'
    })
    return list
  }, [])

export const toGroupPromos = (groups) =>
  groups
    .filter((g) => g.is_active !== false)
    .map((g) => ({
      key: `disc_grp_${g.id}`,
      name: g.group_name,
      type: g.discount_type || 'percentage',
      value: Number(g.discount_value || 0),
      category: 'group'
    }))
