/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { IconUpload } from '@tabler/icons-react'
import SettingService from '@renderer/services/settingService'
import { today } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'

const takenToday = (file) =>
  new Date(file.lastModified).toDateString() === new Date().toDateString()

const orderNumber = () =>
  `OOO-${today().replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`

// Kamar status 6 dilaporkan rusak (out of order); selain itu diselesaikan pembersihannya
const RoomStatusDialog = ({ room, onClose, onDone }) => {
  const broken = room.status_id === 6
  const service = SettingService()
  const notify = useNotify()
  const [files, setFiles] = useState([])
  const [startDate, setStartDate] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!files.length || (broken && (!startDate || !notes.trim()))) {
      return notify.warning('Lengkapi foto dan isian terlebih dahulu')
    }
    if (!broken) {
      const invalid = files.filter(
        (f) => !['image/jpeg', 'image/png'].includes(f.type) || !takenToday(f)
      )
      if (invalid.length) {
        return notify.warning(
          `File tidak valid: ${invalid.map((f) => f.name).join(', ')}. Unggah foto JPG/PNG yang diambil hari ini.`
        )
      }
    }
    setBusy(true)
    try {
      const uploaded = []
      for (const file of files) uploaded.push(await service.uploadRoomPhoto(file))
      if (broken) {
        await service.reportRoomBroken({
          rooms_id: room.guid,
          no_order: orderNumber(),
          start_date: startDate,
          notes: notes.trim(),
          status_id: 6,
          file: uploaded
        })
      } else {
        await service.markRoomClean(room.guid, uploaded)
      }
      notify.success('Kamar berhasil diupdate')
      onDone()
    } catch (error) {
      notify.error(error, 'Gagal memperbarui kamar')
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} maxWidth="xs" fullWidth>
      <DialogTitle>
        {broken ? 'Out of Order' : 'Clean Up'} - Kamar {room.room_no}
      </DialogTitle>
      <DialogContent dividers>
        <Stack gap={2}>
          <Button component="label" variant="outlined" startIcon={<IconUpload size={18} />}>
            Pilih Foto
            <input
              hidden
              multiple
              type="file"
              accept="image/*"
              onChange={(e) => setFiles([...e.target.files])}
            />
          </Button>
          {files.map((file) => (
            <Typography key={file.name} variant="caption">
              {file.name} ({(file.size / 1024).toFixed(0)} KB)
            </Typography>
          ))}
          {broken && (
            <>
              <TextField
                type="date"
                label="Tanggal Mulai"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                multiline
                rows={2}
                label="Catatan Kerusakan"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={submit} disabled={busy}>
          {busy ? 'Mengunggah...' : 'Kirim'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default RoomStatusDialog
