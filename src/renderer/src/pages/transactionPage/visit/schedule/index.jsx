/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import {
  Autocomplete,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField
} from '@mui/material'
import { IconPlus } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { errorMessage, outletId, tanggal } from '@renderer/utils/format'
import MapButton from '../MapButton'

const STATUS = { 1: ['On Going', 'warning'], 2: ['Selesai', 'success'], 3: ['Batal', 'error'] }

const Picker = ({ label, options, value, onChange, labelKey, idKey, ...props }) => (
  <Autocomplete
    options={options}
    value={options.find((o) => o[idKey] === value) || null}
    getOptionLabel={(o) => o[labelKey] || ''}
    isOptionEqualToValue={(a, b) => a[idKey] === b[idKey]}
    renderOption={(optionProps, o) => (
      <li {...optionProps} key={o[idKey]}>
        {o[labelKey]}
      </li>
    )}
    onChange={(_e, v) => onChange(v)}
    renderInput={(params) => <TextField {...params} label={label} />}
    {...props}
  />
)

const ScheduleDialog = ({ employees, customers, onSubmit, onClose }) => {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    date: '',
    employee_id: '',
    outlet_id: outletId(),
    status: 1,
    remarks: '',
    customer_id: '',
    customer_address: '',
    customer_name: '',
    lat: '',
    long: '',
    notes: ''
  })
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const field = (key) => ({ value: form[key], onChange: (e) => set({ [key]: e.target.value }) })

  const submit = async () => {
    if (!form.date || !form.employee_id || !form.lat || !form.long) {
      return setError('Karyawan, tanggal, latitude, dan longitude wajib diisi.')
    }
    setSaving(true)
    await onSubmit(form)
    setSaving(false)
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Buat Jadwal Baru</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Picker
            label="Karyawan *"
            options={employees}
            value={form.employee_id}
            labelKey="employee_name"
            idKey="guid"
            onChange={(v) => set({ employee_id: v?.guid || '' })}
          />
          <TextField
            type="date"
            label="Tanggal *"
            InputLabelProps={{ shrink: true }}
            {...field('date')}
          />
          <Picker
            label="Pelanggan"
            options={customers}
            value={form.customer_id}
            labelKey="full_name"
            idKey="id"
            onChange={(v) =>
              set({
                customer_id: v?.id || '',
                lat: v?.lat || '',
                long: v?.long || '',
                customer_address: v?.address || ''
              })
            }
          />
          <TextField label="Nama Pelanggan" {...field('customer_name')} />
          <Stack direction="row" spacing={2}>
            <TextField fullWidth label="Latitude *" {...field('lat')} />
            <TextField fullWidth label="Longitude *" {...field('long')} />
          </Stack>
          <TextField label="Catatan" multiline rows={2} {...field('notes')} />
          {error && <Chip color="error" variant="outlined" label={error} />}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const VisitSchedulePage = () => {
  const service = TradeService()
  const notifier = useNotifier()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [employees, setEmployees] = useState([])
  const [customers, setCustomers] = useState([])
  const [filter, setFilter] = useState({ customer_id: '', employee_id: '', start: '', end: '' })
  const [open, setOpen] = useState(false)

  const setF = (patch) => {
    setFilter((prev) => ({ ...prev, ...patch }))
    setPage(1)
  }

  const load = async () => {
    setLoading(true)
    try {
      const res = await service.getVisitSchedules({
        p: page,
        ps: pageSize,
        outlet_id: outletId(),
        od: 'created_at',
        d: 'DESC',
        ...(filter.customer_id && { customer_id: filter.customer_id }),
        ...(filter.employee_id && { employee_id: filter.employee_id }),
        ...(filter.start && filter.end && { start_date: filter.start, end_date: filter.end })
      })
      setRows(res.data || [])
      setTotal(res.meta?.totalCount || res.data?.length || 0)
    } catch (error) {
      console.error('Gagal memuat jadwal:', error)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    service.getEmployees().then(setEmployees).catch(console.warn)
    service.getCustomers().then(setCustomers).catch(console.warn)
  }, [])

  useEffect(() => {
    load()
  }, [page, pageSize, filter])

  const create = async (payload) => {
    try {
      await service.createVisitSchedule(payload)
      notifier.show({
        message: 'Sukses',
        description: 'Jadwal berhasil ditambahkan',
        severity: 'success'
      })
      setOpen(false)
      await load()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal menambah jadwal'),
        severity: 'error'
      })
    }
  }

  const columns = [
    { label: 'Tanggal', render: (r) => tanggal(r.date) },
    { label: 'Nama Salesman', render: (r) => r.employee?.employee_name || '-' },
    {
      label: 'Status',
      render: (r) => {
        const [label, color] = STATUS[r.status] || []
        return label ? <Chip size="small" label={label} color={color} /> : '-'
      }
    },
    { label: 'Remarks', key: 'remarks' },
    { label: 'Pelanggan', render: (r) => r.customer_name || r.customer?.full_name || '-' },
    { label: 'Alamat Pelanggan', key: 'customer_address' },
    { label: 'Lokasi', align: 'center', render: (r) => <MapButton lat={r.lat} long={r.long} /> }
  ]

  return (
    <PageShell
      title="Jadwal Kunjungan"
      toolbar={
        <>
          <Picker
            size="small"
            sx={{ minWidth: 220 }}
            label="Pelanggan"
            options={customers}
            value={filter.customer_id}
            labelKey="full_name"
            idKey="id"
            onChange={(v) => setF({ customer_id: v?.id || '' })}
          />
          <TextField
            size="small"
            type="date"
            label="Dari"
            value={filter.start}
            onChange={(e) => setF({ start: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            size="small"
            type="date"
            label="Sampai"
            value={filter.end}
            onChange={(e) => setF({ end: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />
          <Picker
            size="small"
            sx={{ minWidth: 220 }}
            label="Karyawan"
            options={employees}
            value={filter.employee_id}
            labelKey="employee_name"
            idKey="guid"
            onChange={(v) => setF({ employee_id: v?.guid || '' })}
          />
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={16} />}
          onClick={() => setOpen(true)}
        >
          Buat Jadwal Baru
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada jadwal kunjungan"
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
      {open && (
        <ScheduleDialog
          employees={employees}
          customers={customers}
          onSubmit={create}
          onClose={() => setOpen(false)}
        />
      )}
    </PageShell>
  )
}
