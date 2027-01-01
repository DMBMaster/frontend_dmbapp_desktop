/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo } from 'react'
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Typography,
  Divider,
  Collapse,
  CircularProgress,
  Chip
} from '@mui/material'
import {
  Menu as MenuIcon,
  ChevronLeft as ChevronLeftIcon,
  ExpandLess,
  ExpandMore,
  Logout as LogoutIcon
} from '@mui/icons-material'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  getAvailableRoutes,
  isRouteAvailable as checkRouteAvailable
} from '@renderer/routes/routeHelper'
import { buildMenu } from '@renderer/utils/menu'

const DRAWER_WIDTH = 280
const DRAWER_WIDTH_COLLAPSED = 72

const LetterIcon = ({ title }) => (
  <Box
    sx={{
      width: 20,
      height: 20,
      borderRadius: 1,
      bgcolor: 'primary.main',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}
  >
    <Typography sx={{ fontSize: 12, color: 'white', fontWeight: 600 }}>
      {title?.charAt(0) || '?'}
    </Typography>
  </Box>
)

const SoonChip = () => (
  <Chip
    label="Soon"
    size="small"
    sx={{
      height: 18,
      fontSize: '0.6rem',
      fontWeight: 600,
      bgcolor: 'warning.light',
      color: 'warning.dark',
      borderRadius: 1
    }}
  />
)

export const Sidebar = ({ logo, onLogout, sidebarService, appRoutes = [] }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(true)
  const [expandedMenus, setExpandedMenus] = useState([])
  const [sidebars, setSidebars] = useState([])
  const [menus, setMenus] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const pathname = location.pathname

  // Memoize available routes untuk performance
  const availableRoutes = useMemo(() => getAvailableRoutes(appRoutes), [appRoutes])

  // Helper function to check if route exists
  const checkRouteExists = (path) => {
    return checkRouteAvailable(path, availableRoutes)
  }
  const menuLinks = useMemo(
    () => new Set(JSON.stringify(menus).match(/(?<="href":")[^"]+/g) || []),
    [menus]
  )

  /* ================= FETCH SIDEBAR ================= */
  useEffect(() => {
    const fetchSidebar = async () => {
      if (!sidebarService) {
        setLoading(false)
        return
      }

      try {
        // Service sudah handle caching, tidak perlu forceRefresh
        const res = await sidebarService.getAllSidebar()
        setSidebars(res.data)
      } catch (err) {
        console.error(err)
        setError('Gagal memuat sidebar')
      } finally {
        setLoading(false)
      }
    }

    fetchSidebar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Hanya run sekali saat mount, karena service sudah handle cache

  /* ================= TRANSFORM MENU ================= */
  useEffect(() => {
    if (!sidebars?.length) return

    const result = buildMenu(
      sidebars[0]?.role?.modules || [],
      localStorage.getItem('outletCategoryId')
    )
    setMenus(result)

    // Auto expand semua induk dari menu yang sedang aktif
    const opened = []
    const walk = (item) => {
      const found = (item.children || []).map(walk).some(Boolean)
      if (found) opened.push(String(item.id))
      return found || isActive(item.href)
    }
    result.forEach(walk)
    setExpandedMenus(opened)
  }, [sidebars, pathname])

  const toggleDrawer = () => {
    setOpen(!open)
  }

  const handleMenuClick = (menuId) => {
    if (expandedMenus.includes(menuId)) {
      setExpandedMenus(expandedMenus.filter((id) => id !== menuId))
    } else {
      setExpandedMenus([...expandedMenus, menuId])
    }
  }

  const handleNavigation = (path) => {
    if (path) {
      navigate(path)
    }
  }

  const isActive = (path) => {
    if (!path) return false
    if (location.pathname === path) return true
    // Halaman turunan (mis. detail) tetap menyalakan menu induknya bila tidak punya menu sendiri
    return location.pathname.startsWith(path + '/') && !menuLinks.has(location.pathname)
  }

  const isMenuExpanded = (menuId) => {
    return expandedMenus.includes(menuId)
  }

  // Sub-menu boleh bertingkat, mis. Karyawan > Presensi > Riwayat
  const renderChild = (item, depth) => {
    const itemId = String(item.id)
    const hasChildren = item.children?.length > 0
    const active = !hasChildren && isActive(item.href)
    const routeExists = hasChildren || checkRouteExists(item.href)

    return (
      <Box key={itemId}>
        <ListItem disablePadding sx={{ mb: 0.3 }}>
          <ListItemButton
            onClick={() => (hasChildren ? handleMenuClick(itemId) : handleNavigation(item.href))}
            disabled={!routeExists}
            sx={{
              borderRadius: 2,
              mx: 1,
              pl: 3 + depth * 3,
              pr: 2,
              py: 0.8,
              bgcolor: active ? 'primary.light' : 'transparent',
              '&:hover': { bgcolor: active ? 'primary.light' : 'action.hover' },
              opacity: routeExists ? 1 : 0.6
            }}
          >
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                bgcolor: active ? 'primary.main' : 'text.secondary',
                mr: 2,
                flexShrink: 0
              }}
            />
            <ListItemText
              primary={item.title}
              primaryTypographyProps={{
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                color: active ? 'primary.main' : 'text.primary'
              }}
            />
            {hasChildren &&
              (isMenuExpanded(itemId) ? (
                <ExpandLess sx={{ fontSize: 18 }} />
              ) : (
                <ExpandMore sx={{ fontSize: 18 }} />
              ))}
            {!routeExists && <SoonChip />}
          </ListItemButton>
        </ListItem>
        {hasChildren && (
          <Collapse in={isMenuExpanded(itemId)} timeout="auto" unmountOnExit>
            <List component="div" disablePadding>
              {item.children.map((child) => renderChild(child, depth + 1))}
            </List>
          </Collapse>
        )}
      </Box>
    )
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: open ? DRAWER_WIDTH : DRAWER_WIDTH_COLLAPSED,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: open ? DRAWER_WIDTH : DRAWER_WIDTH_COLLAPSED,
          boxSizing: 'border-box',
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          transition: 'width 0.3s ease',
          overflowX: 'hidden'
        }
      }}
    >
      {/* Header with Logo and Toggle */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: open ? 'space-between' : 'center',
          p: 2,
          pt: 7, // Tambah padding top untuk ruang titlebar
          minHeight: 80
        }}
      >
        {open && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {logo && <img src={logo} alt="Logo" style={{ width: 40, height: 40 }} />}
            <Typography variant="h6" fontWeight={700} color="text.primary">
              <span
                style={{
                  marginLeft: '10px',
                  display: 'inline-block',
                  verticalAlign: 'middle',
                  fontWeight: 'bold',
                  fontSize: '22px',
                  color: '#DD5070'
                }}
              >
                DMB SATU
              </span>
            </Typography>
          </Box>
        )}
        <IconButton onClick={toggleDrawer} size="small">
          {open ? <ChevronLeftIcon /> : <MenuIcon />}
        </IconButton>
      </Box>

      <Divider />

      {/* Menu Items */}
      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        <List sx={{ px: 1, py: 2 }}>
          {loading && (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress size={24} />
            </Box>
          )}

          {error && (
            <Box px={2} color="error.main">
              <Typography variant="caption">{error}</Typography>
            </Box>
          )}

          {!loading &&
            !error &&
            menus.map((menuItem, index) => {
              // Header/Group label
              if (menuItem.navlabel) {
                return open ? (
                  <Typography
                    key={`group-${index}`}
                    variant="caption"
                    sx={{
                      px: 2,
                      py: 2,
                      mt: index > 0 ? 2 : 0,
                      display: 'block',
                      color: 'text.secondary',
                      fontWeight: 700,
                      letterSpacing: 0.5,
                      fontSize: '0.7rem',
                      textTransform: 'uppercase'
                    }}
                  >
                    {menuItem.subheader}
                  </Typography>
                ) : (
                  <Divider key={`divider-${index}`} sx={{ my: 2 }} />
                )
              }

              const menuId = String(menuItem.id || index)
              const hasChildren = menuItem.children?.length > 0
              const active = !hasChildren && isActive(menuItem.href)
              const routeExists = hasChildren || checkRouteExists(menuItem.href)

              return (
                <Box key={menuId}>
                  <ListItem disablePadding sx={{ mb: 0.5 }}>
                    <ListItemButton
                      onClick={() =>
                        hasChildren ? handleMenuClick(menuId) : handleNavigation(menuItem.href)
                      }
                      disabled={!routeExists}
                      sx={{
                        borderRadius: 2,
                        mx: 1,
                        px: 2,
                        bgcolor: active ? 'primary.light' : 'transparent',
                        '&:hover': { bgcolor: active ? 'primary.light' : 'action.hover' },
                        justifyContent: open ? 'initial' : 'center',
                        opacity: routeExists ? 1 : 0.6
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 0,
                          mr: open ? 2 : 'auto',
                          justifyContent: 'center',
                          color: active ? 'primary.main' : 'text.secondary'
                        }}
                      >
                        <LetterIcon title={menuItem.title} />
                      </ListItemIcon>
                      {open && (
                        <>
                          <ListItemText
                            primary={menuItem.title}
                            primaryTypographyProps={{
                              fontSize: 14,
                              fontWeight: active ? 600 : hasChildren ? 500 : 400,
                              color: active ? 'primary.main' : 'text.primary'
                            }}
                          />
                          {hasChildren &&
                            (isMenuExpanded(menuId) ? (
                              <ExpandLess sx={{ fontSize: 20 }} />
                            ) : (
                              <ExpandMore sx={{ fontSize: 20 }} />
                            ))}
                          {!routeExists && <SoonChip />}
                        </>
                      )}
                    </ListItemButton>
                  </ListItem>

                  {hasChildren && (
                    <Collapse in={isMenuExpanded(menuId) && open} timeout="auto" unmountOnExit>
                      <List component="div" disablePadding>
                        {menuItem.children.map((child) => renderChild(child, 1))}
                      </List>
                    </Collapse>
                  )}
                </Box>
              )
            })}
        </List>
      </Box>

      {/* Logout Button */}
      {onLogout && (
        <Box sx={{ p: 2 }}>
          <Divider sx={{ mb: 2 }} />
          <ListItemButton
            onClick={onLogout}
            sx={{
              borderRadius: 2,
              bgcolor: '#FFEBEE',
              color: '#C62828',
              justifyContent: open ? 'initial' : 'center',
              '&:hover': {
                bgcolor: '#FFCDD2'
              }
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 0,
                mr: open ? 2 : 'auto',
                justifyContent: 'center',
                color: '#C62828'
              }}
            >
              <LogoutIcon />
            </ListItemIcon>
            {open && (
              <ListItemText
                primary="Logout"
                primaryTypographyProps={{
                  fontSize: 14,
                  fontWeight: 600
                }}
              />
            )}
          </ListItemButton>
        </Box>
      )}
    </Drawer>
  )
}
