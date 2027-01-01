/* eslint-disable react/prop-types */
import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip
} from '@mui/material'
import { IconEdit, IconKey, IconPlus, IconQrcode, IconTrash } from '@tabler/icons-react'
import { useDebounce } from '@uidotdev/usehooks'
import { QRCodeSVG } from 'qrcode.react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import SettingService from '@renderer/services/settingService'
import { outletId } from '@renderer/utils/format'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import RoomStatusDialog from './RoomStatusDialog'

const isActive = (v) => [true, 1, '1', 't', 'true'].includes(v)
const qrUrl = (room) =>
  `https://store.dnamurahbanget.com/outlet/${outletId()}/${room.guid || room.id}`

const emptyRoom = () => ({
  product_id: '',
  room_no: '',
  is_active: true,
  room_state: 'Bersih',
  fallback_pin: '',
  description: '',
  type: ''
})

// housekeeping: tampilan "Status Kamar" dengan aksi bersih-bersih dan out of order
const RoomSettingPage = ({ housekeeping = false }) => {
  const service = SettingService()
  const notify = useNotify()
  const category = localStorage.getItem('outletCategoryId')
  const isHotel = category === '1'
  const noun = category === '1' || category === '3' ? 'Kamar' : 'Meja'

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form, setForm] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [pinRoom, setPinRoom] = useState(null)
  const [need, setNeed] = useState('')
  const [qrRoom, setQrRoom] = useState(null)
  const [busy, setBusy] = useState(false)
  const [productId, setProductId] = useState('')
  const [statusAction, setStatusAction] = useState(null)
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading, reload } = useReport(
    () =>
      service.getRooms({
        p: page,
        ps: pageSize,
        outlet_id: outletId(),
        ...(keyword ? { search: keyword } : {}),
        ...(productId ? { product_id: productId } : {})
      }),
    [page, pageSize, keyword, productId],
    { errorText: `Gagal memuat data ${noun.toLowerCase()}` }
  )
  const products = useReport(
    async () => (await service.getRoomProducts(outletId()))?.data || [],
    [],
    { enabled: isHotel, initial: [], errorText: 'Gagal memuat produk kamar' }
  )

  const rows = [...(data?.data || [])].sort((a, b) => Number(a.room_no) - Number(b.room_no) || 0)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const run = async (action, message, done) => {
    setBusy(true)
    try {
      await action()
      notify.success(message)
      done()
    } catch (error) {
      notify.error(error, 'Proses gagal')
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    if (!form.room_no || !form.room_state) return notify.warning(`Nomor ${noun} wajib diisi`)
    const { guid, ...body } = form
    if (!body.product_id) delete body.product_id
    if (!body.type) delete body.type
    return run(
      () =>
        service.saveRoom(guid, {
          ...body,
          outlet_id: outletId(),
          ...(guid ? {} : { available: true })
        }),
      `Data ${noun.toLowerCase()} tersimpan`,
      () => {
        setForm(null)
        reload()
      }
    )
  }

  const requestPin = () => {
    if (!need.trim()) return notify.warning('Keperluan wajib diisi')
    let user = {}
    try {
      user = JSON.parse(localStorage.getItem('userLogin') || '{}')?.user || {}
    } catch {
      user = {}
    }
    return run(
      () =>
        service.requestRoomPin({
          room_id: pinRoom.id,
          type: 'once',
          is_guest: false,
          request_name: user.full_name,
          number: user.phone,
          outlet_name: localStorage.getItem('outletName'),
          name: `${new Date().toLocaleString()} ${need.trim()}`
        }),
      'PIN dikirim, silakan cek WhatsApp',
      () => setPinRoom(null)
    )
  }

  const printStandee = () => {
    const svg = renderToStaticMarkup(
      <QRCodeSVG xmlns="http://www.w3.org/2000/svg" value={qrUrl(qrRoom)} size={280} />
    )
    const subtitle = qrRoom.product?.product_name || qrRoom.type || ''
    printDocument(
      `QR ${noun} ${qrRoom.room_no}`,
      `<div style="max-width:440px;margin:0 auto;text-align:center;border:2px solid #4f46e5;border-radius:20px;padding:28px">
        <b style="color:#4f46e5;letter-spacing:1px">ROOM SERVICE &amp; BANTUAN TAMU</b>
        <h1 style="font-size:34px;margin:12px 0 4px">${noun} ${escapeHtml(qrRoom.room_no)}</h1>
        <div style="margin-bottom:16px">${escapeHtml(subtitle)}</div>
        ${svg}
        <p>Pesan Makanan &amp; Minuman • Komplain &amp; Maintenance • Rating &amp; Saran Tamu</p>
        <b>Arahkan Kamera HP Anda ke QR Code</b>
        <p style="color:#64748b">www.dmbapp.com</p>
      </div>`
    )
  }

  return (
    <PageShell
      title={housekeeping && noun === 'Kamar' ? 'Status Kamar' : `Data ${noun}`}
      toolbar={
        <>
          <TextField
            size="small"
            placeholder={`Cari nomor ${noun.toLowerCase()}`}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
          {housekeeping && isHotel && (
            <TextField
              select
              size="small"
              label="Tipe Kamar"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value)
                setPage(1)
              }}
              sx={{ minWidth: 220 }}
            >
              <MenuItem value="">Semua Tipe Kamar</MenuItem>
              {(products.data || []).map((p) => (
                <MenuItem key={p.guid} value={p.guid}>
                  {p.name || p.product_name}
                </MenuItem>
              ))}
            </TextField>
          )}
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setForm(emptyRoom())}
        >
          Tambah
        </Button>
      }
    >
      <DataTable
        columns={[
          ...(isHotel
            ? [{ label: 'Nama Produk', render: (r) => r.product?.product_name || '-' }]
            : []),
          { label: `Nomor ${noun}`, render: (r) => <b>{r.room_no}</b> },
          ...(isHotel ? [{ label: 'Kode', render: (r) => r.status?.code || '-' }] : []),
          { label: isHotel ? 'Status' : 'Kondisi', render: (r) => r.status?.name || '-' },
          {
            label: 'Aktif',
            render: (r) => (
              <Chip
                size="small"
                color={isActive(r.is_active) ? 'success' : 'default'}
                label={isActive(r.is_active) ? 'Aktif' : 'Tidak Aktif'}
              />
            )
          },
          ...(isHotel ? [{ label: 'Tipe', render: (r) => r.type || '-' }] : []),
          { label: 'Deskripsi', render: (r) => r.description || '-' },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <>
                {housekeeping && isHotel && [4, 6, 7].includes(r.status_id) && (
                  <Button
                    size="small"
                    variant="outlined"
                    color={r.status_id === 6 ? 'error' : 'success'}
                    onClick={() => setStatusAction(r)}
                    sx={{ mr: 1 }}
                  >
                    {r.status_id === 6 ? 'Out of Order' : 'Clean Up'}
                  </Button>
                )}
                <Tooltip title="Edit">
                  <IconButton
                    color="primary"
                    onClick={() =>
                      setForm({
                        guid: r.guid,
                        product_id: r.product?.guid || '',
                        room_no: r.room_no,
                        is_active: isActive(r.is_active),
                        room_state: r.room_state || 'Bersih',
                        fallback_pin: r.fallback_pin || '',
                        description: r.description || '',
                        type: r.type || ''
                      })
                    }
                  >
                    <IconEdit size={18} />
                  </IconButton>
                </Tooltip>
                {r.device_id && (
                  <Tooltip title="Minta PIN">
                    <IconButton
                      onClick={() => {
                        setNeed('')
                        setPinRoom(r)
                      }}
                    >
                      <IconKey size={18} />
                    </IconButton>
                  </Tooltip>
                )}
                <Tooltip title="QR Code">
                  <IconButton onClick={() => setQrRoom(r)}>
                    <IconQrcode size={18} />
                  </IconButton>
                </Tooltip>
                {!housekeeping && (
                  <Tooltip title="Hapus">
                    <IconButton color="error" onClick={() => setRemoving(r)}>
                      <IconTrash size={18} />
                    </IconButton>
                  </Tooltip>
                )}
              </>
            )
          }
        ]}
        rows={rows}
        loading={loading}
        pagination={{
          page,
          pageSize,
          total: Number(data?.meta?.totalCount) || rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />

      <Dialog open={Boolean(form)} onClose={() => !busy && setForm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {form?.guid ? 'Edit' : 'Tambah'} Data {noun}
        </DialogTitle>
        {form && (
          <DialogContent dividers>
            <Stack gap={2}>
              {isHotel && (
                <Autocomplete
                  options={products.data || []}
                  value={(products.data || []).find((p) => p.guid === form.product_id) || null}
                  onChange={(_e, v) => set({ product_id: v?.guid || '' })}
                  getOptionLabel={(p) => p.name || p.product_name || ''}
                  isOptionEqualToValue={(a, b) => a.guid === b.guid}
                  renderInput={(params) => <TextField {...params} label="Pilih Produk" />}
                />
              )}
              <TextField
                label={`Nomor ${noun}`}
                value={form.room_no}
                disabled={Boolean(form.guid)}
                onChange={(e) => set({ room_no: e.target.value })}
              />
              <TextField
                label="PIN Statis"
                value={form.fallback_pin}
                onChange={(e) => set({ fallback_pin: e.target.value })}
                helperText="Dipakai jika sistem utama sedang gangguan"
              />
              {isHotel && (
                <TextField
                  select
                  label="Jenis Kamar"
                  value={form.type}
                  disabled={Boolean(form.guid) && !housekeeping}
                  onChange={(e) => set({ type: e.target.value })}
                >
                  <MenuItem value="Smoking">Smoking</MenuItem>
                  <MenuItem value="Non Smoking">Non Smoking</MenuItem>
                </TextField>
              )}
              <TextField
                select
                label="Keadaan"
                value={form.room_state}
                disabled={Boolean(form.guid) && !housekeeping}
                onChange={(e) => set({ room_state: e.target.value })}
              >
                {['Bersih', 'Kotor', 'Blokir'].map((s) => (
                  <MenuItem key={s} value={s}>
                    {s}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Deskripsi (opsional)"
                value={form.description}
                disabled={Boolean(form.guid) && !housekeeping}
                onChange={(e) => set({ description: e.target.value })}
              />
              <TextField
                select
                label="Status"
                value={form.is_active ? 'true' : 'false'}
                onChange={(e) => set({ is_active: e.target.value === 'true' })}
              >
                <MenuItem value="true">Aktif</MenuItem>
                <MenuItem value="false">Tidak Aktif</MenuItem>
              </TextField>
            </Stack>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={save} disabled={busy}>
            {busy ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(pinRoom)}
        onClose={() => !busy && setPinRoom(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>
          Minta PIN {noun} {pinRoom?.room_no}
        </DialogTitle>
        <DialogContent dividers>
          <TextField
            fullWidth
            autoFocus
            label="Keperluan"
            value={need}
            onChange={(e) => setNeed(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPinRoom(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={requestPin} disabled={busy}>
            Minta PIN
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(qrRoom)} onClose={() => setQrRoom(null)} fullWidth maxWidth="xs">
        <DialogTitle align="center">
          QR Code {noun} {qrRoom?.room_no}
        </DialogTitle>
        {qrRoom && (
          <DialogContent dividers>
            <Box display="flex" justifyContent="center">
              <Box p={2} bgcolor="#fff">
                <QRCodeSVG value={qrUrl(qrRoom)} size={220} />
              </Box>
            </Box>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setQrRoom(null)}>Tutup</Button>
          <Button variant="contained" onClick={printStandee}>
            Cetak Standee
          </Button>
        </DialogActions>
      </Dialog>

      {statusAction && (
        <RoomStatusDialog
          room={statusAction}
          onClose={() => setStatusAction(null)}
          onDone={() => {
            setStatusAction(null)
            reload()
          }}
        />
      )}

      {removing && (
        <ConfirmDialog
          title={`Hapus ${noun}`}
          text={`${noun} ${removing.room_no} akan dihapus (soft delete) dan tidak bisa dipilih lagi.`}
          confirmLabel="Hapus"
          color="error"
          loading={busy}
          onConfirm={() =>
            run(
              () => service.deleteRoom(removing.guid),
              `Data ${noun.toLowerCase()} dihapus`,
              () => {
                setRemoving(null)
                reload()
              }
            )
          }
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}

export default RoomSettingPage
