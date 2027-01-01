// Router memakai MemoryRouter, jadi muat ulang biasa selalu kembali ke "/".
// Halaman yang sedang dibuka disimpan dulu agar Refresh tetap di halaman yang sama.
const KEY = 'refreshPath'
let currentPath = '/'

export const setCurrentPath = (path) => {
  currentPath = path
}

export const refreshPage = () => {
  sessionStorage.setItem(KEY, currentPath)
  window.location.reload()
}

export const takeRefreshPath = () => {
  const path = sessionStorage.getItem(KEY)
  sessionStorage.removeItem(KEY)
  return path || '/'
}
