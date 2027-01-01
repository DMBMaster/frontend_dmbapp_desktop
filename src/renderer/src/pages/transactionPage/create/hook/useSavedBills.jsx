import { useEffect, useState } from 'react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import CartService from '@renderer/services/cartService'
import PosService from '@renderer/services/posService'
import { useNetworkStore } from '@renderer/store/networkStore'

const REFRESH_MS = 15000

// "Open bill": transaksi berstatus SUBMIT yang bisa dilanjutkan dari terminal mana pun
export const useSavedBills = ({ fetchCart, onLoaded }) => {
  const notifier = useNotifier()
  const posService = PosService()
  const cartService = CartService()
  const isOnline = useNetworkStore((state) => state.isOnline)

  const [bills, setBills] = useState([])
  const [loadingBills, setLoadingBills] = useState(false)
  const [resuming, setResuming] = useState(false)
  const [resumedBill, setResumedBill] = useState(null)

  const show = (description, severity = 'warning') =>
    notifier.show({ message: 'Bill Tersimpan', description, severity })

  const fetchBills = async ({ silent = false } = {}) => {
    if (!useNetworkStore.getState().isOnline) return
    if (!silent) setLoadingBills(true)
    try {
      setBills(await posService.getSavedBills())
    } catch (error) {
      console.error('Gagal memuat bill tersimpan:', error)
    } finally {
      if (!silent) setLoadingBills(false)
    }
  }

  useEffect(() => {
    fetchBills()
    const refresh = () => fetchBills({ silent: true })
    const interval = setInterval(refresh, REFRESH_MS)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  /** Bill masih berstatus SUBMIT? (bisa sudah dibayar di kasir lain) */
  const isStillOpen = async (bill) => {
    try {
      const latest = await posService.getTransaction(bill.guid)
      if (latest && (!latest.status || latest.status === 'SUBMIT')) return latest
    } catch (error) {
      if (error?.response?.status !== 404) throw error
    }
    show(`Bill #${bill.transaction_no || '-'} sudah diselesaikan di terminal lain.`)
    await fetchBills({ silent: true })
    return null
  }

  const clearCart = async () => {
    const current = await cartService.getCart()
    for (const item of current?.items || []) {
      await cartService.removeCartItem(item.cart_items_id || item.id)
    }
  }

  /** Muat isi bill ke keranjang. Mengembalikan true bila seluruh item berhasil. */
  const resumeBill = async (bill) => {
    if (!isOnline) {
      show('Bill tersimpan hanya bisa dibuka saat online.')
      return false
    }
    setResuming(true)
    try {
      const detail = await isStillOpen(bill)
      if (!detail) return false

      const items = detail.transaction_item || detail.items || detail.transaction_items || []
      const productId = (it) => it.product_id || it.product_guid || it.product_detail?.guid
      if (items.length === 0 || items.some((it) => !productId(it))) {
        show('Item pada bill ini tidak lengkap, tidak bisa dimuat ke keranjang.', 'error')
        return false
      }

      const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().split('T')[0]

      await clearCart()
      try {
        for (const it of items) {
          await cartService.addToCart({
            product_id: productId(it),
            outlet_id: localStorage.getItem('outletGuid'),
            check_in: (detail.check_in || day(0)).slice(0, 10),
            check_out: (detail.check_out || day(1)).slice(0, 10),
            qty: Number(it.qty || 1),
            note: it.note || '',
            ...(it.no_room && {
              no_room: Array.isArray(it.no_room) ? it.no_room : [it.no_room]
            }),
            product_satuan_id: it.product_satuan_id || null
          })
        }
      } catch (error) {
        // Jangan lanjut dengan isi sebagian: bill lama akan terhapus saat dibayar
        await clearCart()
        show(
          `Gagal memuat semua item (${error?.response?.data?.message || error.message}). Bill lama tetap tersimpan.`,
          'error'
        )
        return false
      }

      setResumedBill({
        guid: bill.guid,
        transaction_no: bill.transaction_no || detail.transaction_no,
        reservation_name: detail.reservation_name || bill.reservation_name
      })
      onLoaded(detail)
      show(`Bill #${bill.transaction_no || ''} dimuat ke keranjang.`, 'info')
      return true
    } catch (error) {
      console.error('Gagal memuat bill:', error)
      show('Gagal memuat bill tersimpan', 'error')
      return false
    } finally {
      await fetchCart()
      setResuming(false)
    }
  }

  /** Setelah checkout berhasil, bill lama digantikan transaksi baru */
  const closeResumedBill = async () => {
    if (!resumedBill) return
    try {
      await posService.deleteTransaction(resumedBill.guid)
    } catch (error) {
      console.error('Gagal menghapus bill lama:', error)
      show(
        `Transaksi tersimpan, tetapi bill lama #${resumedBill.transaction_no || '-'} gagal dihapus. Hapus manual agar tidak dibayar dua kali.`,
        'error'
      )
    }
    setResumedBill(null)
  }

  return {
    bills,
    loadingBills,
    resuming,
    resumedBill,
    setResumedBill,
    fetchBills,
    resumeBill,
    isStillOpen,
    closeResumedBill
  }
}
