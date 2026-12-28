param(
  [string]$Root = (Split-Path -Parent $PSScriptRoot)
)

# D-17: post-process ComfyUI-generated raw item / action icons (1024x1024 PNG in
# art/incoming/generated/items, gitignored) into 256x256 PNG icons on a #16161a dark plate
# matching public/assets/art/items/ICON_SHEET_MISSING_01 outputs.
# Raw originals are never modified. Auto-frame trims white paper margins, finds the object
# bounding box, crops a square around it and normalises the base background colour to #16161b.

Add-Type -AssemblyName System.Drawing

$cs = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class D17IconArt {
  static byte[] Load24(string path, out int W, out int H, out int stride) {
    using (Bitmap src = new Bitmap(path)) {
      W = src.Width; H = src.Height;
      BitmapData d = src.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
      stride = d.Stride;
      byte[] buf = new byte[stride * H];
      Marshal.Copy(d.Scan0, buf, 0, buf.Length);
      src.UnlockBits(d);
      return buf;
    }
  }

  static int Lum(int b, int r, int g) { return (r * 30 + g * 59 + b * 11) / 100; }

  public static string Export(string srcPath, string outPath, int size, double fill, int tr, int tg, int tb, bool autoFrame, int thr, double zoom, double gain) {
    int W, H, stride;
    byte[] buf = Load24(srcPath, out W, out H, out stride);
    int cropX = 0, cropY = 0, cropW = W, cropH = H;
    int innerX = 0, innerY = 0, innerW = W, innerH = H;
    double bgB = 20, bgG = 20, bgR = 24;
    double bw = 0, bh = 0;

    if (autoFrame) {
      // 1) Trim uniform white paper margin / frame: scan edges until >=55% of the line is dark.
      int darkCut = 110;
      while (innerY < H - 40) {
        int dark = 0;
        for (int x = 0; x < W; x++) { int i = innerY * stride + x * 3; if (Lum(buf[i], buf[i + 2], buf[i + 1]) < darkCut) dark++; }
        if (dark >= W * 0.55) break;
        innerY++;
      }
      while (innerH > 80) {
        int y = innerY + innerH - 1; if (y >= H) y = H - 1;
        int dark = 0;
        for (int x = 0; x < W; x++) { int i = y * stride + x * 3; if (Lum(buf[i], buf[i + 2], buf[i + 1]) < darkCut) dark++; }
        if (dark >= W * 0.55) break;
        innerH--;
      }
      while (innerX < W - 40) {
        int dark = 0;
        for (int y = innerY; y < innerY + innerH; y++) { int i = y * stride + innerX * 3; if (Lum(buf[i], buf[i + 2], buf[i + 1]) < darkCut) dark++; }
        if (dark >= innerH * 0.55) break;
        innerX++;
      }
      while (innerW > 80) {
        int x = innerX + innerW - 1; if (x >= W) x = W - 1;
        int dark = 0;
        for (int y = innerY; y < innerY + innerH; y++) { int i = y * stride + x * 3; if (Lum(buf[i], buf[i + 2], buf[i + 1]) < darkCut) dark++; }
        if (dark >= innerH * 0.55) break;
        innerW--;
      }
      if (innerW < 120 || innerH < 120) { innerX = 0; innerY = 0; innerW = W; innerH = H; }

      // 2) Estimate the dark background colour from dark pixels on a 24px ring inside the trimmed area.
      double sr = 0, sg = 0, sb = 0; long n = 0;
      for (int k = 0; k < 2; k++) {
        int off = (k == 0 ? 14 : 34);
        for (int x = innerX + off; x < innerX + innerW - off; x += 2) {
          for (int t = 0; t < 2; t++) {
            int y = t == 0 ? innerY + off : innerY + innerH - 1 - off;
            if (y < 0 || y >= H || x < 0 || x >= W) continue;
            int i = y * stride + x * 3;
            int l = Lum(buf[i], buf[i + 2], buf[i + 1]);
            if (l < 85) { sb += buf[i]; sg += buf[i + 1]; sr += buf[i + 2]; n++; }
          }
        }
      }
      if (n > 20) { bgR = sr / n; bgG = sg / n; bgB = sb / n; }

      // 3) Content bounding box: non-near-white pixels that differ from the dark background.
      int[] colCnt = new int[W];
      int[] rowCnt = new int[H];
      for (int y = innerY; y < innerY + innerH; y++) {
        int rb = y * stride;
        for (int x = innerX; x < innerX + innerW; x++) {
          int i = rb + x * 3;
          int b = buf[i], g = buf[i + 1], r = buf[i + 2];
          if (r > 205 && g > 205 && b > 205 && Math.Abs(r - g) < 28 && Math.Abs(g - b) < 28) continue; // leftover white frame
          if (Math.Abs(b - bgB) > thr || Math.Abs(g - bgG) > thr || Math.Abs(r - bgR) > thr) { colCnt[x]++; rowCnt[y]++; }
        }
      }
      int minX = -1, maxX = -1, minY = -1, maxY = -1;
      int minCount = Math.Max(2, (int)(Math.Min(innerW, innerH) * 0.004));
      for (int x = innerX; x < innerX + innerW; x++) if (colCnt[x] >= minCount) { if (minX < 0) minX = x; maxX = x; }
      for (int y = innerY; y < innerY + innerH; y++) if (rowCnt[y] >= minCount) { if (minY < 0) minY = y; maxY = y; }
      if (minX < 0 || minY < 0) { minX = innerX; maxX = innerX + innerW - 1; minY = innerY; maxY = innerY + innerH - 1; }
      bw = maxX - minX + 1; bh = maxY - minY + 1;

      double side = Math.Max(bw, bh) / fill;
      double maxSide = Math.Min(innerW, innerH) * 1.0;
      if (side > maxSide) side = maxSide;
      if (zoom > 0.1) side = side / zoom;
      if (side < 64) side = Math.Min(64, Math.Min(innerW, innerH));
      double cx = (minX + maxX + 1) / 2.0, cy = (minY + maxY + 1) / 2.0;
      // Crop is always clamped inside the trimmed dark area so white margins never leak in.
      cropX = (int)Math.Round(cx - side / 2.0);
      cropY = (int)Math.Round(cy - side / 2.0);
      cropW = (int)Math.Round(side);
      cropH = cropW;
      if (cropX < innerX) cropX = innerX;
      if (cropY < innerY) cropY = innerY;
      if (cropX + cropW > innerX + innerW) cropX = innerX + innerW - cropW;
      if (cropY + cropH > innerY + innerH) cropY = innerY + innerH - cropH;
      if (cropX < innerX) cropX = innerX;
      if (cropY < innerY) cropY = innerY;
    }

    using (Bitmap src = new Bitmap(srcPath))
    using (Bitmap outp = new Bitmap(size, size, PixelFormat.Format24bppRgb)) {
      using (Graphics g = Graphics.FromImage(outp)) {
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        g.CompositingMode = CompositingMode.SourceCopy;
        if (autoFrame) {
          using (SolidBrush br = new SolidBrush(Color.FromArgb((int)bgR, (int)bgG, (int)bgB))) g.FillRectangle(br, 0, 0, size, size);
          g.DrawImage(src, new Rectangle(0, 0, size, size), new Rectangle(cropX, cropY, cropW, cropH), GraphicsUnit.Pixel);
        } else {
          g.DrawImage(src, new Rectangle(0, 0, size, size), new Rectangle(0, 0, src.Width, src.Height), GraphicsUnit.Pixel);
        }
      }
      {
        // 4) Optional gain (darken/brighten) then normalise corner background to #16161b (22,22,27).
        BitmapData d = outp.LockBits(new Rectangle(0, 0, size, size), ImageLockMode.ReadWrite, PixelFormat.Format24bppRgb);
        int st = d.Stride;
        byte[] ob = new byte[st * size];
        Marshal.Copy(d.Scan0, ob, 0, ob.Length);
        if (gain > 0.01 && Math.Abs(gain - 1.0) > 0.001) {
          for (int p = 0; p < ob.Length; p++) {
            int v = (int)Math.Round(ob[p] * gain);
            ob[p] = (byte)(v < 0 ? 0 : (v > 255 ? 255 : v));
          }
        }
        double cr = 0, cg = 0, cb = 0; int cn = 0;
        int[] cxs = { 4, size - 10, 4, size - 10 };
        int[] cys = { 4, 4, size - 10, size - 10 };
        for (int c = 0; c < 4; c++) for (int yy = cys[c]; yy < cys[c] + 6; yy++) for (int xx = cxs[c]; xx < cxs[c] + 6; xx++) {
          int i = yy * st + xx * 3; cb += ob[i]; cg += ob[i + 1]; cr += ob[i + 2]; cn++;
        }
        double offB = tb - cb / cn, offG = tg - cg / cn, offR = tr - cr / cn;
        for (int y = 0; y < size; y++) {
          int rb = y * st;
          for (int x = 0; x < size; x++) {
            int i = rb + x * 3; int v;
            v = (int)Math.Round(ob[i] + offB); ob[i] = (byte)(v < 0 ? 0 : (v > 255 ? 255 : v));
            v = (int)Math.Round(ob[i + 1] + offG); ob[i + 1] = (byte)(v < 0 ? 0 : (v > 255 ? 255 : v));
            v = (int)Math.Round(ob[i + 2] + offR); ob[i + 2] = (byte)(v < 0 ? 0 : (v > 255 ? 255 : v));
          }
        }
        Marshal.Copy(ob, 0, d.Scan0, ob.Length);
        outp.UnlockBits(d);
      }
      string dir = Path.GetDirectoryName(outPath);
      if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
      outp.Save(outPath, ImageFormat.Png);
    }
    return String.Format("bbox {0:0}x{1:0}, crop ({2},{3}) {4}x{4}, bg ({5:0},{6:0},{7:0}) -> {8}x{8} ({9} bytes)",
      bw, bh, cropX, cropY, cropW, Math.Round(bgR), Math.Round(bgG), Math.Round(bgB), size, new FileInfo(outPath).Length);
  }
}
'@

Add-Type -TypeDefinition $cs -ReferencedAssemblies 'System.Drawing' -Language CSharp

$rawDir = Join-Path $Root 'art\incoming\generated\items'
$itemsOut = Join-Path $Root 'public\assets\art\items'
$uiOut = Join-Path $Root 'public\assets\art\ui'

# target base colour matches the existing ICON_SHEET_MISSING_01 outputs (#16161b ≈ 22,22,27)
$tr = 22; $tg = 22; $tb = 27

$icons = @(
  @{ Id = 'ironSword';        Src = 'z-image-turbo_00022_.png'; Auto = $true },
  @{ Id = 'warMaul';          Src = 'z-image-turbo_00051_.png'; Auto = $true },
  @{ Id = 'ashenBlade';       Src = 'z-image-turbo_00052_.png'; Auto = $true },
  @{ Id = 'bellMaul';         Src = 'z-image-turbo_00053_.png'; Auto = $true },
  @{ Id = 'emberScepter';     Src = 'z-image-turbo_00028_.png'; Auto = $true },
  @{ Id = 'towerShield';      Src = 'z-image-turbo_00064_.png'; Auto = $true },
  @{ Id = 'emberLantern';     Src = 'z-image-turbo_00029_.png'; Auto = $true },
  @{ Id = 'ironSallet';       Src = 'z-image-turbo_00030_.png'; Auto = $true },
  @{ Id = 'wardenGreathelm';  Src = 'z-image-turbo_00031_.png'; Auto = $true },
  @{ Id = 'paddedHauberk';    Src = 'z-image-turbo_00023_.png'; Auto = $true },
  @{ Id = 'ironCuirass';      Src = 'z-image-turbo_00032_.png'; Auto = $true },
  @{ Id = 'oathplate';        Src = 'z-image-turbo_00033_.png'; Auto = $true },
  @{ Id = 'leatherGloves';    Src = 'z-image-turbo_00054_.png'; Auto = $true },
  @{ Id = 'ironGrips';        Src = 'z-image-turbo_00035_.png'; Auto = $true },
  @{ Id = 'scoutBoots';       Src = 'z-image-turbo_00036_.png'; Auto = $true },
  @{ Id = 'ironGreaves';      Src = 'z-image-turbo_00055_.png'; Auto = $true },
  @{ Id = 'emberTreads';      Src = 'z-image-turbo_00038_.png'; Auto = $true },
  @{ Id = 'hideBelt';         Src = 'z-image-turbo_00039_.png'; Auto = $true },
  @{ Id = 'oathbuckle';       Src = 'z-image-turbo_00040_.png'; Auto = $true },
  @{ Id = 'emberSash';        Src = 'z-image-turbo_00041_.png'; Auto = $true },
  @{ Id = 'travelerCharm';    Src = 'z-image-turbo_00042_.png'; Auto = $true },
  @{ Id = 'gloamTalisman';    Src = 'z-image-turbo_00043_.png'; Auto = $true; Thr = 48; Zoom = 1.3; Gain = 1.18 },
  @{ Id = 'copperBand';       Src = 'z-image-turbo_00044_.png'; Auto = $true },
  @{ Id = 'emberSignet';      Src = 'z-image-turbo_00045_.png'; Auto = $true },
  @{ Id = 'emberDust';        Src = 'z-image-turbo_00062_.png'; Auto = $true; Thr = 72 },
  @{ Id = 'shard';            Src = 'z-image-turbo_00061_.png'; Auto = $true },
  @{ Id = 'gloamResidue';     Src = 'z-image-turbo_00059_.png'; Auto = $true }
)

$actions = @(
  @{ Id = 'dodge';  Src = 'z-image-turbo_00065_.png'; Auto = $false; Gain = 1.0 },
  @{ Id = 'potion'; Src = 'z-image-turbo_00050_.png'; Auto = $true }
)

foreach ($e in $icons) {
  $src = Join-Path $rawDir $e.Src
  if (-not (Test-Path $src)) { Write-Output ("MISSING " + $e.Src); continue }
  $dst = Join-Path $itemsOut ($e.Id + '.png')
  $thr = 42
  if ($e.ContainsKey('Thr')) { $thr = [int]$e.Thr }
  $zoom = 1.0
  if ($e.ContainsKey('Zoom')) { $zoom = [double]$e.Zoom }
  $gain = 1.0
  if ($e.ContainsKey('Gain')) { $gain = [double]$e.Gain }
  $log = [D17IconArt]::Export($src, $dst, 256, 0.78, $tr, $tg, $tb, [bool]$e.Auto, $thr, $zoom, $gain)
  Write-Output ("item " + $e.Id.PadRight(18) + " <- " + $e.Src + " : " + $log)
}

foreach ($e in $actions) {
  $src = Join-Path $rawDir $e.Src
  if (-not (Test-Path $src)) { Write-Output ("MISSING " + $e.Src); continue }
  $dst = Join-Path $uiOut ('action-' + $e.Id + '.png')
  $gain = 1.0
  if ($e.ContainsKey('Gain')) { $gain = [double]$e.Gain }
  $log = [D17IconArt]::Export($src, $dst, 256, 0.78, $tr, $tg, $tb, [bool]$e.Auto, 42, 1.0, $gain)
  Write-Output ("action " + $e.Id + " <- " + $e.Src + " : " + $log)
}
