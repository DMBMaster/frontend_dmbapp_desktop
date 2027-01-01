import Breadcrumb from '@renderer/components/ui/breadcrumb/Breadcrumb'
import { Box, Paper, Tab, Tabs } from '@mui/material'
import { useState } from 'react'
import ProductDiscountTab from './components/ProductDiscountTab'
import GroupDiscountTab from './components/GroupDiscountTab'

const BCrumb = [{ to: '/dashboard', title: 'Home' }, { title: 'Manajemen Diskon' }]

export const DiscountPage = () => {
  const [tab, setTab] = useState('product')

  return (
    <Box>
      <Breadcrumb showBackButton title="Manajemen Diskon" items={BCrumb} />
      <Paper sx={{ p: 2, borderRadius: 2 }}>
        <Tabs value={tab} onChange={(_e, value) => setTab(value)} sx={{ mb: 2 }}>
          <Tab value="product" label="Diskon per Produk" />
          <Tab value="group" label="Diskon per Grup" />
        </Tabs>
        {tab === 'product' ? <ProductDiscountTab /> : <GroupDiscountTab />}
      </Paper>
    </Box>
  )
}
