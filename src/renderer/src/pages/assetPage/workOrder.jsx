/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Autocomplete,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { IconCheck, IconEdit, IconPlus, IconRotate, IconTrash } from '@tabler/icons-react'
import AssetService from '@renderer/services/assetService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { Stats } from '@renderer/pages/reportPage/shared/components'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { rupiah, outletId, today } from '@renderer/utils/format'
import { OutletSelect } from './shared'

const PRIORITY = {
  LOW: ['default', 'Rendah'],
  NORMAL: ['default', 'Normal'],
  HIGH: ['warning', 'Tinggi'],
  URGENT: ['error', 'Darurat']
}

const storageKey = (outlet) => `dmb_work_orders_${outlet}`
const readLocal = (outlet) => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(outlet))) || []
  } catch {
    return []
  }
}

const OrderDialog = ({ order, type, outlet, outlets, onClose, onSave }) => {
  const service = AssetService()
  const notify = useNotify()
  const [external, setExternal] = useState(Boolean(order && !order.employee_id))
  const [form, setForm] = useState(
    () =>
      order || {
        order_type: type,
        item_name: '',
        description: '',
        employee_id: '',
        pic_name: '',
        pic_outlet: '',
        pic_phone: '',
        due_date: today(3),
        priority: 'NORMAL',
        estimated_cost: '',
        status: 'on_progress'
      }
  )
  const isAsset = form.order_type === 'ASSET'
  const items = useReport(
    async () =>
      isAsset
        ? (await service.getAssets({ outlet_id: outlet, ps: 200 })).rows.map(
            (a) => `${a.name_product} (${a.code_product || 'Aset'})`
          )
        : (await service.getRooms(outlet)).map(
            (r) => `Kamar ${r.room_no || r.room_number} (${r.type || 'Room'})`
          ),
    [outlet, form.order_type],
    { initial: [], errorText: 'Gagal memuat daftar item' }
  )
  const employees = useReport(() => service.getEmployees(outlets), [outlets.map((o) => o.id)], {
    enabled: !external && outlets.length > 0,
    initial: [],
    errorText: 'Gagal memuat karyawan'
  })
  const patch = (changes) => setForm((prev) => ({ ...prev, ...changes }))
  const field = (key, label, props = {}) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={form[key] ?? ''}
      onChange={(e) => patch({ [key]: e.target.value })}
      {...props}
    />
  )

  const save = () => {
    if (!form.item_name || !form.description || !form.pic_name) {
      return notify.warning('Isi item yang diperbaiki, deskripsi, dan PIC/teknisi')
    }
    onSave({ ...form, estimated_cost: Number(form.estimated_cost) || 0 })
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{order ? 'Edit Work Order' : 'Buat Work Order'}</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          {field('order_type', 'Tipe', {
            select: true,
            onChange: (e) => patch({ order_type: e.target.value, item_name: '' }),
            children: [
              <MenuItem key="ASSET" value="ASSET">
                Aset / Mesin
              </MenuItem>,
              <MenuItem key="ROOM" value="ROOM">
                Kamar
              </MenuItem>
            ]
          })}
          <Autocomplete
            freeSolo
            size="small"
            loading={items.loading}
            options={items.data || []}
            inputValue={form.item_name}
            onInputChange={(_e, item_name) => patch({ item_name })}
            renderInput={(params) => (
              <TextField {...params} label={isAsset ? 'Aset yang Diperbaiki' : 'Kamar'} />
            )}
          />
          {field('description', 'Deskripsi Pekerjaan', { multiline: true, rows: 3 })}
          {external ? (
            <>
              {field('pic_name', 'Nama Teknisi / Vendor')}
              {field('pic_phone', 'No. HP')}
            </>
          ) : (
            <Autocomplete
              size="small"
              loading={employees.loading}
              options={employees.data || []}
              getOptionLabel={(o) => `${o.employee_name} (${o.outlet_name})`}
              getOptionKey={(o) => `${o.guid || o.id}-${o.outlet_guid}`}
              onChange={(_e, v) =>
                patch({
                  employee_id: v?.guid || v?.id || '',
                  pic_name: v?.employee_name || '',
                  pic_outlet: v?.outlet_name || '',
                  pic_phone: v?.phone || ''
                })
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Ditugaskan Ke (Karyawan Group)"
                  helperText={form.pic_name && `Ditugaskan ke: ${form.pic_name}`}
                />
              )}
            />
          )}
          <Button
            size="small"
            sx={{ alignSelf: 'flex-start' }}
            onClick={() => {
              setExternal(!external)
              patch({ employee_id: '', pic_name: '', pic_outlet: '', pic_phone: '' })
            }}
          >
            {external ? 'Pilih dari Karyawan Group' : '+ Vendor Eksternal'}
          </Button>
          <Grid container spacing={2}>
            <Grid size={6}>
              {field('due_date', 'Target Selesai', {
                type: 'date',
                slotProps: { inputLabel: { shrink: true } }
              })}
            </Grid>
            <Grid size={6}>
              {field('priority', 'Prioritas', {
                select: true,
                children: Object.entries(PRIORITY).map(([value, [, label]]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))
              })}
            </Grid>
            <Grid size={12}>{field('estimated_cost', 'Estimasi Biaya', { type: 'number' })}</Grid>
          </Grid>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" onClick={save}>
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const AssetWorkOrderPage = () => {
  const service = AssetService()
  const notify = useNotify()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(outletId() || '')
  const [tab, setTab] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [, setRevision] = useState(0)

  const server = useReport(() => service.getRoomWorkOrders(), [], {
    initial: [],
    errorText: 'Gagal memuat work order kamar'
  })
  const local = outlet ? readLocal(outlet) : []
  const roomOrders = (server.data || []).map((wo) => ({
    id: wo.guid || wo.id,
    order_no: `WO-ROOM-${wo.id}`,
    order_type: 'ROOM',
    item_name: `Kamar (OOO #${wo.out_of_order_id})`,
    description: wo.description || 'Perbaikan kamar out of order',
    pic_name: wo.pic || '-',
    pic_outlet: 'Internal',
    due_date: String(wo.due_date || '').slice(0, 10),
    priority: 'HIGH',
    status: wo.status || 'on_progress',
    created_at: wo.created_at,
    fromServer: true
  }))
  const orders = [...local, ...roomOrders]
  const keyword = search.toLowerCase()
  const rows = orders.filter(
    (o) =>
      (tab === 'ALL' || o.order_type === tab) &&
      (status === 'ALL' || o.status === status) &&
      `${o.order_no} ${o.item_name} ${o.description} ${o.pic_name}`.toLowerCase().includes(keyword)
  )

  const persist = (list) => {
    localStorage.setItem(storageKey(outlet), JSON.stringify(list))
    setRevision((n) => n + 1)
  }

  const save = (form) => {
    const list = readLocal(outlet)
    if (form.id) {
      persist(list.map((o) => (o.id === form.id ? form : o)))
    } else {
      persist([
        {
          ...form,
          id: `wo-${Date.now()}`,
          order_no: `WO-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
          created_at: new Date().toISOString()
        },
        ...list
      ])
    }
    setEditing(null)
    notify.success('Work order disimpan')
  }

  const toggle = (order) =>
    persist(
      readLocal(outlet).map((o) =>
        o.id === order.id ? { ...o, status: o.status === 'done' ? 'on_progress' : 'done' } : o
      )
    )

  return (
    <PageShell
      title="Work Order & Jadwal Servis"
      toolbar={
        <>
          <OutletSelect all={false} value={outlet} outlets={outlets} onChange={setOutlet} />
          <TextField
            select
            size="small"
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="ALL">Semua Status</MenuItem>
            <MenuItem value="on_progress">On Progress</MenuItem>
            <MenuItem value="done">Selesai</MenuItem>
          </TextField>
          <TextField
            size="small"
            placeholder="Cari SPK / teknisi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          disabled={!outlet}
          onClick={() => setEditing({})}
        >
          Buat Work Order
        </Button>
      }
    >
      <Alert severity="info" sx={{ mb: 2 }}>
        Work order yang dibuat di sini tersimpan di komputer ini saja (sama seperti web yang
        menyimpannya di browser). Work order kamar dari Out of Order berasal dari server.
      </Alert>
      <Stats
        items={[
          ['Total Work Order', `${orders.length} SPK`],
          ['Dalam Pengerjaan', orders.filter((o) => o.status === 'on_progress').length],
          ['Selesai', orders.filter((o) => o.status === 'done').length],
          [
            'Prioritas Darurat',
            orders.filter((o) => o.priority === 'URGENT' && o.status === 'on_progress').length
          ]
        ]}
      />
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 1 }}>
        <Tab value="ALL" label={`Semua (${orders.length})`} />
        <Tab value="ASSET" label="Aset / Mesin" />
        <Tab value="ROOM" label="Kamar (OOO)" />
      </Tabs>
      <DataTable
        loading={server.loading}
        rows={rows}
        empty="Tidak ada work order."
        columns={[
          {
            label: 'No. SPK',
            render: (r) => (
              <>
                <Typography variant="body2" fontWeight={700}>
                  {r.order_no}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {String(r.created_at || '').slice(0, 10)}
                </Typography>
              </>
            )
          },
          {
            label: 'Tipe & Item',
            render: (r) => `${r.item_name} (${r.order_type === 'ASSET' ? 'Aset' : 'Kamar'})`
          },
          {
            label: 'Deskripsi',
            render: (r) =>
              r.estimated_cost > 0
                ? `${r.description} · Est. ${rupiah(r.estimated_cost)}`
                : r.description
          },
          {
            label: 'PIC / Teknisi',
            render: (r) => [r.pic_name, r.pic_outlet, r.pic_phone].filter(Boolean).join(' · ')
          },
          { label: 'Target', key: 'due_date' },
          {
            label: 'Prioritas',
            render: (r) => {
              const [color, label] = PRIORITY[r.priority] || PRIORITY.NORMAL
              return <Chip size="small" color={color} label={label} />
            }
          },
          {
            label: 'Status',
            render: (r) => (
              <Chip
                size="small"
                color={r.status === 'done' ? 'success' : 'warning'}
                label={r.status === 'done' ? 'Selesai' : 'On Progress'}
              />
            )
          },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) =>
              r.fromServer ? (
                <Typography variant="caption" color="text.secondary">
                  Lihat di Housekeeping
                </Typography>
              ) : (
                <Stack direction="row" justifyContent="center">
                  <Tooltip title={r.status === 'done' ? 'Buka kembali' : 'Tandai selesai'}>
                    <IconButton size="small" color="success" onClick={() => toggle(r)}>
                      {r.status === 'done' ? <IconRotate size={18} /> : <IconCheck size={18} />}
                    </IconButton>
                  </Tooltip>
                  <IconButton size="small" onClick={() => setEditing(r)}>
                    <IconEdit size={18} />
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => setRemoving(r)}>
                    <IconTrash size={18} />
                  </IconButton>
                </Stack>
              )
          }
        ]}
      />
      {editing && (
        <OrderDialog
          order={editing.id ? editing : null}
          type={tab === 'ROOM' ? 'ROOM' : 'ASSET'}
          outlet={outlet}
          outlets={outlets}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Hapus Work Order"
          text={`Work order ${removing.order_no} akan dihapus.`}
          confirmLabel="Hapus"
          color="error"
          onConfirm={() => {
            persist(readLocal(outlet).filter((o) => o.id !== removing.id))
            setRemoving(null)
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}

export default AssetWorkOrderPage
