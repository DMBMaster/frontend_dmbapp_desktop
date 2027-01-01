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
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip
} from '@mui/material'
import { IconCopy, IconPlus, IconPrinter, IconSend, IconTrash } from '@tabler/icons-react'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import WarehouseService from '@renderer/services/warehouseService'
import { useNotify } from '@renderer/utils/useNotify'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'
import { tanggal } from '@renderer/utils/format'

const STATUS = {
  draft: ['default', 'Draft'],
  in_transit: ['primary', 'In-Transit'],
  partial: ['warning', 'Diterima Sebagian'],
  completed: ['success', 'Selesai'],
  cancelled: ['error', 'Dibatalkan']
}

const emptyItem = () => ({ product_guid: '', from_bin_id: '', to_bin_id: '', qty: 1 })

const printDelivery = (trf) => {
  const e = escapeHtml
  const rows = (trf.items || [])
    .map(
      (it, i) => `<tr><td>${i + 1}</td>
        <td>${e(it.product_name || it.product_guid)} (${e(it.product_code || '-')})</td>
        <td>${e(it.from_bin_code || 'Umum')} → ${e(it.to_bin_code || 'Umum')}</td>
        <td class="right">${e(it.qty_requested)} ${e(it.measurement_unit || '')}</td>
        <td class="right">${e(it.qty_received || 0)}</td></tr>`
    )
    .join('')
  printDocument(
    `Surat Jalan Transfer - ${trf.transfer_no}`,
    `<h2>SURAT JALAN TRANSFER GUDANG</h2>
    <p>No. Referensi: <b>${e(trf.transfer_no)}</b> | Status: <b>${e(trf.status?.toUpperCase())}</b></p>
    <div class="cols">
      <div><b>Gudang Asal</b><br/>${e(trf.from_warehouse_name)} (${e(trf.from_warehouse_code)})</div>
      <div><b>Gudang Tujuan</b><br/>${e(trf.to_warehouse_name)} (${e(trf.to_warehouse_code)})</div>
      <div><b>Tanggal</b><br/>${new Date(trf.created_at).toLocaleString('id-ID')}</div>
    </div>
    <table class="grid"><thead><tr><th>No</th><th>Produk</th><th>Bin Asal → Tujuan</th>
      <th>Qty Kirim</th><th>Qty Diterima</th></tr></thead><tbody>${rows}</tbody></table>
    <p><b>Catatan:</b> ${e(trf.notes || '-')}</p>
    <div class="cols" style="margin-top:48px">
      <div>Pengirim (Gudang Asal)<br/><br/><br/><br/>(____________________)</div>
      <div>Penerima (Gudang Tujuan)<br/><br/><br/><br/>(____________________)</div>
    </div>`
  )
}

const CreateDialog = ({ warehouses, products, onClose, onSaved }) => {
  const service = WarehouseService()
  const notify = useNotify()
  const active = warehouses.filter((w) => w.is_active)
  const [form, setForm] = useState({
    from_warehouse_id: active[0]?.guid || '',
    to_warehouse_id: active[1]?.guid || '',
    notes: '',
    send_now: true,
    items: [emptyItem()]
  })
  const [busy, setBusy] = useState(false)
  const bins = (guid) => ({ enabled: Boolean(guid), errorText: 'Gagal memuat bin', initial: [] })
  const { data: fromBins } = useReport(
    () => service.getBins(form.from_warehouse_id),
    [form.from_warehouse_id],
    bins(form.from_warehouse_id)
  )
  const { data: toBins } = useReport(
    () => service.getBins(form.to_warehouse_id),
    [form.to_warehouse_id],
    bins(form.to_warehouse_id)
  )

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const setItem = (index, patch) =>
    set({ items: form.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) })

  const valid =
    form.from_warehouse_id &&
    form.to_warehouse_id &&
    form.from_warehouse_id !== form.to_warehouse_id &&
    form.items.every((it) => it.product_guid && Number(it.qty) > 0)

  const save = async () => {
    setBusy(true)
    try {
      await service.createTransfer({
        ...form,
        items: form.items.map((it) => ({ ...it, qty: Number(it.qty) }))
      })
      notify.success('Transfer antar gudang berhasil dibuat')
      onSaved()
    } catch (error) {
      notify.error(error, 'Gagal membuat transfer')
      setBusy(false)
    }
  }

  const warehouseSelect = (key, binKey, label) => (
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        select
        fullWidth
        size="small"
        label={label}
        value={form[key]}
        onChange={(e) =>
          set({
            [key]: e.target.value,
            items: form.items.map((it) => ({ ...it, [binKey]: '' }))
          })
        }
      >
        {active.map((w) => (
          <MenuItem key={w.guid} value={w.guid}>
            {w.name}
          </MenuItem>
        ))}
      </TextField>
    </Grid>
  )

  const binSelect = (index, key, label, list) => (
    <Grid size={{ xs: 6, sm: 2.5 }}>
      <TextField
        select
        fullWidth
        size="small"
        label={label}
        value={form.items[index][key]}
        onChange={(e) => setItem(index, { [key]: e.target.value })}
      >
        <MenuItem value="">Umum</MenuItem>
        {(list || []).map((b) => (
          <MenuItem key={b.id} value={b.id}>
            {b.full_code}
          </MenuItem>
        ))}
      </TextField>
    </Grid>
  )

  return (
    <Dialog open onClose={() => !busy && onClose()} maxWidth="md" fullWidth>
      <DialogTitle>Buat Transfer Stok Antar Gudang</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2} mb={2}>
          {warehouseSelect('from_warehouse_id', 'from_bin_id', 'Gudang Asal *')}
          {warehouseSelect('to_warehouse_id', 'to_bin_id', 'Gudang Tujuan *')}
          <Grid size={{ xs: 12, sm: 8 }}>
            <TextField
              fullWidth
              size="small"
              label="Catatan Transfer"
              value={form.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Tindakan"
              value={form.send_now ? 'send' : 'draft'}
              onChange={(e) => set({ send_now: e.target.value === 'send' })}
            >
              <MenuItem value="send">Kirim Langsung (In-Transit)</MenuItem>
              <MenuItem value="draft">Simpan sebagai Draft</MenuItem>
            </TextField>
          </Grid>
        </Grid>
        {form.items.map((it, i) => (
          <Grid container spacing={1.5} key={i} alignItems="center" mb={1.5}>
            <Grid size={{ xs: 12, sm: 4.5 }}>
              <Autocomplete
                size="small"
                options={products}
                value={products.find((p) => p.guid === it.product_guid) || null}
                getOptionLabel={(p) => `${p.product_name || ''} (${p.product_code || p.guid})`}
                isOptionEqualToValue={(o, v) => o.guid === v.guid}
                onChange={(_e, value) => setItem(i, { product_guid: value?.guid || '' })}
                renderInput={(params) => <TextField {...params} label="Produk" />}
              />
            </Grid>
            {binSelect(i, 'from_bin_id', 'Bin Asal', fromBins)}
            {binSelect(i, 'to_bin_id', 'Bin Tujuan', toBins)}
            <Grid size={{ xs: 9, sm: 1.5 }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Qty"
                value={it.qty}
                onChange={(e) => setItem(i, { qty: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 3, sm: 1 }}>
              <IconButton
                disabled={form.items.length === 1}
                onClick={() => set({ items: form.items.filter((_, x) => x !== i) })}
              >
                <IconTrash size={18} />
              </IconButton>
            </Grid>
          </Grid>
        ))}
        <Button
          size="small"
          startIcon={<IconPlus size={16} />}
          onClick={() => set({ items: [...form.items, emptyItem()] })}
        >
          Tambah Baris Produk
        </Button>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={save} disabled={busy || !valid}>
          Simpan Transfer
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const ReceiveDialog = ({ transfer, onClose, onSaved }) => {
  const service = WarehouseService()
  const notify = useNotify()
  const [busy, setBusy] = useState(false)
  const [items, setItems] = useState(() =>
    (transfer.items || []).map((it) => {
      const remaining = Math.max(
        0,
        Number(it.qty_sent || 0) - Number(it.qty_received || 0) - Number(it.qty_damaged || 0)
      )
      return {
        id: it.id,
        product_name: it.product_name || it.product_guid,
        qty_sent: it.qty_sent,
        already_received: it.qty_received,
        remaining,
        qty_received: remaining,
        qty_damaged: 0
      }
    })
  )

  const save = async () => {
    setBusy(true)
    try {
      await service.receiveTransfer(
        transfer.guid,
        items.map((it) => ({
          ...it,
          qty_received: Number(it.qty_received),
          qty_damaged: Number(it.qty_damaged)
        }))
      )
      notify.success('Penerimaan transfer berhasil dicatat')
      onSaved()
    } catch (error) {
      notify.error(error, 'Gagal menerima transfer')
      setBusy(false)
    }
  }

  const input = (row, key) => (
    <TextField
      size="small"
      type="number"
      value={row[key]}
      onChange={(e) =>
        setItems((prev) =>
          prev.map((it) => (it.id === row.id ? { ...it, [key]: e.target.value } : it))
        )
      }
      sx={{ width: 110 }}
    />
  )

  return (
    <Dialog open onClose={() => !busy && onClose()} maxWidth="md" fullWidth>
      <DialogTitle>Penerimaan Transfer - {transfer.transfer_no}</DialogTitle>
      <DialogContent dividers>
        <Stack gap={1}>
          Masukkan jumlah barang baik dan rusak yang diterima di {transfer.to_warehouse_name}.
          <DataTable
            rows={items}
            rowKey={(r) => r.id}
            columns={[
              { label: 'Produk', key: 'product_name' },
              { label: 'Dikirim', align: 'right', key: 'qty_sent' },
              { label: 'Sisa', align: 'right', key: 'remaining' },
              { label: 'Terima Baik', align: 'right', render: (r) => input(r, 'qty_received') },
              { label: 'Rusak', align: 'right', render: (r) => input(r, 'qty_damaged') }
            ]}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" color="success" onClick={save} disabled={busy}>
          Konfirmasi Terima
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const TransferTab = ({ warehouses, products, onChanged }) => {
  const service = WarehouseService()
  const notify = useNotify()
  const [status, setStatus] = useState('')
  const [creating, setCreating] = useState(false)
  const [receiving, setReceiving] = useState(null)
  const [sending, setSending] = useState(null)
  const { data, loading, reload } = useReport(() => service.getTransfers(status), [status], {
    errorText: 'Gagal memuat daftar transfer gudang'
  })

  const saved = () => {
    setCreating(false)
    setReceiving(null)
    setSending(null)
    reload()
    onChanged()
  }

  const run = async (action, message) => {
    try {
      await action()
      notify.success(message)
      saved()
    } catch (error) {
      setSending(null)
      notify.error(error, 'Proses transfer gagal')
    }
  }

  return (
    <>
      <Stack direction="row" gap={1.5} mb={1.5} justifyContent="space-between">
        <TextField
          select
          size="small"
          label="Status Transfer"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">Semua Status</MenuItem>
          {['draft', 'in_transit', 'partial', 'completed'].map((key) => (
            <MenuItem key={key} value={key}>
              {STATUS[key][1]}
            </MenuItem>
          ))}
        </TextField>
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setCreating(true)}
        >
          Buat Transfer Gudang
        </Button>
      </Stack>
      <DataTable
        loading={loading}
        rows={data || []}
        empty="Belum ada transfer antar gudang."
        columns={[
          { label: 'No. Transfer', render: (r) => <b>{r.transfer_no}</b> },
          { label: 'Gudang Asal', key: 'from_warehouse_name' },
          { label: 'Gudang Tujuan', key: 'to_warehouse_name' },
          { label: 'Item', align: 'center', render: (r) => `${(r.items || []).length} SKU` },
          {
            label: 'Status',
            align: 'center',
            render: (r) => {
              const [color, text] = STATUS[r.status] || ['default', r.status]
              return <Chip size="small" color={color} label={text} />
            }
          },
          { label: 'Tanggal', render: (r) => tanggal(r.created_at) },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Stack direction="row" gap={0.5} justifyContent="center">
                {r.status === 'draft' && (
                  <Tooltip title="Kirim Transfer (In-Transit)">
                    <IconButton size="small" color="primary" onClick={() => setSending(r)}>
                      <IconSend size={18} />
                    </IconButton>
                  </Tooltip>
                )}
                {['in_transit', 'partial'].includes(r.status) && (
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    onClick={() => setReceiving(r)}
                  >
                    Terima
                  </Button>
                )}
                <Tooltip title="Cetak Surat Jalan">
                  <IconButton size="small" onClick={() => printDelivery(r)}>
                    <IconPrinter size={18} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Duplikat Transfer">
                  <IconButton
                    size="small"
                    onClick={() =>
                      run(
                        () => service.duplicateTransfer(r.guid),
                        'Transfer diduplikasi sebagai Draft'
                      )
                    }
                  >
                    <IconCopy size={18} />
                  </IconButton>
                </Tooltip>
              </Stack>
            )
          }
        ]}
      />
      {creating && (
        <CreateDialog
          warehouses={warehouses}
          products={products}
          onClose={() => setCreating(false)}
          onSaved={saved}
        />
      )}
      {receiving && (
        <ReceiveDialog transfer={receiving} onClose={() => setReceiving(null)} onSaved={saved} />
      )}
      {sending && (
        <ConfirmDialog
          title="Kirim Transfer"
          text={`Kirim ${sending.transfer_no} ke ${sending.to_warehouse_name}?`}
          confirmLabel="Kirim"
          onConfirm={() =>
            run(() => service.sendTransfer(sending.guid), 'Transfer dikirim (In-Transit)')
          }
          onClose={() => setSending(null)}
        />
      )}
    </>
  )
}

export default TransferTab
