/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { escapeHtml } from '@renderer/utils/printDocument'

const TILES = {
  osm: ['https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', '&copy; OpenStreetMap contributors'],
  satellite: [
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    'Tiles &copy; Esri'
  ]
}
const DEFAULT_CENTER = [3.5952, 98.6722]

const RouteMap = ({ points, live }) => {
  const element = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  const [tile, setTile] = useState('osm')

  useEffect(() => {
    map.current = L.map(element.current, { center: DEFAULT_CENTER, zoom: 12 })
    layer.current = L.featureGroup().addTo(map.current)
    return () => map.current.remove()
  }, [])

  useEffect(() => {
    const [url, attribution] = TILES[tile]
    const tiles = L.tileLayer(url, { maxZoom: 19, attribution }).addTo(map.current)
    return () => tiles.remove()
  }, [tile])

  useEffect(() => {
    layer.current.clearLayers()
    points.forEach((p, i) => {
      const latest = i === points.length - 1
      const color = live || latest ? '#e53935' : i === 0 ? '#43a047' : '#1e88e5'
      const label = live ? '●' : i + 1
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:26px;height:26px;border-radius:50%;background:${color};color:#fff;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font:700 12px sans-serif">${label}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      })
      L.marker([p.lat, p.lng], { icon })
        .bindPopup(
          `<b>${escapeHtml(p.name)}</b><br>${escapeHtml(p.time)}<br>${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`
        )
        .addTo(layer.current)
    })
    if (!live && points.length > 1) {
      L.polyline(
        points.map((p) => [p.lat, p.lng]),
        { color: '#1e88e5', weight: 4, opacity: 0.75, dashArray: '6 8' }
      ).addTo(layer.current)
    }
    if (points.length) {
      map.current.fitBounds(layer.current.getBounds(), { padding: [40, 40], maxZoom: 16 })
    }
  }, [points, live])

  return (
    <Box position="relative" sx={{ isolation: 'isolate' }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={tile}
        onChange={(_e, v) => v && setTile(v)}
        sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1000, bgcolor: 'background.paper' }}
      >
        <ToggleButton value="osm">Peta</ToggleButton>
        <ToggleButton value="satellite">Satelit</ToggleButton>
      </ToggleButtonGroup>
      <Box ref={element} sx={{ height: 550, borderRadius: 2 }} />
    </Box>
  )
}

export default RouteMap
