# P2D art post-processing: crop 3x2 skill sheets by content bbox and resize class portraits.
# Source images in art/raw are never modified; outputs go to public/assets/art/.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-p2d-art.ps1 --gl --ci --portraits
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-p2d-art.ps1 --diag
#
# Why not an equal 3x2 split: the painted icons drift across the nominal grid lines, so equal
# cells cut tips / bleed neighbours. We scan every pixel, build column/row occupancy
# projections, merge the closest runs (detached sparks / flame tails) until exactly cols x rows
# artwork blocks remain, then take a full-resolution content bbox (low threshold so faint glow
# and tips are included) inside each block, square it with 12px padding and centre it.
param(
  [string]$Root = (Split-Path -Parent $PSScriptRoot)
)

Add-Type -AssemblyName System.Drawing

$analyzerSource = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class SheetCellInfo {
  public int Row, Col, MinX, MinY, MaxX, MaxY, Count;
}

public static class SheetTools {
  public static string BgHex;

  public static SheetCellInfo[] Analyze(string path, int cols, int rows, int segThreshold, int bboxThreshold, int maxGapPx) {
    using (Bitmap src = new Bitmap(path)) {
      int W = src.Width, H = src.Height;
      BitmapData data = src.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
      int stride = data.Stride;
      byte[] buf = new byte[stride * H];
      Marshal.Copy(data.Scan0, buf, 0, buf.Length);
      src.UnlockBits(data);
      int bgB = buf[2], bgG = buf[1], bgR = buf[0];
      BgHex = string.Format("#{0:X2}{1:X2}{2:X2}", bgR, bgG, bgB);

      // Full-pixel projection: every column/row that contains ANY pixel above segThreshold.
      // (Sparse sampling misses thin flame tails and small floating sparks, splitting blocks.)
      int[] colCnt = new int[W];
      int[] rowCnt = new int[H];
      int seg2 = segThreshold * segThreshold;
      for (int y = 0; y < H; y++) {
        int rowOff = y * stride;
        for (int x = 0; x < W; x++) {
          int i = rowOff + x * 3;
          int db = buf[i] - bgB, dg = buf[i + 1] - bgG, dr = buf[i + 2] - bgR;
          if (dr * dr + dg * dg + db * db > seg2) { colCnt[x]++; rowCnt[y]++; }
        }
      }
      // Split into runs, then merge the closest runs until we have exactly cols / rows blocks.
      // Detached sparks and flame tails merge into their nearest artwork block (small gap),
      // while the wide gutters between icons stay intact.
      List<int[]> colRuns = MergeToCount(Runs1D(colCnt), cols, W);
      List<int[]> rowRuns = MergeToCount(Runs1D(rowCnt), rows, H);
      if (colRuns.Count != cols || rowRuns.Count != rows) {
        throw new Exception("Expected " + cols + "x" + rows + " content blocks but found " + colRuns.Count + "x" + rowRuns.Count);
      }

      // Full-resolution bbox per block (block bounds sit inside empty gutters, so blocks never bleed).
      List<SheetCellInfo> result = new List<SheetCellInfo>();
      int thr2 = bboxThreshold * bboxThreshold;
      for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
          int bx0 = colRuns[c][0];
          int bx1 = colRuns[c][1];
          int by0 = rowRuns[r][0];
          int by1 = rowRuns[r][1];
          int minX = bx1, minY = by1, maxX = bx0, maxY = by0, count = 0;
          for (int y = by0; y <= by1; y++) {
            int rowOff = y * stride;
            for (int x = bx0; x <= bx1; x++) {
              int i = rowOff + x * 3;
              int db = buf[i] - bgB, dg = buf[i + 1] - bgG, dr = buf[i + 2] - bgR;
              if (dr * dr + dg * dg + db * db > thr2) {
                count++;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          SheetCellInfo info = new SheetCellInfo();
          info.Row = r; info.Col = c;
          info.MinX = minX; info.MinY = minY; info.MaxX = maxX; info.MaxY = maxY;
          info.Count = count;
          result.Add(info);
        }
      }
      return result.ToArray();
    }
  }

  private static List<int[]> Runs1D(int[] counts) {
    List<int[]> runs = new List<int[]>();
    int n = counts.Length, start = -1;
    for (int i = 0; i < n; i++) {
      if (counts[i] > 0 && start < 0) start = i;
      else if (counts[i] <= 0 && start >= 0) { runs.Add(new int[] { start, i - 1 }); start = -1; }
    }
    if (start >= 0) runs.Add(new int[] { start, n - 1 });
    return runs;
  }

  private static List<int[]> MergeToCount(List<int[]> runs, int target, int maxCoord) {
    while (runs.Count > target && runs.Count > 1) {
      int best = 0;
      int bestGap = int.MaxValue;
      for (int k = 0; k < runs.Count - 1; k++) {
        int gap = runs[k + 1][0] - runs[k][1];
        if (gap < bestGap) { bestGap = gap; best = k; }
      }
      runs[best][1] = runs[best + 1][1];
      runs.RemoveAt(best + 1);
    }
    return runs;
  }
}
'@
Add-Type -TypeDefinition $analyzerSource -ReferencedAssemblies 'System.Drawing' -Language CSharp

function Save-JpegSquare {
  param([System.Drawing.Bitmap]$Source, [System.Drawing.Rectangle]$Crop, [int]$Size, [int]$Quality, [string]$OutPath)
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $dest = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $g.DrawImage($Source, $dest, $Crop, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)
  $bmp.Save($OutPath, $codec, $params)
  $bmp.Dispose()
}

function Get-SheetCells {
  param([string]$Path, [int]$Cols = 3, [int]$Rows = 2, [int]$SegThreshold = 30, [int]$BboxThreshold = 16)
  $raw = [SheetTools]::Analyze($Path, $Cols, $Rows, $SegThreshold, $BboxThreshold, 0)
  $bg = [SheetTools]::BgHex
  $out = @()
  foreach ($c in $raw) {
    $out += [pscustomobject]@{
      Row = $c.Row; Col = $c.Col; ContentPx = $c.Count
      MinX = $c.MinX; MinY = $c.MinY; MaxX = $c.MaxX; MaxY = $c.MaxY
      Bg = $bg
    }
  }
  return $out
}

function Export-Sheet {
  param([string]$SheetPath, [string[]]$Names, [string]$OutDir, [int]$Size = 256, [int]$Quality = 88, [int]$Pad = 12)
  $src = [System.Drawing.Bitmap]::FromFile($SheetPath)
  $W = $src.Width; $H = $src.Height
  $cells = Get-SheetCells -Path $SheetPath -Cols 3 -Rows 2
  $i = 0
  foreach ($cell in $cells) {
    $name = if ($i -lt $Names.Count) { $Names[$i] } else { '' }
    $i++
    # Empty names intentionally skip a sheet cell (e.g. an unused sixth icon).
    if ([string]::IsNullOrWhiteSpace($name)) { continue }
    $cw = $cell.MaxX - $cell.MinX + 1; $ch = $cell.MaxY - $cell.MinY + 1
    $side = [Math]::Max($cw, $ch) + 2 * $Pad
    $cx = ($cell.MinX + $cell.MaxX + 1) / 2.0; $cy = ($cell.MinY + $cell.MaxY + 1) / 2.0
    $sx = [int][Math]::Round($cx - $side / 2.0); $sy = [int][Math]::Round($cy - $side / 2.0)
    if ($sx -lt 0) { $sx = 0 }; if ($sy -lt 0) { $sy = 0 }
    if ($sx + $side -gt $W) { $sx = $W - $side }; if ($sy + $side -gt $H) { $sy = $H - $side }
    $crop = New-Object System.Drawing.Rectangle($sx, $sy, [int]$side, [int]$side)
    $out = Join-Path $OutDir ($name + '.jpg')
    Save-JpegSquare -Source $src -Crop $crop -Size $Size -Quality $Quality -OutPath $out
    Write-Output ("{0}  cell(r{1}c{2})  bbox=({3},{4})-({5},{6}) [{7}x{8}]  crop=({9},{10},{11})  bg={12}" -f $name, $cell.Row, $cell.Col, $cell.MinX, $cell.MinY, $cell.MaxX, $cell.MaxY, $cw, $ch, $sx, $sy, $side, $cell.Bg)
  }
  $src.Dispose()
}

function Export-Portrait {
  param([string]$SrcPath, [string]$OutPath, [int]$Width = 480, [int]$Height = 600, [int]$Quality = 82)
  $src = [System.Drawing.Bitmap]::FromFile($SrcPath)
  # Center-crop to the target aspect ratio, then resize.
  $targetAspect = [double]$Width / $Height
  $srcAspect = [double]$src.Width / $src.Height
  $cw = $src.Width; $ch = $src.Height; $cx = 0; $cy = 0
  if ($srcAspect -gt $targetAspect) { $cw = [int]($src.Height * $targetAspect); $cx = [int](($src.Width - $cw) / 2) }
  elseif ($srcAspect -lt $targetAspect) { $ch = [int]($src.Width / $targetAspect); $cy = [int](($src.Height - $ch) * 0.25) }
  $bmp = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $Width, $Height)), (New-Object System.Drawing.Rectangle($cx, $cy, $cw, $ch)), [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)
  $bmp.Save($OutPath, $codec, $params)
  $bmp.Dispose(); $src.Dispose()
  Write-Output ("portrait {0} -> {1}x{2}" -f (Split-Path -Leaf $OutPath), $Width, $Height)
}

$raw = Join-Path $Root 'art\raw'
$art = Join-Path $Root 'public\assets\art'
$skills = Join-Path $art 'skills'
New-Item -ItemType Directory -Force -Path $skills | Out-Null

if ($args -contains '--gl') {
  # Sheet order (docs/ART_PROMPT_PACK.md): Piercing Shot, Fan of Thorns, Hunter's Mark,
  # Smoke Veil, Venom Flask, Rift Volley.
  Export-Sheet -SheetPath (Join-Path $raw 'SKILL_SHEET_GLOAMHUNTER.png') -Names @('piercingShot', 'fanOfThorns', 'huntersMark', 'smokeVeil', 'venomFlask', 'riftVolley') -OutDir $skills
}
if ($args -contains '--ci') {
  # Sheet order (docs/ART_PROMPT_PACK.md): (1) Ember Bolt, (2) Kindle, (3) Frostveil Nova,
  # (4) Ashen Ward, (5) Meteor Sigil, (6) Gloam Rift. Ember Bolt is the basic attack icon.
  Export-Sheet -SheetPath (Join-Path $raw 'SKILL_SHEET_CINDERWEAVER.png') -Names @('emberBolt', 'kindle', 'frostveilNova', 'ashenWard', 'meteorSigil', 'gloamRift') -OutDir $skills
}
if ($args -contains '--portraits') {
  Export-Portrait -SrcPath (Join-Path $raw 'KEY_CLASS_GLOAMHUNTER.png') -OutPath (Join-Path $art 'key-class-gloamhunter.jpg')
  Export-Portrait -SrcPath (Join-Path $raw 'KEY_CLASS_CINDERWEAVER.png') -OutPath (Join-Path $art 'key-class-cinderweaver.jpg')
}
if ($args -contains '--diag') {
  foreach ($sheet in @('SKILL_SHEET_GLOAMHUNTER.png', 'SKILL_SHEET_CINDERWEAVER.png')) {
    Write-Output "== $sheet =="
    foreach ($cell in (Get-SheetCells -Path (Join-Path $raw $sheet) -Cols 3 -Rows 2)) {
      Write-Output ("cell(r{0}c{1}) contentPx={2} bbox=({3},{4})-({5},{6}) size={7}x{8}" -f $cell.Row, $cell.Col, $cell.ContentPx, $cell.MinX, $cell.MinY, $cell.MaxX, $cell.MaxY, ($cell.MaxX - $cell.MinX + 1), ($cell.MaxY - $cell.MinY + 1))
    }
  }
}
