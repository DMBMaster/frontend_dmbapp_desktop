/* eslint-disable react/prop-types */
import { Chip } from '@mui/material'

const STATUS = {
  0: ['Sedang Dimuat', 'warning'],
  1: ['Proses Pengiriman', 'info'],
  2: ['Selesai', 'success'],
  CANCEL: ['Batal', 'error']
}

const DoStatus = ({ status }) => {
  const [label, color] = STATUS[status] || []
  return label ? <Chip size="small" label={label} color={color} /> : '-'
}

export default DoStatus
