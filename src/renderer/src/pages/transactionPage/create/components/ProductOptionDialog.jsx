/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography
} from '@mui/material'
import { IconMinus, IconPlus } from '@tabler/icons-react'
import { formatRupiah } from '@renderer/utils/myFunctions'

const Choice = ({ selected, label, extra, onClick }) => (
  <Chip
    label={extra ? `${label} · ${extra}` : label}
    color={selected ? 'primary' : 'default'}
    variant={selected ? 'filled' : 'outlined'}
    onClick={onClick}
  />
)

// Pilih satuan, varian, dan jumlah. Dipasang ulang (key) untuk tiap produk.
const ProductOptionDialog = ({ product, loading, onClose, onAdd }) => {
  const [satuan, setSatuan] = useState(null)
  const [variants, setVariants] = useState({})
  const [qty, setQty] = useState(1)

  const satuans = (product.product_satuan || []).filter((s) => !s.deleted_at)
  const groups = product.variants || []
  const missing = groups.filter((g) => g.is_required && !variants[g.id])

  const toggleVariant = (group, item) =>
    setVariants((prev) => ({
      ...prev,
      [group.id]: prev[group.id] === item.id && !group.is_required ? null : item.id
    }))

  const add = async () => {
    const ok = await onAdd(product, {
      qty,
      satuan,
      variants: Object.values(variants).filter(Boolean)
    })
    if (ok) onClose()
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{product.name || product.product_name}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          {satuans.length > 0 && (
            <Box>
              <Typography variant="subtitle2" mb={1}>
                Satuan
              </Typography>
              <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
                <Choice
                  selected={!satuan}
                  label={product.satuan_detail?.name || 'Satuan dasar'}
                  extra={formatRupiah(product.price_walkin || product.price)}
                  onClick={() => setSatuan(null)}
                />
                {satuans.map((s) => (
                  <Choice
                    key={s.id}
                    selected={satuan?.id === s.id}
                    label={s.satuan?.name || 'Satuan'}
                    extra={s.price ? formatRupiah(s.price) : ''}
                    onClick={() => setSatuan(s)}
                  />
                ))}
              </Stack>
            </Box>
          )}

          {groups.map((group) => (
            <Box key={group.id}>
              <Typography variant="subtitle2" mb={1}>
                {group.name}
                <Typography
                  component="span"
                  variant="caption"
                  color={group.is_required ? 'warning.main' : 'text.secondary'}
                >
                  {group.is_required ? ' · wajib' : ' · opsional'}
                </Typography>
              </Typography>
              <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
                {(group.items || []).map((item) => (
                  <Choice
                    key={item.id}
                    selected={variants[group.id] === item.id}
                    label={item.name}
                    extra={item.price > 0 ? `+${formatRupiah(item.price)}` : ''}
                    onClick={() => toggleVariant(group, item)}
                  />
                ))}
              </Stack>
            </Box>
          ))}

          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2">Jumlah</Typography>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <IconButton onClick={() => setQty(Math.max(1, qty - 1))}>
                <IconMinus size={18} />
              </IconButton>
              <Typography fontWeight={700} minWidth={28} textAlign="center">
                {qty}
              </Typography>
              <IconButton onClick={() => setQty(qty + 1)}>
                <IconPlus size={18} />
              </IconButton>
            </Stack>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={loading || missing.length > 0} onClick={add}>
          {missing.length > 0 ? `Pilih ${missing[0].name}` : `Tambahkan (${qty})`}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ProductOptionDialog
