import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography
} from '@mui/material'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import TrackerService from '@renderer/services/trackerService'
import PageShell from '@renderer/components/shared/PageShell'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import FormDialog from './FormDialog'

const when = (value) =>
  value ? new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-'

const TrackerTasksPage = () => {
  const service = TrackerService()
  const notify = useNotify()
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState(null)
  const { data, loading, reload } = useReport(() => service.getTasks(), [], {
    initial: [],
    errorText: 'Gagal memuat tugas'
  })
  const items = useReport(async () => (await service.getItems({ ps: 100 })).rows, [], {
    enabled: adding,
    initial: [],
    errorText: 'Gagal memuat item'
  })
  const locations = useReport(() => service.getSubLocations(), [], {
    enabled: adding,
    initial: [],
    errorText: 'Gagal memuat sub-lokasi'
  })
  const tasks = data || []

  const run = async (request, message) => {
    try {
      await request
      notify.success(message)
      reload()
    } catch (error) {
      notify.error(error, 'Gagal memperbarui tugas')
    }
  }

  const options = (rows) => (rows || []).map((r) => [r.id, r.name])

  return (
    <PageShell
      title="Jadwal & Perawatan"
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setAdding(true)}
        >
          Buat Jadwal
        </Button>
      }
    >
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : tasks.length === 0 ? (
        <Typography color="text.secondary" textAlign="center" py={6}>
          Belum ada jadwal.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {tasks.map((task) => (
            <Grid key={task.guid} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Stack gap={1} height="100%">
                  <Stack direction="row" justifyContent="space-between" gap={1}>
                    <Typography fontWeight={700}>{task.title}</Typography>
                    <Chip
                      size="small"
                      color={task.status === 'DONE' ? 'success' : 'warning'}
                      label={task.status === 'DONE' ? 'Selesai' : 'Pending'}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {task.description || 'Tidak ada deskripsi'}
                  </Typography>
                  <Typography variant="body2">Tenggat: {when(task.due_date)}</Typography>
                  {task.tracker_item && (
                    <Typography variant="body2">Item: {task.tracker_item.name}</Typography>
                  )}
                  {task.sub_location && (
                    <Typography variant="body2">Lokasi: {task.sub_location.name}</Typography>
                  )}
                  <Stack direction="row" justifyContent="flex-end" gap={1} mt="auto">
                    {task.status === 'PENDING' && (
                      <Button
                        size="small"
                        color="success"
                        onClick={() =>
                          run(
                            service.updateTask(task.guid, { status: 'DONE' }),
                            'Tugas ditandai selesai'
                          )
                        }
                      >
                        Tandai Selesai
                      </Button>
                    )}
                    <IconButton size="small" color="error" onClick={() => setRemoving(task)}>
                      <IconTrash size={18} />
                    </IconButton>
                  </Stack>
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
      {adding && (
        <FormDialog
          title="Buat Jadwal Baru"
          fields={[
            { key: 'title', label: 'Judul Tugas (Misal: Vaksinasi)', required: true },
            { key: 'due_date', label: 'Tanggal & Waktu', type: 'datetime-local', required: true },
            { key: 'tracker_item_id', label: 'Terkait Item', options: options(items.data) },
            { key: 'sub_location_id', label: 'Terkait Lokasi', options: options(locations.data) },
            { key: 'description', label: 'Catatan Tambahan', type: 'multiline' }
          ]}
          success="Tugas berhasil ditambahkan"
          onSubmit={service.createTask}
          onDone={reload}
          onClose={() => setAdding(false)}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Hapus Tugas"
          text={`Hapus tugas "${removing.title}"?`}
          confirmLabel="Hapus"
          color="error"
          onConfirm={() => {
            run(service.removeTask(removing.guid), 'Tugas dihapus')
            setRemoving(null)
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </PageShell>
  )
}

export default TrackerTasksPage
