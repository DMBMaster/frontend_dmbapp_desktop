/* eslint-disable react/prop-types */
import { Chip } from '@mui/material'

const STATUS = {
  PAID: ['Sudah Bayar', 'success'],
  WAITING_PAYMENT: ['Belum Bayar', 'warning'],
  CANCEL: ['Batal', 'error']
}

const InvoiceStatus = ({ status }) => {
  const [label, color] = STATUS[String(status || '').toUpperCase()] || []
  return label ? <Chip size="small" label={label} color={color} /> : '-'
}

export default InvoiceStatus
