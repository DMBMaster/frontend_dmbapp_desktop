/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { formatRupiah } from '@renderer/utils/myFunctions'
import { formatIDR, isBonusOutOfStock } from '../utils/posLogic'

export const RoomDialog = ({ rooms, value, onChange, onClose }) => (
  <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
    <DialogTitle>Pilih Kamar / Meja</DialogTitle>
    <DialogContent>
      <Autocomplete
        sx={{ mt: 1 }}
        value={value}
        options={rooms}
        onChange={(_e, room) => {
          onChange(room)
          onClose()
        }}
        getOptionLabel={(o) =>
          o.customer_name ? `${o.room_no} (${o.customer_name})` : String(o.room_no)
        }
        isOptionEqualToValue={(a, b) => a.guid === b?.guid}
        renderOption={(props, option) => (
          <Box component="li" {...props} key={`${option.guid}-${option.room_no}`}>
            <Box flex={1}>
              <Typography variant="body2" fontWeight={700}>
                {option.room_no}
              </Typography>
              {option.customer_name && (
                <Typography variant="caption" color="text.secondary">
                  Tamu: {option.customer_name}
                </Typography>
              )}
            </Box>
            <Chip size="small" label={option.status_name} />
          </Box>
        )}
        renderInput={(params) => (
          <TextField {...params} autoFocus label="Cari nomor kamar / tamu" />
        )}
      />
    </DialogContent>
    <DialogActions sx={{ p: 2 }}>
      <Button
        color="inherit"
        onClick={() => {
          onChange(null)
          onClose()
        }}
      >
        Kosongkan
      </Button>
      <Button variant="contained" onClick={onClose}>
        Tutup
      </Button>
    </DialogActions>
  </Dialog>
)

// Pemindai QR/barcode USB mengetik kode lalu menekan Enter
export const CustomerScanDialog = ({ onFind, onClose }) => {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const search = async () => {
    if (!code.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      if (await onFind(code)) return onClose()
      setError(`Pelanggan dengan kode "${code}" tidak ditemukan.`)
    } catch {
      setError('Gagal mencari pelanggan dari server.')
    } finally {
      setBusy(false)
    }
    setCode('')
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Scan QR Pelanggan / Member</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <TextField
          fullWidth
          autoFocus
          sx={{ mt: 1 }}
          label="Scan atau ketik ID / No HP"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
        />
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Tutup
        </Button>
        <Button variant="contained" disabled={!code.trim() || busy} onClick={search}>
          {busy ? <CircularProgress size={18} /> : 'Cari'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const PromoListDialog = ({ promos, onApply, onManage, onClose }) => (
  <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
    <DialogTitle>Promo Tersedia</DialogTitle>
    <DialogContent dividers>
      {promos.length === 0 && (
        <Typography color="text.secondary" textAlign="center" py={3}>
          Belum ada program promo aktif saat ini.
        </Typography>
      )}
      <Stack spacing={1.5}>
        {promos.map((promo) => (
          <Paper key={promo.key} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
            <Stack direction="row" justifyContent="space-between" spacing={1}>
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>
                  {promo.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Produk: {promo.productName} • Potongan:{' '}
                  {promo.type === 'percentage' ? `${promo.value}%` : formatIDR(promo.value)}
                </Typography>
                {promo.description && (
                  <Typography variant="caption" display="block">
                    {promo.description}
                  </Typography>
                )}
                <Stack direction="row" spacing={0.5} mt={0.5} flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    color={promo.apply_mode === 'auto' ? 'success' : 'default'}
                    label={promo.apply_mode === 'auto' ? 'Otomatis' : 'Manual'}
                  />
                  {promo.min_qty > 1 && <Chip size="small" label={`Min. ${promo.min_qty} item`} />}
                  {promo.min_subtotal > 0 && (
                    <Chip size="small" label={`Min. ${formatIDR(promo.min_subtotal)}`} />
                  )}
                  {promo.allow_cashier_edit && (
                    <Chip size="small" color="info" label="Kasir bisa ubah" />
                  )}
                </Stack>
                {promo.bonus_products.length > 0 && (
                  <Typography variant="caption" color="success.main" fontWeight={600}>
                    Bonus:{' '}
                    {promo.bonus_products
                      .map(
                        (b) =>
                          `${b.product_name} (${isBonusOutOfStock(b) ? 'stok habis' : `x${b.qty || 1}`})`
                      )
                      .join(', ')}
                  </Typography>
                )}
              </Box>
              <Button
                size="small"
                variant="contained"
                sx={{ alignSelf: 'center' }}
                onClick={() => {
                  onApply(promo.key)
                  onClose()
                }}
              >
                Terapkan
              </Button>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button onClick={onManage}>Kelola Diskon</Button>
      <Button color="inherit" onClick={onClose}>
        Tutup
      </Button>
    </DialogActions>
  </Dialog>
)

export const ItemDiscountDialog = ({ item, rule, onSave, onClose }) => {
  const [type, setType] = useState(rule?.discount_type || 'percentage')
  const [value, setValue] = useState(rule?.discount_nominal ?? '')

  const save = () => {
    const number = Math.max(0, Number(value || 0))
    onSave({
      cart_items_id: item.cart_items_id || item.id,
      product_guid: item.product_id || item.product_guid || item.guid,
      discount_type: type,
      discount_nominal: type === 'percentage' ? Math.min(100, number) : number,
      promo_name: rule?.promo_name || 'Potongan Item'
    })
    onClose()
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Potongan Item</DialogTitle>
      <DialogContent>
        <Typography variant="body2" fontWeight={600} mb={2}>
          {item.product_name} ({item.qty} x {formatRupiah(item.price)})
        </Typography>
        <Stack spacing={2}>
          <TextField
            select
            label="Tipe Potongan"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <MenuItem value="percentage">Persentase (%)</MenuItem>
            <MenuItem value="nominal">Nominal (Rp)</MenuItem>
          </TextField>
          <TextField
            type="number"
            autoFocus
            label={type === 'percentage' ? 'Besaran (%)' : 'Besaran (Rp)'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" onClick={save}>
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const BonusPickerDialog = ({ promo, onSelect, onClose }) => (
  <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
    <DialogTitle>Pilih Produk Bonus</DialogTitle>
    <DialogContent dividers>
      <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
        Promo: {promo.name}
      </Typography>
      <Stack spacing={1}>
        {promo.bonus_products.map((bonus) => {
          const soldOut = isBonusOutOfStock(bonus)
          return (
            <Button
              key={bonus.product_guid}
              variant="outlined"
              disabled={soldOut}
              sx={{ justifyContent: 'space-between' }}
              onClick={() => onSelect(bonus)}
            >
              <span>
                {bonus.product_name} (x{bonus.qty || 1})
              </span>
              <span>{soldOut ? 'Stok Habis' : `Stok: ${bonus.stock ?? '∞'}`}</span>
            </Button>
          )
        })}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button color="inherit" onClick={onClose}>
        Tutup
      </Button>
    </DialogActions>
  </Dialog>
)

export const SavedBillsDialog = ({ bills, loading, busy, onRefresh, onResume, onClose }) => {
  const [search, setSearch] = useState('')
  const keyword = search.trim().toLowerCase()

  const places = (bill) => [
    ...new Set(
      [bill, ...(bill.transaction_item || [])]
        .map((it) => it.no_room || it.room_name || it.table_name)
        .filter(Boolean)
    )
  ]
  const visible = bills.filter((bill) =>
    [bill.reservation_name, bill.customer_name, bill.transaction_no, ...places(bill)]
      .join(' ')
      .toLowerCase()
      .includes(keyword)
  )

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between' }}>
        Bill Tersimpan ({bills.length})
        <Button size="small" onClick={() => onRefresh()} disabled={loading}>
          Refresh
        </Button>
      </DialogTitle>
      <DialogContent dividers sx={{ minHeight: 320 }}>
        <TextField
          fullWidth
          size="small"
          autoFocus
          placeholder="Cari nama tamu, no. transaksi, kamar, atau meja..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ mb: 2 }}
        />
        {loading || busy ? (
          <Box textAlign="center" py={4}>
            <CircularProgress size={28} />
          </Box>
        ) : visible.length === 0 ? (
          <Typography color="text.secondary" textAlign="center" py={4}>
            {bills.length === 0 ? 'Belum ada bill tersimpan.' : 'Bill tidak ditemukan.'}
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {visible.map((bill) => (
              <Paper
                key={bill.guid}
                variant="outlined"
                sx={{ p: 1.5, borderRadius: 2, display: 'flex', gap: 2, alignItems: 'center' }}
              >
                <Box flex={1}>
                  <Typography fontWeight={700}>
                    {bill.reservation_name || bill.customer_name || 'Tamu'} • #
                    {bill.transaction_no || '-'}
                  </Typography>
                  {places(bill).length > 0 && (
                    <Typography variant="caption" color="primary" fontWeight={700} display="block">
                      Kamar / Meja: {places(bill).join(', ')}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {formatIDR(bill.grand_total || bill.sub_total)}
                    {bill.cashier_name || bill.created_by_name
                      ? ` • Kasir: ${bill.cashier_name || bill.created_by_name}`
                      : ''}
                    {bill.created_at ? ` • ${bill.created_at}` : ''}
                  </Typography>
                </Box>
                <Button size="small" variant="outlined" onClick={() => onResume(bill, false)}>
                  Ubah / Lanjut
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  color="success"
                  onClick={() => onResume(bill, true)}
                >
                  Bayar
                </Button>
              </Paper>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Tutup
        </Button>
      </DialogActions>
    </Dialog>
  )
}
