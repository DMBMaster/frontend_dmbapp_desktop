/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Button,
  Chip,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import {
  IconEdit,
  IconEye,
  IconFileCheck,
  IconPaperclip,
  IconPlus,
  IconTrash
} from '@tabler/icons-react'
import ArchiveService from '@renderer/services/archiveService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { Stats } from '@renderer/pages/reportPage/shared/components'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { DispositionDialog, FollowUpDialog, MailDetailDialog, MailDialog } from './dialogs'
import { DISPOSITION_STATUS, MAIL_STATUS, TYPE_LABEL, URGENCY } from './constants'

const ADD_LABEL = {
  incoming: 'Catat Surat Masuk',
  outgoing: 'Buat Surat Keluar',
  document: 'Unggah Dokumen'
}

const MailPage = ({ type }) => {
  const service = ArchiveService()
  const notify = useNotify()
  const incoming = type === 'incoming'
  const isDocument = type === 'document'
  const [filters, setFilters] = useState({
    search: '',
    category_id: '',
    status: '',
    start_date: '',
    end_date: ''
  })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [dialog, setDialog] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const active = Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
  const { data, loading, reload } = useReport(
    () =>
      service.getMails({
        type,
        ...active,
        ps: pageSize,
        // Web mengirim halaman hanya di E-Arsip; di sini dikirim untuk semua daftar
        p: page
      }),
    [type, filters, page, pageSize],
    { initial: { rows: [], meta: {} }, errorText: 'Gagal memuat daftar surat' }
  )
  const categories = useReport(() => service.getCategories(type), [type], {
    initial: [],
    errorText: 'Gagal memuat kategori'
  })
  const summary = useReport(() => service.getSummary(), [type], {
    enabled: incoming,
    initial: {},
    errorText: 'Gagal memuat ringkasan'
  })
  const rows = data?.rows || []
  const total = data?.meta?.totalCount ?? rows.length

  const refresh = () => {
    reload()
    summary.reload()
    setDialog(null)
  }
  const setFilter = (key) => (e) => {
    setFilters((prev) => ({ ...prev, [key]: e.target.value }))
    setPage(1)
  }

  const remove = async () => {
    setDeleting(true)
    try {
      await service.removeMail(dialog.mail.id)
      notify.success('Data berhasil dihapus')
      refresh()
    } catch (error) {
      notify.error(error, 'Tidak dapat menghapus data')
    }
    setDeleting(false)
  }

  const action = (title, Icon, kind, mail, color) => (
    <Tooltip title={title}>
      <IconButton size="small" color={color} onClick={() => setDialog({ kind, mail })}>
        <Icon size={18} />
      </IconButton>
    </Tooltip>
  )

  const columns = [
    { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
    {
      label: 'Surat & Registrasi',
      render: (r) => (
        <>
          <Typography variant="body2" fontWeight={700} color="primary">
            {r.mail_number}
          </Typography>
          {r.agenda_number && (
            <Typography variant="caption" color="text.secondary" display="block">
              Agenda: {r.agenda_number}
            </Typography>
          )}
          {r.file_url && (
            <Chip
              size="small"
              icon={<IconPaperclip size={14} />}
              label="Lampiran"
              onClick={() => window.open(r.file_url, '_blank')}
            />
          )}
        </>
      )
    },
    {
      label: 'Pengirim & Penerima',
      render: (r) => (
        <>
          <Typography variant="body2" fontWeight={600}>
            {r.sender}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Ke: {r.recipient || '-'}
          </Typography>
        </>
      )
    },
    {
      label: 'Perihal & Kategori',
      render: (r) => (
        <Stack gap={0.5} alignItems="flex-start">
          <Typography variant="body2" fontWeight={600}>
            {r.title}
          </Typography>
          <Stack direction="row" gap={0.5}>
            <Chip size="small" label={r.category_name || 'Umum'} />
            {!isDocument && (
              <Chip size="small" color={URGENCY[r.urgency]} label={r.urgency || 'Biasa'} />
            )}
          </Stack>
        </Stack>
      )
    },
    {
      label: 'Tanggal',
      render: (r) => (
        <>
          {(incoming && r.received_date) || r.mail_date || '-'}
          {incoming && (
            <Typography variant="caption" color="text.secondary" display="block">
              Tgl Surat: {r.mail_date}
            </Typography>
          )}
        </>
      )
    },
    incoming && {
      label: 'Disposisi Departemen',
      render: (r) =>
        r.dispositions?.length ? (
          <Stack gap={0.5} alignItems="flex-start">
            {r.dispositions.map((d) => (
              <Chip
                key={d.id}
                size="small"
                color={DISPOSITION_STATUS[d.status]}
                label={`${d.department_name}: ${d.status}`}
              />
            ))}
          </Stack>
        ) : (
          <Typography variant="caption" color="text.secondary">
            Belum didisposisi
          </Typography>
        )
    },
    incoming && {
      label: 'Status',
      render: (r) => (
        <Chip size="small" color={MAIL_STATUS[r.status] || 'info'} label={r.status || 'Baru'} />
      )
    },
    {
      label: 'Aksi',
      align: 'center',
      render: (r) => (
        <Stack direction="row" justifyContent="center">
          {incoming &&
            action('Disposisi ke Departemen', IconFileCheck, 'disposition', r, 'warning')}
          {action('Lihat Detail', IconEye, 'detail', r, 'primary')}
          {!isDocument && action('Edit', IconEdit, 'form', r)}
          {action('Hapus', IconTrash, 'delete', r, 'error')}
        </Stack>
      )
    }
  ].filter(Boolean)

  return (
    <PageShell
      title={TYPE_LABEL[type]}
      toolbar={
        <>
          <TextField
            size="small"
            placeholder="Cari nomor, perihal, atau pengirim..."
            value={filters.search}
            onChange={setFilter('search')}
            sx={{ minWidth: 280 }}
          />
          <TextField
            select
            size="small"
            label="Kategori"
            value={filters.category_id}
            onChange={setFilter('category_id')}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">Semua Kategori</MenuItem>
            {(categories.data || []).map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>
          {incoming && (
            <TextField
              select
              size="small"
              label="Status"
              value={filters.status}
              onChange={setFilter('status')}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="">Semua Status</MenuItem>
              {Object.keys(MAIL_STATUS).map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          )}
          {!isDocument &&
            [
              ['start_date', 'Dari Tgl'],
              ['end_date', 'Sampai Tgl']
            ].map(([key, label]) => (
              <TextField
                key={key}
                type="date"
                size="small"
                label={label}
                value={filters[key]}
                onChange={setFilter(key)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ))}
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setDialog({ kind: 'form' })}
        >
          {ADD_LABEL[type]}
        </Button>
      }
    >
      {incoming && (
        <Stats
          items={[
            ['Total Surat Masuk', summary.data?.incoming_count || total],
            ['Disposisi Pending', summary.data?.disposition_pending || 0],
            ['Disposisi Selesai', summary.data?.disposition_completed || 0]
          ]}
        />
      )}
      <DataTable
        loading={loading}
        rows={rows}
        columns={columns}
        empty={`Belum ada data ${TYPE_LABEL[type]}`}
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
      {dialog?.kind === 'form' && (
        <MailDialog
          type={type}
          mail={dialog.mail}
          onClose={() => setDialog(null)}
          onSaved={refresh}
        />
      )}
      {dialog?.kind === 'disposition' && (
        <DispositionDialog mail={dialog.mail} onClose={() => setDialog(null)} onSaved={refresh} />
      )}
      {dialog?.kind === 'detail' && (
        <MailDetailDialog
          mail={dialog.mail}
          onClose={() => setDialog(null)}
          onFollowUp={(disposition) => setDialog({ kind: 'followUp', disposition })}
        />
      )}
      {dialog?.kind === 'followUp' && (
        <FollowUpDialog
          disposition={dialog.disposition}
          onClose={() => setDialog(null)}
          onSaved={refresh}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Hapus Data"
          text={`Yakin ingin menghapus ${dialog.mail.mail_number || dialog.mail.title}?`}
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

export default MailPage
