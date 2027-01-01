/* eslint-disable react/prop-types */
import { useNavigate } from 'react-router-dom'
import {
  Autocomplete,
  Button,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { tanggal } from '@renderer/utils/format'
import { EMPTY_FEED, flockId, isActive, productId, productName } from './utils'

export const NoFlock = ({ text }) => {
  const navigate = useNavigate()
  return (
    <Stack alignItems="center" py={6} gap={1}>
      <Typography variant="h6">Belum Ada Periode Aktif</Typography>
      <Typography color="text.secondary" textAlign="center">
        {text}
      </Typography>
      <Button variant="contained" onClick={() => navigate('/farm/chick-in')}>
        Mulai Chick In
      </Button>
    </Stack>
  )
}

export const FlockSelect = ({ flocks, value, onChange, label = 'Pilih Periode', ...rest }) => (
  <TextField
    select
    size="small"
    label={label}
    value={flocks.some((f) => flockId(f) === value) ? value : ''}
    onChange={(e) => onChange(e.target.value)}
    sx={{ minWidth: 320 }}
    {...rest}
  >
    {flocks.map((f) => (
      <MenuItem key={flockId(f)} value={flockId(f)}>
        Batch #{flockId(f)} · Mulai {tanggal(f.start_date)}
        {f.status ? ` · ${isActive(f) ? 'Aktif' : 'Selesai'}` : ''}
      </MenuItem>
    ))}
  </TextField>
)

export const FeedRows = ({ rows, onChange, products, minimum = 1 }) => {
  const patch = (index, changes) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...changes } : row)))
  return (
    <Stack gap={1.5}>
      {rows.map((row, index) => (
        <Stack key={index} direction="row" gap={1.5} alignItems="center">
          <Autocomplete
            size="small"
            sx={{ flex: 2 }}
            options={products}
            getOptionLabel={productName}
            getOptionKey={productId}
            value={products.find((p) => String(productId(p)) === String(row.product_id)) || null}
            onChange={(_e, v) => patch(index, { product_id: v ? productId(v) : '' })}
            renderInput={(params) => <TextField {...params} label={`Jenis Pakan ${index + 1}`} />}
          />
          {[
            ['sacks_count', 'Jumlah (Sak)'],
            ['weight_kg', 'Berat/Sak (Kg)']
          ].map(([key, label]) => (
            <TextField
              key={key}
              type="number"
              size="small"
              label={label}
              value={row[key]}
              onChange={(e) => patch(index, { [key]: e.target.value })}
              sx={{ flex: 1 }}
            />
          ))}
          <IconButton
            color="error"
            disabled={rows.length <= minimum}
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
          >
            <IconTrash size={18} />
          </IconButton>
        </Stack>
      ))}
      <Button
        startIcon={<IconPlus size={18} />}
        sx={{ alignSelf: 'flex-start' }}
        onClick={() => onChange([...rows, { ...EMPTY_FEED }])}
      >
        Tambah Produk Pakan
      </Button>
    </Stack>
  )
}
