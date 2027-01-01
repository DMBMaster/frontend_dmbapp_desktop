const pad = (n) => String(n).padStart(2, '0')
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`

export const datesBetween = (start, end) => {
  const list = []
  const current = new Date(`${start}T00:00:00`)
  const last = new Date(`${end}T00:00:00`)
  while (current <= last) {
    list.push(dateKey(current))
    current.setDate(current.getDate() + 1)
  }
  return list
}
