/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Collapse,
  IconButton,
  ListSubheader,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import {
  IconBrandWhatsapp,
  IconChevronDown,
  IconChevronUp,
  IconDiscount,
  IconHome,
  IconMail,
  IconMinus,
  IconPlus,
  IconQrcode,
  IconShoppingCart,
  IconTrash,
  IconX
} from '@tabler/icons-react'
import { formatRupiah } from '@renderer/utils/myFunctions'
import { cartKey, findPromoItem, lineDiscount, lineTotal } from '../utils/posLogic'

const Row = ({ label, value, color, strong }) => (
  <Stack direction="row" justifyContent="space-between">
    <Typography
      variant={strong ? 'h6' : 'body2'}
      fontWeight={strong ? 800 : 400}
      color={color || (strong ? 'text.primary' : 'text.secondary')}
    >
      {label}
    </Typography>
    <Typography
      variant={strong ? 'h6' : 'body2'}
      fontWeight={strong ? 800 : 600}
      color={color || (strong ? 'primary.main' : 'text.primary')}
    >
      {value}
    </Typography>
  </Stack>
)

const ContactActions = ({ customer }) => {
  const outlet = localStorage.getItem('outletName') || 'DMB'
  const whatsapp = () => {
    const digits = String(customer.phone).replace(/\D/g, '')
    const number = digits.startsWith('0')
      ? `62${digits.slice(1)}`
      : digits.startsWith('62')
        ? digits
        : `62${digits}`
    const text = `Halo Kak ${customer.full_name}, terima kasih telah berkunjung ke ${outlet}. Ada yang bisa kami bantu?`
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, '_blank')
  }

  return (
    <Stack direction="row">
      {customer.phone && (
        <Tooltip title={`WhatsApp ${customer.phone}`}>
          <IconButton size="small" color="success" onClick={whatsapp}>
            <IconBrandWhatsapp size={18} />
          </IconButton>
        </Tooltip>
      )}
      {customer.email && (
        <Tooltip title={`Email ${customer.email}`}>
          <IconButton
            size="small"
            onClick={() =>
              window.open(
                `mailto:${customer.email}?subject=${encodeURIComponent(`Informasi Transaksi - ${outlet}`)}`,
                '_blank'
              )
            }
          >
            <IconMail size={18} />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  )
}

const DiscountSection = ({ pos, onOpenPromos }) => {
  const { discounts, cartItems } = pos

  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1}>
        <TextField
          select
          fullWidth
          size="small"
          label="Diskon Pesanan"
          value={discounts.selectedKey}
          onChange={(e) => discounts.selectDiscount(e.target.value)}
        >
          <MenuItem value="">Tanpa diskon</MenuItem>
          <ListSubheader>Diskon Produk / Promo</ListSubheader>
          {discounts.productPromos.map((promo) => (
            <MenuItem key={promo.key} value={promo.key} disabled={!findPromoItem(promo, cartItems)}>
              {promo.name} (
              {promo.type === 'percentage' ? `-${promo.value}%` : `-${formatRupiah(promo.value)}`})
            </MenuItem>
          ))}
          <ListSubheader>Diskon Grup & Member</ListSubheader>
          {discounts.groupPromos.map((promo) => (
            <MenuItem key={promo.key} value={promo.key}>
              {promo.name} (
              {promo.type === 'percentage' ? `-${promo.value}%` : `-${formatRupiah(promo.value)}`})
            </MenuItem>
          ))}
          <ListSubheader>Manual</ListSubheader>
          <MenuItem value="custom_percentage">Diskon persen manual (%)</MenuItem>
          <MenuItem value="custom_nominal">Diskon nominal manual (Rp)</MenuItem>
          <MenuItem value="voucher">Voucher diskon</MenuItem>
        </TextField>
        <Tooltip title={`Promo tersedia (${discounts.productPromos.length})`}>
          <Button variant="outlined" onClick={onOpenPromos} sx={{ minWidth: 44, px: 0 }}>
            <IconDiscount size={20} />
          </Button>
        </Tooltip>
      </Stack>

      {discounts.selectedKey === 'voucher' && (
        <Stack direction="row" spacing={1}>
          <TextField
            fullWidth
            size="small"
            label="Kode Voucher"
            value={discounts.voucherCode}
            disabled={Boolean(discounts.appliedVoucher)}
            onChange={(e) => discounts.changeVoucherCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && discounts.applyVoucher()}
          />
          {discounts.appliedVoucher ? (
            <Button color="error" onClick={() => discounts.changeVoucherCode('')}>
              Hapus
            </Button>
          ) : (
            <Button variant="contained" onClick={discounts.applyVoucher}>
              Terapkan
            </Button>
          )}
        </Stack>
      )}

      {['custom_percentage', 'custom_nominal'].includes(discounts.selectedKey) && (
        <TextField
          fullWidth
          size="small"
          type="number"
          label={discounts.discountType === 'percentage' ? 'Diskon (%)' : 'Diskon (Rp)'}
          value={discounts.discountAmount}
          onChange={(e) => discounts.changeAmount(e.target.value)}
        />
      )}
    </Stack>
  )
}

const CartLine = ({ item, pos, onEditDiscount }) => {
  const { discounts } = pos
  const key = cartKey(item)
  const rule = discounts.itemDiscounts[key]
  const discount = lineDiscount(item, rule)
  const total = lineTotal(item)
  const satuan = item.product_satuan?.satuan?.name || item.product?.satuan_detail?.name
  const variants = (Array.isArray(item.variants) ? item.variants : [item.variants])
    .map((v) => (typeof v === 'string' ? v : v?.name))
    .filter(Boolean)
    .join(', ')

  return (
    <Box sx={{ py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
      <Stack direction="row" spacing={1} justifyContent="space-between">
        <Box minWidth={0}>
          <Typography variant="body2" fontWeight={700}>
            {item.product_name}
            {item._offline && <Chip size="small" color="warning" label="Offline" sx={{ ml: 1 }} />}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            {formatRupiah(item.price)}
            {satuan ? ` / ${satuan}` : ''}
            {variants ? ` • ${variants}` : ''}
          </Typography>
        </Box>
        <Box textAlign="right" flexShrink={0}>
          {discount > 0 && (
            <Typography
              variant="caption"
              color="text.disabled"
              sx={{ textDecoration: 'line-through' }}
              display="block"
            >
              {formatRupiah(total)}
            </Typography>
          )}
          <Typography variant="body2" fontWeight={800} color="primary.main">
            {formatRupiah(total - discount)}
          </Typography>
        </Box>
      </Stack>

      {rule && (
        <Chip
          size="small"
          color="error"
          variant="outlined"
          sx={{ mt: 0.5 }}
          label={`${rule.promo_name || 'Promo'}: -${
            rule.discount_type === 'percentage'
              ? `${rule.discount_nominal}%`
              : formatRupiah(rule.discount_nominal)
          }`}
          onDelete={() => discounts.removeItemDiscount(key)}
        />
      )}

      <Stack direction="row" alignItems="center" spacing={0.5} mt={0.5}>
        <IconButton size="small" onClick={() => pos.updateQty(item, Number(item.qty) - 1)}>
          <IconMinus size={15} />
        </IconButton>
        <Typography variant="body2" fontWeight={700} minWidth={24} textAlign="center">
          {item.qty}
        </Typography>
        <IconButton size="small" onClick={() => pos.updateQty(item, Number(item.qty) + 1)}>
          <IconPlus size={15} />
        </IconButton>
        <Box flex={1} />
        {(!rule || rule.allow_cashier_edit || !rule.promo_key) && (
          <Button size="small" onClick={() => onEditDiscount(item)}>
            {rule ? 'Ubah potongan' : '+ Potongan'}
          </Button>
        )}
        <IconButton size="small" color="error" onClick={() => pos.removeItem(item)}>
          <IconTrash size={16} />
        </IconButton>
      </Stack>
    </Box>
  )
}

const OrderPanel = ({
  pos,
  onOpenRoom,
  onOpenScanner,
  onOpenPromos,
  onOpenBills,
  onEditDiscount
}) => {
  const [showOptions, setShowOptions] = useState(true)
  const { totals, discounts, saved, cartItems, customer, loading } = pos
  const empty = cartItems.length === 0

  return (
    <Paper
      sx={{
        borderRadius: 2,
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{ px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <IconShoppingCart size={18} />
        <Typography variant="subtitle1" fontWeight={800} flex={1}>
          Pesanan ({cartItems.length})
        </Typography>
        <Button size="small" variant="outlined" onClick={onOpenBills} disabled={!pos.isOnline}>
          Bill Tersimpan ({saved.bills.length})
        </Button>
        <Tooltip title={showOptions ? 'Ringkas opsi pesanan' : 'Tampilkan opsi pesanan'}>
          <IconButton size="small" onClick={() => setShowOptions((v) => !v)}>
            {showOptions ? <IconChevronUp size={18} /> : <IconChevronDown size={18} />}
          </IconButton>
        </Tooltip>
      </Stack>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 2, py: 1.5 }}>
        <Collapse in={showOptions}>
          <Stack spacing={1.5} mb={1}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Autocomplete
                fullWidth
                size="small"
                value={customer}
                options={pos.customerOptions}
                onChange={(_e, value) => pos.setCustomer(value)}
                onInputChange={(_e, value, reason) =>
                  reason !== 'reset' && pos.setSearchCustomer(value)
                }
                getOptionLabel={(o) =>
                  o.is_employee ? `${o.full_name} [Karyawan]` : o.full_name || ''
                }
                isOptionEqualToValue={(a, b) => a.id === b?.id}
                renderOption={(props, option) => (
                  <Box component="li" {...props} key={`${option.is_employee}-${option.id}`}>
                    <Box flex={1}>
                      <Typography variant="body2">{option.full_name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {option.phone}
                      </Typography>
                    </Box>
                    {option.is_employee && <Chip size="small" color="secondary" label="Karyawan" />}
                  </Box>
                )}
                renderInput={(params) => (
                  <TextField {...params} label="Pelanggan / Karyawan (opsional)" />
                )}
              />
              {customer && <ContactActions customer={customer} />}
              <Tooltip title="Scan QR pelanggan">
                <Button variant="outlined" onClick={onOpenScanner} sx={{ minWidth: 44, px: 0 }}>
                  <IconQrcode size={20} />
                </Button>
              </Tooltip>
            </Stack>

            <Button
              variant="outlined"
              color="inherit"
              startIcon={<IconHome size={18} />}
              onClick={onOpenRoom}
              sx={{ justifyContent: 'flex-start' }}
            >
              {pos.room
                ? `Kamar / Meja ${pos.room.room_no}${pos.room.customer_name ? ` · ${pos.room.customer_name}` : ''}`
                : 'Pilih kamar / meja'}
            </Button>

            <Autocomplete
              multiple
              size="small"
              value={pos.selectedEmployees}
              options={pos.employees}
              onChange={(_e, value) => pos.setSelectedEmployees(value)}
              getOptionLabel={(o) => o.employee_name || o.name || ''}
              isOptionEqualToValue={(a, b) => a.guid === b.guid}
              renderInput={(params) => (
                <TextField
                  {...params}
                  color={pos.commissionActive ? 'success' : 'primary'}
                  label={pos.commissionActive ? 'Penerima Komisi Penjualan' : 'Karyawan'}
                />
              )}
            />

            <DiscountSection pos={pos} onOpenPromos={onOpenPromos} />
          </Stack>
        </Collapse>

        {saved.resumedBill && (
          <Alert severity="info" onClose={() => saved.setResumedBill(null)} sx={{ mb: 1 }}>
            Melanjutkan bill #{saved.resumedBill.transaction_no || '-'} (
            {saved.resumedBill.reservation_name || 'Tamu'})
          </Alert>
        )}
        {discounts.promoWarning && (
          <Alert severity="warning" onClose={() => discounts.setPromoWarning('')} sx={{ mb: 1 }}>
            {discounts.promoWarning}
          </Alert>
        )}

        {empty ? (
          <Box textAlign="center" py={4} color="text.secondary">
            <IconShoppingCart size={34} />
            <Typography variant="body2">Keranjang kosong</Typography>
          </Box>
        ) : (
          cartItems.map((item) => (
            <CartLine key={cartKey(item)} item={item} pos={pos} onEditDiscount={onEditDiscount} />
          ))
        )}

        {discounts.bonusItems.map((bonus, index) => (
          <Alert
            key={`${bonus.product_guid}-${bonus.promo_key}`}
            severity="success"
            sx={{ mt: 1 }}
            action={
              <IconButton size="small" onClick={() => discounts.removeBonus(index)}>
                <IconX size={15} />
              </IconButton>
            }
          >
            BONUS: {bonus.product_name} x{bonus.qty} ({bonus.promo_name})
          </Alert>
        ))}
      </Box>

      <Box sx={{ px: 2, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
        <Row label="Subtotal" value={formatRupiah(pos.subTotal)} />
        {totals.itemDiscountTotal > 0 && (
          <Row
            label="Diskon item"
            value={`- ${formatRupiah(totals.itemDiscountTotal)}`}
            color="error.main"
          />
        )}
        {totals.orderDiscountTotal > 0 && (
          <Row
            label={discounts.discountName || 'Diskon'}
            value={`- ${formatRupiah(totals.orderDiscountTotal)}`}
            color="error.main"
          />
        )}
        {totals.tax > 0 && (
          <>
            <Row label="PB2 (5%)" value={formatRupiah(totals.pb2)} />
            <Row label="PB1 (11%)" value={formatRupiah(totals.pb1)} />
          </>
        )}
        <Row label="Total" value={formatRupiah(totals.payable)} strong />
        <Stack direction="row" spacing={1} mt={1}>
          <Button
            variant="outlined"
            fullWidth
            disabled={empty || loading.submit || !pos.isOnline}
            onClick={() => pos.submit('SUBMIT')}
          >
            Simpan Bill
          </Button>
          <Button
            variant="contained"
            fullWidth
            size="large"
            disabled={empty || loading.submit || loading.cart}
            onClick={() => pos.setPaymentOpen(true)}
          >
            Bayar
          </Button>
        </Stack>
      </Box>
    </Paper>
  )
}

export default OrderPanel
