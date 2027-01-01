/* eslint-disable react/prop-types */
import { Button, Card, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { IconDownload, IconRefresh } from '@tabler/icons-react'
import ChartBox from '@renderer/pages/homePage/components/ChartBox'
import { daysAgo, isoDate, monthStart } from './utils'

export const DateRange = ({ value, onChange, presets = false }) => {
  const set = (patch) => onChange({ ...value, ...patch })
  return (
    <>
      {[
        ['start', 'Tanggal Mulai'],
        ['end', 'Tanggal Akhir']
      ].map(([key, label]) => (
        <TextField
          key={key}
          type="date"
          size="small"
          label={label}
          value={value[key]}
          onChange={(e) => e.target.value && set({ [key]: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      ))}
      {presets &&
        [
          ['Hari Ini', () => isoDate()],
          ['7 Hari', () => daysAgo(7)],
          ['Bulan Ini', monthStart],
          ['30 Hari', () => daysAgo(30)]
        ].map(([label, start]) => (
          <Button
            key={label}
            size="small"
            variant="outlined"
            onClick={() => onChange({ start: start(), end: isoDate() })}
          >
            {label}
          </Button>
        ))}
    </>
  )
}

export const Filter = ({ label, value, onChange, options, width = 180 }) => (
  <TextField
    select
    size="small"
    label={label}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    sx={{ minWidth: width }}
  >
    {options.map(([id, text]) => (
      <MenuItem key={id} value={id}>
        {text}
      </MenuItem>
    ))}
  </TextField>
)

// value: guid tunggal, atau array guid bila multiple
export const OutletSelect = ({ outlets, value, onChange, multiple, allValue }) => {
  const ids = outlets.map((o) => o.id)
  const known = (multiple ? value : [value]).filter((id) => ids.includes(id))
  const toggleAll = '__all__'
  const handle = (next) => {
    if (multiple && next.includes(toggleAll)) {
      onChange(known.length === ids.length ? [] : ids)
    } else onChange(next)
  }

  return (
    <TextField
      select
      size="small"
      label="Outlet"
      value={multiple ? known : value === allValue ? allValue : known[0] || ''}
      onChange={(e) => handle(e.target.value)}
      sx={{ minWidth: 220, maxWidth: 320 }}
      slotProps={
        multiple
          ? {
              select: {
                multiple: true,
                renderValue: (selected) =>
                  selected.length === 1
                    ? outlets.find((o) => o.id === selected[0])?.name
                    : selected.length === ids.length
                      ? `Semua Outlet (${ids.length})`
                      : `${selected.length} outlet dipilih`
              }
            }
          : undefined
      }
    >
      {multiple && (
        <MenuItem value={toggleAll}>
          {known.length === ids.length ? 'Kosongkan Semua' : 'Pilih Semua'}
        </MenuItem>
      )}
      {allValue !== undefined && <MenuItem value={allValue}>Semua Outlet</MenuItem>}
      {outlets.map((o) => (
        <MenuItem key={o.id} value={o.id} selected={known.includes(o.id)}>
          {o.name}
        </MenuItem>
      ))}
    </TextField>
  )
}

export const ReloadButton = ({ onClick, loading }) => (
  <Button
    variant="contained"
    startIcon={<IconRefresh size={18} />}
    onClick={onClick}
    disabled={loading}
  >
    Muat Ulang
  </Button>
)

export const ExportButton = ({ onClick, disabled, label = 'Export CSV' }) => (
  <Button
    variant="outlined"
    startIcon={<IconDownload size={18} />}
    onClick={onClick}
    disabled={disabled}
  >
    {label}
  </Button>
)

export const Stats = ({ items }) => (
  <Grid container spacing={2} mb={2}>
    {items.map(([label, value, hint, color]) => (
      <Grid key={label} size={{ xs: 12, sm: 6, md: 'grow' }}>
        <Card variant="outlined" sx={{ p: 2, height: '100%' }}>
          <Typography variant="caption" color="text.secondary" fontWeight={600}>
            {label}
          </Typography>
          <Typography variant="h5" fontWeight={700} color={color || 'text.primary'} mt={0.5}>
            {value}
          </Typography>
          {hint && (
            <Typography variant="caption" color="text.secondary">
              {hint}
            </Typography>
          )}
        </Card>
      </Grid>
    ))}
  </Grid>
)

export const Section = ({ title, action, children, sx }) => (
  <Card variant="outlined" sx={{ p: 2, mb: 2, height: '100%', ...sx }}>
    {(title || action) && (
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5} gap={2}>
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>
        {action}
      </Stack>
    )}
    {children}
  </Card>
)

export const Charts = ({ loading, items }) => (
  <Grid container spacing={2} mb={2}>
    {items.map(({ title, size = 6, ...chart }) => (
      <Grid key={title} size={{ xs: 12, md: size }}>
        <Section title={title} sx={{ mb: 0 }}>
          <ChartBox loading={loading} {...chart} />
        </Section>
      </Grid>
    ))}
  </Grid>
)
