import { useCallback, useEffect, useState } from 'react'
import { Chip, IconButton, Tooltip, Typography } from '@mui/material'
import {
  createColumnHelper,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable
} from '@tanstack/react-table'
import { IconEdit, IconRefresh, IconTrash } from '@tabler/icons-react'
import DynamicPricingService from '@renderer/services/dynamicPricingService'
import { userRole } from '@renderer/utils/config'
import { usePermissions } from '@renderer/store/usePermission'

const formatCurrency = (v) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(v)

const triggerLabel = (t) =>
  t === 'percentage'
    ? 'Occupancy (%)'
    : t === 'room_count'
      ? 'Jumlah Kamar Terisi'
      : t === 'transaction_count'
        ? 'Jumlah Transaksi'
        : t

const triggerUnit = (t) =>
  t === 'percentage'
    ? '%'
    : t === 'room_count'
      ? ' kamar'
      : t === 'transaction_count'
        ? ' transaksi'
        : ''

const thresholdText = (t, v) => `≥ ${v}${triggerUnit(t)}`
const valueWithUnit = (t, v) => (v == null ? 'N/A' : `${v}${triggerUnit(t)}`)
const currentLabel = (t) =>
  t === 'percentage'
    ? 'Occupancy Global (%)'
    : t === 'room_count'
      ? 'Kamar Terisi (Global)'
      : t === 'transaction_count'
        ? 'Transaksi (Global)'
        : 'Occupancy Global'
const adjustmentText = (t, v) =>
  t === 'percentage' ? `+${v}% dari harga` : `+${formatCurrency(v)}`

const defaultForm = {
  trigger_type: 'percentage',
  threshold_value: 80,
  adjustment_type: 'percentage',
  adjustment_value: 10,
  min_price: '',
  max_price: '',
  is_active: true
}

export const UseDynamicPricingSettings = () => {
  const svc = DynamicPricingService()
  const permissions = usePermissions(userRole)
  const outletGuid = localStorage.getItem('outletGuid') || ''

  const [tab, setTab] = useState(0)
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' })

  const [loading, setLoading] = useState(true)
  const [settings, setSettings] = useState([])
  const [settingsMeta, setSettingsMeta] = useState({
    total: 0,
    page: 1,
    perPage: 10,
    pageCount: 0
  })
  const [settingsPage, setSettingsPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editGuid, setEditGuid] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [formErr, setFormErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteDlg, setDeleteDlg] = useState({ open: false, row: null })

  const [statusData, setStatusData] = useState([])
  const [statusLoading, setStatusLoading] = useState(false)
  const [calcLoading, setCalcLoading] = useState(false)

  const showSnack = useCallback(
    (message, severity = 'success') => setSnack({ open: true, message, severity }),
    []
  )

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true)
      const params = { p: settingsPage, ps: 10, outlet_id: outletGuid }
      const r = await svc.getSettings(params)
      setSettings(r.data || [])
      if (r.meta) setSettingsMeta(r.meta)
    } catch {
      setSettings([])
    } finally {
      setLoading(false)
    }
  }, [settingsPage, outletGuid, svc])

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
      trigger_type: row.triggerType,
      threshold_value: row.thresholdValue,
      adjustment_type: row.adjustmentType,
      adjustment_value: row.adjustmentValue,
      min_price: row.minPrice ?? '',
      max_price: row.maxPrice ?? '',
      is_active: row.isActive
    })
    setDialogOpen(true)
  }, [])

  const handleSave = useCallback(async () => {
    if (!form.threshold_value || !form.adjustment_value) {
      setFormErr('Semua field wajib diisi')
      return
    }
    try {
      setSaving(true)
      const payload = {
        outlet_id: outletGuid,
        ...form,
        min_price: form.min_price ? Number(form.min_price) : undefined,
        max_price: form.max_price ? Number(form.max_price) : undefined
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
  }, [svc, deleteDlg.row, showSnack])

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
    col.accessor('triggerType', {
      header: 'Trigger',
      cell: (i) => <Chip label={triggerLabel(i.getValue())} size="small" color="info" />
    }),
    col.accessor('thresholdValue', {
      header: 'Threshold',
      cell: (i) => {
        const r = i.row.original
        return (
          <Typography variant="body2" fontWeight={600}>
            {thresholdText(r.triggerType, i.getValue())}
          </Typography>
        )
      }
    }),
    col.accessor('adjustmentType', {
      header: 'Adjustment',
      cell: (i) => {
        const r = i.row.original
        return (
          <Typography variant="body2" fontWeight={600} color="warning.main">
            {adjustmentText(r.adjustmentType, r.adjustmentValue)}
          </Typography>
        )
      }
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
            <Tooltip title="Calculate Now">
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
    dialogOpen,
    setDialogOpen,
    editMode,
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
    table,
    triggerLabel,
    thresholdText,
    valueWithUnit,
    currentLabel,
    adjustmentText
  }
}
