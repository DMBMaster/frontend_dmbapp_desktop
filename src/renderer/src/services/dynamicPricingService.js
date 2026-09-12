import { useAxiosInstanceCM } from '@renderer/api/axiosInstanceCM'
import { localdb } from '@renderer/config/localdb'
import { useNetworkStore } from '@renderer/store/networkStore'

const isOnline = () => useNetworkStore.getState().isOnline

const DynamicPricingService = () => {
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

  const createSetting = async (data) => {
    const response = await axiosInstance.post('/dynamic-pricing/settings', data)
    return response.data
  }

  const getSettings = async (params = {}) => {
    if (!isOnline()) {
      console.log('📴 Offline → Loading dynamic pricing settings from cache')
      const cached = await getFromCache('cm_dp_settings', buildCacheKey(params))
      return (
        cached || {
          data: [],
          meta: { total: 0, page: 1, perPage: 10, pageCount: 0 },
          offline: true
        }
      )
    }
    try {
      const response = await axiosInstance.get('/dynamic-pricing/settings', { params })
      await saveToCache('cm_dp_settings', buildCacheKey(params), response.data)
      return response.data
    } catch {
      console.warn('⚠️ API failed → Loading dynamic pricing settings from cache')
      const cached = await getFromCache('cm_dp_settings', buildCacheKey(params))
      return (
        cached || {
          data: [],
          meta: { total: 0, page: 1, perPage: 10, pageCount: 0 },
          offline: true
        }
      )
    }
  }

  const getSetting = async (guid) => {
    const response = await axiosInstance.get(`/dynamic-pricing/settings/${guid}`)
    return response.data
  }

  const updateSetting = async (guid, data) => {
    const response = await axiosInstance.patch(`/dynamic-pricing/settings/${guid}`, data)
    return response.data
  }

  const deleteSetting = async (guid) => {
    const response = await axiosInstance.delete(`/dynamic-pricing/settings/${guid}`)
    return response.data
  }

  const calculate = async (settingGuid) => {
    const payload = settingGuid ? { setting_guid: settingGuid } : {}
    const response = await axiosInstance.post('/dynamic-pricing/calculate', payload)
    return response.data
  }

  const getStatus = async (params = {}) => {
    if (!isOnline()) {
      console.log('📴 Offline → Loading dynamic pricing status from cache')
      const cached = await getFromCache('cm_dp_status', buildCacheKey(params))
      return cached || { data: [], offline: true }
    }
    try {
      const response = await axiosInstance.get('/dynamic-pricing/status', { params })
      await saveToCache('cm_dp_status', buildCacheKey(params), response.data)
      return response.data
    } catch {
      console.warn('⚠️ API failed → Loading dynamic pricing status from cache')
      const cached = await getFromCache('cm_dp_status', buildCacheKey(params))
      return cached || { data: [], offline: true }
    }
  }

  const getLogs = async (params = {}) => {
    const response = await axiosInstance.get('/dynamic-pricing/logs', { params })
    return response.data
  }

  return {
    createSetting,
    getSettings,
    getSetting,
    updateSetting,
    deleteSetting,
    calculate,
    getStatus,
    getLogs
  }
}

export default DynamicPricingService
