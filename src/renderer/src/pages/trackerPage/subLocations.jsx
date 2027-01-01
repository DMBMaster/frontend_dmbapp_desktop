import { useState } from 'react'
import { Button } from '@mui/material'
import { IconPlus } from '@tabler/icons-react'
import TrackerService from '@renderer/services/trackerService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import FormDialog from './FormDialog'

const TrackerSubLocationsPage = () => {
  const service = TrackerService()
  const [adding, setAdding] = useState(false)
  const { data, loading, reload } = useReport(() => service.getSubLocations(), [], {
    initial: [],
    errorText: 'Gagal memuat sub-lokasi'
  })

  return (
    <PageShell
      title="Sub-Lokasi Tracker"
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          onClick={() => setAdding(true)}
        >
          Tambah Sub-Lokasi
        </Button>
      }
    >
      <DataTable
        loading={loading}
        rows={data || []}
        empty="Belum ada data sub-lokasi"
        columns={[
          { label: 'No', render: (_r, i) => i + 1 },
          { label: 'Nama Sub-Lokasi', key: 'name' },
          { label: 'Keterangan', render: (r) => r.description || '-' }
        ]}
      />
      {adding && (
        <FormDialog
          title="Tambah Sub-Lokasi"
          fields={[
            { key: 'name', label: 'Nama Sub-Lokasi', required: true },
            { key: 'description', label: 'Keterangan', type: 'multiline' }
          ]}
          success="Sub-lokasi ditambahkan"
          onSubmit={service.createSubLocation}
          onDone={reload}
          onClose={() => setAdding(false)}
        />
      )}
    </PageShell>
  )
}

export default TrackerSubLocationsPage
