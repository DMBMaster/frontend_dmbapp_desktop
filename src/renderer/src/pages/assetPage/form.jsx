/* eslint-disable react/prop-types */
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material'
import AssetService from '@renderer/services/assetService'
import MediaService from '@renderer/services/mediaService'
import PageShell from '@renderer/components/shared/PageShell'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useConfigStore } from '@renderer/store/configProvider'
import { useNotify } from '@renderer/utils/useNotify'
import { outletId } from '@renderer/utils/format'
import { OutletSelect } from './shared'
import { ASSET_STATUS, CONDITIONS, INTERVALS, addMonths, photoUrl } from './constants'

const EMPTY = {
  code_product: '',
  name_product: '',
  merk: '',
  year: new Date().getFullYear(),
  froms: '',
  price_product: 0,
  description: '',
  status: '',
  qty: 1,
  image: '',
  condition: '',
  location: '',
  category_id: '',
  sub_category_id: '',
  is_maintenance_required: false,
  maintenance_interval_months: 3,
  last_maintenance_date: '',
  next_maintenance_date: ''
}

const REQUIRED = [
  ['category_id', 'Kategori'],
  ['code_product', 'Kode'],
  ['name_product', 'Nama'],
  ['merk', 'Merek'],
  ['froms', 'Asal'],
  ['location', 'Lokasi'],
  ['description', 'Deskripsi'],
  ['image', 'Gambar'],
  ['condition', 'Kondisi']
]

const fromAsset = (asset) => {
  const values = { ...EMPTY }
  Object.keys(EMPTY).forEach((key) => {
    if (asset[key] !== undefined && asset[key] !== null) values[key] = asset[key]
  })
  // Kategori aset bisa berupa sub kategori: dipisahkan lagi saat daftar kategori tersedia
  values.category_id = asset.category?.guid || asset.category_id || ''
  values.status = asset.status ?? ''
  values.last_maintenance_date = String(asset.last_maintenance_date || '').slice(0, 10)
  values.next_maintenance_date = String(asset.next_maintenance_date || '').slice(0, 10)
  return values
}

const AssetForm = ({ asset }) => {
  const navigate = useNavigate()
  const service = AssetService()
  const media = MediaService()
  const notify = useNotify()
  const outlets = useOutlets()
  const baseUrl = useConfigStore((s) => s.config?.API_URL)
  const [outlet, setOutlet] = useState(asset?.outlet?.guid || outletId() || '')
  const [values, setValues] = useState(() => (asset ? fromAsset(asset) : EMPTY))
  const [product, setProduct] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const categories = useReport(
    async () => (await service.getCategories({ outlet_id: outlet, ps: 500 })).rows,
    [outlet],
    { enabled: Boolean(outlet), initial: [], errorText: 'Gagal memuat kategori' }
  )
  const products = useReport(() => service.getProducts(outlet), [outlet], {
    enabled: !asset,
    initial: [],
    errorText: 'Gagal memuat produk'
  })

  const list = categories.data || []
  const parent = list.find(
    (c) =>
      c.guid === values.category_id || c.sub_categories?.some((s) => s.guid === values.category_id)
  )
  const subId =
    values.sub_category_id ||
    (parent && parent.guid !== values.category_id ? values.category_id : '')
  const total = (Number(values.price_product) || 0) * (Number(values.qty) || 0)
  const interval = values.maintenance_interval_months

  const patch = (changes) => setValues((prev) => ({ ...prev, ...changes }))
  const field = (key, label, props = {}) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={values[key]}
      onChange={(e) => patch({ [key]: e.target.value })}
      {...props}
    />
  )
  const dateProps = { type: 'date', slotProps: { inputLabel: { shrink: true } } }

  const pickProduct = (value) => {
    setProduct(value)
    if (!value) return
    const price = Number(value.base_price || value.price || value.price_walkin || 0)
    const image = value.featured_image || value.images
    const code = value.product_code || value.code
    patch({
      name_product: value.product_name || value.name || '',
      ...(code && { code_product: code }),
      ...(price && { price_product: price }),
      ...(value.description && { description: value.description }),
      ...(typeof image === 'string' && image && { image })
    })
  }

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await media.uploadReceipt(file)
      if (res.offline) notify.warning(res.message)
      else patch({ image: res.url })
    } catch (error) {
      notify.error(error, 'Gagal mengunggah gambar')
    }
    setUploading(false)
  }

  const submit = async (e) => {
    e.preventDefault()
    const missing = REQUIRED.filter(([key]) => !values[key]).map(([, label]) => label)
    if (!outlet) missing.unshift('Outlet')
    if (missing.length) return notify.warning(`Lengkapi: ${missing.join(', ')}`)
    if (parent?.sub_categories?.length && !subId) return notify.warning('Pilih sub kategori')
    setSaving(true)
    const body = {
      ...values,
      sub_category_id: undefined,
      year: Number(values.year) || values.year,
      qty: Number(values.qty) || 0,
      price_product: Number(values.price_product) || 0,
      total_price: total,
      category_id: subId || values.category_id,
      outlet_id: outlet,
      last_maintenance_date: values.last_maintenance_date || null,
      next_maintenance_date: values.next_maintenance_date || null
    }
    try {
      if (asset) await service.updateAsset(asset.guid, body)
      else await service.createAsset(body)
      notify.success(asset ? 'Aset diperbarui' : 'Berhasil menambah aset baru')
      navigate('/asset')
    } catch (error) {
      notify.error(error, 'Gagal menyimpan aset')
      setSaving(false)
    }
  }

  return (
    <Box component="form" onSubmit={submit}>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack gap={2}>
            <OutletSelect
              all={false}
              value={outlet}
              outlets={outlets}
              disabled={Boolean(asset)}
              onChange={(v) => {
                setOutlet(v)
                setProduct(null)
                patch({ category_id: '', sub_category_id: '' })
              }}
            />
            {!asset && (
              <Autocomplete
                size="small"
                value={product}
                options={products.data || []}
                loading={products.loading}
                getOptionLabel={(o) =>
                  `${o.product_name || o.name || ''} ${o.product_code || o.code || ''}`.trim()
                }
                getOptionKey={(o) => o.guid || o.id}
                onChange={(_e, v) => pickProduct(v)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Pilih dari Produk (opsional)"
                    helperText="Mengisi otomatis nama, kode, harga, deskripsi, dan gambar"
                  />
                )}
              />
            )}
            <Autocomplete
              size="small"
              value={parent || null}
              options={list}
              loading={categories.loading}
              getOptionLabel={(o) => o.name || ''}
              isOptionEqualToValue={(a, b) => a.guid === b.guid}
              onChange={(_e, v) =>
                patch({
                  category_id: v?.guid || '',
                  sub_category_id: '',
                  ...(!asset && { code_product: v ? `${v.code}-` : '' })
                })
              }
              renderInput={(params) => <TextField {...params} label="Kategori" />}
            />
            {parent?.sub_categories?.length > 0 && (
              <TextField
                select
                size="small"
                label="Sub Kategori"
                value={subId}
                onChange={(e) => {
                  const sub = parent.sub_categories.find((s) => s.guid === e.target.value)
                  patch({
                    category_id: parent.guid,
                    sub_category_id: e.target.value,
                    ...(!asset && { code_product: `${parent.code}-${sub?.code || ''}-` })
                  })
                }}
              >
                {parent.sub_categories.map((s) => (
                  <MenuItem key={s.guid} value={s.guid}>
                    {s.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>{field('code_product', 'Kode')}</Grid>
              <Grid size={{ xs: 12, sm: 8 }}>{field('name_product', 'Nama')}</Grid>
              <Grid size={{ xs: 12, sm: 4 }}>{field('merk', 'Merek')}</Grid>
              <Grid size={{ xs: 12, sm: 4 }}>{field('year', 'Tahun', { type: 'number' })}</Grid>
              <Grid size={{ xs: 12, sm: 4 }}>{field('froms', 'Asal')}</Grid>
              <Grid size={{ xs: 12 }}>{field('location', 'Lokasi')}</Grid>
              <Grid size={{ xs: 12, sm: 3 }}>{field('qty', 'Jumlah', { type: 'number' })}</Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                {field('price_product', 'Harga', { type: 'number' })}
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Total Harga"
                  value={total.toLocaleString('id-ID')}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                {field('description', 'Deskripsi', { multiline: true, rows: 4 })}
              </Grid>
            </Grid>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack gap={2}>
            <Button component="label" variant="outlined" disabled={uploading}>
              {uploading ? <CircularProgress size={20} /> : 'Pilih Gambar'}
              <input
                hidden
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => upload(e.target.files[0])}
              />
            </Button>
            {values.image && (
              <Box
                component="img"
                src={photoUrl(values.image, baseUrl)}
                alt="Gambar aset"
                sx={{ width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 2 }}
              />
            )}
            {field('condition', 'Kondisi', {
              select: true,
              children: [...new Set([...CONDITIONS, values.condition].filter(Boolean))].map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))
            })}
            {field('status', 'Status', {
              select: true,
              children: Object.entries(ASSET_STATUS).map(([value, label]) => (
                <MenuItem key={value} value={Number(value)}>
                  {label}
                </MenuItem>
              ))
            })}
            <FormControlLabel
              control={
                <Switch
                  checked={Boolean(values.is_maintenance_required)}
                  onChange={(e) => patch({ is_maintenance_required: e.target.checked })}
                />
              }
              label="Perawatan Berkala"
            />
            <Typography variant="caption" color="text.secondary">
              Untuk aset yang perlu servis rutin (AC, genset, pompa air, dll).
            </Typography>
            {values.is_maintenance_required && (
              <>
                {field('maintenance_interval_months', 'Interval Servis', {
                  select: true,
                  onChange: (e) =>
                    patch({
                      maintenance_interval_months: Number(e.target.value),
                      ...(values.last_maintenance_date && {
                        next_maintenance_date: addMonths(
                          values.last_maintenance_date,
                          e.target.value
                        )
                      })
                    }),
                  children: INTERVALS.map(([value, label]) => (
                    <MenuItem key={value} value={value}>
                      {label}
                    </MenuItem>
                  ))
                })}
                {field('last_maintenance_date', 'Tanggal Terakhir Servis', {
                  ...dateProps,
                  onChange: (e) =>
                    patch({
                      last_maintenance_date: e.target.value,
                      next_maintenance_date: addMonths(e.target.value, interval)
                    })
                })}
                {field('next_maintenance_date', 'Jadwal Servis Berikutnya', {
                  ...dateProps,
                  helperText: 'Otomatis dihitung, dapat disesuaikan'
                })}
              </>
            )}
            <Button type="submit" variant="contained" disabled={saving || uploading}>
              {saving ? 'Proses...' : asset ? 'Simpan Perubahan' : 'Tambah Aset'}
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  )
}

const AssetFormPage = () => {
  const { slug } = useParams()
  const service = AssetService()
  const { data, loading } = useReport(() => service.getAssetDetail(slug), [slug], {
    enabled: Boolean(slug),
    errorText: 'Gagal memuat aset'
  })

  return (
    <PageShell title={slug ? 'Edit Aset' : 'Tambah Aset'}>
      {!slug ? (
        <AssetForm />
      ) : loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : data ? (
        <AssetForm asset={data} />
      ) : (
        <Alert severity="error">Aset tidak ditemukan.</Alert>
      )}
    </PageShell>
  )
}

export default AssetFormPage
