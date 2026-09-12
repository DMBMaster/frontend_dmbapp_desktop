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
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconPlus,
  IconRefresh,
  IconRefreshDot
} from '@tabler/icons-react'
import Breadcrumb from '@renderer/components/ui/breadcrumb/Breadcrumb'
import { useNetworkStore } from '@renderer/store/networkStore'
import { UseAllotmentManager } from './hook/useAllotmentManager'

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Produk' }, { title: 'Allotment Manager' }]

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

export const ProductAllotmentManagerPage = () => {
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
    products,
    filterProduct,
    onFilterChange,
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
    table
  } = UseAllotmentManager()

  return (
    <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
      <Breadcrumb title="Allotment Manager" items={BCrumb} />
      {!isOnline && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          📴 Anda sedang offline. Data ditampilkan dari cache.
        </Alert>
      )}

      {permissions.read ? (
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
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <TextField
                  select
                  size="small"
                  label="Filter Room"
                  value={filterProduct}
                  onChange={(e) => onFilterChange(e.target.value)}
                  sx={{ minWidth: 220 }}
                >
                  <MenuItem value="">Semua</MenuItem>
                  {products.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.productName}
                    </MenuItem>
                  ))}
                </TextField>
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
                  Belum ada setting. Klik &quot;Buat Setting&quot; untuk mulai.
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
                  startIcon={<IconRefreshDot size={18} />}
                  onClick={() => handleCalculate()}
                  disabled={calcLoading}
                >
                  {calcLoading ? 'Proses...' : 'Replenish All'}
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
                    <Grid item xs={12} sm={6} md={4} key={s.setting_guid}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="h6" gutterBottom>
                            {s.product_name}
                          </Typography>
                          <Stack spacing={1}>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Allotment kini:
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color={s.needs_replenish ? 'error.main' : 'success.main'}
                              >
                                {s.current_allotment}
                              </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Sold:
                              </Typography>
                              <Typography variant="body2" fontWeight={600}>
                                {s.current_sold}
                              </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Total Room:
                              </Typography>
                              <Typography variant="body2">{s.total_room}</Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Min Allotment:
                              </Typography>
                              <Typography variant="body2" fontWeight={600}>
                                {s.min_allotment}
                              </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Replenish:
                              </Typography>
                              <Chip label={`+${s.replenish_amount}`} size="small" color="primary" />
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Max / Ceiling:
                              </Typography>
                              <Typography variant="body2">
                                {s.max_allotment ?? s.ceiling}
                              </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                Status:
                              </Typography>
                              <Chip
                                label={s.needs_replenish ? '🔁 Perlu Replenish' : '✅ Aman'}
                                color={s.needs_replenish ? 'warning' : 'success'}
                                size="small"
                              />
                            </Box>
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
                              Replenish Now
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
                <FormControl fullWidth size="small">
                  <InputLabel>Room Type</InputLabel>
                  <Select
                    value={form.product_id}
                    label="Room Type"
                    onChange={(e) => setForm((f) => ({ ...f, product_id: e.target.value }))}
                    disabled={editMode}
                  >
                    {products.map((p) => (
                      <MenuItem key={p.id} value={p.id}>
                        {p.productName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  fullWidth
                  size="small"
                  label="Min Allotment (threshold)"
                  type="number"
                  value={form.min_allotment}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, min_allotment: Number(e.target.value) }))
                  }
                  helperText="Contoh: 2 → tambah allotment saat tersisa ≤ 2. 0 = saat habis."
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Replenish Amount"
                  type="number"
                  value={form.replenish_amount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, replenish_amount: Number(e.target.value) }))
                  }
                  helperText="Berapa allotment yang ditambah tiap trigger (mis. 5)"
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Max Allotment (opsional, default totalRoom)"
                  type="number"
                  value={form.max_allotment}
                  onChange={(e) => setForm((f) => ({ ...f, max_allotment: e.target.value }))}
                  helperText="Batas atas — allotment tidak akan melebihi nilai ini"
                />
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
                Auto-replenish untuk room type ini akan dihentikan.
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
      ) : (
        <Box p={3}>
          <Alert severity="error">Anda tidak memiliki izin untuk mengakses halaman ini.</Alert>
        </Box>
      )}
    </Box>
  )
}

export default ProductAllotmentManagerPage
