// Aturan menu mengikuti sidebar web (SidebarItems.jsx): yang disembunyikan per kategori
// outlet, menu tambahan yang disisipkan, dan label yang diganti.
const HOTEL_CATEGORIES = ['1', '6', '21', '22', '25']

const ALWAYS_HIDDEN = [
  '/transaction/create',
  '/transaction/instore',
  '/product/add',
  '/transaction/invoice/create',
  '/transaction/do/create',
  '/transaction/guest',
  'mobile',
  '/dashboard/density',
  '/setting/rooms/activity',
  '/other/transaction/activity'
]

const HOTEL_ONLY = [
  '/dashboard/frontoffice',
  '/dashboard/frontoffice/calendar',
  '/transaction/ota',
  '/transaction/night-audit',
  '#housekeeping',
  '/housekeeping/rooms',
  '/product/dynamic',
  '/product/dynamic-dmb',
  '/product/rate-plan',
  '/product/channel-manager',
  '/product/allotment-manager',
  '/product/calendar',
  '#channel',
  '#channelmanager',
  '#channel-manager',
  '#channel_manager',
  '#ota',
  '/report/checkin-analysis',
  '/report/room-sales',
  '/setting/room',
  '#rooms',
  '#room'
]

const NON_HOTEL_ONLY = [
  '#farm',
  '/farm/dashboard',
  '/farm/chick-in',
  '/farm/daily-records',
  '/farm/records-history',
  '/farm/flocks-history',
  '/farm/feed-receipts',
  '/report/table-sales'
]

const clean = (link) => (link || '').trim().toLowerCase().replace(/\/$/, '')

const extra = (parent, title, href) => ({ id: `${href}-${parent.id}`, title, href })

const addMissing = (list, item, afterHref) => {
  if (list.some((c) => c.href === item.href)) return
  const index = list.findIndex((c) => c.href === afterHref)
  list.splice(index === -1 ? list.length : index + 1, 0, item)
}

export const buildMenu = (modules = [], categoryId) => {
  const isHotel = HOTEL_CATEGORIES.includes(String(categoryId))
  const hidden = new Set([...ALWAYS_HIDDEN, ...(isHotel ? NON_HOTEL_ONLY : HOTEL_ONLY)])
  const visible = (m) => m?.link && !hidden.has(clean(m.link))

  const toItem = (m) => {
    const link = clean(m.link)
    let title = m.name
    if (link === '/setting/rooms') title = isHotel ? 'Kamar' : 'Data Meja'
    if (link === '#transport' || clean(m.name) === 'transportasi') title = 'Tiket'
    const children = (m.childs || []).filter(visible).map(toItem)
    return { id: m.id, title, href: m.link, ...(children.length && { children }) }
  }

  const result = []
  modules.filter(visible).forEach((m) => {
    const link = clean(m.link)
    const name = clean(m.name)
    const is = (...words) => words.some((w) => name.includes(w) || link.includes(w))

    if (link === '#group') {
      result.push({ navlabel: true, subheader: m.name })
      return
    }
    const item = toItem(m)

    // Laporan menjadi satu halaman ringkasan berisi semua laporan
    if (is('laporan', 'report')) {
      result.push({ id: m.id, title: 'Laporan', href: '/report' })
      return
    }
    // Sisipan hanya untuk menu induk (#...), bukan menu tunggal seperti Input OTA
    if (!link.startsWith('#')) {
      result.push(item)
      return
    }
    const children = item.children || []
    if (is('transaksi', 'transaction') && !link.includes('tracker')) {
      if (isHotel) addMissing(children, extra(m, 'Night Audit', '/transaction/night-audit'))
      addMissing(children, extra(m, 'Pajak', '/report/tax'))
    }
    if (is('inventori', 'inventaris', 'inventory')) {
      addMissing(
        children,
        extra(m, 'Penerimaan Barang', '/inventory/receive'),
        '/inventory/purchase'
      )
    }
    if (is('produk', 'product')) {
      addMissing(children, extra(m, 'Rate Manager', '/product/dynamic-pricing-settings'))
    }
    if (is('pengaturan', 'setting')) {
      addMissing(children, extra(m, 'Terminal Kasir', '/setting/terminals'))
      addMissing(children, extra(m, 'Saldo Outlet', '/setting/balance'))
    }
    result.push(children.length ? { ...item, children } : item)
  })

  // Finance ditempatkan tepat setelah Pengeluaran
  const finance = result.findIndex((i) => i.href === '#finance')
  if (finance !== -1) {
    const [entry] = result.splice(finance, 1)
    const expenses = result.findIndex((i) => i.href === '#expenses')
    result.splice(expenses === -1 ? finance : expenses + 1, 0, entry)
  }

  // Judul grup yang tidak punya isi tidak ditampilkan
  return result.filter(
    (i, index) => !i.navlabel || (result[index + 1] && !result[index + 1].navlabel)
  )
}
