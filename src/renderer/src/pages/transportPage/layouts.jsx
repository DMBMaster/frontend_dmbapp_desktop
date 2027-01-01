/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconMinus, IconPlus, IconTrash } from '@tabler/icons-react'
import TransportService from '@renderer/services/transportService'
import PageShell from '@renderer/components/shared/PageShell'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import SeatMap from './SeatMap'
import {
  CELL_TYPES,
  SEAT_CLASSES,
  TRANSPORT_TYPES,
  defaultGrid,
  isSeat,
  seatNumber
} from './constants'

const TOOLS = { MOVE: 'Geser / Tukar', RENAME: 'Ganti No Kursi' }

const Editor = ({ layout, onClose, onSaved }) => {
  const service = TransportService()
  const notify = useNotify()
  const type = layout.transport_type
  const [rows, setRows] = useState(layout.total_rows || 8)
  const [cols, setCols] = useState(layout.total_cols || 5)
  const [grid, setGrid] = useState(() =>
    layout.layout_config?.length
      ? layout.layout_config
      : defaultGrid(layout.total_rows || 8, layout.total_cols || 5, type || 'BUS')
  )
  const [tool, setTool] = useState('MOVE')
  const [picked, setPicked] = useState(null)
  const [renaming, setRenaming] = useState(null)
  const [saving, setSaving] = useState(false)

  const at = (row, col) =>
    grid.find((c) => c.row === row && c.col === col) || { row, col, type: 'AISLE', seat_no: null }
  const put = (...cells) =>
    setGrid((prev) => [
      ...prev.filter((p) => !cells.some((c) => c.row === p.row && c.col === p.col)),
      ...cells
    ])
  const swap = (a, b) => {
    if (a.row === b.row && a.col === b.col) return
    put({ ...a, row: b.row, col: b.col }, { ...b, row: a.row, col: a.col })
  }

  const click = (cell) => {
    if (tool === 'MOVE') {
      if (!picked) return setPicked(cell)
      swap(picked, cell)
      return setPicked(null)
    }
    if (tool === 'RENAME' || (tool === 'SEAT' && cell.type === 'SEAT')) {
      if (!isSeat(cell)) return notify.warning('Hanya kursi yang dapat diganti nomornya')
      return setRenaming({ ...cell, seat_no: cell.seat_no || '' })
    }
    const seatNo =
      tool === 'SEAT'
        ? seatNumber(type, cell.row, cell.col - 1)
        : tool === 'PRIORITY'
          ? `${cell.row}P`
          : null
    put({ row: cell.row, col: cell.col, type: tool, seat_no: seatNo })
  }

  const renumber = () => {
    const next = []
    for (let row = 1; row <= rows; row++) {
      let index = 0
      for (let col = 1; col <= cols; col++) {
        const cell = at(row, col)
        next.push(
          cell.type === 'SEAT' ? { ...cell, seat_no: seatNumber(type, row, index++) } : cell
        )
      }
    }
    setGrid(next)
  }

  const resize = (newRows, newCols) => {
    if (newRows < 1 || newCols < 2) return
    setRows(newRows)
    setCols(newCols)
    setGrid((prev) => prev.filter((c) => c.row <= newRows && c.col <= newCols))
  }

  const save = async () => {
    const numbers = grid.filter(isSeat).map((c) => c.seat_no)
    if (new Set(numbers).size !== numbers.length) {
      return notify.warning('Ada nomor kursi yang ganda')
    }
    setSaving(true)
    try {
      const full = []
      for (let row = 1; row <= rows; row++) {
        for (let col = 1; col <= cols; col++) full.push(at(row, col))
      }
      await service.updateLayout(layout.id, {
        total_rows: rows,
        total_cols: cols,
        layout_config: full
      })
      notify.success('Desain denah disimpan')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan denah')
      setSaving(false)
    }
  }

  const stepper = (label, value, change) => (
    <Stack direction="row" alignItems="center">
      <Typography variant="body2">
        {label} ({value})
      </Typography>
      <IconButton size="small" onClick={() => change(value - 1)}>
        <IconMinus size={16} />
      </IconButton>
      <IconButton size="small" onClick={() => change(value + 1)}>
        <IconPlus size={16} />
      </IconButton>
    </Stack>
  )

  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        Desain Denah: {layout.name}
        <Typography variant="body2" color="text.secondary">
          {type} · {grid.filter(isSeat).length} kursi · {rows} baris × {cols} kolom
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Stack direction="row" gap={1} flexWrap="wrap" mb={1}>
          {[...Object.entries(TOOLS), ...Object.entries(CELL_TYPES).map(([k, v]) => [k, v[0]])].map(
            ([value, label]) => (
              <Chip
                key={value}
                label={label}
                color={tool === value ? 'primary' : 'default'}
                onClick={() => {
                  setTool(value)
                  setPicked(null)
                }}
              />
            )
          )}
        </Stack>
        <Typography variant="caption" color="text.secondary" display="block" mb={1}>
          Mode Geser: tarik kursi ke kotak lain, atau klik dua kotak untuk menukar. Alat lain: klik
          kotak untuk mengubah jenisnya.
        </Typography>
        <Stack direction="row" gap={3} mb={2} flexWrap="wrap">
          {stepper('Baris', rows, (v) => resize(v, cols))}
          {stepper('Kolom', cols, (v) => resize(rows, v))}
          <Button onClick={renumber}>Nomori Ulang Otomatis</Button>
        </Stack>
        <SeatMap
          grid={grid}
          rows={rows}
          cols={cols}
          type={type}
          cellProps={(cell) => ({
            draggable: true,
            onClick: () => click(cell),
            onDragStart: (e) => e.dataTransfer.setData('text/plain', `${cell.row},${cell.col}`),
            onDragOver: (e) => e.preventDefault(),
            onDrop: (e) => {
              e.preventDefault()
              const [row, col] = e.dataTransfer.getData('text/plain').split(',').map(Number)
              if (row && col) swap(at(row, col), cell)
              setPicked(null)
            },
            sx:
              picked?.row === cell.row && picked?.col === cell.col
                ? { boxShadow: '0 0 0 3px', bgcolor: 'action.selected' }
                : undefined
          })}
        />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={save}>
          {saving ? 'Menyimpan...' : 'Simpan Desain Denah'}
        </Button>
      </DialogActions>
      {renaming && (
        <Dialog open onClose={() => setRenaming(null)} maxWidth="xs" fullWidth>
          <DialogTitle>Nomor Kursi</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              value={renaming.seat_no}
              onChange={(e) => setRenaming({ ...renaming, seat_no: e.target.value })}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRenaming(null)}>Batal</Button>
            <Button
              variant="contained"
              disabled={!renaming.seat_no.trim()}
              onClick={() => {
                put({ ...renaming, seat_no: renaming.seat_no.trim() })
                setRenaming(null)
              }}
            >
              Simpan
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Dialog>
  )
}

const CreateDialog = ({ onClose, onSaved }) => {
  const service = TransportService()
  const notify = useNotify()
  const [form, setForm] = useState({
    name: '',
    transport_type: 'BUS',
    seat_class: 'EXECUTIVE',
    total_rows: 8,
    total_cols: 5
  })
  const [saving, setSaving] = useState(false)
  const field = (key, label, props = {}) => (
    <TextField
      size="small"
      label={label}
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      {...props}
    />
  )
  const options = (map) =>
    Object.entries(map).map(([value, label]) => (
      <MenuItem key={value} value={value}>
        {label}
      </MenuItem>
    ))

  const submit = async () => {
    if (!form.name.trim()) return notify.warning('Nama template wajib diisi')
    setSaving(true)
    try {
      await service.createLayout({
        ...form,
        total_rows: Number(form.total_rows),
        total_cols: Number(form.total_cols)
      })
      notify.success('Template denah dibuat')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal membuat denah')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Template Denah Baru</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          {field('name', 'Nama Template Denah')}
          {field('transport_type', 'Kategori', {
            select: true,
            children: options(TRANSPORT_TYPES)
          })}
          {field('seat_class', 'Kelas Kursi', { select: true, children: options(SEAT_CLASSES) })}
          {field('total_rows', 'Jumlah Baris', { type: 'number' })}
          {field('total_cols', 'Jumlah Kolom', { type: 'number' })}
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

const TransportLayoutsPage = () => {
  const service = TransportService()
  const notify = useNotify()
  const [dialog, setDialog] = useState(null)
  const { data, loading, reload } = useReport(() => service.getLayouts(), [], {
    initial: [],
    errorText: 'Gagal memuat denah'
  })
  const layouts = data || []

  const open = async (kind, layout) => {
    try {
      const detail = await service.getLayout(layout.id)
      setDialog({ kind, layout: { ...layout, ...detail } })
    } catch (error) {
      notify.error(error, 'Gagal memuat detail denah')
    }
  }

  const remove = async () => {
    const { layout } = dialog
    setDialog(null)
    try {
      await service.removeLayout(layout.id)
      notify.success('Denah dihapus')
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus denah')
    }
  }

  return (
    <PageShell
      title="Denah Kursi"
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setDialog({ kind: 'create' })}
        >
          Buat Denah
        </Button>
      }
    >
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !layouts.length ? (
        <Typography color="text.secondary" textAlign="center" py={6}>
          Belum ada template denah.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {layouts.map((layout) => (
            <Grid key={layout.id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" gap={1}>
                  <Typography fontWeight={700}>{layout.name}</Typography>
                  <Chip size="small" label={layout.transport_type} />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Kelas {layout.seat_class} · {layout.total_rows} baris × {layout.total_cols} kolom
                </Typography>
                <Typography variant="h5" my={1}>
                  {layout.total_seats} kursi
                </Typography>
                <Stack direction="row" gap={1}>
                  <Button size="small" variant="outlined" onClick={() => open('preview', layout)}>
                    Lihat
                  </Button>
                  <Button size="small" variant="contained" onClick={() => open('edit', layout)}>
                    Desain Denah
                  </Button>
                  <IconButton
                    size="small"
                    color="error"
                    sx={{ ml: 'auto' }}
                    onClick={() => setDialog({ kind: 'delete', layout })}
                  >
                    <IconTrash size={18} />
                  </IconButton>
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
      {dialog?.kind === 'create' && (
        <CreateDialog onClose={() => setDialog(null)} onSaved={reload} />
      )}
      {dialog?.kind === 'edit' && (
        <Editor layout={dialog.layout} onClose={() => setDialog(null)} onSaved={reload} />
      )}
      {dialog?.kind === 'preview' && (
        <Dialog open onClose={() => setDialog(null)} maxWidth="md" fullWidth>
          <DialogTitle>{dialog.layout.name}</DialogTitle>
          <DialogContent dividers>
            <SeatMap
              grid={dialog.layout.layout_config || []}
              rows={dialog.layout.total_rows}
              cols={dialog.layout.total_cols}
              type={dialog.layout.transport_type}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialog(null)}>Tutup</Button>
          </DialogActions>
        </Dialog>
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Hapus Denah"
          text={`Hapus template denah "${dialog.layout.name}"?`}
          confirmLabel="Hapus"
          color="error"
          onConfirm={remove}
          onClose={() => setDialog(null)}
        />
      )}
    </PageShell>
  )
}

export default TransportLayoutsPage
