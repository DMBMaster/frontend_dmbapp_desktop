export const companyName = 'Satu DMB'
export const companyNameSub = 'Portal Desktop'
export const byPassSubs = false
export const withLocalLogger = false

export const optionsPagination = [10, 25, 50, 100]
export const optionInitialLimit = 25
export const timeDebounce = 500

const userLogin = localStorage.getItem('userLogin')
export const userData = userLogin ? JSON.parse(userLogin) : null

const outlets = localStorage.getItem('outlets')
const userRoleTemp = localStorage.getItem('sidebar_cache')
const selectedOutletTemp = localStorage.getItem('selectedOutlet')

export const userRole = userRoleTemp ? JSON.parse(userRoleTemp) : null
export const listOutlets = outlets ? JSON.parse(outlets) : []
export const selectedOutlet = selectedOutletTemp ? JSON.parse(selectedOutletTemp) : null

export const DISCORD_WEBHOOK_URL = atob(
  [
    'aHR0cHM6Ly9kaXNjb3JkLmNvbS9hcGkv',
    'd2ViaG9va3MvMTU0ODE1ODMyOTU3MzA4',
    'OTQxMC9SaTFsNTlUQXNjMmIxaG9LX1lf',
    'U0V0VVpyb1paSV9pd2JucXNxWEFuR2NE',
    'Y2F4dUtLU3BJZGxDUXRMbGJKLU91SlV1',
    'aQ==',
  ].join('')
)

// export const testingRoutes = ['/setting/lock-card']
export const testingRoutes = []
