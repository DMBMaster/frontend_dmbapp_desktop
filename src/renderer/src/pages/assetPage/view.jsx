import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography
} from '@mui/material'
import AssetService from '@renderer/services/assetService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useConfigStore } from '@renderer/store/configProvider'
import { tanggal } from '@renderer/utils/format'
import { QrDialog } from './shared'
import { ASSET_STATUS, photoUrl } from './constants'

const AssetViewPage = () => {
  const { slug } = useParams()
  const service = AssetService()
  const baseUrl = useConfigStore((s) => s.config?.API_URL)
  const [qr, setQr] = useState(false)
  const { data: asset, loading } = useReport(() => service.getAsset(slug), [slug], {
    errorText: 'Gagal mengambil data aset'
  })

  const time = (value) =>
    value ? new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <PageShell title="Detail Aset">
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : !asset ? (
        <Alert severity="error">Aset tidak ditemukan.</Alert>
      ) : (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack alignItems="center" gap={1} mb={2}>
                <Avatar
                  variant="rounded"
                  src={photoUrl(asset.image, baseUrl) || undefined}
                  sx={{ width: 160, height: 160 }}
                />
                <Typography variant="h5">{asset.name_product}</Typography>
                <Chip label={asset.status_display || ASSET_STATUS[asset.status] || '-'} />
              </Stack>
              {[
                ['Kode Aset', asset.code_product],
                ['Merek', asset.merk],
                [
                  'Kategori',
                  [asset.category?.name, asset.category?.sub_category_name]
                    .filter(Boolean)
                    .join(' / ')
                ],
                ['Lokasi', asset.location],
                ['Jumlah', asset.qty],
                ['Kondisi', asset.condition]
              ].map(([label, value]) => (
                <Stack key={label} direction="row" justifyContent="space-between" py={0.5}>
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography fontWeight={600}>{value || '-'}</Typography>
                </Stack>
              ))}
              {asset.description && (
                <Typography mt={2} whiteSpace="pre-line">
                  {asset.description}
                </Typography>
              )}
              <Button fullWidth variant="outlined" sx={{ mt: 2 }} onClick={() => setQr(true)}>
                QR Code / Cetak
              </Button>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Typography variant="h6" mb={1}>
              Riwayat Aktivitas
            </Typography>
            <DataTable
              rows={asset.activities || []}
              empty="Belum ada aktivitas"
              columns={[
                {
                  label: 'Waktu',
                  render: (r) => `${tanggal(r.created_at)} ${time(r.created_at)}`
                },
                { label: 'Aktivitas', key: 'description' },
                { label: 'Oleh', key: 'user_full_name' }
              ]}
            />
          </Grid>
        </Grid>
      )}
      {qr && asset && <QrDialog asset={asset} onClose={() => setQr(false)} />}
    </PageShell>
  )
}

export default AssetViewPage
