/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Box,
  Button,
  Drawer,
  TextField,
  Typography,
  Divider,
  IconButton,
  Checkbox,
  FormControlLabel,
  Select,
  MenuItem,
  FormControl,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tabs,
  Tab,
  Radio,
  RadioGroup,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material'
import { IconX, IconChevronDown } from '@tabler/icons-react'

const DAY_LABELS = {
  monday: 'Sen',
  tuesday: 'Sel',
  wednesday: 'Rab',
  thursday: 'Kam',
  friday: 'Jum',
  saturday: 'Sab',
  sunday: 'Min'
}

const BulkRatePlanPricing = ({
  open,
  onClose,
  roomType,
  ratePlans,
  defaultStartDate,
  defaultEndDate,
  onSubmitPrices,
  onSubmitAvailability
}) => {
  const [activeTab, setActiveTab] = useState(0)
  const [loadingSection, setLoadingSection] = useState(null)

  const [formData, setFormData] = useState({
    startDate: defaultStartDate || '',
    endDate: defaultEndDate || '',
    days: {
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: true,
      saturday: true,
      sunday: true
    },
    roomsToSell: '',
    allotmentType: 'walkin',
    selectedRatePlan: '',
    price: '',
    roomStatus: 'open'
  })

  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' })

  const handleDayToggle = (day) => {
    setFormData((prev) => ({ ...prev, days: { ...prev.days, [day]: !prev.days[day] } }))
  }

  const formatNumber = (value) => {
    const numericValue = value.replace(/[^0-9]/g, '')
    return numericValue ? parseInt(numericValue, 10).toLocaleString('id-ID') : ''
  }

  const handlePriceChange = (value) => {
    setFormData((prev) => ({ ...prev, price: formatNumber(value) }))
  }

  const showSnackbar = (message, severity = 'success') =>
    setSnackbar({ open: true, message, severity })

  const validateDateRange = () => {
    if (!formData.startDate || !formData.endDate) {
      showSnackbar('Mohon isi tanggal mulai dan selesai', 'error')
      return false
    }
    if (new Date(formData.startDate) > new Date(formData.endDate)) {
      showSnackbar('Tanggal mulai tidak boleh lebih besar dari tanggal selesai', 'error')
      return false
    }
    return true
  }

  const isLoading = loadingSection !== null

  const handleSaveRoomsToSell = async () => {
    if (!formData.roomsToSell) {
      showSnackbar('Mohon isi jumlah rooms to sell', 'error')
      return
    }
    if (!validateDateRange()) return

    setLoadingSection('rooms')
    try {
      await onSubmitAvailability?.({
        productId: roomType?.product_id,
        startDate: formData.startDate,
        endDate: formData.endDate,
        allotment: parseInt(formData.roomsToSell, 10),
        allotmentType: formData.allotmentType,
        days: formData.days
      })
    } catch {
      showSnackbar('Gagal menyimpan rooms to sell', 'error')
    } finally {
      setLoadingSection(null)
    }
  }

  const handleSavePrice = async () => {
    if (!formData.selectedRatePlan || !formData.price) {
      showSnackbar('Mohon pilih rate plan dan isi harga', 'error')
      return
    }
    if (!validateDateRange()) return

    const cleanPrice = Number(formData.price.replace(/\./g, ''))

    setLoadingSection('price')
    try {
      await onSubmitPrices?.({
        ratePlanId: formData.selectedRatePlan,
        startDate: formData.startDate,
        endDate: formData.endDate,
        price: cleanPrice,
        stopSell: false,
        minStay: 1,
        availability: 0,
        days: formData.days
      })
    } catch {
      showSnackbar('Gagal menyimpan harga', 'error')
    } finally {
      setLoadingSection(null)
    }
  }

  const handleSaveRoomStatus = async () => {
    if (!validateDateRange()) return

    const isClose = formData.roomStatus === 'close'
    const roomRatePlans = roomType?.rate_plans || []

    if (roomRatePlans.length === 0) {
      showSnackbar('Tidak ada rate plan untuk room ini', 'error')
      return
    }

    setLoadingSection('status')
    try {
      await Promise.all(
        roomRatePlans.map((rp) =>
          onSubmitPrices?.({
            ratePlanId: rp.guid,
            startDate: formData.startDate,
            endDate: formData.endDate,
            price: Object.values(rp.prices || {}).find((v) => v > 0) ?? 0,
            stopSell: isClose,
            minStay: 1,
            days: formData.days
          })
        )
      )
    } catch {
      showSnackbar('Gagal mengubah room status', 'error')
    } finally {
      setLoadingSection(null)
    }
  }

  const getDateRangeText = () => {
    if (!formData.startDate || !formData.endDate) return ''
    return `Perubahan akan diterapkan pada rentang tanggal: ${formData.startDate} - ${formData.endDate}`
  }

  return (
    <>
      <Drawer
        anchor="right"
        open={open}
        onClose={!isLoading ? onClose : undefined}
        PaperProps={{ sx: { width: { xs: '100%', sm: 500 } } }}
      >
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box
            sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <Typography variant="h5" fontWeight={600}>
              Ubah Massal
            </Typography>
            <IconButton onClick={onClose} size="small" disabled={isLoading}>
              <IconX />
            </IconButton>
          </Box>

          <Divider />

          <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
            {/* Date Range */}
            <Box sx={{ mb: 3 }}>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight={600} mb={1}>
                  Dari:
                </Typography>
                <TextField
                  type="date"
                  fullWidth
                  size="medium"
                  value={formData.startDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, startDate: e.target.value }))}
                  disabled={isLoading}
                />
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight={600} mb={1}>
                  Sampai dengan:
                </Typography>
                <TextField
                  type="date"
                  fullWidth
                  size="medium"
                  value={formData.endDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, endDate: e.target.value }))}
                  disabled={isLoading}
                />
              </Box>
            </Box>

            {/* Days of week */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" fontWeight={600} mb={1.5}>
                Hari apa saja yang ingin diterapkan perubahan?
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {Object.entries(DAY_LABELS).map(([key, label]) => (
                  <FormControlLabel
                    key={key}
                    control={
                      <Checkbox
                        checked={formData.days[key]}
                        onChange={() => handleDayToggle(key)}
                        disabled={isLoading}
                      />
                    }
                    label={label}
                  />
                ))}
              </Box>
            </Box>

            {/* Room type tab */}
            <Box sx={{ mb: 3 }}>
              <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)}>
                <Tab label={roomType?.room_type_name || 'Room'} />
              </Tabs>
            </Box>

            {/* Accordions */}
            <Box sx={{ mb: 2 }}>
              <Accordion defaultExpanded>
                <AccordionSummary expandIcon={<IconChevronDown />}>
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      Ketersediaan Kamar
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Perbarui jumlah available kamar untuk tipe kamar ini
                    </Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Box>
                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <Select
                        value={formData.allotmentType}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, allotmentType: e.target.value }))
                        }
                        disabled={loadingSection === 'rooms'}
                      >
                        <MenuItem value="walkin">Ketersediaan Walk-in</MenuItem>
                        <MenuItem value="ota">Ketersediaan OTA</MenuItem>
                      </Select>
                    </FormControl>
                    <TextField
                      type="number"
                      placeholder="Jumlah kamar"
                      fullWidth
                      size="medium"
                      value={formData.roomsToSell}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, roomsToSell: e.target.value }))
                      }
                      inputProps={{ min: 0 }}
                      disabled={loadingSection === 'rooms'}
                      sx={{ mb: 2 }}
                    />
                    <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                      {getDateRangeText()}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="contained"
                        onClick={handleSaveRoomsToSell}
                        disabled={!formData.roomsToSell || isLoading}
                        startIcon={
                          loadingSection === 'rooms' ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : null
                        }
                      >
                        {loadingSection === 'rooms' ? 'Menyimpan...' : 'Simpan perubahan'}
                      </Button>
                      <Button variant="outlined" onClick={onClose} disabled={isLoading}>
                        Batal
                      </Button>
                    </Box>
                  </Box>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<IconChevronDown />}>
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      Harga
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Ubah harga rate plan untuk kamar ini
                    </Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Box>
                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <Select
                        value={formData.selectedRatePlan}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, selectedRatePlan: e.target.value }))
                        }
                        displayEmpty
                        disabled={loadingSection === 'price'}
                      >
                        <MenuItem value="" disabled>
                          Pilih rate plan
                        </MenuItem>
                        {ratePlans?.map((rp) => (
                          <MenuItem key={rp.guid} value={rp.guid}>
                            {rp.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <TextField
                      fullWidth
                      size="medium"
                      placeholder="0"
                      value={formData.price}
                      onChange={(e) => handlePriceChange(e.target.value)}
                      InputProps={{
                        startAdornment: (
                          <Typography sx={{ mr: 1, color: 'text.secondary' }}>Rp</Typography>
                        )
                      }}
                      disabled={loadingSection === 'price'}
                      sx={{ mb: 2 }}
                    />

                    <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                      {getDateRangeText()}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="contained"
                        onClick={handleSavePrice}
                        disabled={!formData.selectedRatePlan || !formData.price || isLoading}
                        startIcon={
                          loadingSection === 'price' ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : null
                        }
                      >
                        {loadingSection === 'price' ? 'Menyimpan...' : 'Simpan perubahan'}
                      </Button>
                      <Button variant="outlined" onClick={onClose} disabled={isLoading}>
                        Batal
                      </Button>
                    </Box>
                  </Box>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<IconChevronDown />}>
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      Status Kamar
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Buka atau tutup kamar ini
                    </Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Box>
                    <RadioGroup
                      value={formData.roomStatus}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, roomStatus: e.target.value }))
                      }
                    >
                      <FormControlLabel
                        value="open"
                        control={<Radio disabled={loadingSection === 'status'} />}
                        label="Buka kamar"
                      />
                      <FormControlLabel
                        value="close"
                        control={<Radio disabled={loadingSection === 'status'} />}
                        label="Tutup kamar"
                      />
                    </RadioGroup>

                    <Typography variant="caption" color="text.secondary" display="block" my={2}>
                      {getDateRangeText()}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="contained"
                        color={formData.roomStatus === 'close' ? 'error' : 'primary'}
                        onClick={handleSaveRoomStatus}
                        disabled={isLoading}
                        startIcon={
                          loadingSection === 'status' ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : null
                        }
                      >
                        {loadingSection === 'status' ? 'Menyimpan...' : 'Simpan perubahan'}
                      </Button>
                      <Button variant="outlined" onClick={onClose} disabled={isLoading}>
                        Batal
                      </Button>
                    </Box>
                  </Box>
                </AccordionDetails>
              </Accordion>
            </Box>
          </Box>

          <Divider />
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Beri masukan Anda 👍 👎
            </Typography>
          </Box>
        </Box>
      </Drawer>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  )
}

export default BulkRatePlanPricing
