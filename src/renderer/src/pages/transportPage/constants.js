export const TRANSPORT_TYPES = {
  BUS: 'Bus / Shuttle Travel',
  TRAIN: 'Kereta Api',
  CINEMA: 'Bioskop / Studio',
  EVENT: 'Event / Hall Konser'
}
export const SEAT_CLASSES = {
  ECONOMY: 'Economy',
  BUSINESS: 'Business',
  EXECUTIVE: 'Executive',
  VIP: 'VIP / Premiere',
  SLEEPER: 'Sleeper Bus'
}
export const CELL_TYPES = {
  SEAT: ['Kursi', 'success.main'],
  PRIORITY: ['Prioritas / Difabel', 'info.main'],
  DRIVER: ['Supir / Masinis', 'grey.600'],
  DOOR: ['Pintu', 'grey.500'],
  TOILET: ['Toilet', 'secondary.main'],
  LUGGAGE: ['Bagasi', 'grey.500'],
  AISLE: ['Lorong / Kosong', 'divider']
}
export const FRONT_LABEL = {
  CINEMA: 'LAYAR BIOSKOP / SCREEN',
  EVENT: 'PANGGUNG UTAMA / STAGE'
}
export const isSeat = (cell) => cell.type === 'SEAT' || cell.type === 'PRIORITY'

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K']

export const seatNumber = (type, row, index) =>
  type === 'CINEMA'
    ? `${String.fromCharCode(64 + row)}${index + 1}`
    : `${row}${LETTERS[index] || String.fromCharCode(65 + index)}`

// Denah awal: supir & pintu di baris depan bus, lorong di tengah
export const defaultGrid = (rows, cols, type) => {
  const grid = []
  const aisle = Math.floor(cols / 2) + 1
  for (let row = 1; row <= rows; row++) {
    let seats = 0
    for (let col = 1; col <= cols; col++) {
      let cellType = 'SEAT'
      if (type === 'BUS' && row === 1 && col === 1) cellType = 'DRIVER'
      else if (type === 'BUS' && row === 1 && col === cols) cellType = 'DOOR'
      else if (col === aisle && cols > 3 && !(type === 'CINEMA' && cols <= 6)) cellType = 'AISLE'
      grid.push({
        row,
        col,
        type: cellType,
        seat_no: cellType === 'SEAT' ? seatNumber(type, row, seats++) : null
      })
    }
  }
  return grid
}
