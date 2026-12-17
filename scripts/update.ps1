param(
  [Parameter(Mandatory = $true)]
  [string]$ProjectDir
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$RepoOwner = 'AliEnesDakak'
$RepoName  = 'Digital_Kasa'
$Branch    = 'main'
$ZipUrl    = "https://github.com/$RepoOwner/$RepoName/archive/refs/heads/$Branch.zip"

$ProjectDir = $ProjectDir.TrimEnd('\', '/')
$DataDir    = Join-Path $ProjectDir 'server\data'
$BackupRoot = Join-Path $ProjectDir 'server\backups'
$TempRoot   = Join-Path $env:TEMP ("Digital_Kasa_Update_" + (Get-Date -Format 'yyyyMMdd_HHmmss'))
$ZipPath    = Join-Path $TempRoot 'repo.zip'
$ExtractDir = Join-Path $TempRoot 'extracted'

function Write-Step($msg) {
  Write-Host "[*] $msg" -ForegroundColor Cyan
}

function Write-Ok($msg) {
  Write-Host "[OK] $msg" -ForegroundColor Green
}

function Write-Warn($msg) {
  Write-Host "[!] $msg" -ForegroundColor Yellow
}

function Get-FileHashOrEmpty($path) {
  if (Test-Path $path) {
    return (Get-FileHash -Path $path -Algorithm SHA256).Hash
  }
  return ''
}

function Stop-PosProcesses {
  $ports = @(3001, 5173)
  $pidsToStop = New-Object System.Collections.Generic.HashSet[int]

  foreach ($port in $ports) {
    try {
      $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
      foreach ($c in $conns) {
        if ($c.OwningProcess -gt 0) {
          [void]$pidsToStop.Add([int]$c.OwningProcess)
        }
      }
    } catch {
      # Fallback to netstat on older Windows versions
      $lines = netstat -aon | Select-String ":$port\s+.*LISTENING"
      foreach ($line in $lines) {
        $parts = ($line.ToString().Trim() -split '\s+')
        $procId = 0
        if ($parts.Length -ge 5 -and [int]::TryParse($parts[-1], [ref]$procId) -and $procId -gt 0) {
          [void]$pidsToStop.Add($procId)
        }
      }
    }
  }

  if ($pidsToStop.Count -gt 0) {
    Write-Step "Acik olan POS sunucu ve arayuz surecleri kapatiliyor..."
    foreach ($procId in $pidsToStop) {
      try {
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
      } catch {}
    }
    Start-Sleep -Milliseconds 800
  }
}

function Invoke-RobocopySafe($src, $dst, [string[]]$extraArgs) {
  if (-not (Test-Path $src)) { return }
  if (-not (Test-Path $dst)) {
    New-Item -ItemType Directory -Path $dst -Force | Out-Null
  }
  $args = @($src, $dst) + $extraArgs + @('/R:3', '/W:1', '/NFL', '/NDL', '/NJH', '/NJS', '/NC', '/NS')
  & robocopy @args | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "Dosya kopyalama hatasi (robocopy exit code: $LASTEXITCODE): $src -> $dst"
  }
}

try {
  Write-Host ""
  Write-Host "======================================================" -ForegroundColor White
  Write-Host "      Ally Cafe - Otomatik Guncelleme Araci" -ForegroundColor White
  Write-Host "======================================================" -ForegroundColor White
  Write-Host "Hedef klasor: $ProjectDir"
  Write-Host ""

  if (-not (Test-Path (Join-Path $ProjectDir 'package.json'))) {
    throw "Gecersiz proje klasoru! package.json bulunamadi: $ProjectDir"
  }

  # 1. GitHub'dan son surumu gecici klasore indir (henuz hicbir dosyaya dokunma)
  New-Item -ItemType Directory -Path $TempRoot -Force | Out-Null
  New-Item -ItemType Directory -Path $ExtractDir -Force | Out-Null

  Write-Step "GitHub uzerinden son guncelleme indiriliyor ($RepoOwner/$RepoName)..."
  Invoke-WebRequest -Uri $ZipUrl -OutFile $ZipPath -UseBasicParsing -TimeoutSec 60

  Write-Step "Guncelleme paketi aciliyor ve dogrulaniyor..."
  Expand-Archive -Path $ZipPath -DestinationPath $ExtractDir -Force

  $extractedSubDirs = Get-ChildItem -Path $ExtractDir -Directory
  if ($extractedSubDirs.Count -eq 0) {
    throw "Indirilen arsiv bos veya bozuk."
  }
  $SourceDir = $extractedSubDirs[0].FullName

  if (-not (Test-Path (Join-Path $SourceDir 'package.json')) -or -not (Test-Path (Join-Path $SourceDir 'src\App.jsx'))) {
    throw "Indirilen pakette gerekli proje dosyalari bulunamadi. Guncelleme iptal edildi."
  }
  Write-Ok "Guncelleme paketi dogrulandi."

  # 2. Acik POS sureclerini durdur
  Stop-PosProcesses

  # 3. Mevcut veritabanini (server\data) otomatik yedekle
  $BackupPath = $null
  if (Test-Path $DataDir) {
    $dataFiles = Get-ChildItem -Path $DataDir -File | Where-Object { $_.Name -ne '.gitkeep' }
    if ($dataFiles.Count -gt 0) {
      $stamp = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
      $BackupPath = Join-Path $BackupRoot "data_$stamp"
      New-Item -ItemType Directory -Path $BackupPath -Force | Out-Null
      foreach ($f in $dataFiles) {
        Copy-Item -Path $f.FullName -Destination (Join-Path $BackupPath $f.Name) -Force
      }
      Write-Ok "Mevcut veriler yedeklendi: $BackupPath"

      # En son 10 yedegi tut, eskileri temizle
      $oldBackups = Get-ChildItem -Path $BackupRoot -Directory | Sort-Object Name -Descending | Select-Object -Skip 10
      foreach ($old in $oldBackups) {
        Remove-Item -Path $old.FullName -Recurse -Force -ErrorAction SilentlyContinue
      }
    }
  }

  # 4. Bagimlilik degisikliklerini kontrol etmek icin eski hash'leri kaydet
  $rootPkgHashBefore   = Get-FileHashOrEmpty (Join-Path $ProjectDir 'package.json')
  $serverPkgHashBefore = Get-FileHashOrEmpty (Join-Path $ProjectDir 'server\package.json')

  # 5. Kod dosyalarini kopyala (server\data, server\backups ve node_modules ASLA dokunulmaz)
  Write-Step "Kod dosyalari guncelleniyor (veritabani ve menu korunuyor)..."

  # src klasorunu temiz sekilde esitle
  Invoke-RobocopySafe (Join-Path $SourceDir 'src') (Join-Path $ProjectDir 'src') @('/MIR')

  # scripts klasorunu guncelle
  if (Test-Path (Join-Path $SourceDir 'scripts')) {
    Invoke-RobocopySafe (Join-Path $SourceDir 'scripts') (Join-Path $ProjectDir 'scripts') @('/MIR')
  }

  # public klasoru varsa esitle
  if (Test-Path (Join-Path $SourceDir 'public')) {
    Invoke-RobocopySafe (Join-Path $SourceDir 'public') (Join-Path $ProjectDir 'public') @('/MIR')
  }

  # server klasorunu kopyala ama data, backups ve node_modules'i haric tut
  Invoke-RobocopySafe (Join-Path $SourceDir 'server') (Join-Path $ProjectDir 'server') @('/E', '/XD', 'data', 'backups', 'node_modules')

  # Kok dizindeki dosyalari kopyala (package.json, vite.config.js, index.html, .bat dosyalari vb.)
  $rootFiles = Get-ChildItem -Path $SourceDir -File
  foreach ($rf in $rootFiles) {
    Copy-Item -Path $rf.FullName -Destination (Join-Path $ProjectDir $rf.Name) -Force
  }

  Write-Ok "Dosyalar basariyla guncellendi."

  # 6. package.json degistiyse veya node_modules eksikse bagimliliklari guncelle
  $rootPkgHashAfter   = Get-FileHashOrEmpty (Join-Path $ProjectDir 'package.json')
  $serverPkgHashAfter = Get-FileHashOrEmpty (Join-Path $ProjectDir 'server\package.json')

  $needRootNpm = (-not (Test-Path (Join-Path $ProjectDir 'node_modules'))) -or ($rootPkgHashBefore -ne $rootPkgHashAfter)
  $needSrvNpm  = (-not (Test-Path (Join-Path $ProjectDir 'server\node_modules'))) -or ($serverPkgHashBefore -ne $serverPkgHashAfter)

  if ($needRootNpm) {
    Write-Step "Frontend bagimliliklari guncelleniyor (npm install)..."
    Push-Location $ProjectDir
    try {
      & npm install
      if ($LASTEXITCODE -ne 0) { throw "npm install basarisiz oldu." }
    } finally {
      Pop-Location
    }
    Write-Ok "Frontend bagimliliklari hazir."
  }

  if ($needSrvNpm) {
    Write-Step "Sunucu bagimliliklari guncelleniyor (server\npm install)..."
    Push-Location (Join-Path $ProjectDir 'server')
    try {
      & npm install
      if ($LASTEXITCODE -ne 0) { throw "server npm install basarisiz oldu." }
    } finally {
      Pop-Location
    }
    Write-Ok "Sunucu bagimliliklari hazir."
  }

  Write-Host ""
  Write-Host "======================================================" -ForegroundColor Green
  Write-Host "  GUNCELLEME TAMAMLANDI!" -ForegroundColor Green
  Write-Host "  Kasadaki menu, fiyat, stok ve satis verileriniz" -ForegroundColor Green
  Write-Host "  korundu (server\data klasorune dokunulmadi)." -ForegroundColor Green
  if ($BackupPath) {
    Write-Host "  Yedek: $BackupPath" -ForegroundColor Gray
  }
  Write-Host "======================================================" -ForegroundColor Green
  Write-Host ""
  exit 0
}
catch {
  Write-Host ""
  Write-Host "[HATA] Guncelleme sirasinda bir sorun olustu:" -ForegroundColor Red
  Write-Host $_.Exception.Message -ForegroundColor Red
  Write-Host "Mevcut verileriniz (server\data) degistirilmedi." -ForegroundColor Yellow
  Write-Host ""
  exit 1
}
finally {
  if (Test-Path $TempRoot) {
    Remove-Item -Path $TempRoot -Recurse -Force -ErrorAction SilentlyContinue
  }
}
