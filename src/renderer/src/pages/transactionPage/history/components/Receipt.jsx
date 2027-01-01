/* eslint-disable react/prop-types */
import { useState } from 'react'
import { IconButton } from '@mui/material'
import { IconPrinter } from '@tabler/icons-react'
import ReceiptDialog from '@renderer/pages/transactionPage/create/components/ReceiptDialog'

const Receipt = ({ data }) => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <IconButton onClick={() => setOpen(true)} color="info" title="Cetak Struk & PDF">
        <IconPrinter />
      </IconButton>
      {open && <ReceiptDialog trx={data} onClose={() => setOpen(false)} />}
    </>
  )
}

export default Receipt
