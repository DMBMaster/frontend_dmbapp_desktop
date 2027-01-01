export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

/** Cetak dokumen A4 lewat dialog cetak sistem */
export const printDocument = (title, bodyHtml) => {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentWindow.document
  doc.open()
  doc.write(`<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title><style>
    @page { size: A4; margin: 15mm; }
    body { font: 12px Arial, sans-serif; color: #000; margin: 0; }
    h2 { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; }
    .grid th, .grid td { border: 1px solid #000; padding: 6px 8px; text-align: left; }
    .plain td { padding: 2px 8px 2px 0; vertical-align: top; }
    .cols { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 16px; }
    .right { text-align: right !important; }
    .sign td { height: 60px; }
  </style></head><body>${bodyHtml}</body></html>`)
  doc.close()
  frame.contentWindow.onafterprint = () => frame.remove()
  setTimeout(() => {
    frame.contentWindow.focus()
    frame.contentWindow.print()
  }, 300)
}
