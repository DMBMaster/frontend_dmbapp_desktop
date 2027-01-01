/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import PoultryService from '@renderer/services/poultryService'
import MediaService from '@renderer/services/mediaService'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, today } from '@renderer/utils/format'
import { population, round2 } from './utils'

const dateProps = { type: 'date', slotProps: { inputLabel: { shrink: true } } }

export const HarvestDialog = ({ flock, onClose, onDone }) => {
  const service = PoultryService()
  const notify = useNotify()
  const current = population(flock)
  const [type, setType] = useState('partial')
  const [count, setCount] = useState('')
  const [date, setDate] = useState(today())
  const [notes, setNotes] = useState('Panen Ayam')
  const [close, setClose] = useState(false)
  const [saving, setSaving] = useState(false)
  const amount = type === 'total' ? current : Number(count) || 0
  const remaining = Math.max(0, current - amount)
  const forced = type === 'total' || remaining <= 0

  const submit = async () => {
    if (!(amount > 0) || amount > current) {
      return notify.warning(`Jumlah panen harus 1 sampai ${angka(current)} ekor`)
    }
    setSaving(true)
    try {
      const res = await service.harvest(flock.id, {
        harvest_type: type,
        harvested_count: amount,
        record_date: date,
        notes,
        close_flock: forced || close
      })
      notify.success(
        `Panen Batch #${flock.id} dicatat. Sisa ${angka(res?.remaining_population ?? remaining)} ekor`
      )
      onDone()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal mencatat panen')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Panen Batch #{flock.id}</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          <Typography>Populasi saat ini: {angka(current)} ekor</Typography>
          <TextField
            select
            size="small"
            label="Jenis Panen"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <MenuItem value="partial">Panen Sebagian</MenuItem>
            <MenuItem value="total">Panen Total</MenuItem>
          </TextField>
          <TextField
            size="small"
            label="Tanggal Panen"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            {...dateProps}
          />
          <TextField
            type="number"
            size="small"
            label="Jumlah Dipanen (Ekor)"
            value={type === 'total' ? current : count}
            disabled={type === 'total'}
            onChange={(e) => setCount(e.target.value)}
            helperText={`Sisa setelah panen ini: ${angka(remaining)} ekor`}
          />
          <TextField
            size="small"
            label="Catatan Panen / Keterangan Pembeli"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={forced || close}
                disabled={forced}
                onChange={(e) => setClose(e.target.checked)}
              />
            }
            label="Tutup batch (periode selesai)"
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" color="success" disabled={saving} onClick={submit}>
          Catat Panen
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const EMPTY_ROW = { ekor: '', gross_kg: '', basket_kg: '' }

const receiptHtml = (form, rows, totals) => {
  const e = (value) => escapeHtml(value || '-')
  const detail = rows.length
    ? `<table class="grid" style="margin-top:10px"><tr><th>Timbang #</th><th>Ekor</th>
       <th>Berat Kotor (KG)</th><th>Keranjang (KG)</th><th>Berat Bersih (KG)</th></tr>
       ${rows
         .map(
           (r, i) =>
             `<tr><td>${i + 1}</td><td>${e(r.ekor)}</td><td>${e(r.gross_kg)}</td>
              <td>${escapeHtml(r.basket_kg || 0)}</td>
              <td><b>${Math.max(0, round2((Number(r.gross_kg) || 0) - (Number(r.basket_kg) || 0)))}</b></td></tr>`
         )
         .join('')}</table>`
    : ''
  const sign = (title, name) =>
    `<td style="text-align:center">${title}<br><br><br><br>(${escapeHtml(name || '............')})</td>`
  return `<h2 style="text-align:center">BUKTI TIMBANG PENGELUARAN AYAM</h2>
    <table class="plain">
      <tr><td><b>Nomor:</b> ${e(form.document_no)}</td><td><b>Tanggal:</b> ${e(form.harvest_date)}</td></tr>
      <tr><td><b>Pelanggan:</b> ${e(form.customer_name)}</td><td><b>Alamat:</b> ${e(form.address)}</td></tr>
      <tr><td><b>Nopol Kendaraan:</b> ${e(form.vehicle_no)}</td>
          <td><b>Jam:</b> ${e(form.time_start)} - ${e(form.time_end)}</td></tr>
    </table>${detail}
    <table class="grid" style="margin-top:12px">
      <tr><td>Jumlah Ekor</td><td class="right">${totals.total_ekor} EKOR</td></tr>
      <tr><td>Berat Kotor</td><td class="right">${totals.total_gross_kg} KG</td></tr>
      <tr><td>Berat Keranjang</td><td class="right">-${totals.total_basket_weight_kg} KG</td></tr>
      <tr><td><b>Berat Bersih (Netto)</b></td><td class="right"><b>${totals.total_net_kg} KG</b></td></tr>
      <tr><td>Berat Rata-rata / Ekor</td><td class="right">${totals.avg_bw_kg} KG</td></tr>
    </table>
    ${form.proof_image_url ? `<p><b>Foto Surat Timbang Fisik:</b></p><img src="${escapeHtml(form.proof_image_url)}" style="max-width:100%;max-height:300px">` : ''}
    <table style="width:100%;margin-top:32px"><tr>
      ${sign('PENIMBANG', form.weigher_name)}
      ${sign('PETUGAS KANDANG', form.witness_name)}
      ${sign('PEMBELI', form.buyer_name)}
    </tr></table>`
}

export const ReceiptDialog = ({ flock, onClose, onDone }) => {
  const service = PoultryService()
  const media = MediaService()
  const notify = useNotify()
  const [mode, setMode] = useState('detail')
  const [rows, setRows] = useState([EMPTY_ROW])
  const [manual, setManual] = useState(EMPTY_ROW)
  const [basket, setBasket] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState(() => ({
    document_no: String(Math.floor(100000 + Math.random() * 900000)),
    harvest_date: today(),
    customer_name: '',
    address: '',
    vehicle_no: '',
    time_start: '',
    time_end: '',
    weigher_name: '',
    witness_name: '',
    buyer_name: '',
    proof_image_url: '',
    close_flock: false
  }))

  const detail = mode === 'detail'
  const source = detail ? rows : [manual]
  const sum = (key) => round2(source.reduce((total, r) => total + (Number(r[key]) || 0), 0))
  const total_ekor = sum('ekor')
  const total_gross_kg = sum('gross_kg')
  const total_basket_weight_kg = sum('basket_kg')
  const total_net_kg = Math.max(0, round2(total_gross_kg - total_basket_weight_kg))
  const basket_count = detail ? rows.length : 0
  const totals = {
    basket_count,
    basket_weight_per_unit: basket_count ? round2(total_basket_weight_kg / basket_count) : 0,
    total_ekor,
    total_gross_kg,
    total_basket_weight_kg,
    total_net_kg,
    avg_bw_kg: total_ekor > 0 ? round2(total_net_kg / total_ekor) : 0
  }

  const field = (key, label, size = 6, props = {}) => (
    <Grid size={{ xs: 12, sm: size }}>
      <TextField
        fullWidth
        size="small"
        label={label}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...props}
      />
    </Grid>
  )

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await media.uploadReceipt(file)
      if (res.offline) notify.warning(res.message)
      else setForm((prev) => ({ ...prev, proof_image_url: res.url }))
    } catch (error) {
      notify.error(error, 'Gagal mengunggah foto')
    }
    setUploading(false)
  }

  const save = async (print) => {
    if (total_ekor <= 0) return notify.warning('Masukkan jumlah ekor yang valid')
    setSaving(true)
    try {
      await service.saveHarvestReceipt(flock.id, {
        ...form,
        ...totals,
        weighing_details: detail ? rows : []
      })
      notify.success('Bukti timbang disimpan')
      if (print) {
        printDocument(
          `Bukti Timbang ${form.document_no}`,
          receiptHtml(form, detail ? rows : [], totals)
        )
      }
      onDone()
      onClose()
    } catch (error) {
      notify.error(error, 'Terjadi kesalahan saat menyimpan data')
      setSaving(false)
    }
  }

  const rowField = (row, index, key, label) => (
    <TextField
      type="number"
      size="small"
      label={label}
      value={row[key]}
      onChange={(e) =>
        setRows(rows.map((r, i) => (i === index ? { ...r, [key]: e.target.value } : r)))
      }
    />
  )

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Bukti Timbang Pengeluaran Ayam · Batch #{flock.id}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          {field('document_no', 'Nomor Dokumen')}
          {field('harvest_date', 'Tanggal', 6, dateProps)}
          {field('customer_name', 'Nama Pelanggan / Pembeli')}
          {field('address', 'Alamat Pembeli')}
          {field('vehicle_no', 'Nopol Kendaraan', 4)}
          {field('time_start', 'Jam Mulai', 4)}
          {field('time_end', 'Jam Selesai', 4)}
        </Grid>
        <Tabs value={mode} onChange={(_e, v) => setMode(v)} sx={{ my: 1 }}>
          <Tab value="detail" label="Rincian per Timbangan" />
          <Tab value="manual" label="Total Langsung" />
        </Tabs>
        {detail ? (
          <Stack gap={1}>
            <Stack direction="row" gap={1}>
              <TextField
                type="number"
                size="small"
                label="Default Berat Keranjang (KG)"
                value={basket}
                onChange={(e) => setBasket(e.target.value)}
              />
              <Button
                disabled={!basket}
                onClick={() => setRows(rows.map((r) => ({ ...r, basket_kg: basket })))}
              >
                Terapkan ke Semua Baris
              </Button>
            </Stack>
            {rows.map((row, index) => (
              <Stack key={index} direction="row" gap={1} alignItems="center">
                <Typography width={28}>{index + 1}.</Typography>
                {rowField(row, index, 'ekor', 'Ekor')}
                {rowField(row, index, 'gross_kg', 'Berat Kotor (KG)')}
                {rowField(row, index, 'basket_kg', 'Keranjang (KG)')}
                <Typography width={110}>
                  {Math.max(0, round2((Number(row.gross_kg) || 0) - (Number(row.basket_kg) || 0)))}{' '}
                  KG
                </Typography>
                <IconButton
                  color="error"
                  disabled={rows.length === 1}
                  onClick={() => setRows(rows.filter((_, i) => i !== index))}
                >
                  <IconTrash size={18} />
                </IconButton>
              </Stack>
            ))}
            <Button
              startIcon={<IconPlus size={18} />}
              sx={{ alignSelf: 'flex-start' }}
              onClick={() => setRows([...rows, { ...EMPTY_ROW, basket_kg: basket }])}
            >
              Tambah Baris Timbang
            </Button>
          </Stack>
        ) : (
          <Stack direction="row" gap={2} pt={1}>
            {[
              ['ekor', 'Total Ayam (Ekor)'],
              ['gross_kg', 'Total Berat Kotor (KG)'],
              ['basket_kg', 'Total Potongan Keranjang (KG)']
            ].map(([key, label]) => (
              <TextField
                key={key}
                fullWidth
                type="number"
                size="small"
                label={label}
                value={manual[key]}
                onChange={(e) => setManual({ ...manual, [key]: e.target.value })}
              />
            ))}
          </Stack>
        )}
        <Typography variant="h6" my={2}>
          {angka(total_ekor)} ekor · Netto {total_net_kg} KG · Rata-rata {totals.avg_bw_kg} KG/ekor
        </Typography>
        <Grid container spacing={2}>
          {field('weigher_name', 'Nama Penimbang', 4)}
          {field('witness_name', 'Nama Petugas Kandang', 4)}
          {field('buyer_name', 'Nama Pembeli', 4)}
        </Grid>
        <Stack direction="row" gap={2} mt={2} alignItems="center" flexWrap="wrap">
          <Button component="label" variant="outlined" disabled={uploading}>
            {uploading
              ? 'Mengunggah...'
              : form.proof_image_url
                ? 'Ganti Foto Surat Timbang'
                : 'Foto Surat Timbang'}
            <input
              hidden
              type="file"
              accept="image/*"
              onChange={(e) => upload(e.target.files[0])}
            />
          </Button>
          {form.proof_image_url && (
            <Button onClick={() => window.open(form.proof_image_url, '_blank')}>Lihat Foto</Button>
          )}
          <FormControlLabel
            control={
              <Checkbox
                checked={form.close_flock}
                onChange={(e) => setForm({ ...form, close_flock: e.target.checked })}
              />
            }
            label="Tutup batch setelah disimpan"
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button disabled={saving || uploading} onClick={() => save(true)}>
          Simpan & Cetak
        </Button>
        <Button variant="contained" disabled={saving || uploading} onClick={() => save(false)}>
          Simpan Bukti Timbang
        </Button>
      </DialogActions>
    </Dialog>
  )
}
