/* eslint-disable react/prop-types */
import {
  Autocomplete,
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import { IconTrash } from '@tabler/icons-react'
import { formatRupiah } from '@renderer/utils/myFunctions'
import { cartKey, lineDiscount, lineTotal } from '../utils/posLogic'

// Tampilan formulir klasik: cari produk lalu lihat keranjang sebagai tabel
const ClassicEntry = ({
  products,
  search,
  onSearch,
  loading,
  onPick,
  cartItems,
  itemDiscounts,
  onRemove
}) => (
  <Stack spacing={1.5} sx={{ height: '100%', minHeight: 0 }}>
    <Paper sx={{ p: 2, borderRadius: 2 }}>
      <Autocomplete
        value={null}
        inputValue={search}
        onInputChange={(_e, value, reason) => reason !== 'reset' && onSearch(value)}
        onChange={(_e, product) => {
          if (!product) return
          onSearch('')
          onPick(product)
        }}
        options={products}
        loading={loading}
        filterOptions={(options) => options}
        getOptionLabel={(option) => option.name || ''}
        renderOption={(props, option) => (
          <Box component="li" {...props} key={option.guid || option.id}>
            <Box flex={1}>{option.name}</Box>
            <Typography variant="body2" color="primary.main" fontWeight={700}>
              {formatRupiah(option.price_walkin || option.price)}
            </Typography>
          </Box>
        )}
        renderInput={(params) => (
          <TextField {...params} autoFocus label="Pilih produk atau scan barcode" />
        )}
      />
    </Paper>

    <TableContainer component={Paper} sx={{ flex: 1, minHeight: 0, borderRadius: 2 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>No</TableCell>
            <TableCell>Item</TableCell>
            <TableCell>Satuan</TableCell>
            <TableCell align="right">Harga</TableCell>
            <TableCell align="right">Jumlah</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="center">Aksi</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {cartItems.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                Keranjang kosong
              </TableCell>
            </TableRow>
          ) : (
            cartItems.map((row, index) => (
              <TableRow key={cartKey(row)} hover>
                <TableCell>{index + 1}</TableCell>
                <TableCell>{row.product_name}</TableCell>
                <TableCell>
                  {row.product_satuan?.satuan?.name || row.product?.satuan_detail?.name || '-'}
                </TableCell>
                <TableCell align="right">{formatRupiah(row.price)}</TableCell>
                <TableCell align="right">{row.qty}</TableCell>
                <TableCell align="right">
                  {formatRupiah(lineTotal(row) - lineDiscount(row, itemDiscounts[cartKey(row)]))}
                </TableCell>
                <TableCell align="center">
                  <IconButton color="error" size="small" onClick={() => onRemove(row)}>
                    <IconTrash size={16} />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
    <Box>
      <Button size="small" onClick={() => onSearch('')} disabled={!search}>
        Bersihkan pencarian
      </Button>
    </Box>
  </Stack>
)

export default ClassicEntry
