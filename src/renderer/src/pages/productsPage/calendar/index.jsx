import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Popover,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material'
import {
  IconBuilding,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconUser,
  IconWorld,
  IconX
} from '@tabler/icons-react'
import dayjs from 'dayjs'
import Breadcrumb from '@renderer/components/ui/breadcrumb/Breadcrumb'
import { useNetworkStore } from '@renderer/store/networkStore'
import { UseCalendar } from './hook/useCalendar'
import BulkRatePlanPricing from './components/BulkRatePlanPricing'

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Produk' }, { title: 'Calendar' }]

const formatDateId = (dateString) => dayjs(dateString).format('DD/MM/YYYY')

const ROW_HEIGHTS = {
  monthHeader: 38,
  dayHeader: 50,
  roomsToSell: 42,
  walkinAllotment: 42,
  otaAllotment: 42,
  netBooked: 42,
  rateplan: 50
}

export const ProductCalendarPage = () => {
  const isOnline = useNetworkStore((state) => state.isOnline)
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'))

  const {
    permissions,
    isLoading,
    calendarData,
    dates,
    startDate,
    endDate,
    defaultBulkEndDate,
    expandedRatePlans,
    editingCell,
    editValue,
    setEditValue,
    selectedCells,
    setSelectedCells,
    multiEditValue,
    setMultiEditValue,
    bookedPopover,
    openPricingDialog,
    setOpenPricingDialog,
    selectedRoomType,
    setSelectedRoomType,
    toDateString,
    getDayName,
    getMonthYear,
    formatNumber,
    scrollRight,
    scrollLeft,
    handleBulkEdit,
    handleToggleRatePlan,
    handleCellClick,
    handleAllotmentClick,
    handlePriceSave,
    handlePriceCancel,
    handleMultiPriceSave,
    handleToggleStopSell,
    handleNetBookedClick,
    handleBookedPopoverClose,
    submitBulkPrices,
    submitBulkRoomAvailability
  } = UseCalendar()

  const leftColumnWidth = isMobile ? 100 : isTablet ? 140 : 160
  const cellWidth = isMobile ? 55 : 65

  const infoBg = theme.palette.info.light
  const successBg = theme.palette.success.light
  const errorBg = theme.palette.error.light
  const primaryBg = theme.palette.primary.light

  return (
    <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
      <Breadcrumb title="Calendar" items={BCrumb} />
      {!isOnline && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          📴 Anda sedang offline. Data kalender ditampilkan dari cache.
        </Alert>
      )}

      {permissions.read ? (
        <>
          {/* Header Controls */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              mb: 3,
              flexDirection: { xs: 'column', sm: 'row' },
              gap: 2,
              mt: 1
            }}
          >
            <Typography variant="h4">Calendar</Typography>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <IconButton onClick={scrollLeft} size="small">
                <IconChevronLeft />
              </IconButton>
              <Typography variant="body2" fontSize={{ xs: '0.7rem', sm: '0.8rem' }}>
                {formatDateId(toDateString(startDate))} – {formatDateId(toDateString(endDate))}
              </Typography>
              <IconButton onClick={scrollRight} size="small">
                <IconChevronRight />
              </IconButton>
            </Box>
          </Box>

          {isLoading && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                py: 10,
                gap: 2
              }}
            >
              <CircularProgress size={28} />
              <Typography variant="body2" color="text.secondary">
                Memuat data kalender...
              </Typography>
            </Box>
          )}

          {!isLoading && calendarData.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 10 }}>
              <Typography variant="body1" color="text.secondary">
                Tidak ada data kalender untuk periode ini.
              </Typography>
            </Box>
          )}

          {!isLoading &&
            calendarData.map((roomType) => (
              <Paper key={roomType.guid} sx={{ mb: 3, overflow: 'hidden' }}>
                <Box sx={{ p: 1.5, bgcolor: 'grey.100' }}>
                  <Typography variant="h6" fontWeight={600} fontSize={{ xs: '0.9rem', sm: '1rem' }}>
                    {roomType.room_type_name}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    fontSize={{ xs: '0.65rem', sm: '0.75rem' }}
                  >
                    (Room ID: {roomType.guid}) • Total: {roomType.total_rooms} rooms
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', width: '100%' }}>
                  {/* LEFT COLUMN */}
                  <Box
                    sx={{
                      minWidth: leftColumnWidth,
                      maxWidth: leftColumnWidth,
                      flexShrink: 0,
                      borderRight: 2,
                      borderColor: 'divider',
                      bgcolor: 'background.paper'
                    }}
                  >
                    <Box
                      sx={{
                        p: { xs: 0.5, sm: 0.8 },
                        borderBottom: 1,
                        borderColor: 'divider',
                        height: ROW_HEIGHTS.monthHeader,
                        display: 'flex',
                        alignItems: 'center',
                        bgcolor: 'grey.50'
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        fontSize={{ xs: '0.65rem', sm: '0.75rem' }}
                      >
                        Rate Plan
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        p: { xs: 0.5, sm: 0.8 },
                        borderBottom: 1,
                        borderColor: 'divider',
                        height: ROW_HEIGHTS.dayHeader,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center'
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontSize={{ xs: '0.55rem', sm: '0.65rem' }}
                      >
                        Room status
                      </Typography>
                      <Box sx={{ mt: 0.3 }}>
                        <Chip
                          label={roomType.status}
                          color="success"
                          size="small"
                          sx={{
                            fontSize: { xs: '0.55rem', sm: '0.65rem' },
                            height: { xs: 16, sm: 20 }
                          }}
                        />
                      </Box>
                    </Box>

                    <Box
                      sx={{
                        p: { xs: 0.5, sm: 0.8 },
                        borderBottom: 1,
                        borderColor: 'divider',
                        height: ROW_HEIGHTS.roomsToSell,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center'
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontSize={{ xs: '0.55rem', sm: '0.65rem' }}
                      >
                        Total Available
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        fontSize={{ xs: '0.7rem', sm: '0.8rem' }}
                        onClick={() => handleBulkEdit(roomType)}
                        sx={{
                          color: 'primary.main',
                          cursor: 'pointer',
                          '&:hover': { textDecoration: 'underline' }
                        }}
                      >
                        Bulk edit
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        p: { xs: 0.5, sm: 0.8 },
                        borderBottom: 1,
                        borderColor: 'divider',
                        height: ROW_HEIGHTS.walkinAllotment,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.8
                      }}
                    >
                      <Box
                        sx={{
                          width: 20,
                          height: 20,
                          borderRadius: 0.5,
                          bgcolor: infoBg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <IconBuilding size={12} color={theme.palette.info.main} />
                      </Box>
                      <Typography
                        variant="body2"
                        fontWeight={500}
                        fontSize={{ xs: '0.6rem', sm: '0.7rem' }}
                      >
                        Walk-in
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        p: { xs: 0.5, sm: 0.8 },
                        borderBottom: 1,
                        borderColor: 'divider',
                        height: ROW_HEIGHTS.otaAllotment,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.8
                      }}
                    >
                      <Box
                        sx={{
                          width: 20,
                          height: 20,
                          borderRadius: 0.5,
                          bgcolor: successBg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <IconWorld size={12} color={theme.palette.success.main} />
                      </Box>
                      <Typography
                        variant="body2"
                        fontWeight={500}
                        fontSize={{ xs: '0.6rem', sm: '0.7rem' }}
                      >
                        OTA
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        p: { xs: 0.5, sm: 0.8 },
                        borderBottom: 1,
                        borderColor: 'divider',
                        height: ROW_HEIGHTS.netBooked,
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontSize={{ xs: '0.55rem', sm: '0.65rem' }}
                      >
                        Net Booked
                      </Typography>
                    </Box>

                    {roomType.rate_plans.map((ratePlan) => {
                      const isExpanded = expandedRatePlans[`${roomType.guid}-${ratePlan.guid}`]
                      return (
                        <Box
                          key={ratePlan.guid}
                          sx={{
                            borderBottom: 1,
                            borderColor: 'divider',
                            height: ROW_HEIGHTS.rateplan,
                            display: 'flex',
                            alignItems: 'center'
                          }}
                        >
                          <Box
                            sx={{
                              p: { xs: 0.5, sm: 0.8 },
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.5,
                              cursor: 'pointer',
                              '&:hover': { bgcolor: 'grey.50' }
                            }}
                            onClick={() => handleToggleRatePlan(roomType.guid, ratePlan.guid)}
                          >
                            <Box sx={{ minWidth: 16, display: 'flex', alignItems: 'center' }}>
                              {isExpanded ? (
                                <IconChevronUp size={14} color={theme.palette.text.secondary} />
                              ) : (
                                <IconChevronDown size={14} color={theme.palette.text.secondary} />
                              )}
                            </Box>
                            <Box sx={{ flex: 1 }}>
                              <Box
                                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.3 }}
                              >
                                <Box
                                  sx={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: 0.3,
                                    bgcolor: ratePlan.channel === 'walkin' ? infoBg : successBg,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                  }}
                                >
                                  {ratePlan.channel === 'walkin' ? (
                                    <IconBuilding size={10} color={theme.palette.info.main} />
                                  ) : (
                                    <IconWorld size={10} color={theme.palette.success.main} />
                                  )}
                                </Box>
                                <Typography
                                  variant="body2"
                                  fontWeight={500}
                                  fontSize={{ xs: '0.6rem', sm: '0.7rem' }}
                                  sx={{ lineHeight: 1 }}
                                >
                                  {ratePlan.name}
                                </Typography>
                              </Box>
                              <Box
                                sx={{ display: 'flex', alignItems: 'center', gap: 0.3, ml: 2.5 }}
                              >
                                <IconUser size={10} color={theme.palette.primary.main} />
                                <Typography
                                  variant="caption"
                                  color="primary"
                                  sx={{ fontSize: { xs: '0.5rem', sm: '0.55rem' } }}
                                >
                                  × 4 Edit
                                </Typography>
                              </Box>
                            </Box>
                          </Box>
                        </Box>
                      )
                    })}
                  </Box>

                  {/* RIGHT SECTION - SCROLLABLE */}
                  <Box
                    sx={{
                      flex: 1,
                      overflowX: 'auto',
                      overflowY: 'visible',
                      '&::-webkit-scrollbar': { height: 6 },
                      '&::-webkit-scrollbar-track': { backgroundColor: 'grey.100' },
                      '&::-webkit-scrollbar-thumb': { backgroundColor: 'grey.400', borderRadius: 4 }
                    }}
                  >
                    <Box sx={{ display: 'inline-block', minWidth: 'fit-content' }}>
                      {/* Month Headers */}
                      <Box sx={{ display: 'flex' }}>
                        {dates.map((date, idx) => {
                          const showMonth = idx === 0 || date.getDate() === 1
                          return (
                            <Box
                              key={idx}
                              sx={{
                                minWidth: cellWidth,
                                maxWidth: cellWidth,
                                height: ROW_HEIGHTS.monthHeader,
                                borderBottom: 1,
                                borderRight: idx < dates.length - 1 ? 1 : 0,
                                borderColor: 'divider',
                                bgcolor: showMonth ? 'grey.50' : 'background.paper',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              {showMonth && (
                                <Typography
                                  variant="caption"
                                  fontWeight={600}
                                  sx={{ fontSize: { xs: '0.55rem', sm: '0.65rem' } }}
                                >
                                  {getMonthYear(date)}
                                </Typography>
                              )}
                            </Box>
                          )
                        })}
                      </Box>

                      {/* Day Headers */}
                      <Box sx={{ display: 'flex' }}>
                        {dates.map((date, idx) => (
                          <Box
                            key={idx}
                            sx={{
                              minWidth: cellWidth,
                              maxWidth: cellWidth,
                              height: ROW_HEIGHTS.dayHeader,
                              borderBottom: 1,
                              borderRight: idx < dates.length - 1 ? 1 : 0,
                              borderColor: 'divider',
                              textAlign: 'center',
                              bgcolor: [0, 6].includes(date.getDay())
                                ? errorBg
                                : 'background.paper',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'center'
                            }}
                          >
                            <Typography
                              variant="caption"
                              fontWeight={600}
                              sx={{ fontSize: { xs: '0.55rem', sm: '0.65rem' } }}
                            >
                              {getDayName(date)}
                            </Typography>
                            <Typography
                              variant="caption"
                              display="block"
                              color="text.secondary"
                              sx={{ fontSize: { xs: '0.55rem', sm: '0.65rem' } }}
                            >
                              {date.getDate()}
                            </Typography>
                          </Box>
                        ))}
                      </Box>

                      {/* Total Available */}
                      <Box sx={{ display: 'flex' }}>
                        {dates.map((date, idx) => {
                          const dateKey = toDateString(date)
                          const allotment = roomType.allotments[dateKey] || { walkin: 0, ota: 0 }
                          const total = allotment.walkin + allotment.ota
                          return (
                            <Box
                              key={idx}
                              sx={{
                                minWidth: cellWidth,
                                maxWidth: cellWidth,
                                height: ROW_HEIGHTS.roomsToSell,
                                borderBottom: 1,
                                borderRight: idx < dates.length - 1 ? 1 : 0,
                                borderColor: 'divider',
                                textAlign: 'center',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <Tooltip
                                title={`Walk-in: ${allotment.walkin}, OTA: ${allotment.ota}`}
                              >
                                <Typography
                                  variant="body2"
                                  fontSize={{ xs: '0.65rem', sm: '0.75rem' }}
                                  fontWeight={600}
                                >
                                  {total}
                                </Typography>
                              </Tooltip>
                            </Box>
                          )
                        })}
                      </Box>

                      {/* Walk-in Allotment */}
                      <Box sx={{ display: 'flex' }}>
                        {dates.map((date, idx) => {
                          const dateKey = toDateString(date)
                          const allotment = roomType.allotments[dateKey] || { walkin: 0 }
                          const isEditing =
                            editingCell?.roomGuid === roomType.guid &&
                            editingCell?.dateKey === dateKey &&
                            editingCell?.type === 'allotment_walkin'
                          return (
                            <Box
                              key={idx}
                              sx={{
                                minWidth: cellWidth,
                                maxWidth: cellWidth,
                                height: ROW_HEIGHTS.walkinAllotment,
                                borderBottom: 1,
                                borderRight: idx < dates.length - 1 ? 1 : 0,
                                borderColor: 'divider',
                                textAlign: 'center',
                                bgcolor: 'rgba(3, 169, 244, 0.08)',
                                cursor: 'pointer',
                                '&:hover': { bgcolor: 'rgba(3, 169, 244, 0.15)' },
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              onClick={() =>
                                !isEditing &&
                                handleAllotmentClick(
                                  roomType.guid,
                                  dateKey,
                                  'walkin',
                                  allotment.walkin
                                )
                              }
                            >
                              {isEditing ? (
                                <TextField
                                  autoFocus
                                  size="small"
                                  type="number"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onBlur={handlePriceSave}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handlePriceSave()
                                    if (e.key === 'Escape') handlePriceCancel()
                                  }}
                                  sx={{
                                    width: '90%',
                                    '& .MuiInputBase-input': {
                                      textAlign: 'center',
                                      fontSize: { xs: '0.65rem', sm: '0.75rem' },
                                      p: 0.3
                                    }
                                  }}
                                />
                              ) : (
                                <Typography
                                  variant="body2"
                                  fontSize={{ xs: '0.65rem', sm: '0.75rem' }}
                                  fontWeight={500}
                                  color="info.dark"
                                >
                                  {allotment.walkin}
                                </Typography>
                              )}
                            </Box>
                          )
                        })}
                      </Box>

                      {/* OTA Allotment */}
                      <Box sx={{ display: 'flex' }}>
                        {dates.map((date, idx) => {
                          const dateKey = toDateString(date)
                          const allotment = roomType.allotments[dateKey] || { ota: 0 }
                          const isEditing =
                            editingCell?.roomGuid === roomType.guid &&
                            editingCell?.dateKey === dateKey &&
                            editingCell?.type === 'allotment_ota'
                          return (
                            <Box
                              key={idx}
                              sx={{
                                minWidth: cellWidth,
                                maxWidth: cellWidth,
                                height: ROW_HEIGHTS.otaAllotment,
                                borderBottom: 1,
                                borderRight: idx < dates.length - 1 ? 1 : 0,
                                borderColor: 'divider',
                                textAlign: 'center',
                                bgcolor: 'rgba(76, 175, 80, 0.08)',
                                cursor: 'pointer',
                                '&:hover': { bgcolor: 'rgba(76, 175, 80, 0.15)' },
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              onClick={() =>
                                !isEditing &&
                                handleAllotmentClick(roomType.guid, dateKey, 'ota', allotment.ota)
                              }
                            >
                              {isEditing ? (
                                <TextField
                                  autoFocus
                                  size="small"
                                  type="number"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onBlur={handlePriceSave}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handlePriceSave()
                                    if (e.key === 'Escape') handlePriceCancel()
                                  }}
                                  sx={{
                                    width: '90%',
                                    '& .MuiInputBase-input': {
                                      textAlign: 'center',
                                      fontSize: { xs: '0.65rem', sm: '0.75rem' },
                                      p: 0.3
                                    }
                                  }}
                                />
                              ) : (
                                <Typography
                                  variant="body2"
                                  fontSize={{ xs: '0.65rem', sm: '0.75rem' }}
                                  fontWeight={500}
                                  color="success.dark"
                                >
                                  {allotment.ota}
                                </Typography>
                              )}
                            </Box>
                          )
                        })}
                      </Box>

                      {/* Net Booked */}
                      <Box sx={{ display: 'flex' }}>
                        {dates.map((date, idx) => {
                          const dateKey = toDateString(date)
                          const allotment = roomType.allotments[dateKey] || { booked: 0 }
                          return (
                            <Box
                              key={idx}
                              onClick={(e) =>
                                allotment.booked > 0 &&
                                handleNetBookedClick(e, dateKey, roomType.product_id)
                              }
                              sx={{
                                minWidth: cellWidth,
                                maxWidth: cellWidth,
                                height: ROW_HEIGHTS.netBooked,
                                borderBottom: 1,
                                borderRight: idx < dates.length - 1 ? 1 : 0,
                                borderColor: 'divider',
                                textAlign: 'center',
                                bgcolor: 'grey.900',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: allotment.booked > 0 ? 'pointer' : 'default',
                                '&:hover': allotment.booked > 0 ? { bgcolor: 'grey.700' } : {}
                              }}
                            >
                              <Typography
                                variant="body2"
                                fontSize={{ xs: '0.65rem', sm: '0.75rem' }}
                                sx={{ textDecoration: allotment.booked > 0 ? 'underline' : 'none' }}
                              >
                                {allotment.booked}
                              </Typography>
                            </Box>
                          )
                        })}
                      </Box>

                      {/* Rate Plan Prices */}
                      {roomType.rate_plans.map((ratePlan) => (
                        <Box key={ratePlan.guid} sx={{ display: 'flex' }}>
                          {dates.map((date, idx) => {
                            const dateKey = toDateString(date)
                            const price = ratePlan.prices[dateKey] ?? 0
                            const isStopSell = ratePlan.stop_sells?.[dateKey] ?? false
                            const isEditing =
                              editingCell?.roomGuid === roomType.guid &&
                              editingCell?.ratePlanGuid === ratePlan.guid &&
                              editingCell?.dateKey === dateKey &&
                              !editingCell?.type
                            const isMultiSelected = selectedCells.some(
                              (c) =>
                                c.roomGuid === roomType.guid &&
                                c.ratePlanGuid === ratePlan.guid &&
                                c.dateKey === dateKey
                            )
                            return (
                              <Tooltip key={idx} title="" placement="top">
                                <Box
                                  sx={{
                                    minWidth: cellWidth,
                                    maxWidth: cellWidth,
                                    height: ROW_HEIGHTS.rateplan,
                                    borderBottom: 1,
                                    borderRight: idx < dates.length - 1 ? 1 : 0,
                                    borderColor: isMultiSelected ? 'primary.main' : 'divider',
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    bgcolor: isMultiSelected
                                      ? primaryBg
                                      : isStopSell
                                        ? errorBg
                                        : 'transparent',
                                    outline: isMultiSelected ? '2px solid' : 'none',
                                    outlineColor: 'primary.main',
                                    '&:hover': {
                                      bgcolor: isStopSell ? theme.palette.error.light : primaryBg
                                    },
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                  }}
                                  onClick={(e) =>
                                    !isEditing &&
                                    handleCellClick(roomType.guid, ratePlan.guid, dateKey, price, e)
                                  }
                                  onContextMenu={(e) =>
                                    handleToggleStopSell(e, roomType.guid, ratePlan.guid, dateKey)
                                  }
                                >
                                  {isEditing ? (
                                    <TextField
                                      autoFocus
                                      size="small"
                                      value={editValue}
                                      onChange={(e) => setEditValue(e.target.value)}
                                      onBlur={handlePriceSave}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handlePriceSave()
                                        if (e.key === 'Escape') handlePriceCancel()
                                      }}
                                      sx={{
                                        '& .MuiInputBase-input': {
                                          textAlign: 'center',
                                          fontSize: { xs: '0.55rem', sm: '0.65rem' },
                                          p: 0.2
                                        }
                                      }}
                                    />
                                  ) : (
                                    <>
                                      {isStopSell && (
                                        <Typography
                                          sx={{
                                            fontSize: '0.45rem',
                                            color: 'error.main',
                                            fontWeight: 700,
                                            lineHeight: 1,
                                            mb: 0.2,
                                            letterSpacing: '0.03em'
                                          }}
                                        >
                                          STOP SELL
                                        </Typography>
                                      )}
                                      <Typography
                                        variant="caption"
                                        color={isStopSell ? 'error.main' : 'text.secondary'}
                                        fontSize={{ xs: '0.5rem', sm: '0.55rem' }}
                                      >
                                        Rp
                                      </Typography>
                                      <Typography
                                        variant="body2"
                                        fontSize={{ xs: '0.6rem', sm: '0.68rem' }}
                                        fontWeight={500}
                                        color={isStopSell ? 'error.main' : 'inherit'}
                                        sx={{
                                          textDecoration: isStopSell ? 'line-through' : 'none'
                                        }}
                                      >
                                        {formatNumber(price)}
                                      </Typography>
                                    </>
                                  )}
                                </Box>
                              </Tooltip>
                            )
                          })}
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </Box>
              </Paper>
            ))}

          <BulkRatePlanPricing
            open={openPricingDialog}
            onClose={() => {
              setOpenPricingDialog(false)
              setSelectedRoomType(null)
            }}
            roomType={selectedRoomType}
            ratePlans={selectedRoomType && selectedRoomType.rate_plans}
            defaultStartDate={toDateString(startDate)}
            defaultEndDate={defaultBulkEndDate}
            onSubmitPrices={submitBulkPrices}
            onSubmitAvailability={submitBulkRoomAvailability}
          />

          {/* Multi-date Price Edit Bar */}
          {selectedCells.length > 0 && (
            <Box
              sx={{
                position: 'fixed',
                bottom: 24,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 1300,
                bgcolor: 'grey.900',
                color: 'white',
                borderRadius: 3,
                px: 3,
                py: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                boxShadow: 6,
                minWidth: 380
              }}
            >
              <Typography variant="body2" sx={{ whiteSpace: 'nowrap', color: 'grey.300' }}>
                {selectedCells.length} tanggal dipilih
              </Typography>
              <TextField
                autoFocus
                size="small"
                placeholder="Harga baru"
                value={multiEditValue}
                onChange={(e) => setMultiEditValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleMultiPriceSave()
                  if (e.key === 'Escape') {
                    setSelectedCells([])
                    setMultiEditValue('')
                  }
                }}
                sx={{
                  bgcolor: 'grey.800',
                  borderRadius: 1,
                  '& .MuiInputBase-input': { color: 'white', textAlign: 'center' },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'grey.600' },
                  width: 130
                }}
              />
              <Button
                variant="contained"
                size="small"
                onClick={handleMultiPriceSave}
                disabled={!multiEditValue}
                sx={{ whiteSpace: 'nowrap' }}
              >
                Simpan
              </Button>
              <Button
                size="small"
                onClick={() => {
                  setSelectedCells([])
                  setMultiEditValue('')
                }}
                sx={{ color: 'grey.400', whiteSpace: 'nowrap' }}
              >
                Batal
              </Button>
            </Box>
          )}

          {/* Net Booked Detail Popover */}
          <Popover
            open={Boolean(bookedPopover.anchorEl)}
            anchorEl={bookedPopover.anchorEl}
            onClose={handleBookedPopoverClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            transformOrigin={{ vertical: 'top', horizontal: 'center' }}
            PaperProps={{ sx: { width: 320, maxHeight: 400 } }}
          >
            <Box sx={{ p: 2 }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 1
                }}
              >
                <Typography variant="subtitle1" fontWeight={600}>
                  Bookings — {bookedPopover.date}
                </Typography>
                <IconButton size="small" onClick={handleBookedPopoverClose}>
                  <IconX size={16} />
                </IconButton>
              </Box>
              <Divider sx={{ mb: 1.5 }} />

              {bookedPopover.loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                  <CircularProgress size={22} />
                </Box>
              )}

              {!bookedPopover.loading && !bookedPopover.data && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ py: 2, textAlign: 'center' }}
                >
                  Tidak ada data booking.
                </Typography>
              )}

              {!bookedPopover.loading && bookedPopover.data && (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      {bookedPopover.data.product?.name}
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {bookedPopover.data.net_booked} booked
                    </Typography>
                  </Box>
                  {bookedPopover.data.no_rooms?.length > 0 ? (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        No. Kamar:
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                        {bookedPopover.data.no_rooms.map((r, i) => (
                          <Chip key={i} label={r} size="small" variant="outlined" />
                        ))}
                      </Box>
                    </Box>
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      Nomor kamar belum tersedia.
                    </Typography>
                  )}
                </Box>
              )}
            </Box>
          </Popover>
        </>
      ) : (
        <Box p={3}>
          <Alert severity="error">Anda tidak memiliki izin untuk mengakses halaman ini.</Alert>
        </Box>
      )}
    </Box>
  )
}

export default ProductCalendarPage
