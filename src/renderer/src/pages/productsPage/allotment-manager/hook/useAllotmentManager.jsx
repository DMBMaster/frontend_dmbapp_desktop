import { useCallback, useEffect, useState } from 'react'
import { Chip, IconButton, Tooltip, Typography } from '@mui/material'
import {
  createColumnHelper,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable
} from '@tanstack/react-table'
import { IconEdit, IconRefresh, IconTrash } from '@tabler/icons-react'
import AllotmentManagerService from '@renderer/services/allotmentManagerService'
import { userRole } from '@renderer/utils/config'
import { usePermissions } from '@renderer/store/usePermission'

const defaultForm = {
  product_id: '',
  min_allotment: 0,
  replenish_amount: 5,
  max_allotment: '',
  is_active: true
}

export const UseAllotmentManager = () => {
  const svc = AllotmentManagerService()
  const permissions = usePermissions(userRole)
  const outletGuid = localStorage.getItem('outletGuid') || ''

  const [tab, setTab] = useState(0)
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' })

  // Settings
  const [loading, setLoading] = useState(true)
  const [settings, setSettings] = useState([])
  const [settingsMeta, setSettingsMeta] = useState({
    total: 0,
    page: 1,
    perPage: 10,
    pageCount: 0
  })
  const [settingsPage, setSettingsPage] = useState(1)
  const [products, setProducts] = useState([])
  const [filterProduct, setFilterProduct] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editGuid, setEditGuid] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [formErr, setFormErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteDlg, setDeleteDlg] = useState({ open: false, row: null })

  // Status
  const [statusData, setStatusData] = useState([])
  const [statusLoading, setStatusLoading] = useState(false)
  const [calcLoading, setCalcLoading] = useState(false)

  const showSnack = useCallback(
    (message, severity = 'success') => setSnack({ open: true, message, severity }),
    []
  )

  const fetchProducts = useCallback(async () => {
    if (!outletGuid) return
    try {
      const r = await svc.getProductsHasRooms()
      setProducts(r.data || r || [])
    } catch {
      setProducts([])
    }
  }, [outletGuid, svc])

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true)
      const params = { p: settingsPage, ps: 10, outlet_id: outletGuid }
      if (filterProduct) params.product_id = filterProduct
      const r = await svc.getSettings(params)
      setSettings(r.data || [])
      if (r.meta) setSettingsMeta(r.meta)
    } catch {
      setSettings([])
    } finally {
      setLoading(false)
    }
  }, [settingsPage, filterProduct, outletGuid, svc])

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchStatus = useCallback(async () => {
    try {
      setStatusLoading(true)
      const r = await svc.getStatus({ outlet_id: outletGuid })
      setStatusData(r.data || [])
    } catch {
      setStatusData([])
    } finally {
      setStatusLoading(false)
    }
  }, [outletGuid, svc])

  useEffect(() => {
    if (tab === 1) fetchStatus()
  }, [tab])

  const openCreate = useCallback(() => {
    setEditMode(false)
    setEditGuid(null)
    setFormErr('')
    setForm(defaultForm)
    setDialogOpen(true)
  }, [])

  const openEdit = useCallback((row) => {
    setEditMode(true)
    setEditGuid(row.guid)
    setFormErr('')
    setForm({
      product_id: row.productId,
      min_allotment: row.minAllotment,
      replenish_amount: row.replenishAmount,
      max_allotment: row.maxAllotment ?? '',
      is_active: row.isActive
    })
    setDialogOpen(true)
  }, [])

  const handleSave = useCallback(async () => {
    if (!form.product_id || !form.replenish_amount) {
      setFormErr('Room type dan Replenish Amount wajib diisi')
      return
    }
    try {
      setSaving(true)
      const payload = {
        outlet_id: outletGuid,
        product_id: Number(form.product_id),
        min_allotment: Number(form.min_allotment) || 0,
        replenish_amount: Number(form.replenish_amount),
        max_allotment: form.max_allotment ? Number(form.max_allotment) : undefined,
        is_active: form.is_active
      }
      if (editMode) {
        await svc.updateSetting(editGuid, payload)
        showSnack('Setting berhasil diupdate')
      } else {
        await svc.createSetting(payload)
        showSnack('Setting berhasil dibuat')
      }
      setDialogOpen(false)
      fetchSettings()
    } catch (e) {
      setFormErr(e.response?.data?.message || e.message)
    } finally {
      setSaving(false)
    }
  }, [form, editMode, editGuid, outletGuid, svc, showSnack, fetchSettings])

  const handleDelete = useCallback(async () => {
    try {
      await svc.deleteSetting(deleteDlg.row.guid)
      showSnack('Setting dinonaktifkan')
      setDeleteDlg({ open: false, row: null })
      fetchSettings()
    } catch (e) {
      showSnack(e.message, 'error')
    }
  }, [svc, deleteDlg.row, showSnack, fetchSettings])

  const handleCalculate = useCallback(
    async (guid) => {
      try {
        setCalcLoading(true)
        const r = await svc.calculate(guid)
        showSnack(r.message || 'Kalkulasi selesai')
        fetchSettings()
        setTab(1)
        fetchStatus()
      } catch (e) {
        showSnack(e.message, 'error')
      } finally {
        setCalcLoading(false)
      }
    },
    [svc, showSnack, fetchSettings, fetchStatus]
  )

  const onFilterChange = useCallback((value) => {
    setFilterProduct(value)
    setSettingsPage(1)
  }, [])

  const col = createColumnHelper()
  const settingsColumns = [
    col.accessor('rowIndex', {
      header: 'No',
      cell: (i) => (
        <Typography variant="body1">
          {i.row.index + 1 + (settingsMeta.page - 1) * settingsMeta.perPage}
        </Typography>
      )
    }),
    col.accessor('product.productName', {
      header: 'Room Type',
      cell: (i) => (
        <Typography variant="body2" fontWeight={600}>
          {i.getValue() || '-'}
        </Typography>
      )
    }),
    col.accessor('minAllotment', {
      header: 'Min Allotment',
      cell: (i) => (
        <Typography variant="body2" fontWeight={600}>
          {i.getValue()}
        </Typography>
      )
    }),
    col.accessor('replenishAmount', {
      header: 'Replenish',
      cell: (i) => <Chip label={`+${i.getValue()}`} size="small" color="primary" />
    }),
    col.accessor('maxAllotment', {
      header: 'Max',
      cell: (i) => <Typography variant="body2">{i.getValue() ?? 'totalRoom'}</Typography>
    }),
    col.accessor('isActive', {
      header: 'Active',
      cell: (i) => (
        <Chip
          label={i.getValue() ? 'Active' : 'Inactive'}
          color={i.getValue() ? 'success' : 'default'}
          size="small"
        />
      )
    }),
    col.accessor('actions', {
      header: 'Aksi',
      cell: (i) => {
        const r = i.row.original
        return (
          <div style={{ display: 'flex', gap: 4 }}>
            <IconButton size="small" color="warning" onClick={() => openEdit(r)}>
              <IconEdit size={18} />
            </IconButton>
            <IconButton
              size="small"
              color="error"
              onClick={() => setDeleteDlg({ open: true, row: r })}
            >
              <IconTrash size={18} />
            </IconButton>
            <Tooltip title="Replenish Now">
              <IconButton
                size="small"
                color="primary"
                onClick={() => handleCalculate(r.guid)}
                disabled={calcLoading}
              >
                <IconRefresh size={18} />
              </IconButton>
            </Tooltip>
          </div>
        )
      }
    })
  ]

  const table = useReactTable({
    data: settings,
    columns: settingsColumns,
    pageCount: settingsMeta?.pageCount || -1,
    state: { pagination: { pageIndex: settingsPage - 1, pageSize: settingsMeta?.perPage || 10 } },
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true
  })

  return {
    permissions,
    tab,
    setTab,
    snack,
    setSnack,
    showSnack,
    loading,
    settings,
    settingsMeta,
    settingsPage,
    setSettingsPage,
    products,
    filterProduct,
    onFilterChange,
    dialogOpen,
    setDialogOpen,
    editMode,
    editGuid,
    form,
    setForm,
    formErr,
    saving,
    deleteDlg,
    setDeleteDlg,
    statusData,
    statusLoading,
    calcLoading,
    openCreate,
    openEdit,
    handleSave,
    handleDelete,
    handleCalculate,
    fetchStatus,
    settingsColumns,
    table
  }
}
