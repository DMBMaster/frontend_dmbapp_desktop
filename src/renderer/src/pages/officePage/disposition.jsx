import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  MenuItem,
  Pagination,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import ArchiveService from '@renderer/services/archiveService'
import PageShell from '@renderer/components/shared/PageShell'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { FollowUpDialog, MailDetailDialog } from './dialogs'
import { DISPOSITION_STATUS, deadline } from './constants'

const DispositionPage = () => {
  const service = ArchiveService()
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const departments = useReport(() => service.getDepartments(), [], {
    initial: [],
    errorText: 'Gagal memuat departemen'
  })
  const { data, loading, reload } = useReport(
    () =>
      service.getDispositions({
        ...(department && { department_id: department }),
        ...(status && { status }),
        ...(search && { search }),
        p: page,
        ps: 12
      }),
    [department, status, search, page],
    { initial: { rows: [], meta: {} }, errorText: 'Gagal memuat disposisi' }
  )
  const rows = data?.rows || []
  const change = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  return (
    <PageShell
      title="Disposisi Surat"
      toolbar={
        <>
          <TextField
            size="small"
            placeholder="Cari disposisi..."
            value={search}
            onChange={(e) => change(setSearch)(e.target.value)}
            sx={{ minWidth: 260 }}
          />
          <TextField
            select
            size="small"
            label="Status"
            value={status}
            onChange={(e) => change(setStatus)(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">Semua Status</MenuItem>
            {Object.keys(DISPOSITION_STATUS).map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
        </>
      }
    >
      <Tabs
        value={department}
        onChange={(_e, v) => change(setDepartment)(v)}
        variant="scrollable"
        sx={{ mb: 2 }}
      >
        <Tab value="" label="Semua Departemen" />
        {(departments.data || []).map((d) => (
          <Tab key={d.id} value={d.id} label={d.name} />
        ))}
      </Tabs>
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : rows.length === 0 ? (
        <Typography color="text.secondary" textAlign="center" py={6}>
          Belum ada disposisi.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {rows.map((d) => {
            const due = deadline(d.due_date, d.status)
            return (
              <Grid key={d.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                  <Stack gap={1} height="100%">
                    <Stack direction="row" justifyContent="space-between" gap={1}>
                      <Typography fontWeight={700}>{d.department_name}</Typography>
                      <Chip size="small" color={DISPOSITION_STATUS[d.status]} label={d.status} />
                    </Stack>
                    {d.assigned_to_name && (
                      <Typography variant="body2">PIC: {d.assigned_to_name}</Typography>
                    )}
                    {d.mail && (
                      <Box
                        sx={{ cursor: 'pointer' }}
                        onClick={() => setDialog({ kind: 'detail', mail: d.mail })}
                      >
                        <Typography variant="body2" color="primary" fontWeight={700}>
                          {d.mail.mail_number}
                        </Typography>
                        <Typography variant="body2">{d.mail.title}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Asal: {d.mail.sender}
                        </Typography>
                      </Box>
                    )}
                    <Typography variant="body2" fontWeight={600}>
                      {d.instruction}
                    </Typography>
                    {d.notes && <Typography variant="body2">&quot;{d.notes}&quot;</Typography>}
                    <Stack direction="row" gap={1} alignItems="center">
                      <Typography variant="caption">Deadline: {d.due_date || '-'}</Typography>
                      {due && <Chip size="small" color={due[0]} label={due[1]} />}
                    </Stack>
                    {d.follow_up_notes && (
                      <Typography variant="body2" color="success.main">
                        {d.follow_up_notes}
                      </Typography>
                    )}
                    <Stack direction="row" gap={1} mt="auto">
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => setDialog({ kind: 'followUp', disposition: d })}
                      >
                        {d.status === 'Selesai' ? 'Edit Hasil' : 'Tindak Lanjuti'}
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
                  </Stack>
                </Paper>
              </Grid>
            )
          })}
        </Grid>
      )}
      {data?.meta?.pageCount > 1 && (
        <Stack alignItems="center" mt={2}>
          <Pagination count={data.meta.pageCount} page={page} onChange={(_e, v) => setPage(v)} />
        </Stack>
      )}
      {dialog?.kind === 'followUp' && (
        <FollowUpDialog
          disposition={dialog.disposition}
          onClose={() => setDialog(null)}
          onSaved={reload}
        />
      )}
      {dialog?.kind === 'detail' && (
        <MailDetailDialog
          mail={dialog.mail}
          onClose={() => setDialog(null)}
          onFollowUp={(disposition) => setDialog({ kind: 'followUp', disposition })}
        />
      )}
    </PageShell>
  )
}

export default DispositionPage
