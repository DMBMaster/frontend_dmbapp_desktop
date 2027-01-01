/* eslint-disable react/prop-types */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Chip, IconButton, Stack, TextField, Tooltip } from '@mui/material'
import { IconArrowsRightLeft, IconMinus, IconPlus, IconTrash } from '@tabler/icons-react'
import TrackerService from '@renderer/services/trackerService'
import MediaService from '@renderer/services/mediaService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import PhotoThumb from '@renderer/components/shared/PhotoThumb'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { photoUrl } from '@renderer/pages/assetPage/constants'
import { useConfigStore } from '@renderer/store/configProvider'
import { downloadBlob, useNotify } from '@renderer/utils/useNotify'
import { angka } from '@renderer/utils/format'
import FormDialog from './FormDialog'

// Mutasi dan penyusutan, keduanya bisa melampirkan foto bukti
const StockDialog = ({ kind, item, onClose, onDone }) => {
  const service = TrackerService()
  const media = MediaService()
  const notify = useNotify()
  const [photo, setPhoto] = useState('')
  const [uploading, setUploading] = useState(false)
  const mutation = kind === 'mutation'
  const targets = useReport(async () => (await service.getItems({ ps: 500 })).rows, [item.guid], {
    enabled: mutation,
    initial: [],
    errorText: 'Gagal memuat item tujuan'
  })

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await media.uploadReceipt(file)
      if (res.offline) notify.warning(res.message)
      else setPhoto(res.url)
    } catch (error) {
      notify.error(error, 'Gagal mengunggah foto')
    }
    setUploading(false)
  }

  const fields = [
    mutation && {
      key: 'target_item_id',
      label: 'Item Tujuan',
      required: true,
      options: (targets.data || [])
        .filter((t) => t.guid !== item.guid)
        .map((t) => [t.guid, `${t.name} (${t.code || '-'})`])
    },
    {
      key: 'qty',
      label: `Jumlah (stok ${angka(item.qty)} ${item.unit || ''})`,
      type: 'number',
      required: true
    },
    { key: 'notes', label: 'Catatan', type: 'multiline' }
  ].filter(Boolean)

  const validate = (body) =>
    body.qty > 0 && body.qty <= Number(item.qty)
      ? null
      : `Jumlah harus lebih dari 0 dan maksimal ${item.qty}`

  const submit = (body) => {
    const evidence_photo = photo || null
    return mutation
      ? service.transform({ ...body, source_item_id: item.guid, evidence_photo })
      : service.writeOff({ ...body, tracker_item_id: item.id, evidence_photo })
  }

  return (
    <FormDialog
      title={`${mutation ? 'Mutasi / Pindah Fase' : 'Penyusutan / Afkir'}: ${item.name}`}
      fields={fields}
      success={mutation ? 'Mutasi berhasil dilakukan' : 'Penyusutan berhasil dicatat'}
      validate={validate}
      onSubmit={submit}
      onDone={onDone}
      onClose={onClose}
      extra={
        <Stack direction="row" gap={1} alignItems="center">
          <Button component="label" variant="outlined" disabled={uploading}>
            {uploading ? 'Mengunggah...' : photo ? 'Ganti Foto Bukti' : 'Foto Bukti (opsional)'}
            <input
              hidden
              type="file"
              accept="image/*"
              onChange={(e) => upload(e.target.files[0])}
            />
          </Button>
          {photo && <PhotoThumb src={photo} />}
        </Stack>
      }
    />
  )
}

const TrackerItemsPage = () => {
  const navigate = useNavigate()
  const service = TrackerService()
  const notify = useNotify()
  const baseUrl = useConfigStore((s) => s.config?.API_URL)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [dialog, setDialog] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const { data, loading, reload } = useReport(
    () => service.getItems({ p: page, ps: pageSize }),
    [page, pageSize],
    { initial: { rows: [], meta: {} }, errorText: 'Gagal memuat item' }
  )
  const keyword = search.toLowerCase()
  const rows = (data?.rows || []).filter((r) =>
    `${r.name} ${r.code} ${r.category}`.toLowerCase().includes(keyword)
  )

  const exportFile = async (type, extension) => {
    try {
      downloadBlob(await service.exportItems(type, { search }), `export_tracker.${extension}`)
    } catch (error) {
      notify.error(error, 'Gagal export item')
    }
  }

  const remove = async () => {
    setDeleting(true)
    try {
      await service.removeItem(dialog.item.guid)
      notify.success('Data berhasil dihapus')
      setDialog(null)
      reload()
    } catch (error) {
      notify.error(error, 'Terjadi kesalahan saat menghapus data')
    }
    setDeleting(false)
  }

  const action = (title, Icon, kind, item, color) => (
    <Tooltip title={title}>
      <IconButton size="small" color={color} onClick={() => setDialog({ kind, item })}>
        <Icon size={18} />
      </IconButton>
    </Tooltip>
  )

  return (
    <PageShell
      title="Tracker Item"
      toolbar={
        <TextField
          size="small"
          placeholder="Cari nama, kode, kategori di halaman ini..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 320 }}
        />
      }
      actions={
        <>
          <Button onClick={() => exportFile('excel', 'xlsx')}>Excel</Button>
          <Button onClick={() => exportFile('pdf', 'pdf')}>PDF</Button>
          <Button
            variant="contained"
            startIcon={<IconPlus size={18} />}
            onClick={() => navigate('/tracker/items/create')}
          >
            Tambah Item
          </Button>
        </>
      }
    >
      <DataTable
        loading={loading}
        rows={rows}
        empty="Belum ada item"
        pagination={{
          page,
          pageSize,
          total: data?.meta?.totalCount ?? rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          { label: 'Kode', key: 'code' },
          { label: 'Nama Item', key: 'name' },
          { label: 'Kategori', key: 'category' },
          { label: 'Lokasi / Kandang', render: (r) => r.sub_location?.name || '-' },
          { label: 'Stok', align: 'right', render: (r) => `${angka(r.qty)} ${r.unit || ''}` },
          {
            label: 'Tags',
            render: (r) =>
              Array.isArray(r.tags) && r.tags.length ? (
                <Stack direction="row" gap={0.5} flexWrap="wrap">
                  {r.tags.map((tag) => (
                    <Chip key={tag} size="small" label={tag} />
                  ))}
                </Stack>
              ) : (
                '-'
              )
          },
          { label: 'Gambar', render: (r) => <PhotoThumb src={photoUrl(r.image, baseUrl)} /> },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Stack direction="row" justifyContent="center">
                {action('Mutasi / Pindah Fase', IconArrowsRightLeft, 'mutation', r, 'primary')}
                {action('Penyusutan / Afkir', IconMinus, 'writeOff', r, 'warning')}
                {action('Hapus', IconTrash, 'delete', r, 'error')}
              </Stack>
            )
          }
        ]}
      />
      {(dialog?.kind === 'mutation' || dialog?.kind === 'writeOff') && (
        <StockDialog
          kind={dialog.kind}
          item={dialog.item}
          onClose={() => setDialog(null)}
          onDone={reload}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Hapus Item"
          text={`Yakin ingin menghapus "${dialog.item.name}"?`}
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

export default TrackerItemsPage
