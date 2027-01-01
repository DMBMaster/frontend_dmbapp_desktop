/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Box,
  Card,
  CardActionArea,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconPackage, IconSearch, IconX } from '@tabler/icons-react'
import { formatRupiah, getImgUrl } from '@renderer/utils/myFunctions'
import { activeSatuans, matchesPromo } from '../utils/posLogic'

const hasVariants = (product) => product.is_sub_product || product.variants?.length > 0

const imageUrl = (product) => {
  const raw = product.featured_image || product.images || product.image
  if (!raw || raw === 'null' || raw === 'undefined') return ''
  return /^https?:\/\//i.test(raw) ? raw : getImgUrl(raw)
}

const ProductCard = ({ product, promos, onClick }) => {
  const [broken, setBroken] = useState(false)
  const image = broken ? '' : imageUrl(product)
  const basePrice = Number(product.price_walkin || product.price || 0)

  const promo = promos.find(
    (p) =>
      p.showOnCard &&
      p.value > 0 &&
      matchesPromo(p, { product_id: product.guid, product: { id: product.id } })
  )
  const discount = !promo
    ? 0
    : promo.type === 'percentage'
      ? Math.round((basePrice * promo.value) / 100)
      : promo.value
  const price = Math.max(0, basePrice - discount)
  const stock = Number(product.stock ?? 0)
  const soldOut = Boolean(product.is_inventory) && stock <= 0

  return (
    <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
      <CardActionArea
        onClick={onClick}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <Box
          sx={{
            height: 100,
            flexShrink: 0,
            bgcolor: 'grey.100',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            color: 'grey.400'
          }}
        >
          {image ? (
            <img
              src={image}
              alt=""
              loading="lazy"
              onError={() => setBroken(true)}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <IconPackage size={36} />
          )}
          <Stack spacing={0.5} sx={{ position: 'absolute', top: 6, left: 6 }} alignItems="start">
            {hasVariants(product) && <Chip size="small" color="info" label="Varian" />}
            {activeSatuans(product).length > 0 && (
              <Chip size="small" color="secondary" label="Multi-Satuan" />
            )}
            {discount > 0 && (
              <Chip
                size="small"
                color="error"
                label={
                  promo.type === 'percentage' ? `-${promo.value}%` : `-${formatRupiah(discount)}`
                }
              />
            )}
          </Stack>
        </Box>
        <Box sx={{ p: 1.25, flexGrow: 1 }}>
          <Typography
            variant="body2"
            fontWeight={700}
            title={product.name}
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              minHeight: '2.8em',
              lineHeight: 1.4
            }}
          >
            {product.name || product.product_name}
          </Typography>
          <Stack direction="row" spacing={0.75} alignItems="baseline" flexWrap="wrap">
            <Typography
              variant="body2"
              fontWeight={800}
              color={discount > 0 ? 'error.main' : 'primary.main'}
            >
              {formatRupiah(price)}
            </Typography>
            {discount > 0 && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ textDecoration: 'line-through' }}
              >
                {formatRupiah(basePrice)}
              </Typography>
            )}
          </Stack>
          {Boolean(product.is_inventory) && (
            <Typography variant="caption" color={soldOut ? 'error.main' : 'text.secondary'}>
              {soldOut ? 'Stok habis / Pre-order' : `Stok ${stock}`}
            </Typography>
          )}
        </Box>
      </CardActionArea>
    </Card>
  )
}

const ProductGrid = ({
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  search,
  onSearch,
  loading,
  promos,
  onPick
}) => {
  const visible =
    selectedCategory === 'ALL'
      ? products
      : products.filter((p) =>
          [p.category_id, p.category?.id, p.category?.guid]
            .filter(Boolean)
            .map(String)
            .includes(String(selectedCategory))
        )

  return (
    <Stack spacing={1.5} sx={{ height: '100%', minHeight: 0 }}>
      <Paper sx={{ p: 1.5, borderRadius: 2 }}>
        <TextField
          fullWidth
          size="small"
          autoFocus
          placeholder="Cari produk atau scan barcode..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <IconSearch size={18} />
              </InputAdornment>
            ),
            endAdornment: search && (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => onSearch('')}>
                  <IconX size={16} />
                </IconButton>
              </InputAdornment>
            )
          }}
        />
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, overflowX: 'auto', pb: 0.5 }}>
          {[{ id: 'ALL', name: 'Semua' }, ...categories].map((category) => {
            const id = category.id || category.guid
            const active = String(selectedCategory) === String(id)
            return (
              <Chip
                key={id}
                label={category.name || category.category_name}
                color={active ? 'primary' : 'default'}
                variant={active ? 'filled' : 'outlined'}
                onClick={() => onSelectCategory(id)}
                sx={{ fontWeight: 600, flexShrink: 0 }}
              />
            )
          })}
        </Stack>
      </Paper>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
        {loading ? (
          <Box textAlign="center" py={8}>
            <CircularProgress />
          </Box>
        ) : visible.length === 0 ? (
          <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 2 }}>
            <Typography fontWeight={600}>Produk tidak ditemukan</Typography>
            <Typography variant="caption" color="text.secondary">
              Coba kata kunci lain atau pilih kategori Semua.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={1.5}>
            {visible.map((product) => (
              <Grid key={product.guid || product.id} size={{ xs: 6, sm: 4, md: 3, xl: 2.4 }}>
                <ProductCard product={product} promos={promos} onClick={() => onPick(product)} />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </Stack>
  )
}

export default ProductGrid
