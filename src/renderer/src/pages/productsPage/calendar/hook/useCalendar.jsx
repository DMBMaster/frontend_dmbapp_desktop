import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import CalendarService from '@renderer/services/calendarService'
import RatePlanPriceService from '@renderer/services/ratePlanPriceService'
import RoomAvailabilityService from '@renderer/services/roomAvailabilityService'
import { userRole } from '@renderer/utils/config'
import { usePermissions } from '@renderer/store/usePermission'

const CALENDAR_MONTHS_AHEAD = 1
const EXCLUDED_RATE_PLAN_IDS = new Set([1, 6, 8, 10])

const computeEndDate = (from) => {
  const end = new Date(from)
  end.setMonth(end.getMonth() + CALENDAR_MONTHS_AHEAD + 1)
  end.setDate(0)
  return end
}

const toDateString = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const toBoolean = (value) => value === true || value === 'true' || value === 1

const transformCalendarData = (apiData) => {
  if (!apiData || apiData.length === 0) return []

  return apiData.map((item) => {
    const product = item.product
    const ratePlans = (item.ratePlans || []).filter(
      (rp) => !EXCLUDED_RATE_PLAN_IDS.has(Number(rp.id))
    )

    const allotments = {}
    const netBookedByDate = {}
    ratePlans.forEach((rp) => {
      ;(rp.calendar || []).forEach((day) => {
        netBookedByDate[day.date] = (netBookedByDate[day.date] || 0) + (day.net_booked ?? 0)
      })
    })
    ;(ratePlans[0]?.calendar || []).forEach((day) => {
      const walkinAllotment = day.allotment_walkin ?? day.walkin ?? day.allotment ?? 0
      const otaAllotment = day.allotment_ota ?? day.ota ?? 0
      const soldWalkin = day.sold_walkin ?? 0
      const soldOta = day.sold_ota ?? 0
      allotments[day.date] = {
        walkin: walkinAllotment,
        ota: otaAllotment,
        sold_walkin: soldWalkin,
        sold_ota: soldOta,
        sold: day.sold ?? soldWalkin + soldOta,
        booked: netBookedByDate[day.date] ?? day.net_booked ?? day.sold ?? 0
      }
    })

    const mappedRatePlans = ratePlans.map((rp) => {
      const prices = {}
      const stop_sells = {}
      ;(rp.calendar || []).forEach((day) => {
        prices[day.date] = day.price ?? 0
        stop_sells[day.date] = day.stopSell ?? false
      })
      return {
        guid: String(rp.id),
        name: rp.name,
        channel: rp.name.toLowerCase().includes('breakfast') ? 'ota' : 'walkin',
        prices,
        stop_sells,
        editable: true
      }
    })

    const totalRoomsFromSplitAllotment =
      (ratePlans[0]?.calendar?.[0]?.allotment_walkin ?? 0) +
      (ratePlans[0]?.calendar?.[0]?.allotment_ota ?? 0)

    return {
      guid: String(product.id),
      product_id: product.id,
      room_type_name: product.name,
      total_rooms:
        totalRoomsFromSplitAllotment > 0
          ? totalRoomsFromSplitAllotment
          : (ratePlans[0]?.calendar?.[0]?.allotment ?? 0),
      status: 'Bookable',
      allotments,
      rate_plans: mappedRatePlans
    }
  })
}

export const UseCalendar = () => {
  const notifier = useNotifier()
  const calendarService = CalendarService()
  const ratePlanPriceService = RatePlanPriceService()
  const roomAvailabilityService = RoomAvailabilityService()

  const permissions = usePermissions(userRole)

  const [openPricingDialog, setOpenPricingDialog] = useState(false)
  const [selectedRoomType, setSelectedRoomType] = useState(null)
  const [editingCell, setEditingCell] = useState(null)
  const [editValue, setEditValue] = useState('')

  const [startDate, setStartDate] = useState(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return today
  })
  const [expandedRatePlans, setExpandedRatePlans] = useState({})

  const [isLoading, setIsLoading] = useState(false)
  const [calendarData, setCalendarData] = useState([])
  const [netBookedSummary, setNetBookedSummary] = useState({})

  const [selectedCells, setSelectedCells] = useState([])
  const [multiEditValue, setMultiEditValue] = useState('')

  const [bookedPopover, setBookedPopover] = useState({
    anchorEl: null,
    data: null,
    loading: false,
    date: null,
    productId: null
  })

  const endDate = useMemo(() => computeEndDate(startDate), [startDate])
  const defaultBulkEndDate = toDateString(endDate)

  const dates = useMemo(() => {
    const result = []
    const current = new Date(startDate)
    while (current <= endDate) {
      result.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }
    return result
  }, [startDate, endDate])

  const allRatePlans = useMemo(
    () =>
      calendarData.flatMap((rt) =>
        rt.rate_plans.map((rp) => ({
          productId: rt.product_id,
          guid: rp.guid,
          name: rp.name,
          channel: rp.channel
        }))
      ),
    [calendarData]
  )

  const fetchCalendarData = useCallback(
    async (from) => {
      setIsLoading(true)
      try {
        const payload = {
          start_date: toDateString(from),
          end_date: toDateString(computeEndDate(from)),
          outlet_id: localStorage.getItem('outletGuid') || ''
        }

        const response = await calendarService.getCalendarPlan(payload)
        const summaryMap = {}
        ;(response.net_booked_summary || []).forEach((s) => {
          summaryMap[s.date] = s.net_booked
        })
        setNetBookedSummary(summaryMap)
        setCalendarData(transformCalendarData(response.data || []))
      } catch (error) {
        notifier.show({
          message: 'Error fetching calendar data',
          description: error?.response?.data?.message || 'Terjadi kesalahan pada server!',
          severity: 'error'
        })
      } finally {
        setIsLoading(false)
      }
    },
    [notifier]
  )

  useEffect(() => {
    fetchCalendarData(startDate)
  }, [startDate, fetchCalendarData])

  const scrollRight = useCallback(() => {
    const next = new Date(startDate)
    next.setMonth(next.getMonth() + 1)
    next.setDate(1)
    setStartDate(next)
  }, [startDate])

  const scrollLeft = useCallback(() => {
    const next = new Date(startDate)
    next.setMonth(next.getMonth() - 1)
    next.setDate(1)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (next.getFullYear() === today.getFullYear() && next.getMonth() === today.getMonth()) {
      setStartDate(today)
    } else {
      setStartDate(next)
    }
  }, [startDate])

  const handleBulkEdit = useCallback((roomType) => {
    setSelectedRoomType(roomType)
    setOpenPricingDialog(true)
  }, [])

  const handleToggleRatePlan = useCallback((roomGuid, ratePlanGuid) => {
    const key = `${roomGuid}-${ratePlanGuid}`
    setExpandedRatePlans((prev) => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const handleCellClick = useCallback((roomGuid, ratePlanGuid, dateKey, currentPrice, e) => {
    if (e?.ctrlKey || e?.metaKey) {
      setEditingCell(null)
      setEditValue('')
      setSelectedCells((prev) => {
        const exists = prev.find(
          (c) => c.roomGuid === roomGuid && c.ratePlanGuid === ratePlanGuid && c.dateKey === dateKey
        )
        if (exists)
          return prev.filter(
            (c) =>
              !(c.roomGuid === roomGuid && c.ratePlanGuid === ratePlanGuid && c.dateKey === dateKey)
          )
        const sameRatePlan = prev.length === 0 || prev[0].ratePlanGuid === ratePlanGuid
        if (!sameRatePlan) return [{ roomGuid, ratePlanGuid, dateKey }]
        return [...prev, { roomGuid, ratePlanGuid, dateKey }]
      })
      return
    }
    setSelectedCells([])
    setMultiEditValue('')
    setEditingCell({ roomGuid, ratePlanGuid, dateKey })
    setEditValue(currentPrice.toString())
  }, [])

  const handleAllotmentClick = useCallback((roomGuid, dateKey, type, currentValue) => {
    setEditingCell({ roomGuid, dateKey, type: `allotment_${type}` })
    setEditValue(currentValue.toString())
  }, [])

  const applyLocalPriceUpdate = useCallback((roomGuid, ratePlanGuid, dateKey, value) => {
    setCalendarData((prev) =>
      prev.map((room) => {
        if (room.guid !== roomGuid) return room
        return {
          ...room,
          rate_plans: room.rate_plans.map((rp) => {
            if (rp.guid !== ratePlanGuid) return rp
            return { ...rp, prices: { ...rp.prices, [dateKey]: value } }
          })
        }
      })
    )
  }, [])

  const applyLocalAllotmentUpdate = useCallback((roomGuid, dateKey, type, newValue) => {
    setCalendarData((prev) =>
      prev.map((room) => {
        if (room.guid !== roomGuid) return room
        return {
          ...room,
          allotments: {
            ...room.allotments,
            [dateKey]: { ...room.allotments[dateKey], [type]: newValue }
          }
        }
      })
    )
  }, [])

  const applyLocalStopSellUpdate = useCallback((roomGuid, ratePlanGuid, dateKey, value) => {
    setCalendarData((prev) =>
      prev.map((room) => {
        if (room.guid !== roomGuid) return room
        return {
          ...room,
          rate_plans: room.rate_plans.map((rp) => {
            if (rp.guid !== ratePlanGuid) return rp
            return { ...rp, stop_sells: { ...rp.stop_sells, [dateKey]: value } }
          })
        }
      })
    )
  }, [])

  const handlePriceSave = useCallback(async () => {
    if (!editingCell) return

    const { roomGuid, ratePlanGuid, dateKey, type } = editingCell
    const newValue = parseInt(editValue.replace(/\D/g, ''), 10)

    if (isNaN(newValue)) {
      setEditingCell(null)
      setEditValue('')
      return
    }

    const room = calendarData.find((r) => r.guid === roomGuid)

    if (type?.startsWith('allotment_')) {
      const allotmentType = type.replace('allotment_', '')
      applyLocalAllotmentUpdate(roomGuid, dateKey, allotmentType, newValue)
      setEditingCell(null)
      setEditValue('')

      try {
        await roomAvailabilityService.createBulkRoomAvailabilityPlan({
          product_id: room.product_id,
          outlet_id: localStorage.getItem('outletGuid') || '',
          property_id: localStorage.getItem('property_id') || null,
          allotment_type: allotmentType,
          availabilities: [
            {
              date: dateKey,
              total_room: room.total_rooms,
              allotment: newValue,
              sold: room.allotments[dateKey]?.booked ?? 0,
              stop_sell: false,
              allotment_type: allotmentType
            }
          ]
        })
        notifier.show({
          message: 'Allotment berhasil disimpan',
          severity: 'success',
          description: `Tanggal ${dateKey} - ${allotmentType} allotment updated to ${newValue}`
        })
      } catch (error) {
        fetchCalendarData(startDate)
        notifier.show({
          message: 'Gagal menyimpan allotment',
          description: error?.response?.data?.message || 'Server error',
          severity: 'error'
        })
      }
      return
    }

    const rp = room?.rate_plans.find((r) => r.guid === ratePlanGuid)
    const currentStopSell = rp?.stop_sells?.[dateKey] ?? false

    applyLocalPriceUpdate(roomGuid, ratePlanGuid, dateKey, newValue)
    setEditingCell(null)
    setEditValue('')

    try {
      await ratePlanPriceService.createBulkRatePlanPricePlan({
        rate_plan_id: parseInt(ratePlanGuid, 10),
        property_id: localStorage.getItem('property_id') || null,
        prices: [
          {
            date: dateKey,
            price: newValue,
            stop_sell: toBoolean(currentStopSell),
            min_stay: 1,
            availability: room?.allotments[dateKey]?.walkin ?? 0
          }
        ]
      })
      notifier.show({
        message: 'Harga berhasil disimpan',
        severity: 'success'
      })
    } catch (error) {
      fetchCalendarData(startDate)
      notifier.show({
        message: 'Gagal menyimpan harga',
        description: error?.response?.data?.message || 'Server error',
        severity: 'error'
      })
    }
  }, [
    editingCell,
    editValue,
    calendarData,
    applyLocalAllotmentUpdate,
    applyLocalPriceUpdate,
    roomAvailabilityService,
    ratePlanPriceService,
    fetchCalendarData,
    startDate,
    notifier
  ])

  const handlePriceCancel = useCallback(() => {
    setEditingCell(null)
    setEditValue('')
  }, [])

  const handleMultiPriceSave = useCallback(async () => {
    const newValue = parseInt(multiEditValue.replace(/\D/g, ''), 10)
    if (isNaN(newValue) || selectedCells.length === 0) return

    const { roomGuid, ratePlanGuid } = selectedCells[0]
    const room = calendarData.find((r) => r.guid === roomGuid)
    const rp = room?.rate_plans.find((r) => r.guid === ratePlanGuid)

    selectedCells.forEach(({ roomGuid: rg, ratePlanGuid: rpg, dateKey }) => {
      applyLocalPriceUpdate(rg, rpg, dateKey, newValue)
    })
    setSelectedCells([])
    setMultiEditValue('')

    try {
      await ratePlanPriceService.createBulkRatePlanPricePlan({
        rate_plan_id: parseInt(ratePlanGuid, 10),
        property_id: localStorage.getItem('property_id') || null,
        prices: selectedCells.map(({ dateKey }) => ({
          date: dateKey,
          price: newValue,
          stop_sell: toBoolean(rp?.stop_sells?.[dateKey] ?? false),
          min_stay: 1,
          availability: room?.allotments[dateKey]?.walkin ?? 0
        }))
      })
      notifier.show({
        message: `Harga berhasil disimpan untuk ${selectedCells.length} tanggal`,
        severity: 'success'
      })
    } catch (error) {
      fetchCalendarData(startDate)
      notifier.show({
        message: 'Gagal menyimpan harga',
        description: error?.response?.data?.message || 'Server error',
        severity: 'error'
      })
    }
  }, [
    multiEditValue,
    selectedCells,
    calendarData,
    applyLocalPriceUpdate,
    ratePlanPriceService,
    fetchCalendarData,
    startDate,
    notifier
  ])

  const handleToggleStopSell = useCallback(
    async (e, roomGuid, ratePlanGuid, dateKey) => {
      e.preventDefault()
      e.stopPropagation()

      const room = calendarData.find((r) => r.guid === roomGuid)
      const rp = room?.rate_plans.find((r) => r.guid === ratePlanGuid)
      if (!rp) return

      const currentStopSell = rp.stop_sells?.[dateKey] ?? false
      const newStopSell = !currentStopSell
      const currentPrice = rp.prices?.[dateKey] ?? 0

      applyLocalStopSellUpdate(roomGuid, ratePlanGuid, dateKey, newStopSell)

      try {
        await ratePlanPriceService.createBulkRatePlanPricePlan({
          property_id: localStorage.getItem('property_id') || null,
          rate_plan_id: parseInt(ratePlanGuid, 10),
          prices: [
            {
              date: dateKey,
              price: currentPrice,
              stop_sell: toBoolean(newStopSell),
              min_stay: 1,
              availability: room?.allotments[dateKey]?.walkin ?? 0
            }
          ]
        })
        notifier.show({
          message: newStopSell ? 'Stop sell diaktifkan' : 'Stop sell dinonaktifkan',
          severity: 'success'
        })
      } catch (error) {
        applyLocalStopSellUpdate(roomGuid, ratePlanGuid, dateKey, currentStopSell)
        notifier.show({
          message: 'Gagal mengubah stop sell',
          description: error?.response?.data?.message || 'Server error',
          severity: 'error'
        })
      }
    },
    [calendarData, applyLocalStopSellUpdate, ratePlanPriceService, notifier]
  )

  const handleNetBookedClick = useCallback(
    async (e, dateKey, productId) => {
      setBookedPopover({
        anchorEl: e.currentTarget,
        data: null,
        loading: true,
        date: dateKey,
        productId
      })
      try {
        const response = await calendarService.getNetBookedDetail({
          date: dateKey,
          product_id: productId,
          outlet_id: localStorage.getItem('outletGuid') || ''
        })
        setBookedPopover((prev) => ({ ...prev, loading: false, data: response.data || null }))
      } catch {
        setBookedPopover((prev) => ({ ...prev, loading: false, data: null }))
      }
    },
    [calendarService]
  )

  const handleBookedPopoverClose = useCallback(() => {
    setBookedPopover({ anchorEl: null, data: null, loading: false, date: null, productId: null })
  }, [])

  const submitBulkPrices = useCallback(
    async (params) => {
      const {
        ratePlanId,
        startDate: from,
        endDate: to,
        price,
        stopSell = false,
        minStay = 1,
        availability = 0,
        days
      } = params

      const priceItems = []
      for (let d = new Date(from); d <= new Date(to); d.setDate(d.getDate() + 1)) {
        if (days) {
          const dayNames = [
            'sunday',
            'monday',
            'tuesday',
            'wednesday',
            'thursday',
            'friday',
            'saturday'
          ]
          if (!days[dayNames[d.getDay()]]) continue
        }
        priceItems.push({
          date: toDateString(new Date(d)),
          price: parseInt(price, 10),
          stop_sell: toBoolean(stopSell),
          min_stay: parseInt(minStay, 10),
          availability: parseInt(availability, 10)
        })
      }

      try {
        await ratePlanPriceService.createBulkRatePlanPricePlan({
          property_id: localStorage.getItem('property_id') || null,
          rate_plan_id: parseInt(ratePlanId, 10),
          prices: priceItems
        })
        notifier.show({
          message: 'Bulk price berhasil diupdate',
          description: `${priceItems.length} tanggal berhasil diperbarui`,
          severity: 'success'
        })
        setOpenPricingDialog(false)
        fetchCalendarData(startDate)
      } catch (error) {
        notifier.show({
          message: 'Error update bulk prices',
          description: error?.response?.data?.message || 'Terjadi kesalahan pada server!',
          severity: 'error'
        })
      }
    },
    [ratePlanPriceService, fetchCalendarData, startDate, notifier]
  )

  const submitBulkRoomAvailability = useCallback(
    async (params) => {
      const {
        productId,
        startDate: from,
        endDate: to,
        allotment,
        allotmentType = 'walkin',
        days
      } = params

      const room = calendarData.find((r) => r.product_id === parseInt(productId, 10))

      const dayNames = [
        'sunday',
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday'
      ]

      const availItems = []
      for (let d = new Date(from); d <= new Date(to); d.setDate(d.getDate() + 1)) {
        const dateKey = toDateString(new Date(d))

        if (days) {
          const dayName = dayNames[new Date(d).getDay()]
          if (!days[dayName]) continue
        }

        availItems.push({
          date: dateKey,
          total_room: room?.total_rooms ?? 0,
          allotment: parseInt(allotment, 10),
          sold: room?.allotments?.[dateKey]?.booked ?? 0,
          stop_sell: false,
          allotment_type: allotmentType
        })
      }

      try {
        await roomAvailabilityService.createBulkRoomAvailabilityPlan({
          product_id: parseInt(productId, 10),
          outlet_id: localStorage.getItem('outletGuid') || '',
          property_id: localStorage.getItem('property_id') || null,
          allotment_type: allotmentType,
          availabilities: availItems
        })
        notifier.show({
          message: 'Bulk availability berhasil diupdate',
          description: `${availItems.length} tanggal berhasil diperbarui`,
          severity: 'success'
        })
        setOpenPricingDialog(false)
        fetchCalendarData(startDate)
      } catch (error) {
        notifier.show({
          message: 'Error update bulk availability',
          description: error?.response?.data?.message || 'Terjadi kesalahan pada server!',
          severity: 'error'
        })
      }
    },
    [calendarData, roomAvailabilityService, fetchCalendarData, startDate, notifier]
  )

  const formatNumber = useCallback((num) => new Intl.NumberFormat('id-ID').format(num), [])

  const getDayName = useCallback((date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return days[date.getDay()]
  }, [])

  const getMonthYear = useCallback((date) => {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec'
    ]
    return `${months[date.getMonth()]} ${date.getFullYear()}`
  }, [])

  return {
    // Permissions
    permissions,

    // Data
    isLoading,
    calendarData,
    netBookedSummary,
    dates,
    startDate,
    endDate,
    defaultBulkEndDate,
    allRatePlans,

    // State
    expandedRatePlans,
    editingCell,
    editValue,
    setEditValue,
    selectedCells,
    multiEditValue,
    setMultiEditValue,
    bookedPopover,
    openPricingDialog,
    setOpenPricingDialog,
    selectedRoomType,
    setSelectedRoomType,

    // Date helpers
    toDateString,
    getDayName,
    getMonthYear,
    formatNumber,

    // Handlers
    scrollRight,
    scrollLeft,
    handleBulkEdit,
    handleToggleRatePlan,
    handleCellClick,
    handleAllotmentClick,
    handlePriceSave,
    handlePriceCancel,
    handleMultiPriceSave,
    handleToggleStopSell,
    handleNetBookedClick,
    handleBookedPopoverClose,
    setSelectedCells,
    submitBulkPrices,
    submitBulkRoomAvailability
  }
}
