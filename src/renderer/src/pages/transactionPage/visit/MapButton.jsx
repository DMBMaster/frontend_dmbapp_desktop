/* eslint-disable react/prop-types */
import { IconButton, Tooltip } from '@mui/material'
import { IconMapPin } from '@tabler/icons-react'

const MapButton = ({ lat, long }) =>
  lat && long ? (
    <Tooltip title="Lihat di Google Maps">
      <IconButton
        size="small"
        color="primary"
        onClick={() =>
          window.open(
            `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${long}`)}`,
            '_blank'
          )
        }
      >
        <IconMapPin size={18} />
      </IconButton>
    </Tooltip>
  ) : (
    '-'
  )

export default MapButton
