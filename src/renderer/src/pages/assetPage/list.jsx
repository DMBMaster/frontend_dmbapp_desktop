/* eslint-disable react/prop-types */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import {
  IconEdit,
  IconEye,
  IconPlus,
  IconQrcode,
  IconTool,
  IconTrash,
  IconUpload
} from '@tabler/icons-react'
import AssetService from '@renderer/services/assetService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import PhotoThumb from '@renderer/components/shared/PhotoThumb'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useConfigStore } from '@renderer/store/configProvider'
import { downloadBlob, useNotify } from '@renderer/utils/useNotify'
import { angka, outletId } from '@renderer/utils/format'
import { MaintenanceDialog, OutletSelect, QrDialog, ServiceChip } from './shared'
import { ASSET_STATUS, photoUrl } from './constants'

const FILTERS = [
  ['all', 'Semua Aset'],
  ['overdue', 'Terlewat / Overdue'],
  ['upcoming', 'Jatuh Tempo 7 Hari'],
  ['month', 'Bulan Ini'],
  ['all_required', 'Semua Aset Rutin Servis']
]

const ImportDialog = ({ outlet, outletName, onClose, onDone }) => {
  const service = AssetService()
  const notify = useNotify()
  const baseUrl = useConfigStore((s) => s.config?.API_URL)
  const [excel, setExcel] = useState(null)
  const [zip, setZip] = useState(null)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    setSaving(true)
    try {
      const body = new FormData()
      body.append('file', excel)
      body.append('outlet_id', outlet)
      if (zip) body.append('zip_images', zip)
      const res = await service.importAssets(body)
      notify.success(res.data?.message || 'Import aset berhasil')
      onDone()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal melakukan import aset')
    }
    setSaving(false)
  }

  const picker = (label, accept, file, setFile) => (
    <Button component="label" variant="outlined">
      {file ? file.name : label}
      <input hidden type="file" accept={accept} onChange={(e) => setFile(e.target.files[0])} />
    </Button>
  )

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Import Aset dari Excel</DialogTitle>
      <DialogContent>
        <Stack gap={1.5}>
          <Typography>
            Aset akan ditambahkan ke outlet <b>{outletName}</b>.
          </Typography>
          <Button
            onClick={() =>
              window.open(`${baseUrl}/product-service/inventaris/import/template`, '_blank')
            }
          >
            Unduh Template
          </Button>
          {picker('Pilih File Excel (.xlsx)', '.xlsx', excel, setExcel)}
          {picker('ZIP Gambar (opsional)', '.zip', zip, setZip)}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={!excel || saving} onClick={submit}>
          {saving ? 'Mengimport...' : 'Import'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const AssetListPage = () => {
  const navigate = useNavigate()
  const service = AssetService()
  const notify = useNotify()
  const outlets = useOutlets()
  const baseUrl = useConfigStore((s) => s.config?.API_URL)
  const [outlet, setOutlet] = useState(outletId() || 'all')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [dialog, setDialog] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const params = {
    ...(outlet !== 'all' && { outlet_id: outlet }),
    ...(search && { search })
  }
  const { data, loading, reload } = useReport(
    () =>
      service.getAssets({
        ...params,
        p: page,
        ps: pageSize,
        ...(filter !== 'all' && { maintenance_filter: filter })
      }),
    [outlet, search, filter, page, pageSize],
    { initial: { rows: [], meta: {} }, errorText: 'Gagal memuat data aset' }
  )
  const rows = data?.rows || []
  const total = data?.meta?.totalCount ?? data?.meta?.total ?? rows.length
  const outletName = outlets.find((o) => o.id === outlet)?.name

  const spread = rows.reduce((acc, r) => {
    const name = r.outlet?.name || 'Outlet Lain'
    acc[name] = (acc[name] || 0) + (parseInt(r.qty, 10) || 0)
    return acc
  }, {})

  const resetPage = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const exportFile = async (type, extension) => {
    try {
      const blob = await service.exportAssets(type, params)
      const name = (outletName || 'Semua_Outlet').replace(/[^a-zA-Z0-9]/g, '_')
      downloadBlob(blob, `export_inventaris_${name}.${extension}`)
    } catch (error) {
      notify.error(error, 'Gagal export aset')
    }
  }

  const remove = async () => {
    setDeleting(true)
    try {
      await service.removeAsset(dialog.asset.guid)
      notify.success('Aset dihapus')
      setDialog(null)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal menghapus aset')
    }
    setDeleting(false)
  }

  const action = (title, Icon, onClick, color) => (
    <Tooltip title={title}>
      <IconButton size="small" color={color} onClick={onClick}>
        <Icon size={18} />
      </IconButton>
    </Tooltip>
  )

  return (
    <PageShell
      title="Daftar Aset"
      toolbar={
        <>
          <OutletSelect value={outlet} onChange={resetPage(setOutlet)} outlets={outlets} />
          <TextField
            size="small"
            placeholder="Cari nama aset, kode, atau merek..."
            value={search}
            onChange={(e) => resetPage(setSearch)(e.target.value)}
            sx={{ minWidth: 300 }}
          />
        </>
      }
      actions={
        <>
          <Button
            startIcon={<IconUpload size={18} />}
            onClick={() =>
              outlet === 'all'
                ? notify.warning('Pilih outlet terlebih dahulu sebelum import')
                : setDialog({ type: 'import' })
            }
          >
            Import
          </Button>
          <Button onClick={() => exportFile('excel', 'xlsx')}>Excel</Button>
          <Button onClick={() => exportFile('pdf', 'pdf')}>PDF</Button>
          <Button
            variant="contained"
            startIcon={<IconPlus size={18} />}
            onClick={() => navigate('/asset/create')}
          >
            Tambah Aset
          </Button>
        </>
      }
    >
      <Stack direction="row" gap={1} mb={2} flexWrap="wrap" alignItems="center">
        {FILTERS.map(([value, label]) => (
          <Chip
            key={value}
            label={label}
            color={filter === value ? 'primary' : 'default'}
            onClick={() => resetPage(setFilter)(value)}
          />
        ))}
        <Typography variant="body2" color="text.secondary" ml="auto">
          Total Aset: <b>{angka(total)} item</b> · Qty halaman ini:{' '}
          <b>{angka(Object.values(spread).reduce((a, b) => a + b, 0))} unit</b>
        </Typography>
      </Stack>
      {search && rows.length > 0 && (
        <Stack direction="row" gap={0.5} mb={2} flexWrap="wrap" alignItems="center">
          <Typography variant="caption" fontWeight={700}>
            Sebaran &quot;{search}&quot; di outlet:
          </Typography>
          {Object.entries(spread).map(([name, qty]) => (
            <Chip key={name} size="small" variant="outlined" label={`${name}: ${qty} unit`} />
          ))}
        </Stack>
      )}
      <DataTable
        loading={loading}
        rows={rows}
        empty="Tidak ada aset"
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          {
            label: 'Gambar',
            render: (r) => <PhotoThumb src={photoUrl(r.image, baseUrl)} />
          },
          {
            label: 'Aset',
            render: (r) => (
              <>
                <Typography variant="body2" fontWeight={700}>
                  {r.name_product}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {r.code_product} · {r.merk || '-'}
                </Typography>
              </>
            )
          },
          {
            label: 'Kategori',
            render: (r) =>
              [r.category?.name, r.category?.sub_category_name].filter(Boolean).join(' / ') || '-'
          },
          {
            label: 'Outlet & Lokasi',
            render: (r) => `${r.outlet?.name || '-'} · ${r.location || '-'}`
          },
          { label: 'Asal', key: 'froms' },
          { label: 'Jumlah', key: 'qty', align: 'right' },
          { label: 'Harga', align: 'right', render: (r) => angka(r.price_product) },
          { label: 'Total', align: 'right', render: (r) => angka(r.total_price) },
          { label: 'Kondisi', key: 'condition' },
          { label: 'Status', render: (r) => ASSET_STATUS[r.status] ?? r.status ?? '-' },
          { label: 'Jadwal Servis', render: (r) => <ServiceChip asset={r} /> },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Stack direction="row" justifyContent="center">
                {action('Servis & Pemeliharaan', IconTool, () =>
                  setDialog({ type: 'service', asset: r })
                )}
                {action('Riwayat', IconEye, () => navigate(`/asset/view/${r.guid}`))}
                {action('QR Code', IconQrcode, () => setDialog({ type: 'qr', asset: r }))}
                {action('Edit', IconEdit, () =>
                  navigate(`/asset/edit/${r.guid}`, { state: { asset: r } })
                )}
                {action('Hapus', IconTrash, () => setDialog({ type: 'delete', asset: r }), 'error')}
              </Stack>
            )
          }
        ]}
      />
      {dialog?.type === 'service' && (
        <MaintenanceDialog asset={dialog.asset} onClose={() => setDialog(null)} onSaved={reload} />
      )}
      {dialog?.type === 'qr' && <QrDialog asset={dialog.asset} onClose={() => setDialog(null)} />}
      {dialog?.type === 'import' && (
        <ImportDialog
          outlet={outlet}
          outletName={outletName}
          onClose={() => setDialog(null)}
          onDone={reload}
        />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Hapus Aset"
          text={`Yakin ingin menghapus "${dialog.asset.name_product}"?`}
          confirmLabel="Hapus"
          color="error"
          loading={deleting}
          onConfirm={remove}
          onClose={() => setDialog(null)}
        />
      )}
    </PageShell>
  )
}

export default AssetListPage
