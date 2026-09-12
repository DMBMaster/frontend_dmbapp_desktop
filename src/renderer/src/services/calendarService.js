import { useAxiosInstanceCM } from '@renderer/api/axiosInstanceCM'
import { localdb } from '@renderer/config/localdb'
import { useNetworkStore } from '@renderer/store/networkStore'

const isOnline = () => useNetworkStore.getState().isOnline

const CalendarService = () => {
  const axiosInstance = useAxiosInstanceCM()
  const getOutletGuid = () => localStorage.getItem('outletGuid') || ''

  const buildCacheKey = (params = {}) =>
    JSON.stringify(
      Object.keys(params)
        .sort()
        .reduce((accumulator, key) => {
          accumulator[key] = params[key]
          return accumulator
        }, {})
    )

  const getFromCache = async (cacheType, cacheKey) => {
    const outletGuid = getOutletGuid()
    const cached = await localdb.dashboardCache
      .where({ outlet_guid: outletGuid, cache_type: cacheType, cache_key: cacheKey })
      .first()
    return cached ? { data: cached.data, offline: true } : null
  }

  const saveToCache = async (cacheType, cacheKey, data) => {
    const outletGuid = getOutletGuid()
    const existing = await localdb.dashboardCache
      .where({ outlet_guid: outletGuid, cache_type: cacheType, cache_key: cacheKey })
      .toArray()
    for (const item of existing) {
      if (item.id) await localdb.dashboardCache.delete(item.id)
    }
    await localdb.dashboardCache.add({
      outlet_guid: outletGuid,
      cache_type: cacheType,
      cache_key: cacheKey,
      data: data,
      updated_at: new Date().toISOString()
    })
  }

  /**
   * Get calendar plan matrix
   * GET /calendar?start_date&end_date&outlet_id
   */
  const getCalendarPlan = async (params = {}) => {
    if (!isOnline()) {
      console.log('📴 Offline → Loading calendar plan from cache')
      const cached = await getFromCache('cm_calendar', buildCacheKey(params))
      return cached || { data: [], net_booked_summary: [], offline: true }
    }

    try {
      const response = await axiosInstance.get('/calendar', { params })
      await saveToCache('cm_calendar', buildCacheKey(params), response.data)
      return response.data
    } catch {
      console.warn('⚠️ API failed → Loading calendar plan from cache')
      const cached = await getFromCache('cm_calendar', buildCacheKey(params))
      return cached || { data: [], net_booked_summary: [], offline: true }
    }
  }

  /**
   * Get net booked detail for a room type on a date
   * GET /calendar/booked?date&product_id&outlet_id
   */
  const getNetBookedDetail = async (params = {}) => {
    const response = await axiosInstance.get('/calendar/booked', { params })
    return response.data
  }

  return {
    getCalendarPlan,
    getNetBookedDetail
  }
}

export default CalendarService
