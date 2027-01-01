import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { renderToStaticMarkup } from 'react-dom/server'
import { QRCodeSVG } from 'qrcode.react'
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import {
  IconBrandWhatsapp,
  IconEdit,
  IconEye,
  IconEyeOff,
  IconFileExport,
  IconFileImport,
  IconMail,
  IconMapPin,
  IconPlus,
  IconPrinter,
  IconQrcode,
  IconTrash
} from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import OperationService from '@renderer/services/operationService'
import { outletId } from '@renderer/utils/format'
import { escapeHtml, printDocument } from '@renderer/utils/printDocument'
import { downloadBlob, useNotify } from '@renderer/utils/useNotify'
import { timeDebounce } from '@renderer/utils/config'

const SORTS = [
  ['createdAt', 'Tanggal Dibuat'],
  ['full_name', 'Nama'],
  ['phone', 'Nomor HP'],
  ['email', 'Email'],
  ['city', 'Kota'],
  ['updated_at', 'Tanggal Diperbarui']
]

// Data sensitif disamarkan sampai dibuka, sama seperti di web
const mask = (value, head, tail) => {
  const s = String(value)
  if (s.length <= 6) return '*'.repeat(s.length)
  return `${s.slice(0, head)}${'*'.repeat(Math.max(3, s.length - head - tail))}${s.slice(-tail)}`
}
const maskEmail = (value) => {
  const [user, domain] = String(value).split('@')
  if (!domain) return `${user.slice(0, 2)}****`
  return `${user.length <= 2 ? `${user[0]}***` : `${user.slice(0, 2)}***${user.slice(-1)}`}@${domain}`
}

const whatsappUrl = (customer) => {
  const digits = String(customer.phone).replace(/\D/g, '')
  const number = digits.startsWith('62') ? digits : `62${digits.replace(/^0/, '')}`
  const outlet = localStorage.getItem('outletName') || 'DMB'
  const text = `Halo Kak ${customer.full_name || ''}, salam dari ${outlet}! Ada yang bisa kami bantu?`
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

// eslint-disable-next-line react/prop-types
const Action = ({ title, onClick, color, children }) => (
  <Tooltip title={title}>
    <IconButton size="small" color={color} onClick={onClick}>
      {children}
    </IconButton>
  </Tooltip>
)

export const CustomerPage = () => {
  const navigate = useNavigate()
  const notify = useNotify()
  const service = OperationService()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [sort, setSort] = useState('full_name')
  const [direction, setDirection] = useState('DESC')
  const [selected, setSelected] = useState({})
  const [revealed, setRevealed] = useState({})
  const [qr, setQr] = useState(null)
  const [removing, setRemoving] = useState(null)
  const request = useRef(0)
  const fileRef = useRef(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(search.trim())
      setPage(1)
    }, timeDebounce)
    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(async () => {
    const id = ++request.current
    setLoading(true)
    try {
      const res = await service.getCustomers({
        p: page,
        ps: pageSize,
        outlet_id: outletId(),
        ob: sort,
        d: direction,
        ...(term ? { search: term } : {})
      })
      if (id !== request.current) return
      setRows(res.data || [])
      setTotal(res.meta?.totalCount || 0)
    } catch (error) {
      if (id === request.current) notify.error(error, 'Gagal memuat data pelanggan')
    } finally {
      if (id === request.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, sort, direction, term])

  useEffect(() => {
    load()
  }, [load])

  const chosen = Object.values(selected)
  const isOpen = (row) => term.length >= 2 || revealed[row.id]
  const allChecked = rows.length > 0 && rows.every((r) => selected[r.id])

  const toggle = (row) =>
    setSelected(({ [row.id]: current, ...rest }) => (current ? rest : { ...rest, [row.id]: row }))

  const toggleAll = () =>
    setSelected((prev) => {
      const next = { ...prev }
      rows.forEach((r) => {
        if (allChecked) delete next[r.id]
        else next[r.id] = r
      })
      return next
    })

  const run = async (task, fallback) => {
    setBusy(true)
    try {
      await task()
    } catch (error) {
      notify.error(error, fallback)
    } finally {
      setBusy(false)
    }
  }

  const printQr = () => {
    const cells = chosen.map(
      (c) => `<div style="width:25%;text-align:center;margin-bottom:16px;break-inside:avoid">
        ${renderToStaticMarkup(<QRCodeSVG value={String(c.id)} size={140} />)}
        <div style="font-size:10px">${escapeHtml(c.full_name || 'N/A')}</div>
        <div style="font-size:8px">${escapeHtml(c.outlet_name || 'N/A')}</div>
      </div>`
    )
    printDocument(
      'QR Code Pelanggan',
      `<div style="display:flex;flex-wrap:wrap">${cells.join('')}</div>`
    )
  }

  const columns = [
    {
      key: 'select',
      label: <Checkbox size="small" checked={allChecked} onChange={toggleAll} />,
      render: (r) => (
        <Checkbox size="small" checked={Boolean(selected[r.id])} onChange={() => toggle(r)} />
      )
    },
    { label: 'Outlet', key: 'outlet_name' },
    { label: 'Kode', key: 'code' },
    { label: 'Nama', render: (r) => <b>{r.full_name}</b> },
    {
      label: 'Nomor HP / WA',
      render: (r) => (r.phone ? (isOpen(r) ? r.phone : mask(r.phone, 4, 3)) : '-')
    },
    {
      label: 'Identitas',
      render: (r) =>
        r.no_identity
          ? `${r.type_identity || ''} ${isOpen(r) ? r.no_identity : mask(r.no_identity, 4, 4)}`
          : r.type_identity || '-'
    },
    {
      label: 'Email',
      render: (r) => (r.email ? (isOpen(r) ? r.email : maskEmail(r.email)) : '-')
    },
    {
      label: 'Alamat / Kota',
      render: (r) => [r.address, r.city].filter(Boolean).join(', ') || '-'
    },
    {
      label: 'Lokasi',
      render: (r) =>
        r.lat && r.long ? (
          <Action
            title={`${r.lat}, ${r.long} (radius ${r.radius ?? '-'})`}
            color="primary"
            onClick={() =>
              window.open(`https://www.google.com/maps?q=${r.lat},${r.long}`, '_blank')
            }
          >
            <IconMapPin size={18} />
          </Action>
        ) : (
          '-'
        )
    },
    {
      label: 'Aksi',
      render: (r) => (
        <Box display="flex">
          <Action
            title={isOpen(r) ? 'Samarkan data sensitif' : 'Intip data lengkap'}
            onClick={() => setRevealed((p) => ({ ...p, [r.id]: !p[r.id] }))}
          >
            {isOpen(r) ? <IconEyeOff size={18} /> : <IconEye size={18} />}
          </Action>
          {r.phone && (
            <Action
              title="Chat WhatsApp"
              color="success"
              onClick={() => window.open(whatsappUrl(r), '_blank')}
            >
              <IconBrandWhatsapp size={18} />
            </Action>
          )}
          {r.email && (
            <Action
              title="Kirim Email"
              color="info"
              onClick={() =>
                window.open(
                  `mailto:${r.email}?subject=${encodeURIComponent(`Informasi dari ${localStorage.getItem('outletName') || 'DMB'}`)}`,
                  '_blank'
                )
              }
            >
              <IconMail size={18} />
            </Action>
          )}
          <Action title="QR Code" onClick={() => setQr(r)}>
            <IconQrcode size={18} />
          </Action>
          <Action title="Edit" color="primary" onClick={() => navigate(`/customers/edit/${r.id}`)}>
            <IconEdit size={18} />
          </Action>
          <Action title="Hapus" color="error" onClick={() => setRemoving(r)}>
            <IconTrash size={18} />
          </Action>
        </Box>
      )
    }
  ]

  return (
    <PageShell
      title="Data Pelanggan"
      toolbar={
        <>
          <TextField
            size="small"
            label="Cari pelanggan (min 2 huruf membuka samaran)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 320 }}
          />
          <TextField
            select
            size="small"
            label="Urutkan"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            sx={{ minWidth: 170 }}
          >
            {SORTS.map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Urutan"
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            sx={{ minWidth: 110 }}
          >
            <MenuItem value="ASC">A → Z</MenuItem>
            <MenuItem value="DESC">Z → A</MenuItem>
          </TextField>
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => navigate('/customers/add')}
        >
          Tambah Pelanggan
        </Button>
      }
    >
      <Stack direction="row" gap={1} mb={2} flexWrap="wrap">
        <Button
          variant="outlined"
          startIcon={<IconFileExport size={16} />}
          disabled={busy}
          onClick={() =>
            run(
              async () => downloadBlob(await service.exportCustomers(), 'data_pelanggan.xlsx'),
              'Gagal export pelanggan'
            )
          }
        >
          Export Semua
        </Button>
        <Button
          variant="outlined"
          disabled={busy || !chosen.length}
          onClick={() =>
            run(
              async () =>
                downloadBlob(
                  await service.exportSelectedCustomers(chosen.map((c) => c.id)),
                  'data_pelanggan.xlsx'
                ),
              'Gagal export pelanggan'
            )
          }
        >
          Export Terpilih ({chosen.length})
        </Button>
        <Button
          variant="outlined"
          startIcon={<IconPrinter size={16} />}
          disabled={!chosen.length}
          onClick={printQr}
        >
          Cetak QR Terpilih
        </Button>
        <Button
          variant="outlined"
          startIcon={<IconFileImport size={16} />}
          disabled={busy}
          onClick={() => fileRef.current.click()}
        >
          Import Data
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            run(async () => {
              await service.importCustomers(file)
              notify.success('Data berhasil diimpor')
              load()
            }, 'Gagal import pelanggan')
          }}
        />
      </Stack>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />

      {qr && (
        <Dialog open onClose={() => setQr(null)}>
          <DialogTitle>QR Code - {qr.full_name}</DialogTitle>
          <DialogContent>
            <Box bgcolor="#fff" p={2} display="flex" justifyContent="center">
              <QRCodeSVG value={String(qr.id)} size={280} />
            </Box>
            <Typography textAlign="center" variant="caption" display="block" mt={1}>
              {qr.code}
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setQr(null)}>Tutup</Button>
          </DialogActions>
        </Dialog>
      )}

      {removing && (
        <ConfirmDialog
          title="Hapus Pelanggan"
          text={`Yakin menghapus data pelanggan ${removing.full_name}?`}
          color="error"
          confirmLabel="Hapus"
          loading={busy}
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            run(async () => {
              await service.deleteCustomer(removing.id)
              setSelected((prev) => {
                const next = { ...prev }
                delete next[removing.id]
                return next
              })
              setRemoving(null)
              notify.success('Pelanggan dihapus')
              load()
            }, 'Gagal menghapus pelanggan')
          }
        />
      )}
    </PageShell>
  )
}
