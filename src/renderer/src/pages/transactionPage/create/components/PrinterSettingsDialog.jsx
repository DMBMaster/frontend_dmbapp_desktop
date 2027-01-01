/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField
} from '@mui/material'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import { useConfigStore } from '@renderer/store/configProvider'
import { loadPrinterSettings, printBlocks, savePrinterSettings } from '../utils/printer'

const testBlocks = (paperSize) => [
  { type: 'text', text: 'TES CETAK', align: 'center', bold: true, big: true },
  { type: 'text', text: `Kertas ${paperSize === 'MM80' ? '80mm' : '58mm'}`, align: 'center' },
  { type: 'sep', char: '=' },
  { type: 'info', label: 'Waktu', value: new Date().toLocaleString('id-ID') },
  { type: 'row', left: '2 x Rp 15.000', right: 'Rp 30.000' },
  { type: 'sep' },
  { type: 'row', left: 'TOTAL', right: 'Rp 30.000', bold: true, big: true }
]

// Pengaturan printer disimpan per komputer
const PrinterSettingsDialog = ({ onClose }) => {
  const notifier = useNotifier()
  const config = useConfigStore((state) => state.config)
  const [printers, setPrinters] = useState([])
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState(() => {
    const saved = loadPrinterSettings()
    return {
      ...saved,
      ip: saved.ip || config?.printer_ip || '',
      port: saved.port || config?.printer_port || 9100
    }
  })
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  useEffect(() => {
    window.api
      .listPrinters()
      .then(setPrinters)
      .catch((error) => console.warn('Daftar printer gagal dimuat:', error.message))
  }, [])

  const test = async () => {
    setBusy(true)
    const result = await printBlocks(testBlocks(form.paperSize), form, form.paperSize || 'MM58')
    setBusy(false)
    notifier.show({
      message: result.success ? 'Sukses' : 'Gagal',
      description: result.success ? 'Tes cetak terkirim ke printer' : result.error,
      severity: result.success ? 'success' : 'error'
    })
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Pengaturan Printer Struk</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <TextField
            select
            size="small"
            label="Koneksi"
            value={form.mode}
            onChange={(e) => set('mode', e.target.value)}
          >
            <MenuItem value="windows">USB / Printer Windows (ESC/POS)</MenuItem>
            <MenuItem value="lan">LAN / WiFi (ESC/POS)</MenuItem>
          </TextField>

          {form.mode === 'lan' ? (
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                fullWidth
                label="IP Printer"
                value={form.ip}
                onChange={(e) => set('ip', e.target.value.trim())}
              />
              <TextField
                size="small"
                type="number"
                label="Port"
                value={form.port}
                onChange={(e) => set('port', e.target.value)}
                sx={{ width: 120 }}
              />
            </Stack>
          ) : (
            <TextField
              select
              size="small"
              label="Printer"
              value={printers.some((p) => p.name === form.printerName) ? form.printerName : ''}
              onChange={(e) => set('printerName', e.target.value)}
              SelectProps={{ displayEmpty: true }}
              InputLabelProps={{ shrink: true }}
            >
              <MenuItem value="">Printer default Windows</MenuItem>
              {printers.map((p) => (
                <MenuItem key={p.name} value={p.name}>
                  {p.label}
                </MenuItem>
              ))}
            </TextField>
          )}

          <TextField
            select
            size="small"
            label="Ukuran Kertas"
            value={form.paperSize}
            onChange={(e) => set('paperSize', e.target.value)}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
          >
            <MenuItem value="">Ikut pengaturan struk outlet</MenuItem>
            <MenuItem value="MM58">58 mm</MenuItem>
            <MenuItem value="MM80">80 mm</MenuItem>
          </TextField>

          <FormControlLabel
            control={<Switch checked={form.cut} onChange={(e) => set('cut', e.target.checked)} />}
            label="Potong kertas otomatis"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="outlined" disabled={busy} onClick={test}>
          Tes Cetak
        </Button>
        <Button
          variant="contained"
          onClick={() => {
            savePrinterSettings(form)
            onClose()
          }}
        >
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default PrinterSettingsDialog
