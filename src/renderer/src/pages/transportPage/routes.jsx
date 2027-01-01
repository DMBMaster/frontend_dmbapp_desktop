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
  IconButton,
  Stack,
  TextField
} from '@mui/material'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import TransportService from '@renderer/services/transportService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'

const EMPTY = {
  origin_city: '',
  destination_city: '',
  departure_station: '',
  arrival_station: '',
  estimated_duration: ''
}

const RouteDialog = ({ onClose, onSaved }) => {
  const service = TransportService()
  const notify = useNotify()
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const cities = useReport(() => service.getCities(), [], {
    initial: [],
    errorText: 'Gagal memuat daftar kota'
  })
  const names = [...new Set((cities.data || []).map((c) => c.name))]
  const patch = (changes) => setForm((prev) => ({ ...prev, ...changes }))

  const city = (key, label) => (
    <Autocomplete
      freeSolo
      size="small"
      options={names}
      loading={cities.loading}
      inputValue={form[key]}
      onInputChange={(_e, value) => patch({ [key]: value })}
      renderInput={(params) => <TextField {...params} label={label} />}
    />
  )
  const text = (key, label) => (
    <TextField
      size="small"
      label={label}
      value={form[key]}
      onChange={(e) => patch({ [key]: e.target.value })}
    />
  )

  const submit = async () => {
    if (!form.origin_city.trim() || !form.destination_city.trim()) {
      return notify.warning('Kota asal dan tujuan wajib diisi')
    }
    setSaving(true)
    try {
      await service.createRoute(form)
      notify.success('Rute ditambahkan')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal menambahkan rute')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Tambah Rute</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          {city('origin_city', 'Kota Asal')}
          {city('destination_city', 'Kota Tujuan')}
          {text('departure_station', 'Stasiun / Terminal Berangkat')}
          {text('arrival_station', 'Stasiun / Terminal Tiba')}
          {text('estimated_duration', 'Estimasi Durasi Perjalanan')}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const TransportRoutesPage = () => {
  const service = TransportService()
  const notify = useNotify()
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState(null)
  const { data, loading, reload } = useReport(() => service.getRoutes(), [], {
    initial: [],
    errorText: 'Gagal memuat rute'
  })

  const remove = async () => {
    const route = removing
    setRemoving(null)
    try {
      await service.removeRoute(route.id)
      notify.success('Rute dihapus')
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus rute')
    }
  }

  return (
    <PageShell
      title="Rute Perjalanan"
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setAdding(true)}
        >
          Tambah Rute
        </Button>
      }
    >
      <DataTable
        loading={loading}
        rows={data || []}
        empty="Belum ada rute"
        columns={[
          { label: 'Kota Asal', key: 'origin_city' },
          { label: 'Kota Tujuan', key: 'destination_city' },
          { label: 'Berangkat', render: (r) => r.departure_station || '-' },
          { label: 'Tiba', render: (r) => r.arrival_station || '-' },
          { label: 'Durasi', render: (r) => r.estimated_duration || '-' },
          {
            label: 'Status',
            render: (r) => (r.status ? <Chip size="small" label={r.status} /> : '-')
          },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <IconButton size="small" color="error" onClick={() => setRemoving(r)}>
                <IconTrash size={18} />
              </IconButton>
            )
          }
        ]}
      />
      {adding && <RouteDialog onClose={() => setAdding(false)} onSaved={reload} />}
      {removing && (
        <ConfirmDialog
          title="Hapus Rute"
          text={`Hapus rute ${removing.origin_city} → ${removing.destination_city}?`}
          confirmLabel="Hapus"
          color="error"
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}

export default TransportRoutesPage
