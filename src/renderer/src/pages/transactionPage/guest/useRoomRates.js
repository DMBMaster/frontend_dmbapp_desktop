import { useEffect, useRef, useState } from 'react'
import BookingService from '@renderer/services/bookingService'

const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().split('T')[0]
}

export const stayDates = (checkIn, checkOut) => {
  const dates = []
  if (!checkIn || !checkOut) return dates
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) dates.push(d)
  return dates
}

export { addDays }

const basePrice = (plan) => Number(plan?.rate_price || plan?.base_price || plan?.baseprice || 0)

// Rate plan, harga kalender, dan jumlah kamar vacant untuk tipe kamar yang dipilih
export const useRoomRates = (rooms, checkIn, checkOut) => {
  const service = BookingService()
  const [types, setTypes] = useState({})
  const [calendars, setCalendars] = useState({})
  const requested = useRef(new Set())

  const range = `${checkIn}|${checkOut}`

  useEffect(() => {
    if (!checkIn || !checkOut) return
    // Sekali per kunci: kegagalan disimpan sebagai hasil kosong supaya tidak diulang terus
    const once = (key, load, save, fallback) => {
      if (requested.current.has(key)) return
      requested.current.add(key)
      load()
        .catch(() => fallback)
        .then((value) => save((prev) => ({ ...prev, [key]: value })))
    }
    rooms.forEach((room) => {
      if (!room.roomType) return
      const typeKey = `${room.roomType}|${range}`
      once(
        typeKey,
        async () => {
          const [plans, vacant] = await Promise.all([
            service.getRatePlans(room.roomType, checkIn, checkOut),
            service.getVacantRooms(room.roomType, checkIn, checkOut).catch(() => [])
          ])
          return { plans, vacant: vacant.length }
        },
        setTypes,
        { plans: [], vacant: 0 }
      )
      const plan = types[typeKey]?.plans.find((p) => String(p.id) === String(room.ratePlan))
      if (plan?.guid) {
        once(
          `${plan.guid}|${range}`,
          () => service.getRatePlanCalendar(plan.guid, checkIn, addDays(checkOut, -1)),
          setCalendars,
          { entries: [], defaultPrice: 0 }
        )
      }
    })
  }, [rooms, checkIn, checkOut, range, types, service])

  const nights = stayDates(checkIn, checkOut)

  const roomInfo = (room) => {
    const type = types[`${room.roomType}|${range}`]
    const plans = (type?.plans || []).filter(
      (p) => !nights.length || !p.min_nights || p.min_nights <= nights.length
    )
    const plan = plans.find((p) => String(p.id) === String(room.ratePlan))
    const calendar = plan && calendars[`${plan.guid}|${range}`]
    const priceOn = (date) =>
      Number(
        calendar?.entries.find((e) => e.date === date)?.price ||
          calendar?.defaultPrice ||
          basePrice(plan)
      )
    return {
      loading: Boolean(room.roomType) && !type,
      priceLoading: Boolean(plan) && !calendar,
      plans,
      plan,
      vacant: type?.vacant,
      nightPrice: plan ? priceOn(checkIn) : 0,
      total: plan ? nights.reduce((sum, date) => sum + priceOn(date), 0) : 0
    }
  }

  return { roomInfo, nights: nights.length }
}
