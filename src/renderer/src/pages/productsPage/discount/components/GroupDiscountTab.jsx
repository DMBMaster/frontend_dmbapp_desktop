/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField
} from '@mui/material'
import { IconPencil, IconPlus, IconTrash } from '@tabler/icons-react'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import {
  DEFAULT_GROUP_DISCOUNTS,
  formatIDR,
  groupDiscountKey
} from '@renderer/pages/transactionPage/create/utils/posLogic'

const EMPTY = {
  group_name: '',
  discount_type: 'percentage',
  discount_value: '',
  min_quantity: 1,
  note: '',
  is_active: true
}

const GroupForm = ({ row, onClose, onSave }) => {
  const notifier = useNotifier()
  const [form, setForm] = useState({ ...EMPTY, ...row })
  const field = (key, label, props = {}) => (
    <TextField
      size="small"
      label={label}
      value={form[key]}
      onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
      {...props}
    />
  )

  const save = () => {
    const value = Number(form.discount_value)
    if (
      !form.group_name.trim() ||
      value <= 0 ||
      (form.discount_type === 'percentage' && value > 100)
    ) {
      return notifier.show({
        message: 'Perhatian',
        description: 'Isi nama grup dan nilai diskon yang valid (persen maksimal 100).',
        severity: 'warning'
      })
    }
    onSave({
      ...form,
      id: row?.id || Date.now().toString(),
      discount_value: value,
      min_quantity: Number(form.min_quantity) || 1
    })
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{row ? 'Ubah Diskon Grup' : 'Tambah Diskon Grup'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {field('group_name', 'Nama Grup *', { autoFocus: true })}
          {field('discount_type', 'Tipe Potongan', {
            select: true,
            children: [
              <MenuItem key="percentage" value="percentage">
                Persentase (%)
              </MenuItem>,
              <MenuItem key="nominal" value="nominal">
                Nominal (Rp)
              </MenuItem>
            ]
          })}
          {field('discount_value', 'Besar Potongan *', { type: 'number' })}
          {field('min_quantity', 'Min. Qty', { type: 'number' })}
          {field('note', 'Catatan', { multiline: true, minRows: 2 })}
          <FormControlLabel
            control={
              <Switch
                checked={form.is_active !== false}
                onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
              />
            }
            label="Aktif"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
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

const GroupDiscountTab = () => {
  const storageKey = groupDiscountKey(localStorage.getItem('outletGuid'))
  const [rows, setRows] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
      return saved.length > 0 ? saved : DEFAULT_GROUP_DISCOUNTS
    } catch {
      return DEFAULT_GROUP_DISCOUNTS
    }
  })
  const [editing, setEditing] = useState(undefined)
  const [deleting, setDeleting] = useState(null)

  const persist = (next) => {
    setRows(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  const save = (record) => {
    persist(
      rows.some((r) => r.id === record.id)
        ? rows.map((r) => (r.id === record.id ? record : r))
        : [record, ...rows]
    )
    setEditing(undefined)
  }

  return (
    <Box>
      <Stack direction="row" spacing={2} mb={2} alignItems="center">
        <Alert severity="info" sx={{ flex: 1, py: 0 }}>
          Diskon grup disimpan di komputer ini saja, tidak ikut tersinkron ke web atau komputer
          lain.
        </Alert>
        <Button
          variant="contained"
          startIcon={<IconPlus size={16} />}
          onClick={() => setEditing(null)}
        >
          Tambah Grup
        </Button>
      </Stack>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nama Grup</TableCell>
              <TableCell align="right">Potongan</TableCell>
              <TableCell align="right">Min. Qty</TableCell>
              <TableCell>Catatan</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="center">Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{row.group_name}</TableCell>
                <TableCell align="right">
                  {row.discount_type === 'percentage'
                    ? `${row.discount_value}%`
                    : formatIDR(row.discount_value)}
                </TableCell>
                <TableCell align="right">{row.min_quantity}</TableCell>
                <TableCell>{row.note || '-'}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    color={row.is_active !== false ? 'success' : 'default'}
                    label={row.is_active !== false ? 'Aktif' : 'Nonaktif'}
                  />
                </TableCell>
                <TableCell align="center">
                  <IconButton size="small" onClick={() => setEditing(row)}>
                    <IconPencil size={16} />
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => setDeleting(row)}>
                    <IconTrash size={16} />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {editing !== undefined && (
        <GroupForm row={editing} onClose={() => setEditing(undefined)} onSave={save} />
      )}
      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        <DialogTitle>Hapus Diskon Grup?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Aturan &quot;{deleting?.group_name}&quot; akan dihapus.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)}>Batal</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              persist(rows.filter((r) => r.id !== deleting.id))
              setDeleting(null)
            }}
          >
            Hapus
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default GroupDiscountTab
