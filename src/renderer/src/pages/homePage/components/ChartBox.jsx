/* eslint-disable react/prop-types */
import { lazy, Suspense } from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'

const Chart = lazy(() => import('react-apexcharts'))

const Center = ({ height, children }) => (
  <Box height={height} display="flex" alignItems="center" justifyContent="center">
    {children}
  </Box>
)

const ChartBox = ({ loading, empty, emptyText = 'Tidak ada data', height = 300, ...chart }) => {
  if (loading || empty) {
    return (
      <Center height={height}>
        {loading ? (
          <CircularProgress size={32} />
        ) : (
          <Typography color="text.secondary">{emptyText}</Typography>
        )}
      </Center>
    )
  }
  return (
    <Suspense
      fallback={
        <Center height={height}>
          <CircularProgress size={32} />
        </Center>
      }
    >
      <Chart {...chart} height={height} width="100%" />
    </Suspense>
  )
}

export default ChartBox
