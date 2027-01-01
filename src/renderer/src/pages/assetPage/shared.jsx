/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Autocomplete,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { QRCodeSVG } from 'qrcode.react'
import { renderToStaticMarkup } from 'react-dom/server'
import AssetService from '@renderer/services/assetService'
import DataTable from '@renderer/components/shared/DataTable'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useConfigStore } from '@renderer/store/configProvider'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'
import { useNotify } from '@renderer/utils/useNotify'
import { rupiah, angka, tanggal, today } from '@renderer/utils/format'
import { addMonths } from './constants'

export const ServiceChip = ({ asset }) => {
  const {
    maintenance_status: status,
    next_maintenance_date: next,
    days_until_maintenance: days,
    last_maintenance_date: last
  } = asset
  const map = {
    overdue: ['error', `Overdue (${next})`, `Terlewat ${Math.abs(days)} hari lalu`],
    upcoming: [
      'warning',
      `${days === 0 ? 'Hari Ini' : `${days}h lagi`} (${next})`,
      'Segera servis'
    ],
    safe: ['success', next, 'Aman']
  }
  if (!asset.is_maintenance_required) return '-'
  if (!map[status]) return <Chip size="small" label="Belum Diatur" />
  const [color, label, hint] = map[status]
  return (
    <Tooltip title={`${hint}. Terakhir servis: ${last || '-'}`}>
      <Chip size="small" color={color} label={label} />
    </Tooltip>
  )
}

export const OutletSelect = ({
  value,
  onChange,
  outlets,
  all = true,
  label = 'Outlet',
  ...rest
}) => (
  <TextField
    select
    size="small"
    label={label}
    value={outlets.some((o) => o.id === value) || value === 'all' ? value : ''}
    onChange={(e) => onChange(e.target.value)}
    sx={{ minWidth: 240 }}
    {...rest}
  >
    {all && <MenuItem value="all">Semua Outlet</MenuItem>}
    {outlets.map((o) => (
      <MenuItem key={o.id} value={o.id}>
        {o.name}
      </MenuItem>
    ))}
  </TextField>
)

// Alamat web publik untuk isi QR; bisa diganti lewat WEB_URL di config.json
const useAssetLink = () => {
  const config = useConfigStore((s) => s.config)
  const base = config?.WEB_URL || 'https://satu.dmbapp.cloud'
  return (guid) => `${base.replace(/\/$/, '')}/public/asset/${guid}`
}

export const QrDialog = ({ asset, onClose }) => {
  const link = useAssetLink()(asset.guid)
  const print = () =>
    printDocument(
      `QR ${asset.code_product}`,
      `<div style="text-align:center"><h2>${escapeHtml(asset.name_product)}</h2>
       <p>${escapeHtml(asset.code_product)}</p>
       ${renderToStaticMarkup(<QRCodeSVG value={link} size={260} level="H" />)}</div>`
    )
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>QR Code Aset</DialogTitle>
      <DialogContent>
        <Stack alignItems="center" gap={1}>
          <Typography variant="h6">{asset.name_product}</Typography>
          <Typography color="text.secondary">{asset.code_product}</Typography>
          <Stack bgcolor="#fff" p={2} borderRadius={2}>
            <QRCodeSVG value={link} size={220} level="H" />
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Scan untuk melihat riwayat aktivitas aset ini.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tutup</Button>
        <Button variant="contained" onClick={print}>
          Cetak QR
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const TechnicianField = ({ value, onChange }) => {
  const service = AssetService()
  const outlets = useOutlets()
  const [external, setExternal] = useState(false)
  const { data, loading } = useReport(
    () => service.getEmployees(outlets),
    [outlets.map((o) => o.id)],
    { enabled: !external && outlets.length > 0, initial: [], errorText: 'Gagal memuat karyawan' }
  )
  return (
    <Stack gap={0.5}>
      {external ? (
        <TextField
          size="small"
          required
          label="Nama Teknisi / Vendor"
          placeholder="Contoh: CV Mitra AC"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Autocomplete
          size="small"
          loading={loading}
          options={data || []}
          getOptionLabel={(o) => `${o.employee_name} - ${o.position || 'Staff'} (${o.outlet_name})`}
          getOptionKey={(o) => `${o.guid || o.id}-${o.outlet_guid}`}
          onChange={(_e, v) => onChange(v ? `${v.employee_name} (${v.outlet_name})` : '')}
          renderInput={(params) => <TextField {...params} label="Teknisi (Karyawan Group)" />}
        />
      )}
      <Button
        size="small"
        sx={{ alignSelf: 'flex-start' }}
        onClick={() => {
          setExternal(!external)
          onChange('')
        }}
      >
        {external ? 'Pilih dari Karyawan Group' : '+ Vendor Eksternal'}
      </Button>
    </Stack>
  )
}

export const MaintenanceDialog = ({ asset, initialTab = 0, onClose, onSaved }) => {
  const service = AssetService()
  const notify = useNotify()
  const interval = Number(asset.maintenance_interval_months) || 0
  const [tab, setTab] = useState(initialTab)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(() => ({
    maintenance_date: today(),
    technician_name: '',
    cost: '',
    action_taken: '',
    notes: '',
    next_maintenance_date: addMonths(today(), interval)
  }))
  const history = useReport(() => service.getMaintenances(asset.guid), [asset.guid], {
    initial: { rows: [], totalCost: 0 },
    errorText: 'Gagal memuat riwayat servis'
  })
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.technician_name) return notify.warning('Teknisi / vendor belum diisi')
    setSaving(true)
    try {
      await service.addMaintenance(asset.guid, {
        ...form,
        cost: Number(form.cost) || 0,
        next_maintenance_date: form.next_maintenance_date || undefined
      })
      notify.success('Catatan servis disimpan dan jadwal diperbarui')
      history.reload()
      onSaved?.()
      setTab(1)
    } catch (error) {
      notify.error(error, 'Gagal menyimpan catatan servis')
    }
    setSaving(false)
  }

  const info = [
    ['Terakhir Diservis', asset.last_maintenance_date || 'Belum pernah tercatat'],
    ['Interval Servis', interval ? `Setiap ${interval} Bulan` : 'Non-Rutin'],
    ['Servis Berikutnya', asset.next_maintenance_date || 'Belum diatur'],
    ['Total Biaya Perawatan', rupiah(history.data?.totalCost)]
  ]

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Pemeliharaan & Servis Aset
        <Typography variant="body2" color="text.secondary">
          {asset.name_product} ({asset.code_product}) · {asset.outlet?.name || '-'}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Stack direction="row" gap={4} flexWrap="wrap" mb={1}>
          {info.map(([label, value]) => (
            <Stack key={label}>
              <Typography variant="caption" color="text.secondary">
                {label}
              </Typography>
              <Typography fontWeight={700}>{value}</Typography>
            </Stack>
          ))}
        </Stack>
        <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Catat Servis Baru" />
          <Tab label={`Riwayat Pengerjaan (${history.data?.rows.length || 0})`} />
        </Tabs>
        {tab === 0 ? (
          <Stack component="form" onSubmit={submit} gap={2}>
            <TextField
              type="date"
              size="small"
              required
              label="Tanggal Pengerjaan"
              value={form.maintenance_date}
              onChange={(e) =>
                setForm({
                  ...form,
                  maintenance_date: e.target.value,
                  next_maintenance_date: addMonths(e.target.value, interval)
                })
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TechnicianField
              value={form.technician_name}
              onChange={(technician_name) => setForm((p) => ({ ...p, technician_name }))}
            />
            <TextField
              type="number"
              size="small"
              label="Biaya Servis (Rp)"
              value={form.cost}
              onChange={set('cost')}
              helperText={form.cost ? `Rp ${angka(form.cost)}` : 'Biaya untuk servis ini'}
            />
            <TextField
              size="small"
              required
              label="Tindakan / Pekerjaan Dilakukan"
              value={form.action_taken}
              onChange={set('action_taken')}
            />
            <TextField
              size="small"
              multiline
              rows={2}
              label="Catatan Tambahan"
              value={form.notes}
              onChange={set('notes')}
            />
            <TextField
              type="date"
              size="small"
              label="Jadwal Servis Berikutnya"
              value={form.next_maintenance_date}
              onChange={set('next_maintenance_date')}
              slotProps={{ inputLabel: { shrink: true } }}
              helperText={interval ? `Otomatis +${interval} bulan, dapat disesuaikan` : ''}
            />
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Catatan Servis'}
            </Button>
          </Stack>
        ) : (
          <DataTable
            loading={history.loading}
            rows={history.data?.rows || []}
            empty="Belum ada riwayat servis untuk aset ini."
            columns={[
              { label: 'Tanggal', render: (r) => tanggal(r.maintenance_date) },
              { label: 'Teknisi / Vendor', key: 'technician_name' },
              { label: 'Tindakan', key: 'action_taken' },
              { label: 'Catatan', key: 'notes' },
              { label: 'Biaya', align: 'right', render: (r) => rupiah(r.cost) },
              { label: 'Berikutnya', render: (r) => tanggal(r.next_maintenance_date) }
            ]}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tutup</Button>
      </DialogActions>
    </Dialog>
  )
}
