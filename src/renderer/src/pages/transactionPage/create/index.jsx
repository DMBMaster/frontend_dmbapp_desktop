import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material'
import { IconLayoutGrid, IconList } from '@tabler/icons-react'
import { useCreateTransaction } from './hook/useCreateTransaction'
import ProductGrid from './components/ProductGrid'
import ClassicEntry from './components/ClassicEntry'
import OrderPanel from './components/OrderPanel'
import PaymentDialog from './components/PaymentDialog'
import ProductOptionDialog from './components/ProductOptionDialog'
import ReceiptDialog from './components/ReceiptDialog'
import {
  BonusPickerDialog,
  CustomerScanDialog,
  ItemDiscountDialog,
  PromoListDialog,
  RoomDialog,
  SavedBillsDialog
} from './components/OrderDialogs'
import { cartKey, needsOptions } from './utils/posLogic'

const VIEW_KEY = 'posViewMode'

export const CreateTransactionPage = () => {
  const navigate = useNavigate()
  const pos = useCreateTransaction()
  const { discounts, saved } = pos

  const [viewMode, setViewMode] = useState(() => localStorage.getItem(VIEW_KEY) || 'grid')
  // 'room' | 'scan' | 'promos' | 'bills'
  const [dialog, setDialog] = useState(null)
  const [optionProduct, setOptionProduct] = useState(null)
  const [editDiscountItem, setEditDiscountItem] = useState(null)
  const [pendingBill, setPendingBill] = useState(null)
  const closeDialog = () => setDialog(null)

  const changeView = (_e, mode) => {
    if (!mode) return
    setViewMode(mode)
    localStorage.setItem(VIEW_KEY, mode)
  }

  const pickProduct = (product) => {
    if (needsOptions(product)) setOptionProduct(product)
    else pos.addToCart(product)
  }

  const resume = async ({ bill, pay }) => {
    setPendingBill(null)
    if (await saved.resumeBill(bill)) {
      closeDialog()
      if (pay) pos.setPaymentOpen(true)
    }
  }

  const requestResume = (bill, pay) => {
    if (pos.cartItems.length > 0) setPendingBill({ bill, pay })
    else resume({ bill, pay })
  }

  const productProps = {
    products: pos.products,
    search: pos.searchProduct,
    onSearch: pos.setSearchProduct,
    loading: pos.loading.products,
    onPick: pickProduct
  }

  return (
    // 40px titlebar + padding layout
    <Box
      sx={{
        height: { md: 'calc(100vh - 88px)' },
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="h5" fontWeight={800}>
            Point of Sale
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button color="inherit" onClick={() => navigate('/transaction/history')}>
            Riwayat Transaksi
          </Button>
          <ToggleButtonGroup size="small" exclusive value={viewMode} onChange={changeView}>
            <ToggleButton value="grid" sx={{ px: 2, gap: 1 }}>
              <IconLayoutGrid size={16} /> Mode POS
            </ToggleButton>
            <ToggleButton value="table" sx={{ px: 2, gap: 1 }}>
              <IconList size={16} /> Formulir
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      </Stack>

      {!pos.isOnline && (
        <Alert severity="info">
          Anda sedang offline. Transaksi tetap bisa dilakukan dan disinkronkan saat kembali online.
        </Alert>
      )}

      <Grid container spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        <Grid size={{ xs: 12, md: 7, lg: 8 }} sx={{ height: { xs: 560, md: '100%' } }}>
          {viewMode === 'grid' ? (
            <ProductGrid
              {...productProps}
              categories={pos.categories}
              selectedCategory={pos.selectedCategory}
              onSelectCategory={pos.setSelectedCategory}
              promos={discounts.productPromos}
            />
          ) : (
            <ClassicEntry
              {...productProps}
              cartItems={pos.cartItems}
              itemDiscounts={discounts.itemDiscounts}
              onRemove={pos.removeItem}
            />
          )}
        </Grid>
        <Grid size={{ xs: 12, md: 5, lg: 4 }} sx={{ height: { xs: 700, md: '100%' } }}>
          <OrderPanel
            pos={pos}
            onOpenRoom={() => setDialog('room')}
            onOpenScanner={() => setDialog('scan')}
            onOpenPromos={() => setDialog('promos')}
            onOpenBills={() => {
              saved.fetchBills()
              setDialog('bills')
            }}
            onEditDiscount={setEditDiscountItem}
          />
        </Grid>
      </Grid>

      {optionProduct && (
        <ProductOptionDialog
          key={optionProduct.guid}
          product={optionProduct}
          loading={pos.loading.addToCart}
          onClose={() => setOptionProduct(null)}
          onAdd={pos.addToCart}
        />
      )}
      {dialog === 'room' && (
        <RoomDialog
          rooms={pos.rooms}
          value={pos.room}
          onChange={pos.setRoom}
          onClose={closeDialog}
        />
      )}
      {dialog === 'scan' && (
        <CustomerScanDialog onFind={pos.findCustomerByCode} onClose={closeDialog} />
      )}
      {dialog === 'promos' && (
        <PromoListDialog
          promos={discounts.productPromos}
          onApply={discounts.selectDiscount}
          onManage={() => navigate('/product/discount')}
          onClose={closeDialog}
        />
      )}
      {dialog === 'bills' && (
        <SavedBillsDialog
          bills={saved.bills}
          loading={saved.loadingBills}
          busy={saved.resuming}
          onRefresh={saved.fetchBills}
          onResume={requestResume}
          onClose={closeDialog}
        />
      )}
      {editDiscountItem && (
        <ItemDiscountDialog
          item={editDiscountItem}
          rule={discounts.itemDiscounts[cartKey(editDiscountItem)]}
          onSave={(patch) => discounts.updateItemDiscount(cartKey(editDiscountItem), patch)}
          onClose={() => setEditDiscountItem(null)}
        />
      )}
      {discounts.bonusPicker && (
        <BonusPickerDialog
          promo={discounts.bonusPicker}
          onSelect={discounts.selectBonus}
          onClose={discounts.closeBonusPicker}
        />
      )}
      {pos.paymentOpen && <PaymentDialog pos={pos} />}
      {pos.receiptData && (
        <ReceiptDialog trx={pos.receiptData} onClose={() => pos.setReceiptData(null)} />
      )}

      <Dialog open={Boolean(pendingBill)} onClose={() => setPendingBill(null)}>
        <DialogTitle>Ganti isi keranjang?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Keranjang saat ini akan dikosongkan lalu diisi dengan item dari bill #
            {pendingBill?.bill.transaction_no || '-'}.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingBill(null)}>Batal</Button>
          <Button variant="contained" onClick={() => resume(pendingBill)}>
            Lanjutkan
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
