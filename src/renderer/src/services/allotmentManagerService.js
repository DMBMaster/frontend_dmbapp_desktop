import { useAxiosInstanceCM } from '@renderer/api/axiosInstanceCM'
import { localdb } from '@renderer/config/localdb'
import { useNetworkStore } from '@renderer/store/networkStore'

const isOnline = () => useNetworkStore.getState().isOnline

const AllotmentManagerService = () => {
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
    const response = await axiosInstance.post('/allotment-manager/settings', data)
    return response.data
  }

  const getSettings = async (params = {}) => {
    if (!isOnline()) {
      console.log('📴 Offline → Loading allotment settings from cache')
      const cached = await getFromCache('cm_allotment_settings', buildCacheKey(params))
      return (
        cached || {
          data: [],
          meta: { total: 0, page: 1, perPage: 10, pageCount: 0 },
          offline: true
        }
      )
    }
    try {
      const response = await axiosInstance.get('/allotment-manager/settings', { params })
      await saveToCache('cm_allotment_settings', buildCacheKey(params), response.data)
      return response.data
    } catch {
      console.warn('⚠️ API failed → Loading allotment settings from cache')
      const cached = await getFromCache('cm_allotment_settings', buildCacheKey(params))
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
    const response = await axiosInstance.get(`/allotment-manager/settings/${guid}`)
    return response.data
  }

  const updateSetting = async (guid, data) => {
    const response = await axiosInstance.patch(`/allotment-manager/settings/${guid}`, data)
    return response.data
  }

  const deleteSetting = async (guid) => {
    const response = await axiosInstance.delete(`/allotment-manager/settings/${guid}`)
    return response.data
  }

  const calculate = async (settingGuid) => {
    const payload = settingGuid ? { setting_guid: settingGuid } : {}
    const response = await axiosInstance.post('/allotment-manager/calculate', payload)
    return response.data
  }

  const getStatus = async (params = {}) => {
    if (!isOnline()) {
      console.log('📴 Offline → Loading allotment status from cache')
      const cached = await getFromCache('cm_allotment_status', buildCacheKey(params))
      return cached || { data: [], offline: true }
    }
    try {
      const response = await axiosInstance.get('/allotment-manager/status', { params })
      await saveToCache('cm_allotment_status', buildCacheKey(params), response.data)
      return response.data
    } catch {
      console.warn('⚠️ API failed → Loading allotment status from cache')
      const cached = await getFromCache('cm_allotment_status', buildCacheKey(params))
      return cached || { data: [], offline: true }
    }
  }

  const getLogs = async (params = {}) => {
    const response = await axiosInstance.get('/allotment-manager/logs', { params })
    return response.data
  }

  const getProductsHasRooms = async () => {
    const response = await axiosInstance.get(
      `/products/products-has-rooms?outlet_id=${getOutletGuid()}`
    )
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
    getLogs,
    getProductsHasRooms
  }
}

export default AllotmentManagerService
