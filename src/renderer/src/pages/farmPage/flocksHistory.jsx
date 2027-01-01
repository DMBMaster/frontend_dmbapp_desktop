import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Chip, Stack } from '@mui/material'
import PoultryService from '@renderer/services/poultryService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, tanggal } from '@renderer/utils/format'
import { HarvestDialog, ReceiptDialog } from './harvestDialogs'
import { isActive, population } from './utils'

const FarmFlocksHistoryPage = () => {
  const navigate = useNavigate()
  const service = PoultryService()
  const notify = useNotify()
  const [dialog, setDialog] = useState(null)
  const { data, loading, reload } = useReport(() => service.getFlocks(), [], {
    initial: [],
    errorText: 'Gagal memuat riwayat batch'
  })

  const toggle = async () => {
    const { flock } = dialog
    setDialog(null)
    const status = isActive(flock) ? 'completed' : 'active'
    try {
      await service.setFlockStatus(flock.id, status)
      notify.success(
        `Status Batch #${flock.id} menjadi ${status === 'active' ? 'Aktif' : 'Selesai/Panen'}`
      )
      reload()
    } catch (error) {
      notify.error(error, 'Gagal mengubah status batch')
    }
  }

  return (
    <PageShell
      title="Riwayat Batch (Chick In)"
      actions={
        <>
          <Button onClick={reload}>Segarkan</Button>
          <Button variant="contained" onClick={() => navigate('/farm/chick-in')}>
            Chick In
          </Button>
        </>
      }
    >
      <DataTable
        loading={loading}
        rows={data || []}
        empty="Belum ada batch"
        columns={[
          { label: 'ID Batch', render: (r) => `#${r.id}` },
          { label: 'Tanggal Mulai', render: (r) => tanggal(r.start_date) },
          { label: 'Populasi Awal', align: 'right', render: (r) => angka(r.initial_population) },
          { label: 'Sisa Populasi', align: 'right', render: (r) => angka(population(r)) },
          {
            label: 'Status',
            align: 'center',
            render: (r) => (
              <Chip
                size="small"
                color={isActive(r) ? 'success' : 'default'}
                label={isActive(r) ? 'Aktif' : 'Panen / Selesai'}
              />
            )
          },
          { label: 'Dibuat', render: (r) => tanggal(r.created_at) },
          {
            label: 'Aksi',
            align: 'center',
            render: (r) => (
              <Stack direction="row" gap={0.5} justifyContent="center" flexWrap="wrap">
                <Button
                  size="small"
                  onClick={() => navigate(`/farm/records-history?flock_id=${r.id}`)}
                >
                  Rekap
                </Button>
                {isActive(r) && (
                  <Button
                    size="small"
                    color="success"
                    onClick={() => setDialog({ type: 'harvest', flock: r })}
                  >
                    Panen
                  </Button>
                )}
                <Button size="small" onClick={() => setDialog({ type: 'receipt', flock: r })}>
                  Bukti Timbang
                </Button>
                <Button
                  size="small"
                  color={isActive(r) ? 'error' : 'warning'}
                  onClick={() => setDialog({ type: 'status', flock: r })}
                >
                  {isActive(r) ? 'Non-aktifkan' : 'Aktifkan'}
                </Button>
              </Stack>
            )
          }
        ]}
      />
      {dialog?.type === 'harvest' && (
        <HarvestDialog flock={dialog.flock} onClose={() => setDialog(null)} onDone={reload} />
      )}
      {dialog?.type === 'receipt' && (
        <ReceiptDialog flock={dialog.flock} onClose={() => setDialog(null)} onDone={reload} />
      )}
      {dialog?.type === 'status' && (
        <ConfirmDialog
          title="Ubah Status Batch"
          text={`${isActive(dialog.flock) ? 'Non-aktifkan' : 'Aktifkan kembali'} Batch #${dialog.flock.id}?`}
          onConfirm={toggle}
          onClose={() => setDialog(null)}
        />
      )}
    </PageShell>
  )
}

export default FarmFlocksHistoryPage
