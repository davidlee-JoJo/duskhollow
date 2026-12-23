# D-6 - copy the 65 delivered audio files from art/incoming/audio to public/assets/audio.
#
# The incoming pack is read-only: this script never edits, renames or deletes anything under
# art/incoming/audio. Only the 65 media files (music_*.ogg, amb_*.ogg, sfx_*.wav) are copied;
# the vendor README.md / MANIFEST.json stay in art/incoming/audio.
#
# Usage:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-audio.ps1
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-audio.ps1 -CheckOnly
param(
  [switch]$CheckOnly
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'art\incoming\audio'
$dst = Join-Path $root 'public\assets\audio'

if (-not (Test-Path -LiteralPath $src)) {
  throw "Audio pack not found: $src"
}

$all = Get-ChildItem -LiteralPath $src -File
$music = @($all | Where-Object { $_.Name -match '^music_.+\.ogg$' })
$amb = @($all | Where-Object { $_.Name -match '^amb_.+\.ogg$' })
$sfx = @($all | Where-Object { $_.Name -match '^sfx_.+\.wav$' })
$media = @($music + $amb + $sfx | Sort-Object Name)

if ($music.Count -ne 7 -or $amb.Count -ne 3 -or $sfx.Count -ne 55 -or $media.Count -ne 65) {
  throw "Unexpected audio pack contents: music=$($music.Count) amb=$($amb.Count) sfx=$($sfx.Count) total=$($media.Count) (expected 7 / 3 / 55 / 65)"
}

if (-not $CheckOnly) {
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  # Remove stale media files in the output folder (only files this script owns).
  $expected = @{}
  foreach ($f in $media) { $expected[$f.Name] = $true }
  Get-ChildItem -LiteralPath $dst -File -ErrorAction SilentlyContinue | Where-Object {
    $_.Extension -in '.ogg', '.wav'
  } | ForEach-Object {
    if (-not $expected.ContainsKey($_.Name)) { Remove-Item -LiteralPath $_.FullName -Force }
  }
  foreach ($f in $media) {
    Copy-Item -LiteralPath $f.FullName -Destination (Join-Path $dst $f.Name) -Force
  }
}

$out = @(Get-ChildItem -LiteralPath $dst -File -ErrorAction SilentlyContinue)
$outMedia = @($out | Where-Object { $_.Extension -in '.ogg', '.wav' })
if ($outMedia.Count -ne 65) {
  throw "Output check failed: $dst has $($outMedia.Count) media files (expected 65)"
}
$stray = @($out | Where-Object { $_.Extension -notin '.ogg', '.wav' })
if ($stray.Count -gt 0) {
  throw "Output check failed: non-media files in public/assets/audio: $($stray.Name -join ', ')"
}

$total = 0L
foreach ($f in $media) {
  $target = Join-Path $dst $f.Name
  if (-not (Test-Path -LiteralPath $target)) { throw "Missing output file: $($f.Name)" }
  $a = (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash
  $b = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash
  if ($a -ne $b) { throw "Hash mismatch: $($f.Name)" }
  $total += $f.Length
}

Write-Output ("process-audio OK: music={0} amb={1} sfx={2} total={3} files, {4:N2} MB -> {5}" -f $music.Count, $amb.Count, $sfx.Count, $media.Count, ($total / 1MB), $dst)
