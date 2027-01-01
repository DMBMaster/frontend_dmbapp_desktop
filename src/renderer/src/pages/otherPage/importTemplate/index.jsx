import { useState } from 'react'
import { Button, Card, CardContent, Grid, Typography } from '@mui/material'
import { IconDownload } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import OfficeService from '@renderer/services/officeService'
import { downloadBlob, useNotify } from '@renderer/utils/useNotify'

const TEMPLATES = [
  ['Produk', 'get', '/product-service/products/import/template', 'template_produk.xlsx'],
  ['Pelanggan', 'post', '/merchant/customer/template', 'template_pelanggan.xlsx'],
  ['Karyawan', 'post', '/product-service/employee/template', 'template_karyawan.xlsx'],
  [
    'Jadwal Shift',
    'post',
    '/attendance/employee-schedule/download-template',
    'template_jadwal_shift.xlsx'
  ],
  [
    'Aset & Inventaris',
    'get',
    '/product-service/inventaris/import/template',
    'template_import_aset.xlsx'
  ]
]

const ImportTemplatePage = () => {
  const service = OfficeService()
  const notify = useNotify()
  const [busy, setBusy] = useState('')

  const download = async ([name, method, url, filename]) => {
    setBusy(name)
    try {
      downloadBlob(await service.downloadTemplate(url, method), filename)
    } catch (error) {
      notify.error(error, `Gagal mengunduh template ${name}`)
    } finally {
      setBusy('')
    }
  }

  return (
    <PageShell title="Template Import">
      <Grid container spacing={2}>
        {TEMPLATES.map((template) => (
          <Grid key={template[0]} size={{ xs: 12, sm: 6, md: 4 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h6">{template[0]}</Typography>
                <Typography color="text.secondary" variant="body2" my={1.5}>
                  Gunakan file ini untuk import {template[0].toLowerCase()}. Ikuti susunan kolomnya,
                  jika tidak import akan gagal.
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<IconDownload size={18} />}
                  onClick={() => download(template)}
                  disabled={Boolean(busy)}
                >
                  {busy === template[0] ? 'Mengunduh...' : 'Unduh'}
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </PageShell>
  )
}

export default ImportTemplatePage
