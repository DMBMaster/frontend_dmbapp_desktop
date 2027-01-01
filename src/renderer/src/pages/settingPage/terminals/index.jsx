/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from 'react'
import dayjs from 'dayjs'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconDeviceDesktop, IconEdit, IconPlus, IconServer, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import OperationService from '@renderer/services/operationService'
import { outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const GUIDE = [
  [
    'Langkah 1: Menyiapkan PC 1 (Master Server)',
    [
      'Buka Command Prompt (cmd) di PC 1, ketik ipconfig untuk melihat IPv4 Address (contoh: 192.168.1.15).',
      'Daftarkan PC 1 dengan peran Master Hub dan isi IP tersebut di kolom IP Lokal.',
      'PC 1 menjadi pusat penyimpanan stok lokal toko saat internet mati.'
    ]
  ],
  [
    'Langkah 2: Menghubungkan PC 2 (Client Kasir)',
    [
      'Pastikan PC 2 terhubung ke WiFi router yang sama dengan PC 1.',
      'Daftarkan PC 2 dengan peran Client Terminal dan pilih PC 1 sebagai Master Hub.',
      'Saat offline, kasir di PC 2 mengirim pemotongan stok ke PC 1 lewat WiFi lokal.'
    ]
  ]
]

const TerminalDialog = ({ terminal, initial, masters, onClose, onSave }) => {
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)
  const field = (name, label, props) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={form[name]}
      onChange={(e) => setForm((p) => ({ ...p, [name]: e.target.value }))}
      {...props}
    />
  )
  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    await onSave({ ...form, local_port: parseInt(form.local_port) || 8080 })
    setSaving(false)
  }

  return (
    <Dialog open onClose={() => !saving && onClose()} maxWidth="sm" fullWidth>
      <form onSubmit={submit}>
        <DialogTitle>
          {terminal ? 'Edit Terminal Kasir' : 'Daftarkan Terminal Kasir Baru'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {field('terminal_code', 'Kode Terminal', { required: true })}
            {field('terminal_name', 'Nama Terminal', { required: true })}
            {field('role', 'Peran Terminal (Role)', {
              select: true,
              children: [
                <MenuItem key="master" value="master">
                  Master Hub (Server Lokal Toko)
                </MenuItem>,
                <MenuItem key="client" value="client">
                  Client Terminal (Kasir Tambahan)
                </MenuItem>
              ]
            })}
            {form.role === 'client' &&
              field('master_terminal_id', 'Hubungkan ke Master Hub', {
                select: true,
                children: [
                  <MenuItem key="" value="">
                    -- Pilih Master Hub --
                  </MenuItem>,
                  ...masters
                    .filter((m) => m.guid !== terminal?.guid)
                    .map((m) => (
                      <MenuItem key={m.guid} value={m.guid}>
                        {m.terminal_name} ({m.local_ip || 'IP belum diatur'}:{m.local_port || 8080})
                      </MenuItem>
                    ))
                ]
              })}
            {field('local_ip', 'IP Address Lokal (WiFi Toko)', {
              helperText: 'Lihat lewat cmd: ipconfig'
            })}
            {field('local_port', 'Port Lokal', { type: 'number', helperText: 'Default: 8080' })}
            {field('offline_sync_mode', 'Mode Sinkronisasi Saat Offline', {
              select: true,
              children: [
                <MenuItem key="lan" value="lan_master">
                  WiFi LAN Hub (Stok Real-time Antar PC)
                </MenuItem>,
                <MenuItem key="queue" value="independent_queue">
                  Antrean Mandiri (sync saat online)
                </MenuItem>
              ]
            })}
            {field('device_info', 'Model / Info Perangkat')}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button color="inherit" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            Simpan Terminal
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export const TerminalSettingPage = () => {
  const service = OperationService()
  const notify = useNotify()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setRows((await service.getTerminals()) || [])
    } catch (error) {
      notify.error(error, 'Gagal memuat terminal kasir')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const master = rows.find((t) => t.role === 'master')
  const masters = rows.filter((t) => t.role === 'master')

  const open = (terminal) =>
    setEditing({
      terminal,
      initial: terminal
        ? {
            terminal_code: terminal.terminal_code || '',
            terminal_name: terminal.terminal_name || '',
            role: terminal.role || 'client',
            local_ip: terminal.local_ip || '',
            local_port: terminal.local_port || 8080,
            master_terminal_id: terminal.master_terminal_id || '',
            device_info: terminal.device_info || '',
            offline_sync_mode: terminal.offline_sync_mode || 'lan_master'
          }
        : {
            terminal_code: `TRM-${String(rows.length + 1).padStart(2, '0')}`,
            terminal_name: `Kasir ${rows.length + 1}`,
            role: rows.length === 0 ? 'master' : 'client',
            local_ip: '192.168.1.',
            local_port: 8080,
            master_terminal_id: master?.guid || '',
            device_info: 'Windows PC / Kasir Utama',
            offline_sync_mode: 'lan_master'
          }
    })

  const save = async (form) => {
    try {
      await service.saveTerminal(
        {
          ...form,
          outlet_id: outletId(),
          merchant_id:
            localStorage.getItem('merchantGuid') || localStorage.getItem('merchant_guid') || ''
        },
        editing.terminal?.guid
      )
      notify.success('Terminal kasir disimpan')
      setEditing(null)
      load()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan data terminal kasir')
    }
  }

  const remove = async () => {
    try {
      await service.deleteTerminal(removing.guid)
      notify.success('Terminal dihapus')
      load()
    } catch (error) {
      notify.error(error, 'Gagal menghapus terminal')
    } finally {
      setRemoving(null)
    }
  }

  const columns = [
    {
      label: 'Kode & Nama Terminal',
      render: (t) => (
        <Stack direction="row" gap={1.5} alignItems="center">
          {t.role === 'master' ? <IconServer size={20} /> : <IconDeviceDesktop size={20} />}
          <Box>
            <b>{t.terminal_name}</b>
            <div>Kode: {t.terminal_code}</div>
          </Box>
        </Stack>
      )
    },
    {
      label: 'Peran',
      render: (t) =>
        t.role === 'master' ? (
          <Chip size="small" color="success" label="Master Hub (Server Toko)" />
        ) : (
          <Chip size="small" color="primary" variant="outlined" label="Client Terminal" />
        )
    },
    {
      label: 'IP Lokal & Port',
      render: (t) => (
        <>
          {t.local_ip || 'Belum diatur'}:{t.local_port || 8080}
          {t.role !== 'master' && t.master_terminal_name && (
            <div>Terhubung ke: {t.master_terminal_name}</div>
          )}
        </>
      )
    },
    {
      label: 'Mode Offline',
      render: (t) => (t.offline_sync_mode === 'lan_master' ? 'WiFi LAN Hub' : 'Antrean Mandiri')
    },
    { label: 'Perangkat', render: (t) => t.device_info || '-' },
    {
      label: 'Sinkronisasi Terakhir',
      render: (t) =>
        t.last_sync_at ? dayjs(t.last_sync_at).format('DD MMM YYYY HH:mm') : 'Belum pernah'
    },
    {
      label: 'Aksi',
      render: (t) => (
        <Box display="flex">
          <IconButton size="small" color="primary" onClick={() => open(t)}>
            <IconEdit size={18} />
          </IconButton>
          <IconButton size="small" color="error" onClick={() => setRemoving(t)}>
            <IconTrash size={18} />
          </IconButton>
        </Box>
      )
    }
  ]

  return (
    <PageShell
      title="Terminal Kasir & Offline Mode"
      toolbar={
        <Chip
          color={master ? 'primary' : 'warning'}
          label={
            master ? `Master Hub: ${master.local_ip || 'IP Terdaftar'}` : 'Belum Ada Master Hub'
          }
        />
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          disabled={loading}
          onClick={() => open(null)}
        >
          Tambah Terminal Kasir
        </Button>
      }
    >
      <Alert severity="info" sx={{ mb: 2 }}>
        Jika internet toko terputus, PC 1 (Master Hub) bertindak sebagai server lokal lewat WiFi
        toko. PC 2 (Client) mengirim transaksi ke PC 1 lewat jaringan LAN sehingga stok tetap
        tersinkron.
      </Alert>
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada terminal kasir yang didaftarkan"
      />
      <Grid container spacing={2} mt={2}>
        {GUIDE.map(([title, steps]) => (
          <Grid key={title} size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                  {title}
                </Typography>
                {steps.map((step, i) => (
                  <Typography key={step} variant="body2" color="text.secondary" mt={1}>
                    {i + 1}. {step}
                  </Typography>
                ))}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {editing && (
        <TerminalDialog
          {...editing}
          masters={masters}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Hapus Terminal Kasir?"
          text={`Yakin menghapus terminal ${removing.terminal_name}?`}
          color="error"
          confirmLabel="Ya, Hapus"
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}
