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
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconPaperclip, IconUpload } from '@tabler/icons-react'
import ArchiveService from '@renderer/services/archiveService'
import MediaService from '@renderer/services/mediaService'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { today } from '@renderer/utils/format'
import { DISPOSITION_STATUS, INSTRUCTIONS, MAIL_STATUS, TYPE_LABEL, URGENCY } from './constants'

const userName = () => {
  try {
    const user = JSON.parse(localStorage.getItem('userLogin'))?.user
    return user?.name || user?.full_name || user?.username
  } catch {
    return null
  }
}

const dateProps = { type: 'date', slotProps: { inputLabel: { shrink: true } } }

const Attachment = ({ url, name, onUploaded, onRemove }) => {
  const media = MediaService()
  const notify = useNotify()
  const [uploading, setUploading] = useState(false)

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await media.uploadReceipt(file)
      if (res.offline) notify.warning(res.message)
      else onUploaded(res.url, file)
    } catch (error) {
      notify.error(error, 'Gagal mengunggah file')
    }
    setUploading(false)
  }

  return url ? (
    <Stack direction="row" alignItems="center" gap={1}>
      <IconPaperclip size={18} />
      <Typography flex={1}>{name || 'File terlampir'}</Typography>
      <Button onClick={() => window.open(url, '_blank')}>Lihat File</Button>
      <Button color="error" onClick={onRemove}>
        Hapus
      </Button>
    </Stack>
  ) : (
    <Button
      component="label"
      variant="outlined"
      startIcon={<IconUpload size={18} />}
      disabled={uploading}
    >
      {uploading ? 'Mengunggah...' : 'Pilih File (PDF, JPG, PNG, DOCX)'}
      <input
        hidden
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
        onChange={(e) => upload(e.target.files[0])}
      />
    </Button>
  )
}

export const MailDialog = ({ type, mail, onClose, onSaved }) => {
  const service = ArchiveService()
  const notify = useNotify()
  const incoming = type === 'incoming'
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(() =>
    mail
      ? {
          ...mail,
          category_id: mail.category_id || '',
          mail_date: mail.mail_date || today(),
          received_date: mail.received_date || today()
        }
      : {
          type,
          mail_number: '',
          agenda_number: `AG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
          reference_number: '',
          title: '',
          sender: incoming ? '' : 'PT DMB (Manajemen)',
          recipient: type === 'outgoing' ? '' : 'Direksi / Manajemen PT DMB',
          mail_date: today(),
          received_date: today(),
          category_id: '',
          urgency: 'Biasa',
          security_level: 'Biasa',
          description: '',
          file_url: '',
          file_name: '',
          file_size: null,
          status: type === 'document' ? 'Diarsipkan' : 'Baru'
        }
  )
  const categories = useReport(() => service.getCategories(type), [type], {
    initial: [],
    errorText: 'Gagal memuat kategori'
  })
  const patch = (changes) => setForm((prev) => ({ ...prev, ...changes }))
  const field = (key, label, props = {}) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={form[key] ?? ''}
      onChange={(e) => patch({ [key]: e.target.value })}
      {...props}
    />
  )

  const submit = async () => {
    if (!form.mail_number?.trim()) return notify.warning('Nomor surat wajib diisi')
    if (!form.title?.trim()) return notify.warning('Perihal / judul wajib diisi')
    if (!form.sender?.trim() || !form.recipient?.trim()) {
      return notify.warning('Pengirim dan penerima wajib diisi')
    }
    setSaving(true)
    try {
      await service.saveMail(form, mail?.id)
      notify.success(mail ? 'Data diperbarui' : 'Dokumen berhasil didaftarkan')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan data surat')
      setSaving(false)
    }
  }

  const titles = {
    incoming: 'Catat Surat Masuk Baru',
    outgoing: 'Buat Surat Keluar Baru',
    document: 'Unggah Dokumen E-Arsip'
  }

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{mail ? 'Edit Data Surat' : titles[type]}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>{field('mail_number', 'Nomor Surat Resmi *')}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {field('agenda_number', 'Nomor Agenda / Registrasi')}
          </Grid>
          <Grid size={12}>{field('title', 'Perihal / Judul *')}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {field('sender', incoming ? 'Instansi / Pengirim *' : 'Departemen / Pembuat *')}
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {field('recipient', incoming ? 'Penerima Internal *' : 'Tujuan / Penerima *')}
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>{field('mail_date', 'Tanggal Surat', dateProps)}</Grid>
          {incoming && (
            <Grid size={{ xs: 12, sm: 6 }}>
              {field('received_date', 'Tanggal Diterima', dateProps)}
            </Grid>
          )}
          <Grid size={{ xs: 12, sm: 6 }}>
            {field('category_id', 'Kategori / Klasifikasi', {
              select: true,
              children: [
                <MenuItem key="" value="">
                  -- Pilih Kategori --
                </MenuItem>,
                ...(categories.data || []).map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))
              ]
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {field('urgency', 'Tingkat Kepentingan', {
              select: true,
              children: Object.keys(URGENCY).map((u) => (
                <MenuItem key={u} value={u}>
                  {u === 'Segera' ? 'Segera / Mendesak' : u}
                </MenuItem>
              ))
            })}
          </Grid>
          <Grid size={12}>
            {field('description', 'Ringkasan Isi / Catatan', { multiline: true, rows: 3 })}
          </Grid>
          <Grid size={12}>
            <Attachment
              url={form.file_url}
              name={form.file_name}
              onUploaded={(url, file) =>
                patch({ file_url: url, file_name: file.name, file_size: file.size })
              }
              onRemove={() => patch({ file_url: '', file_name: '', file_size: null })}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          {saving ? 'Menyimpan...' : 'Simpan Dokumen'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const DispositionDialog = ({ mail, onClose, onSaved }) => {
  const service = ArchiveService()
  const notify = useNotify()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(() => ({
    department_id: '',
    department_name: '',
    assigned_to_name: '',
    assigned_to_user_id: '',
    assigned_by_name: userName() || 'Pimpinan / Manajemen',
    instruction: INSTRUCTIONS[0],
    notes: '',
    due_date: today(3)
  }))
  const departments = useReport(() => service.getDepartments(), [], {
    initial: [],
    errorText: 'Gagal memuat departemen'
  })
  const employees = useReport(() => service.getEmployees(), [], {
    initial: [],
    errorText: 'Gagal memuat karyawan'
  })
  const patch = (changes) => setForm((prev) => ({ ...prev, ...changes }))
  const custom = form.instruction === 'Custom'

  const submit = async () => {
    if (!form.department_id) return notify.warning('Pilih departemen tujuan disposisi')
    if (custom && !form.notes.trim()) return notify.warning('Tuliskan instruksi khusus')
    setSaving(true)
    try {
      await service.createDisposition({ ...form, mail_id: mail.id, mail_guid: mail.guid })
      notify.success(`Surat didisposisikan ke ${form.department_name}`)
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal membuat lembar disposisi')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Lembar Disposisi
        <Typography variant="body2" color="text.secondary">
          {mail.mail_number} · {mail.title} · Pengirim: {mail.sender}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Stack gap={2}>
          <TextField
            select
            size="small"
            label="Departemen Tujuan"
            value={form.department_id}
            onChange={(e) =>
              patch({
                department_id: e.target.value,
                department_name: departments.data.find((d) => d.id === e.target.value)?.name || ''
              })
            }
          >
            {(departments.data || []).map((d) => (
              <MenuItem key={d.id} value={d.id}>
                {d.name}
              </MenuItem>
            ))}
          </TextField>
          <Autocomplete
            size="small"
            options={employees.data || []}
            loading={employees.loading}
            getOptionLabel={(o) => `${o.employee_name}${o.position ? ` (${o.position})` : ''}`}
            getOptionKey={(o) => o.guid || o.id}
            onChange={(_e, v) =>
              patch({
                assigned_to_name: v?.employee_name || '',
                assigned_to_user_id: v ? v.guid || String(v.id) : ''
              })
            }
            renderInput={(params) => (
              <TextField {...params} label="Staf / PIC Penanggung Jawab (opsional)" />
            )}
          />
          <TextField
            select
            size="small"
            label="Instruksi Pimpinan"
            value={form.instruction}
            onChange={(e) => patch({ instruction: e.target.value })}
          >
            {INSTRUCTIONS.map((i) => (
              <MenuItem key={i} value={i}>
                {i}
              </MenuItem>
            ))}
            <MenuItem value="Custom">Lainnya / Instruksi Khusus...</MenuItem>
          </TextField>
          <TextField
            multiline
            rows={2}
            label={custom ? 'Tuliskan Instruksi Khusus' : 'Catatan / Arahan Tambahan'}
            value={form.notes}
            onChange={(e) => patch({ notes: e.target.value })}
          />
          <TextField
            size="small"
            label="Tenggat Waktu"
            value={form.due_date}
            onChange={(e) => patch({ due_date: e.target.value })}
            {...dateProps}
          />
          <TextField
            size="small"
            label="Pemberi Disposisi"
            value={form.assigned_by_name}
            onChange={(e) => patch({ assigned_by_name: e.target.value })}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          {saving ? 'Menyimpan...' : 'Kirim Disposisi'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const FollowUpDialog = ({ disposition, onClose, onSaved }) => {
  const service = ArchiveService()
  const notify = useNotify()
  const [status, setStatus] = useState(
    disposition.status === 'Belum Diproses' ? 'Sedang Diproses' : disposition.status
  )
  const [notes, setNotes] = useState(disposition.follow_up_notes || '')
  const [attachment, setAttachment] = useState(disposition.follow_up_attachment || '')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!notes.trim()) return notify.warning('Isi keterangan hasil tindak lanjut')
    setSaving(true)
    try {
      await service.followUp(disposition.id, {
        status,
        follow_up_notes: notes,
        follow_up_attachment: attachment
      })
      notify.success(`Status disposisi diubah menjadi "${status}"`)
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal memperbarui tindak lanjut')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Tindak Lanjut Disposisi
        <Typography variant="body2" color="text.secondary">
          {disposition.department_name} · {disposition.instruction}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Stack gap={2}>
          {disposition.mail && (
            <Typography variant="body2">
              Surat: <b>{disposition.mail.mail_number}</b> - {disposition.mail.title}
            </Typography>
          )}
          {disposition.notes && <Typography variant="body2">{disposition.notes}</Typography>}
          <TextField
            select
            size="small"
            label="Status Tindak Lanjut"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {Object.keys(DISPOSITION_STATUS).map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            multiline
            rows={4}
            label="Hasil Tindak Lanjut"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <Attachment
            url={attachment}
            name="Lampiran tindak lanjut"
            onUploaded={(url) => setAttachment(url)}
            onRemove={() => setAttachment('')}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button variant="contained" disabled={saving} onClick={submit}>
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export const MailDetailDialog = ({ mail, onClose, onFollowUp }) => (
  <Dialog open onClose={onClose} maxWidth="md" fullWidth>
    <DialogTitle>
      {mail.title}
      <Typography variant="body2" color="text.secondary">
        Agenda: {mail.agenda_number || '-'} · Nomor Surat: {mail.mail_number}
      </Typography>
    </DialogTitle>
    <DialogContent dividers>
      <Stack direction="row" gap={1} mb={2} flexWrap="wrap">
        <Chip size="small" variant="outlined" label={TYPE_LABEL[mail.type] || 'E-Arsip'} />
        <Chip size="small" label={mail.category_name || 'Surat Resmi'} />
        <Chip size="small" color={URGENCY[mail.urgency]} label={mail.urgency || 'Biasa'} />
        <Chip size="small" color={MAIL_STATUS[mail.status]} label={mail.status || '-'} />
      </Stack>
      <Typography>Pengirim: {mail.sender}</Typography>
      <Typography>Penerima: {mail.recipient}</Typography>
      <Typography>Tanggal Surat: {mail.mail_date || '-'}</Typography>
      {mail.description && (
        <Typography mt={2} whiteSpace="pre-line">
          {mail.description}
        </Typography>
      )}
      {mail.file_url && (
        <Button
          sx={{ mt: 1 }}
          startIcon={<IconPaperclip size={18} />}
          onClick={() => window.open(mail.file_url, '_blank')}
        >
          {mail.file_name || 'Dokumen Lampiran'}
        </Button>
      )}
      {mail.dispositions?.length > 0 && (
        <Stack gap={1.5} mt={2}>
          <Typography variant="h6">Riwayat Disposisi</Typography>
          {mail.dispositions.map((d) => (
            <Paper key={d.id} variant="outlined" sx={{ p: 1.5 }}>
              <Stack direction="row" justifyContent="space-between" gap={1}>
                <Typography fontWeight={700}>
                  {d.department_name}
                  {d.assigned_to_name && ` · PIC: ${d.assigned_to_name}`}
                </Typography>
                <Chip size="small" color={DISPOSITION_STATUS[d.status]} label={d.status} />
              </Stack>
              <Typography variant="body2">Instruksi: {d.instruction}</Typography>
              {d.notes && <Typography variant="body2">Catatan: {d.notes}</Typography>}
              <Typography variant="caption" color="text.secondary">
                Deadline: {d.due_date || '-'} · Dari: {d.assigned_by_name || 'Pimpinan'}
              </Typography>
              {d.follow_up_notes && (
                <Typography variant="body2" mt={0.5}>
                  Tindak lanjut: {d.follow_up_notes}
                </Typography>
              )}
              <Stack direction="row" gap={1}>
                <Button size="small" onClick={() => onFollowUp({ ...d, mail })}>
                  {d.status === 'Selesai' ? 'Edit Tindak Lanjut' : 'Update Tindak Lanjut'}
                </Button>
                {d.follow_up_attachment && (
                  <Button
                    size="small"
                    onClick={() => window.open(d.follow_up_attachment, '_blank')}
                  >
                    Lampiran
                  </Button>
                )}
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Tutup</Button>
    </DialogActions>
  </Dialog>
)
