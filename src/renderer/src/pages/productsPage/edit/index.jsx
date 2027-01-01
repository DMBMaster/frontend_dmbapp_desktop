import {
  Alert,
  Box,
  Grid,
  Button,
  Stack,
  FormGroup,
  FormControlLabel,
  Typography,
  Autocomplete,
  CircularProgress,
  TextField,
  Card,
  CardContent
} from '@mui/material'
import Breadcrumb from '@renderer/components/ui/breadcrumb/Breadcrumb'
import { useNetworkStore } from '@renderer/store/networkStore'
import { useDropzone } from 'react-dropzone'
import { useState } from 'react'
import CustomSwitch from '@renderer/components/ui/forms/theme-elements/CustomSwitch'
import { UseEditProduct } from './hook/useEditProduct'
import { getImgUrl } from '@renderer/utils/myFunctions'

export const EditProductPage = () => {
  const isOnline = useNetworkStore((state) => state.isOnline)
  const { categories, units, loading, handleChange, handleSubmit, formData, setFormData } =
    UseEditProduct()

  const [, setUploadImage] = useState(null)

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'image/*': [] },
    onDrop: async (acceptedFiles) => {
      setUploadImage(acceptedFiles[0])
      setFormData((prev) => ({ ...prev, images: acceptedFiles[0] }))
    }
  })

  return (
    <Box>
      {/* Network Status Indicator */}
      {!isOnline && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          📴 Anda sedang offline. Data ditampilkan dari cache.
        </Alert>
      )}

      <Breadcrumb
        showBackButton={true}
        title="Edit Produk"
        items={[
          { to: '/', title: 'Home' },
          { to: '/product/list', title: 'Produk' },
          { title: 'Edit Produk' }
        ]}
      />

      <form onSubmit={handleSubmit}>
        <Grid container spacing={2} mb={3}>
          <Grid size={{ xs: 12, sm: 8 }}>
            <Stack spacing={3}>
              <Card>
                <CardContent>
                  {/* Kategori */}
                  <Typography variant="subtitle1" fontWeight={600} mb={1}>
                    Kategori
                  </Typography>
                  <Autocomplete
                    value={
                      categories.find(
                        (category) => parseInt(category.id) === parseInt(formData.category_id)
                      ) || null
                    }
                    onChange={(event, newValue) => {
                      setFormData((prev) => ({
                        ...prev,
                        category_id: newValue ? newValue.id : ''
                      }))
                    }}
                    options={categories}
                    getOptionLabel={(option) => option.category_name || ''}
                    isOptionEqualToValue={(option, value) => option.guid === value?.guid}
                    loading={loading.fetchCategories}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        placeholder="Pilih Kategori"
                        size="small"
                        fullWidth
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {loading.fetchCategories ? (
                                <CircularProgress color="inherit" size={20} />
                              ) : null}
                              {params.InputProps.endAdornment}
                            </>
                          )
                        }}
                      />
                    )}
                  />

                  {/* Nama */}
                  <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                    Nama
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    name="product_name"
                    value={formData.product_name || ''}
                    onChange={handleChange}
                    placeholder="Masukkan nama produk"
                  />

                  {/* Kode */}
                  <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                    Kode
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    name="product_code"
                    value={formData.product_code || ''}
                    onChange={handleChange}
                    placeholder="Masukkan kode produk"
                  />

                  {/* Satuan */}
                  <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                    Satuan
                  </Typography>
                  <Autocomplete
                    value={units.find((unit) => unit.id === formData.satuan_id) || null}
                    onChange={(event, newValue) => {
                      setFormData((prev) => ({ ...prev, satuan_id: newValue ? newValue.id : '' }))
                    }}
                    options={units}
                    getOptionLabel={(option) => option.name || ''}
                    isOptionEqualToValue={(option, value) => option.id === value?.id}
                    loading={loading.fetchUnitsProducts}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        placeholder="Pilih Satuan"
                        size="small"
                        fullWidth
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {loading.fetchUnitsProducts ? (
                                <CircularProgress color="inherit" size={20} />
                              ) : null}
                              {params.InputProps.endAdornment}
                            </>
                          )
                        }}
                      />
                    )}
                  />

                  {/* Harga Modal */}
                  <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                    Harga Modal
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    name="base_price"
                    value={formData.base_price || 0}
                    onChange={handleChange}
                    placeholder="0"
                  />

                  {/* Harga In Store */}
                  <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                    Harga In Store
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    name="price_walkin"
                    value={formData.price_walkin || 0}
                    onChange={handleChange}
                    placeholder="0"
                  />

                  {/* Harga DMB (conditional) */}
                  {formData.app && (
                    <>
                      <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                        Harga DMB
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        name="price"
                        value={formData.price || 0}
                        onChange={handleChange}
                        placeholder="0"
                      />
                    </>
                  )}

                  {/* Stok (conditional) */}
                  {!formData.is_inventory && (
                    <>
                      <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                        Stok
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        name="stock"
                        value={formData.stock || 0}
                        onChange={handleChange}
                        placeholder="0"
                      />
                    </>
                  )}

                  {/* Deskripsi */}
                  <Typography variant="subtitle1" fontWeight={600} mt={2} mb={1}>
                    Deskripsi
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    size="small"
                    name="description"
                    value={formData.description || ''}
                    onChange={handleChange}
                    placeholder="Deskripsi produk"
                  />
                </CardContent>
              </Card>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Stack spacing={3}>
              {/* Gambar */}
              <Card>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={600} mb={2}>
                    Gambar
                  </Typography>
                  <Box
                    mt={0}
                    fontSize="12px"
                    sx={{
                      backgroundColor: 'primary.light',
                      color: 'primary.main',
                      padding: '30px',
                      textAlign: 'center',
                      border: `1px dashed`,
                      display: 'block',
                      borderColor: 'primary.main'
                    }}
                    {...getRootProps({ className: 'dropzone' })}
                  >
                    <input {...getInputProps()} />

                    {formData.images ? (
                      typeof formData.images === 'string' ? (
                        <img
                          src={getImgUrl(formData.images)}
                          alt="Uploaded preview"
                          style={{
                            width: '100%',
                            maxWidth: '300px',
                            height: 'auto',
                            marginTop: '10px'
                          }}
                        />
                      ) : (
                        <img
                          src={URL.createObjectURL(formData.images)} // Create a URL for the uploaded image
                          alt="Uploaded preview"
                          style={{
                            width: '100%',
                            maxWidth: '300px',
                            height: 'auto',
                            marginTop: '10px'
                          }} // Added margin for spacing
                        />
                      )
                    ) : (
                      <p>Drag n drop some files here, or click to select files</p>
                    )}

                    {/* Show error message for images */}
                    {formData.touched?.images && formData.errors?.images && (
                      <div style={{ color: 'red' }}>{formData.errors.images}</div>
                    )}
                  </Box>
                </CardContent>
              </Card>

              {/* Channel Penjualan */}
              <Card>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={600} mb={2}>
                    Channel Penjualan
                  </Typography>
                  <FormGroup>
                    <FormControlLabel
                      control={
                        <CustomSwitch
                          checked={formData.instore}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, instore: e.target.checked }))
                          }
                        />
                      }
                      label="In Store"
                    />
                    <FormControlLabel
                      control={
                        <CustomSwitch
                          checked={formData.is_book_engine}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, is_book_engine: e.target.checked }))
                          }
                        />
                      }
                      label="Booking Engine"
                    />
                    <FormControlLabel
                      control={
                        <CustomSwitch
                          checked={formData.is_minibar}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, is_minibar: e.target.checked }))
                          }
                        />
                      }
                      label="Mini Bar"
                    />
                    <FormControlLabel
                      control={
                        <CustomSwitch
                          checked={formData.app}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, app: e.target.checked }))
                          }
                        />
                      }
                      label="DMB"
                    />
                  </FormGroup>
                </CardContent>
              </Card>

              {/* Persediaan */}
              <Card>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={600} mb={2}>
                    Persediaan
                  </Typography>
                  <FormGroup>
                    <FormControlLabel
                      control={
                        <CustomSwitch
                          checked={formData.is_inventory}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, is_inventory: e.target.checked }))
                          }
                        />
                      }
                      label="Monitor Persediaan"
                    />
                    <FormControlLabel
                      control={
                        <CustomSwitch
                          checked={formData.sale}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, sale: e.target.checked }))
                          }
                        />
                      }
                      label="Produk Dijual"
                    />
                    <FormControlLabel
                      control={
                        <CustomSwitch
                          checked={Boolean(formData.is_tax_exempt)}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, is_tax_exempt: e.target.checked }))
                          }
                        />
                      }
                      label="Tidak Dikenakan PPN (Bebas Pajak)"
                    />
                  </FormGroup>
                </CardContent>
              </Card>
            </Stack>
          </Grid>
        </Grid>

        <Button
          type="submit"
          variant="contained"
          color="primary"
          disabled={loading.submitData}
          sx={{ mt: 2 }}
        >
          {loading.submitData ? 'Proses...' : 'Tambah Produk'}
        </Button>
      </form>
    </Box>
  )
}
// [file content end]
