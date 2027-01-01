import { Card, CardActionArea, Grid, Typography } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import PageShell from '@renderer/components/shared/PageShell'

const GROUPS = [
  [
    'Penjualan & Kasir',
    [
      ['Metode Pembayaran', 'payment-method'],
      ['Penjualan', 'transaction'],
      ['Penjualan per Produk', 'product'],
      ['Penjualan per Kategori', 'category'],
      ['Penjualan per Channel', 'channel'],
      ['Penjualan per Meja', 'table-sales'],
      ['Tutup Kasir', 'cashier'],
      ['Cetak Struk', 'print']
    ]
  ],
  [
    'Keuangan',
    [
      ['Ringkasan Pendapatan', 'revenue'],
      ['Laba Rugi', 'profit'],
      ['Pengeluaran', 'expenses'],
      ['Faktur & Piutang', 'invoice'],
      ['Pajak', 'tax'],
      ['Pendapatan per Pelanggan', 'income-customer']
    ]
  ],
  [
    'Hotel',
    [
      ['Penjualan per Kamar', 'room-sales'],
      ['Jam Check-in & Reservasi', 'checkin-analysis'],
      ['Housekeeping (KPI VC)', 'housekeeping'],
      ['Operasional Front Office', 'front-office'],
      ['Breakfast', 'breakfast']
    ]
  ],
  [
    'Sales & Distribusi',
    [
      ['Tim Sales', 'sales'],
      ['Kunjungan Sales', 'visit'],
      ['Surat Jalan (DO)', 'do']
    ]
  ],
  [
    'Karyawan',
    [
      ['Presensi', 'presensi'],
      ['Keterlambatan', 'lateness'],
      ['Komisi Karyawan', 'commission']
    ]
  ],
  ['Peternakan', [['Laporan Farm', 'farm']]]
]

const ReportHubPage = () => {
  const navigate = useNavigate()
  return (
    <PageShell title="Pusat Laporan">
      {GROUPS.map(([group, reports]) => (
        <div key={group}>
          <Typography variant="h6" fontWeight={700} mb={1.5}>
            {group}
          </Typography>
          <Grid container spacing={2} mb={3}>
            {reports.map(([title, slug]) => (
              <Grid key={slug} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card variant="outlined">
                  <CardActionArea onClick={() => navigate(`/report/${slug}`)} sx={{ p: 2 }}>
                    <Typography fontWeight={600}>{title}</Typography>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </div>
      ))}
    </PageShell>
  )
}

export default ReportHubPage
