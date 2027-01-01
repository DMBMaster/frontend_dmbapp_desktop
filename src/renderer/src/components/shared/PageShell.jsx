/* eslint-disable react/prop-types */
import { Box, Paper, Stack } from '@mui/material'
import Breadcrumb from '@renderer/components/ui/breadcrumb/Breadcrumb'

const PageShell = ({ title, toolbar, actions, children }) => (
  <Box>
    <Breadcrumb
      showBackButton
      title={title}
      items={[{ to: '/dashboard', title: 'Home' }, { title }]}
    />
    <Paper sx={{ p: 2, borderRadius: 2 }}>
      {(toolbar || actions) && (
        <Stack direction="row" justifyContent="space-between" gap={2} mb={2} flexWrap="wrap">
          <Stack direction="row" gap={1.5} flexWrap="wrap">
            {toolbar}
          </Stack>
          <Stack direction="row" gap={1.5}>
            {actions}
          </Stack>
        </Stack>
      )}
      {children}
    </Paper>
  </Box>
)

export default PageShell
