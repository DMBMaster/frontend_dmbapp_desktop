/* eslint-disable react/prop-types */
import { Box, ButtonBase, Tooltip, Typography } from '@mui/material'
import {
  IconArmchair,
  IconBath,
  IconDisabled,
  IconDoorEnter,
  IconPackage,
  IconSteeringWheel
} from '@tabler/icons-react'
import { CELL_TYPES, FRONT_LABEL } from './constants'

const ICONS = {
  SEAT: IconArmchair,
  PRIORITY: IconDisabled,
  DRIVER: IconSteeringWheel,
  DOOR: IconDoorEnter,
  TOILET: IconBath,
  LUGGAGE: IconPackage
}

// Denah kursi. cellProps(cell) mengatur warna, tooltip, dan aksi tiap kotak
const SeatMap = ({ grid, rows, cols, type, cellProps = () => ({}) }) => {
  const cells = []
  for (let row = 1; row <= rows; row++) {
    for (let col = 1; col <= cols; col++) {
      cells.push(grid.find((c) => c.row === row && c.col === col) || { row, col, type: 'AISLE' })
    }
  }

  return (
    <Box overflow="auto">
      <Typography
        variant="caption"
        display="block"
        textAlign="center"
        fontWeight={700}
        mb={1}
        color="text.secondary"
      >
        {FRONT_LABEL[type] || 'BAGIAN DEPAN / SUPIR'}
      </Typography>
      <Box
        display="grid"
        gridTemplateColumns={`repeat(${cols}, 52px)`}
        gap={1}
        justifyContent="center"
      >
        {cells.map((cell) => {
          const Icon = ICONS[cell.type]
          const [label, color] = CELL_TYPES[cell.type] || CELL_TYPES.AISLE
          const { title, sx, ...props } = cellProps(cell)
          return (
            <Tooltip key={`${cell.row}-${cell.col}`} title={title ?? label}>
              <ButtonBase
                component="div"
                {...props}
                sx={{
                  height: 48,
                  flexDirection: 'column',
                  borderRadius: 1.5,
                  border: '1px solid',
                  borderColor: color,
                  borderStyle: cell.type === 'AISLE' ? 'dashed' : 'solid',
                  color,
                  ...sx
                }}
              >
                {Icon && <Icon size={18} />}
                {cell.seat_no && (
                  <Typography variant="caption" fontWeight={700}>
                    {cell.seat_no}
                  </Typography>
                )}
              </ButtonBase>
            </Tooltip>
          )
        })}
      </Box>
    </Box>
  )
}

export default SeatMap
