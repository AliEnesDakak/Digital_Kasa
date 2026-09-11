# rawprint.ps1 — Windows USB Raw Print via Win32 Spooler API
# Sends raw ESC/POS bytes to a named printer through the Windows print queue.
#
# Usage: powershell -ExecutionPolicy Bypass -File rawprint.ps1 -PrinterName "POS80" -FilePath "C:\temp\receipt.bin"

param(
    [Parameter(Mandatory=$true)]
    [string]$PrinterName,

    [Parameter(Mandatory=$true)]
    [string]$FilePath
)

# ── Load RawPrinterHelper .NET type using Windows Spooler API (winspool.drv) ──

Add-Type @"
using System;
using System.IO;
using System.Runtime.InteropServices;

public class RawPrinterHelper
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
    public struct DOCINFOA
    {
        [MarshalAs(UnmanagedType.LPStr)] public string pDocName;
        [MarshalAs(UnmanagedType.LPStr)] public string pOutputFile;
        [MarshalAs(UnmanagedType.LPStr)] public string pDataType;
    }

    [DllImport("winspool.drv", SetLastError = true, CharSet = CharSet.Ansi)]
    public static extern bool OpenPrinter(string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.drv", SetLastError = true, CharSet = CharSet.Ansi)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, int level, ref DOCINFOA di);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, int dwCount, out int dwWritten);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    public static bool SendBytesToPrinter(string szPrinterName, byte[] pBytes)
    {
        IntPtr hPrinter;
        DOCINFOA di = new DOCINFOA();
        di.pDocName  = "POS Receipt";
        di.pDataType = "RAW";

        if (!OpenPrinter(szPrinterName, out hPrinter, IntPtr.Zero))
            return false;

        try
        {
            if (!StartDocPrinter(hPrinter, 1, ref di))
                return false;

            try
            {
                if (!StartPagePrinter(hPrinter))
                    return false;

                IntPtr pUnmanagedBytes = Marshal.AllocCoTaskMem(pBytes.Length);
                try
                {
                    Marshal.Copy(pBytes, 0, pUnmanagedBytes, pBytes.Length);
                    int dwWritten;
                    bool success = WritePrinter(hPrinter, pUnmanagedBytes, pBytes.Length, out dwWritten);
                    return success && (dwWritten == pBytes.Length);
                }
                finally
                {
                    Marshal.FreeCoTaskMem(pUnmanagedBytes);
                    EndPagePrinter(hPrinter);
                }
            }
            finally
            {
                EndDocPrinter(hPrinter);
            }
        }
        finally
        {
            ClosePrinter(hPrinter);
        }
    }
}
"@ -ErrorAction Stop

# ── Execute ──

try {
    if (-not (Test-Path $FilePath)) {
        Write-Output "HATA: Dosya bulunamadi: $FilePath"
        exit 1
    }

    $bytes = [System.IO.File]::ReadAllBytes($FilePath)

    if ($bytes.Length -eq 0) {
        Write-Output "HATA: Dosya bos"
        exit 1
    }

    $result = [RawPrinterHelper]::SendBytesToPrinter($PrinterName, $bytes)

    if ($result) {
        Write-Output "OK"
    } else {
        $errorCode = [System.Runtime.InteropServices.Marshal]::GetLastWin32Error()
        Write-Output "HATA: Yaziciya gonderilemedi (Hata kodu: $errorCode). Yazici adi '$PrinterName' kontrol edin."
    }
} catch {
    Write-Output "HATA: $($_.Exception.Message)"
}
