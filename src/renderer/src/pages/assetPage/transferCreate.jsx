import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Autocomplete, Box, Button, Stack, TextField } from '@mui/material'
import AssetService from '@renderer/services/assetService'
import PageShell from '@renderer/components/shared/PageShell'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { outletId } from '@renderer/utils/format'
import { OutletSelect } from './shared'

const AssetTransferCreatePage = () => {
  const navigate = useNavigate()
  const service = AssetService()
  const notify = useNotify()
  const outlets = useOutlets()
  const from = outletId()
  const [asset, setAsset] = useState(null)
  const [to, setTo] = useState('')
  const [qty, setQty] = useState(1)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const assets = useReport(
    async () => (await service.getAssets({ outlet_id: from, ps: 1000 })).rows,
    [from],
    { enabled: Boolean(from), initial: [], errorText: 'Gagal memuat aset' }
  )

  const submit = async (e) => {
    e.preventDefault()
    if (!asset || !to) return notify.warning('Silakan pilih aset dan outlet tujuan')
    if (from === to) return notify.warning('Outlet asal dan tujuan tidak boleh sama')
    const amount = Number(qty)
    if (!(amount >= 1) || amount > Number(asset.qty)) {
      return notify.warning(`Jumlah harus 1 sampai ${asset.qty}`)
    }
    setSaving(true)
    try {
      await service.createTransfer({
        inventaris_id: asset.guid,
        from_outlet_id: from,
        to_outlet_id: to,
        qty: amount,
        notes
      })
      notify.success('Pengajuan transfer berhasil dibuat')
      navigate('/asset/transfer')
    } catch (error) {
      notify.error(error, 'Gagal membuat pengajuan transfer')
      setSaving(false)
    }
  }

  return (
    <PageShell title="Pengajuan Transfer Aset">
      <Stack component="form" onSubmit={submit} gap={2} maxWidth={620}>
        <Autocomplete
          size="small"
          value={asset}
          loading={assets.loading}
          options={assets.data || []}
          getOptionLabel={(o) => `${o.name_product} (Stok: ${o.qty})`}
          getOptionKey={(o) => o.guid}
          noOptionsText="Tidak ada aset di outlet ini"
          onChange={(_e, v) => setAsset(v)}
          renderInput={(params) => <TextField {...params} label="Pilih Aset" />}
        />
        <TextField
          type="number"
          size="small"
          label="Jumlah (Qty)"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
        <TextField
          size="small"
          label="Outlet Asal"
          value={outlets.find((o) => o.id === from)?.name || 'Memuat...'}
          disabled
        />
        <OutletSelect
          all={false}
          label="Outlet Tujuan"
          value={to}
          outlets={outlets.filter((o) => o.id !== from)}
          onChange={setTo}
        />
        <TextField
          multiline
          rows={4}
          label="Catatan Pengajuan"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <Box display="flex" justifyContent="flex-end" gap={2}>
          <Button color="inherit" onClick={() => navigate('/asset/transfer')}>
            Batal
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            Ajukan Transfer
          </Button>
        </Box>
      </Stack>
    </PageShell>
  )
}

export default AssetTransferCreatePage
