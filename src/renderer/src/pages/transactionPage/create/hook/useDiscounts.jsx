import { useEffect, useRef, useState } from 'react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import CartService from '@renderer/services/cartService'
import PosService from '@renderer/services/posService'
import {
  DEFAULT_GROUP_DISCOUNTS,
  cartKey,
  findPromoItem,
  groupDiscountKey,
  isBonusOutOfStock,
  matchesPromo,
  promoRequirementError,
  toActivePromos,
  toBonusItem,
  toGroupPromos,
  toItemDiscount
} from '../utils/posLogic'

const MANUAL_OPTIONS = {
  custom_percentage: { type: 'percentage', name: 'Diskon Persen Manual' },
  custom_nominal: { type: 'nominal', name: 'Diskon Nominal Manual' },
  voucher: { type: 'voucher', name: 'Voucher Diskon' }
}

const loadGroupPromos = () => {
  let saved = []
  try {
    saved = JSON.parse(
      localStorage.getItem(groupDiscountKey(localStorage.getItem('outletGuid'))) || '[]'
    )
  } catch (error) {
    console.warn('Diskon grup tidak terbaca:', error.message)
  }
  return toGroupPromos(saved.length > 0 ? saved : DEFAULT_GROUP_DISCOUNTS)
}

export const useDiscounts = ({ cart, grandTotal }) => {
  const notifier = useNotifier()
  const posService = PosService()
  const cartService = CartService()

  const [productPromos, setProductPromos] = useState([])
  const [groupPromos] = useState(loadGroupPromos)

  // Diskon untuk satu pesanan
  const [selectedKey, setSelectedKey] = useState('')
  const [discountType, setDiscountType] = useState('')
  const [discountAmount, setDiscountAmount] = useState('')
  const [discountName, setDiscountName] = useState('')
  const [voucherCode, setVoucherCode] = useState('')
  const [appliedVoucher, setAppliedVoucher] = useState(null)

  // Diskon per item dan bonus
  const [itemDiscounts, setItemDiscounts] = useState({})
  const [bonusItems, setBonusItems] = useState([])
  const [bonusPicker, setBonusPicker] = useState(null)
  const [promoWarning, setPromoWarning] = useState('')
  // Promo otomatis yang sengaja dihapus kasir tidak dipasang lagi di pesanan ini
  const dismissed = useRef(new Set())

  const warn = (description) =>
    notifier.show({ message: 'Promo', description, severity: 'warning' })

  const clearOrderDiscount = () => {
    setSelectedKey('')
    setDiscountType('')
    setDiscountAmount('')
    setDiscountName('')
    setVoucherCode('')
    setAppliedVoucher(null)
  }

  const resetDiscounts = () => {
    clearOrderDiscount()
    setItemDiscounts({})
    setBonusItems([])
    setBonusPicker(null)
    setPromoWarning('')
    dismissed.current.clear()
  }

  const attachBonus = (promo, auto) => {
    const options = promo.bonus_products || []
    if (options.length === 0) return

    if (options.every(isBonusOutOfStock)) {
      setPromoWarning(
        auto
          ? 'Promo otomatis gagal karena stok produk bonus habis'
          : 'Stok bonus produk tidak tersedia'
      )
      return
    }
    if (options.length === 1) {
      setBonusItems((prev) =>
        prev.some((b) => b.promo_key === promo.key)
          ? prev
          : [...prev, toBonusItem(options[0], promo)]
      )
      return
    }
    setBonusPicker(promo)
  }

  const selectBonus = (bonus) => {
    const promo = bonusPicker
    setBonusItems((prev) => [
      ...prev.filter((b) => b.promo_key !== promo.key),
      toBonusItem(bonus, promo)
    ])
    setBonusPicker(null)
  }

  const closeBonusPicker = () => {
    if (bonusPicker) dismissed.current.add(bonusPicker.key)
    setBonusPicker(null)
  }

  const removeBonus = (index) => {
    const bonus = bonusItems[index]
    if (bonus) dismissed.current.add(bonus.promo_key)
    setBonusItems((prev) => prev.filter((_, i) => i !== index))
  }

  const updateItemDiscount = (key, patch) =>
    setItemDiscounts((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch, manual_edited: true }
    }))

  const removeItemDiscount = (key) => {
    const rule = itemDiscounts[key]
    if (rule?.promo_key) {
      dismissed.current.add(rule.promo_key)
      setBonusItems((prev) => prev.filter((b) => b.promo_key !== rule.promo_key))
    }
    setItemDiscounts((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const selectDiscount = (key) => {
    if (!key) return clearOrderDiscount()

    const manual = MANUAL_OPTIONS[key]
    if (manual) {
      clearOrderDiscount()
      setSelectedKey(key)
      setDiscountType(manual.type)
      setDiscountName(manual.name)
      return
    }

    const promo = [...productPromos, ...groupPromos].find((p) => p.key === key)
    if (!promo) return

    if (promo.category === 'product') {
      const item = findPromoItem(promo, cart)
      if (!item) return warn(`Produk untuk promo "${promo.name}" belum ada di keranjang.`)
      const error = promoRequirementError(promo, item, grandTotal)
      if (error) return warn(error)

      dismissed.current.delete(promo.key)
      setItemDiscounts((prev) => ({ ...prev, [cartKey(item)]: toItemDiscount(promo, item) }))
      attachBonus(promo, false)
      return
    }

    clearOrderDiscount()
    setSelectedKey(key)
    setDiscountType(promo.type)
    setDiscountAmount(String(promo.value))
    setDiscountName(promo.name)
  }

  const changeAmount = (value) => {
    if (value !== '' && isNaN(Number(value))) return
    if (discountType === 'percentage' && Number(value) > 100) return setDiscountAmount('100')
    setDiscountAmount(value)
  }

  const changeVoucherCode = (value) => {
    setVoucherCode(value)
    setAppliedVoucher(null)
    setDiscountAmount('')
  }

  const applyVoucher = async () => {
    if (!voucherCode.trim()) return warn('Masukkan kode voucher terlebih dahulu')
    try {
      const result = await cartService.validateVoucher(voucherCode.trim())
      const voucher = result?.data
      if (!voucher) return warn(result?.message || 'Voucher tidak valid')
      setAppliedVoucher(voucher)
      setDiscountAmount(String(voucher.value ?? ''))
      notifier.show({
        message: 'Sukses',
        description: 'Voucher berhasil diaplikasikan',
        severity: 'success'
      })
    } catch (error) {
      setAppliedVoucher(null)
      setDiscountAmount('')
      warn(error?.response?.data?.message || 'Voucher tidak valid')
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [discounts, products] = await Promise.all([
          posService.getProductDiscounts(),
          posService.getDiscountableProducts().catch(() => [])
        ])
        setProductPromos(
          toActivePromos(discounts, products, new Date().toISOString().split('T')[0])
        )
      } catch (error) {
        console.warn('Gagal memuat diskon produk:', error?.message)
      }
    }
    load()
  }, [])

  // Sinkronkan diskon per item dan bonus setiap keranjang berubah
  useEffect(() => {
    const keys = new Set(cart.map(cartKey))
    const next = {}

    Object.entries(itemDiscounts).forEach(([key, rule]) => {
      if (!keys.has(key)) return
      const promo = productPromos.find((p) => p.key === rule.promo_key)
      const item = cart.find((c) => cartKey(c) === key)
      // Syarat min. qty/belanja tidak lagi terpenuhi → lepas promonya
      if (promo && !rule.manual_edited && promoRequirementError(promo, item, grandTotal)) return
      next[key] = rule
    })

    productPromos
      .filter((p) => p.apply_mode === 'auto' && !dismissed.current.has(p.key))
      .forEach((promo) => {
        const item = findPromoItem(promo, cart)
        if (!item || promoRequirementError(promo, item, grandTotal)) return
        const key = cartKey(item)
        if (next[key]) return
        next[key] = toItemDiscount(promo, item)
        if (!bonusItems.some((b) => b.promo_key === promo.key)) attachBonus(promo, true)
      })

    const signature = (rules) => JSON.stringify(Object.entries(rules).sort())
    if (signature(next) !== signature(itemDiscounts)) setItemDiscounts(next)

    // Bonus ikut terlepas bila produk pemicunya sudah tidak memenuhi promo
    const stillValid = (bonus) => {
      const promo = productPromos.find((p) => p.key === bonus.promo_key)
      if (!promo) return cart.length > 0
      return cart.some(
        (item) => matchesPromo(promo, item) && !promoRequirementError(promo, item, grandTotal)
      )
    }
    setBonusItems((prev) => (prev.every(stillValid) ? prev : prev.filter(stillValid)))
  }, [cart, grandTotal, productPromos])

  return {
    productPromos,
    groupPromos,
    selectedKey,
    discountType,
    discountAmount,
    discountName,
    voucherCode,
    appliedVoucher,
    itemDiscounts,
    bonusItems,
    bonusPicker,
    promoWarning,
    setPromoWarning,
    selectDiscount,
    changeAmount,
    changeVoucherCode,
    applyVoucher,
    updateItemDiscount,
    removeItemDiscount,
    selectBonus,
    closeBonusPicker,
    removeBonus,
    resetDiscounts
  }
}
