// Kirim byte mentah (ESC/POS) ke printer: lewat spooler Windows (USB/share)
// atau langsung ke IP printer (port 9100).
import { execFile } from 'child_process'
import { writeFile, unlink } from 'fs/promises'
import net from 'net'
import os from 'os'
import path from 'path'

const quote = (value) => String(value || '').replace(/'/g, "''")

const script = (printerName, filePath) => `
$ErrorActionPreference = 'Stop'
$printerName = '${quote(printerName)}'
if (-not $printerName) {
  $printerName = (Get-CimInstance Win32_Printer | Where-Object { $_.Default } | Select-Object -First 1).Name
}
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;
public class RawPrinter {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public class DocInfo {
    public string pDocName;
    public string pOutputFile;
    public string pDatatype;
  }
  [DllImport("winspool.drv", EntryPoint = "OpenPrinterW", CharSet = CharSet.Unicode)]
  static extern bool OpenPrinter(string name, out IntPtr handle, IntPtr defaults);
  [DllImport("winspool.drv")] static extern bool ClosePrinter(IntPtr handle);
  [DllImport("winspool.drv", EntryPoint = "StartDocPrinterW", CharSet = CharSet.Unicode)]
  static extern int StartDocPrinter(IntPtr handle, int level, [In] DocInfo info);
  [DllImport("winspool.drv")] static extern bool EndDocPrinter(IntPtr handle);
  [DllImport("winspool.drv")] static extern bool StartPagePrinter(IntPtr handle);
  [DllImport("winspool.drv")] static extern bool EndPagePrinter(IntPtr handle);
  [DllImport("winspool.drv")]
  static extern bool WritePrinter(IntPtr handle, byte[] bytes, int count, out int written);

  public static bool Send(string printer, string file) {
    IntPtr handle;
    if (!OpenPrinter(printer, out handle, IntPtr.Zero)) return false;
    bool ok = false;
    DocInfo info = new DocInfo { pDocName = "Struk DMB", pDatatype = "RAW" };
    if (StartDocPrinter(handle, 1, info) != 0) {
      if (StartPagePrinter(handle)) {
        byte[] bytes = File.ReadAllBytes(file);
        int written;
        ok = WritePrinter(handle, bytes, bytes.Length, out written) && written == bytes.Length;
        EndPagePrinter(handle);
      }
      EndDocPrinter(handle);
    }
    ClosePrinter(handle);
    return ok;
  }
}
'@
[RawPrinter]::Send($printerName, '${quote(filePath)}')
`

export const sendToWindowsPrinter = async (printerName, buffer) => {
  const filePath = path.join(os.tmpdir(), `dmb_struk_${Date.now()}.bin`)
  try {
    await writeFile(filePath, buffer)
    const encoded = Buffer.from(script(printerName, filePath), 'utf16le').toString('base64')
    const output = await new Promise((resolve, reject) => {
      execFile(
        'powershell',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
        { timeout: 20000, windowsHide: true },
        (error, stdout) => (error ? reject(error) : resolve(stdout))
      )
    })
    if (!/true/i.test(output)) {
      throw new Error(`Printer "${printerName || 'default'}" tidak menerima data cetak`)
    }
  } finally {
    await unlink(filePath).catch(() => {})
  }
}

export const sendToNetworkPrinter = (host, port, buffer) =>
  new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port: Number(port) || 9100 })
    const fail = (error) => {
      socket.destroy()
      reject(new Error(`Printer ${host}:${port} tidak dapat dijangkau (${error.message})`))
    }
    socket.setTimeout(5000, () => fail(new Error('timeout')))
    socket.once('error', fail)
    socket.once('connect', () => socket.end(buffer, () => resolve()))
  })
