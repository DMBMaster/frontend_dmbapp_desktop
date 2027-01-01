/* eslint-disable react/prop-types */
import { Box, Typography } from '@mui/material'
import { IconArrowDownRight, IconArrowUpRight } from '@tabler/icons-react'

// inverse: kenaikan dianggap buruk (dipakai untuk pengeluaran)
const PctBadge = ({ pct, inverse = false }) => {
  const value = Number(pct || 0)
  const up = value >= 0
  const color = up !== inverse ? 'success' : 'error'
  const Icon = up ? IconArrowUpRight : IconArrowDownRight
  return (
    <Box
      display="inline-flex"
      alignItems="center"
      gap={0.4}
      px={0.8}
      py={0.2}
      borderRadius="6px"
      border={1}
      borderColor={`${color}.main`}
      color={`${color}.main`}
    >
      <Icon size={14} />
      <Typography variant="caption" fontWeight={600} color="inherit">
        {Math.abs(value)}%
      </Typography>
    </Box>
  )
}

export default PctBadge
