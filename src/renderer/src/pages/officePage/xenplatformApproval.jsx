/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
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
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { IconCheck, IconEye, IconX } from '@tabler/icons-react'
import { useDebounce } from '@uidotdev/usehooks'
import DataTable from '@renderer/components/shared/DataTable'
import PageShell from '@renderer/components/shared/PageShell'
import { Stats } from '@renderer/pages/reportPage/shared/components'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import OfficeService from '@renderer/services/officeService'
import { tanggal } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const STATUS = {
  PENDING: ['Menunggu', 'warning'],
  APPROVED: ['Disetujui', 'success'],
  REJECTED: ['Ditolak', 'error']
}

const StatusChip = ({ status }) => {
  const [label, color] = STATUS[status] || [status || '-', 'default']
  return <Chip size="small" label={label} color={color} />
}

const DETAIL = [
  ['Nama Bisnis', 'business_name'],
  ['Jenis Bisnis', 'business_type'],
  ['Outlet', 'outlet_name'],
  ['Outlet ID', 'outlet_id'],
  ['Penanggung Jawab', 'owner_name'],
  ['Telepon', 'phone'],
  ['Email', 'email'],
  ['Alamat', 'address'],
  ['Jenis Identitas', 'identity_type'],
  ['Nomor Identitas', 'identity_number'],
  ['Bank', 'bank_name'],
  ['Nomor Rekening', 'bank_account_number'],
  ['Atas Nama', 'bank_account_holder'],
  ['Sub-Account Xendit', 'sub_account_id'],
  ['Tipe Sub-Account', 'sub_account_type'],
  ['Disetujui Oleh', 'approved_by'],
  ['Catatan', 'notes']
]

// mode: 'detail' | 'approve' | 'reject'
const ApplicationDialog = ({ app, mode, onClose, onDone }) => {
  const service = OfficeService()
  const notify = useNotify()
  const [subId, setSubId] = useState(app.sub_account_id || '')
  const [subType, setSubType] = useState(app.sub_account_type || 'MANAGED')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const approve = mode === 'approve'

  const submit = async () => {
    if (!approve && !notes.trim()) return notify.warning('Alasan penolakan wajib diisi')
    setBusy(true)
    try {
      if (approve) {
        await service.approveApplication(app.id, {
          sub_account_id: subId.trim() || undefined,
          sub_account_type: subType,
          notes: notes.trim() || undefined
        })
      } else {
        await service.rejectApplication(app.id, { notes: notes.trim() })
      }
      notify.success(approve ? 'Pengajuan disetujui' : 'Pengajuan ditolak')
      onDone()
      onClose()
    } catch (error) {
      notify.error(error, approve ? 'Gagal menyetujui pengajuan' : 'Gagal menolak pengajuan')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} fullWidth maxWidth="sm">
      <DialogTitle>
        {mode === 'detail'
          ? 'Detail Pengajuan Akun Pembayaran'
          : approve
            ? 'Setujui & Buat Sub-Account Xendit'
            : 'Tolak Pengajuan / Minta Revisi'}
      </DialogTitle>
      <DialogContent dividers>
        {mode === 'detail' ? (
          <Stack gap={1}>
            <Box>
              <StatusChip status={app.status} />
            </Box>
            {DETAIL.filter(([, key]) => app[key]).map(([label, key]) => (
              <Box key={key} display="flex" gap={2}>
                <Typography color="text.secondary" minWidth={160}>
                  {label}
                </Typography>
                <Typography sx={{ wordBreak: 'break-word' }}>{app[key]}</Typography>
              </Box>
            ))}
          </Stack>
        ) : (
          <Stack gap={2}>
            <Typography>
              {approve
                ? `Sistem akan membuatkan Sub-Account resmi di Xendit untuk ${app.business_name}.`
                : `Pengajuan ${app.business_name} akan ditolak dan merchant diminta memperbaiki data.`}
            </Typography>
            {approve && (
              <>
                <TextField
                  select
                  label="Tipe Sub-Account"
                  value={subType}
                  onChange={(e) => setSubType(e.target.value)}
                  helperText="MANAGED: akun dikelola oleh DMB (default)"
                >
                  <MenuItem value="MANAGED">MANAGED</MenuItem>
                  <MenuItem value="OWNED">OWNED</MenuItem>
                </TextField>
                <TextField
                  label="Sub-Account ID manual (opsional)"
                  value={subId}
                  onChange={(e) => setSubId(e.target.value)}
                  helperText="Kosongkan agar dibuat otomatis lewat API Xendit"
                />
              </>
            )}
            <TextField
              multiline
              rows={3}
              label={approve ? 'Catatan (opsional)' : 'Alasan penolakan'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              helperText={approve ? '' : 'Catatan ini ditampilkan ke merchant'}
            />
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          {mode === 'detail' ? 'Tutup' : 'Batal'}
        </Button>
        {mode !== 'detail' && (
          <Button
            variant="contained"
            color={approve ? 'success' : 'error'}
            onClick={submit}
            disabled={busy}
          >
            {busy ? 'Memproses...' : approve ? 'Setujui & Aktifkan' : 'Kirim Penolakan'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

const XenplatformApprovalPage = () => {
  const service = OfficeService()
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selected, setSelected] = useState(null)
  const term = useDebounce(search, 500)

  const { data, loading, reload } = useReport(
    async () => {
      const res = await service.getApplications({ p: page, ps: pageSize, status, search: term })
      const rows = Array.isArray(res?.data) ? res.data : []
      return { rows, summary: res?.summary || {}, total: res?.meta?.totalCount ?? rows.length }
    },
    [status, term, page, pageSize],
    { initial: { rows: [], summary: {}, total: 0 }, errorText: 'Gagal memuat pengajuan' }
  )

  const action = (title, Icon, mode, app, color) => (
    <Tooltip title={title}>
      <IconButton size="small" color={color} onClick={() => setSelected({ app, mode })}>
        <Icon size={18} />
      </IconButton>
    </Tooltip>
  )

  return (
    <PageShell
      title="Persetujuan Payment Gateway"
      toolbar={
        <TextField
          size="small"
          label="Cari bisnis, outlet, PIC, email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          sx={{ minWidth: 300 }}
        />
      }
    >
      <Stats
        items={[
          ['Total', data.summary.total ?? 0],
          ['Menunggu', data.summary.pending ?? 0, null, 'warning.main'],
          ['Disetujui', data.summary.approved ?? 0, null, 'success.main'],
          ['Ditolak', data.summary.rejected ?? 0, null, 'error.main']
        ]}
      />
      <Tabs
        value={status}
        onChange={(_, value) => {
          setStatus(value)
          setPage(1)
        }}
        sx={{ mb: 1 }}
      >
        <Tab value="ALL" label="Semua" />
        {Object.entries(STATUS).map(([key, [label]]) => (
          <Tab key={key} value={key} label={label} />
        ))}
      </Tabs>
      <DataTable
        loading={loading}
        rows={data.rows}
        rowKey={(row) => row.id}
        empty="Tidak ada pengajuan"
        pagination={{ page, pageSize, total: data.total, onPage: setPage, onPageSize: setPageSize }}
        columns={[
          { label: 'Bisnis', key: 'business_name' },
          { label: 'Outlet', render: (row) => row.outlet_name || '-' },
          { label: 'Kontak', render: (row) => `${row.phone || '-'} • ${row.email || '-'}` },
          {
            label: 'Rekening',
            render: (row) => `${row.bank_name || ''} ${row.bank_account_number || '-'}`
          },
          { label: 'Tanggal', render: (row) => tanggal(row.created_at) },
          { label: 'Status', render: (row) => <StatusChip status={row.status} /> },
          {
            label: 'Aksi',
            align: 'right',
            render: (row) => (
              <Box whiteSpace="nowrap">
                {action('Detail', IconEye, 'detail', row)}
                {row.status === 'PENDING' && (
                  <>
                    {action('Setujui', IconCheck, 'approve', row, 'success')}
                    {action('Tolak', IconX, 'reject', row, 'error')}
                  </>
                )}
              </Box>
            )
          }
        ]}
      />
      {selected && (
        <ApplicationDialog {...selected} onClose={() => setSelected(null)} onDone={reload} />
      )}
    </PageShell>
  )
}

export default XenplatformApprovalPage
