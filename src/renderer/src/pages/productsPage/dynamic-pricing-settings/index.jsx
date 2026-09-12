/* eslint-disable react/prop-types */
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import { flexRender } from '@tanstack/react-table'
import {
  IconBellDollar,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconPlus,
  IconRefresh
} from '@tabler/icons-react'
import Breadcrumb from '@renderer/components/ui/breadcrumb/Breadcrumb'
import { useNetworkStore } from '@renderer/store/networkStore'
import { UseDynamicPricingSettings } from './hook/useDynamicPricingSettings'

const BCrumb = [
  { to: '/', title: 'Home' },
  { title: 'Produk' },
  { title: 'Dynamic Pricing Settings' }
]

const renderPagination = (meta, page, setPage) => {
  if (!meta || meta.pageCount <= 1) return null
  return (
    <Box display="flex" justifyContent="flex-end" alignItems="center" gap={1} p={2}>
      <IconButton size="small" disabled={page <= 1} onClick={() => setPage(1)}>
        <IconChevronsLeft size={18} />
      </IconButton>
      <IconButton size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>
        <IconChevronLeft size={18} />
      </IconButton>
      <Typography variant="body2">
        {page} / {meta.pageCount}
      </Typography>
      <IconButton size="small" disabled={page >= meta.pageCount} onClick={() => setPage(page + 1)}>
        <IconChevronRight size={18} />
      </IconButton>
      <IconButton
        size="small"
        disabled={page >= meta.pageCount}
        onClick={() => setPage(meta.pageCount)}
      >
        <IconChevronsRight size={18} />
      </IconButton>
    </Box>
  )
}

const TableComponent = ({ table, meta, page, setPage }) => {
  return (
    <>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              {table.getHeaderGroups().map((hg) =>
                hg.headers.map((h) => (
                  <TableCell key={h.id}>
                    <Typography variant="subtitle2" fontWeight={600}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                    </Typography>
                  </TableCell>
                ))
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {renderPagination(meta, page, setPage)}
    </>
  )
}

export const DynamicPricingSettingsPage = () => {
  const isOnline = useNetworkStore((state) => state.isOnline)

  const {
    permissions,
    tab,
    setTab,
    snack,
    setSnack,
    loading,
    settings,
    settingsMeta,
    settingsPage,
    setSettingsPage,
    dialogOpen,
    setDialogOpen,
    editMode,
    form,
    setForm,
    formErr,
    saving,
    deleteDlg,
    setDeleteDlg,
    statusData,
    statusLoading,
    calcLoading,
    openCreate,
    handleSave,
    handleDelete,
    handleCalculate,
    fetchStatus,
    table,
    triggerLabel,
    thresholdText,
    valueWithUnit,
    currentLabel,
    adjustmentText
  } = UseDynamicPricingSettings()

  return (
    <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
      <Breadcrumb title="Dynamic Pricing Settings" items={BCrumb} />
      {!isOnline && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          📴 Anda sedang offline. Data ditampilkan dari cache.
        </Alert>
      )}

      {/* {permissions.read ? ( */}
        <>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="Settings" />
              <Tab label="Status" />
            </Tabs>
          </Box>

          {/* ─── TAB 0: SETTINGS ─── */}
          {tab === 0 && (
            <Box>
              <Box display="flex" justifyContent="flex-end" mb={2}>
                <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={openCreate}>
                  Buat Setting
                </Button>
              </Box>
              {loading ? (
                <Box textAlign="center" py={4}>
                  <CircularProgress />
                </Box>
              ) : settings.length === 0 ? (
                <Typography textAlign="center" color="text.secondary" py={4}>
                  Belum ada setting untuk outlet ini. Klik &quot;Buat Setting&quot; untuk mulai.
                </Typography>
              ) : (
                <TableComponent
                  table={table}
                  meta={settingsMeta}
                  page={settingsPage}
                  setPage={setSettingsPage}
                />
              )}
            </Box>
          )}

          {/* ─── TAB 1: STATUS ─── */}
          {tab === 1 && (
            <Box>
              <Box display="flex" gap={2} mb={2}>
                <Button
                  variant="contained"
                  startIcon={<IconRefresh size={18} />}
                  onClick={fetchStatus}
                  disabled={statusLoading}
                >
                  Refresh Status
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<IconBellDollar size={18} />}
                  onClick={() => handleCalculate()}
                  disabled={calcLoading}
                >
                  {calcLoading ? 'Calculating...' : 'Calculate All'}
                </Button>
              </Box>
              {statusLoading ? (
                <Box textAlign="center" py={4}>
                  <CircularProgress />
                </Box>
              ) : statusData.length === 0 ? (
                <Typography textAlign="center" color="text.secondary" py={4}>
                  Tidak ada setting aktif.
                </Typography>
              ) : (
                <Grid container spacing={2}>
                  {statusData.map((s) => (
                    <Grid item xs={12} key={s.setting_guid}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="h6" gutterBottom>
                            Outlet: <code>{s.outlet_id}</code>
                          </Typography>
                          <Stack spacing={1}>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Trigger:
                              </Typography>
                              <Chip
                                label={triggerLabel(s.trigger_type)}
                                size="small"
                                color="info"
                              />
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Threshold:
                              </Typography>
                              <Typography variant="body2" fontWeight={600}>
                                {thresholdText(s.trigger_type, s.threshold_value)}
                              </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                {currentLabel(s.trigger_type)}:
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color={
                                  s.current_occupancy !== null &&
                                  s.current_occupancy >= s.threshold_value
                                    ? 'error.main'
                                    : 'success.main'
                                }
                              >
                                {valueWithUnit(s.trigger_type, s.current_occupancy)}
                              </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Status:
                              </Typography>
                              <Chip
                                label={s.threshold_met ? '🔺 Above' : '✅ Normal'}
                                color={s.threshold_met ? 'warning' : 'success'}
                                size="small"
                              />
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Total Future Prices:
                              </Typography>
                              <Typography variant="body2">{s.total_future_prices} dates</Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Jumlah Produk:
                              </Typography>
                              <Typography variant="body2">{s.product_count}</Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Adjustment:
                              </Typography>
                              <Typography variant="body2" fontWeight={600} color="warning.main">
                                {adjustmentText(s.adjustment_type, s.adjustment_value)}
                              </Typography>
                            </Box>
                            {s.products && s.products.length > 0 && (
                              <Box display="flex" justifyContent="space-between">
                                <Typography variant="body2" color="text.secondary">
                                  Room Types:
                                </Typography>
                                <Typography variant="body2" textAlign="right">
                                  {s.products.join(', ')}
                                </Typography>
                              </Box>
                            )}
                          </Stack>
                          <Box mt={1.5}>
                            <Button
                              size="small"
                              fullWidth
                              variant="outlined"
                              startIcon={<IconRefresh size={16} />}
                              onClick={() => handleCalculate(s.setting_guid)}
                              disabled={calcLoading}
                            >
                              Calculate Now
                            </Button>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          )}

          {/* ─── CREATE/EDIT DIALOG ─── */}
          <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>{editMode ? 'Edit Setting' : 'Buat Setting'}</DialogTitle>
            <DialogContent>
              {formErr && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {formErr}
                </Alert>
              )}
              <Stack spacing={2} mt={1}>
                <Typography variant="body2" color="text.secondary">
                  Setting berlaku untuk <b>semua room type</b> di outlet ini. Occupancy dihitung
                  global (total kamar terisi / total kamar).
                </Typography>
                <FormControl fullWidth size="small">
                  <InputLabel>Trigger Type</InputLabel>
                  <Select
                    value={form.trigger_type}
                    label="Trigger Type"
                    onChange={(e) => setForm((f) => ({ ...f, trigger_type: e.target.value }))}
                  >
                    <MenuItem value="percentage">Percentage Occupancy</MenuItem>
                    <MenuItem value="room_count">Room Count</MenuItem>
                    <MenuItem value="transaction_count">Transaction Count</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  fullWidth
                  size="small"
                  label="Threshold Value"
                  type="number"
                  value={form.threshold_value}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, threshold_value: Number(e.target.value) }))
                  }
                  helperText={
                    form.trigger_type === 'percentage'
                      ? 'Contoh: 80 = naikkan harga saat occupancy ≥ 80%'
                      : form.trigger_type === 'room_count'
                        ? 'Contoh: 5 = naikkan saat 5+ kamar terisi'
                        : 'Contoh: 10 = naikkan saat 10+ transaksi'
                  }
                />
                <FormControl fullWidth size="small">
                  <InputLabel>Adjustment Type</InputLabel>
                  <Select
                    value={form.adjustment_type}
                    label="Adjustment Type"
                    onChange={(e) => setForm((f) => ({ ...f, adjustment_type: e.target.value }))}
                  >
                    <MenuItem value="percentage">Percentage (%)</MenuItem>
                    <MenuItem value="fixed">Fixed Amount (Rp)</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  fullWidth
                  size="small"
                  label={
                    form.adjustment_type === 'percentage'
                      ? 'Adjustment Value (%)'
                      : 'Adjustment Value (Rp)'
                  }
                  type="number"
                  value={form.adjustment_value}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, adjustment_value: Number(e.target.value) }))
                  }
                  helperText={
                    form.adjustment_type === 'percentage'
                      ? 'Contoh: 10 = harga naik 10%'
                      : 'Contoh: 200000 = harga naik Rp200.000'
                  }
                />
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Min Price (optional)"
                      type="number"
                      value={form.min_price}
                      onChange={(e) => setForm((f) => ({ ...f, min_price: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Max Price (optional)"
                      type="number"
                      value={form.max_price}
                      onChange={(e) => setForm((f) => ({ ...f, max_price: e.target.value }))}
                    />
                  </Grid>
                </Grid>
                <FormControlLabel
                  control={
                    <Switch
                      checked={form.is_active}
                      onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                    />
                  }
                  label="Active"
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialogOpen(false)} disabled={saving}>
                Batal
              </Button>
              <Button variant="contained" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* ─── DELETE DIALOG ─── */}
          <Dialog open={deleteDlg.open} onClose={() => setDeleteDlg({ open: false, row: null })}>
            <DialogTitle>Nonaktifkan Setting?</DialogTitle>
            <DialogContent>
              <DialogContentText>
                Setting akan dinonaktifkan. Harga akan dikembalikan ke original.
              </DialogContentText>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDeleteDlg({ open: false, row: null })}>Batal</Button>
              <Button variant="contained" color="error" onClick={handleDelete}>
                Nonaktifkan
              </Button>
            </DialogActions>
          </Dialog>

          {/* ─── SNACKBAR ─── */}
          <Snackbar
            open={snack.open}
            autoHideDuration={4000}
            onClose={() => setSnack((s) => ({ ...s, open: false }))}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            <Alert
              severity={snack.severity}
              onClose={() => setSnack((s) => ({ ...s, open: false }))}
              variant="filled"
            >
              {snack.message}
            </Alert>
          </Snackbar>
        </>
      {/* ) : (
        <Box p={3}>
          <Alert severity="error">Anda tidak memiliki izin untuk mengakses halaman ini.</Alert>
        </Box>
      )} */}
    </Box>
  )
}

export default DynamicPricingSettingsPage
