/* eslint-disable react/prop-types */
import { useState } from 'react'
import { Avatar, Dialog } from '@mui/material'

const PhotoThumb = ({ src, alt = 'Foto' }) => {
  const [open, setOpen] = useState(false)
  if (!src) return '-'
  return (
    <>
      <Avatar
        variant="rounded"
        src={src}
        alt={alt}
        onClick={() => setOpen(true)}
        sx={{ width: 42, height: 42, cursor: 'pointer' }}
      />
      <Dialog open={open} onClose={() => setOpen(false)}>
        <img src={src} alt={alt} style={{ display: 'block', maxWidth: '100%' }} />
      </Dialog>
    </>
  )
}

export default PhotoThumb
