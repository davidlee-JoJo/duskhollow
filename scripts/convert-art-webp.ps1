param(
  [string]$Ffmpeg = 'ffmpeg',
  [switch]$KeepPng,
  [switch]$CheckOnly
)

# D-19 (F2) — convert heavy PNG art to WebP (libwebp) to cut transfer size:
#   public/assets/art/items/*.png (35 icons, 256x256 opaque)  -> *.webp (q92)
#   public/assets/art/props/*.png (6 transparent scene props) -> *.webp (q92)
#   public/assets/art/loot/*.png  (4 transparent loot icons)  -> *.webp (q90)
# warMaul gets a mild gamma lift (E3: it was the darkest item icon at mean luma 22.6).
# PNG originals remain reproducible from art/incoming (D-17 scripts) / art/incoming/generated raw (D-18 script);
# pass -KeepPng to keep the PNGs next to the WebP files.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not $CheckOnly -and -not (Test-Path $Ffmpeg)) {
  $cmd = Get-Command $Ffmpeg -ErrorAction SilentlyContinue
  if (-not $cmd) { throw "ffmpeg not found: $Ffmpeg (pass -Ffmpeg <path-to-ffmpeg.exe>)" }
  $Ffmpeg = $cmd.Source
}

$targets = @(
  @{ dir = 'public/assets/art/items'; quality = 92; filter = $null },
  @{ dir = 'public/assets/art/props'; quality = 92; filter = $null },
  @{ dir = 'public/assets/art/loot';  quality = 90; filter = $null }
)

$totalBefore = 0
$totalAfter = 0
$count = 0
if ($CheckOnly) {
  foreach ($t in $targets) {
    $dir = Join-Path $root $t.dir
    if (-not (Test-Path $dir)) { continue }
    foreach ($w in Get-ChildItem $dir -Filter *.webp) {
      $totalAfter += $w.Length
      $count++
    }
  }
  Write-Output ('Checked {0} WebP files: {1:N0} B total' -f $count, $totalAfter)
  exit 0
}
foreach ($t in $targets) {
  $dir = Join-Path $root $t.dir
  if (-not (Test-Path $dir)) { continue }
  foreach ($png in Get-ChildItem $dir -Filter *.png | Sort-Object Name) {
    $webp = [System.IO.Path]::ChangeExtension($png.FullName, '.webp')
    $before = $png.Length
    $totalBefore += $before
    if ($CheckOnly) {
      if (Test-Path $webp) { $totalAfter += (Get-Item $webp).Length; $count++ } else { Write-Warning "missing $webp" }
      continue
    }
    $vf = $t.filter
    if ($png.BaseName -eq 'warMaul') { $vf = 'eq=gamma=1.28:brightness=0.015:saturation=1.03' }
    $args = @('-y', '-hide_banner', '-loglevel', 'error', '-i', $png.FullName, '-c:v', 'libwebp', '-quality', [string]$t.quality, '-compression_level', '6')
    if ($vf) { $args += @('-vf', $vf) }
    $args += $webp
    & $Ffmpeg @args
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $webp) -or (Get-Item $webp).Length -eq 0) {
      throw "ffmpeg failed for $($png.Name)"
    }
    $after = (Get-Item $webp).Length
    $totalAfter += $after
    $count++
    Write-Output ('{0,-28} {1,8:N0} -> {2,8:N0} B ({3,5:P0})' -f $png.Name, $before, $after, ($after / $before))
    if (-not $KeepPng) { Remove-Item $png.FullName }
  }
}

if ($CheckOnly) {
  Write-Output ('Checked {0} WebP files: {1:N0} B total' -f $count, $totalAfter)
} else {
  Write-Output ('Converted {0} files: {1:N0} B -> {2:N0} B ({3:P0})' -f $count, $totalBefore, $totalAfter, ($totalAfter / [math]::Max(1, $totalBefore)))
}
