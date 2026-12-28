param(
  [string]$Root = (Split-Path -Parent $PSScriptRoot),
  [string]$Only = ''
)

# D-18: cut out ComfyUI-generated raw scene props, ground loot icons and UI glyph icons
# (isolated on flat pure white backgrounds in art/incoming/generated/{scene,loot,ui}, gitignored)
# into transparent PNGs under public/assets/art/{props,loot,ui}.
# Raw originals are never modified.
#
# Pipeline per image:
#   1) estimate the flat white background from the four corners
#   2) flood-fill background from the image borders (colour distance + light low-saturation rule)
#   3) keep connected foreground components by area (or only the largest for UI glyphs)
#   4) erode the mask by N pixels to cut anti-aliased white fringes, find the content bbox
#   5) draw the cropped content through premultiplied-alpha HighQualityBicubic into a square canvas
#      (bottom-aligned with a 4% pad for scene props/loot so the content bottom sits on anchorY 0.96;
#       centred for UI icons), then write straight-alpha 32-bit PNG.

Add-Type -AssemblyName System.Drawing

$cs = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class D18Art {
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

  public static string Export(string srcPath, string outPath, int size, string align, int tol, int erode, double pad, int minArea, bool keepLargest, int lightCut, int satCut, bool punchHoles) {
    int W, H, stride;
    byte[] buf = Load24(srcPath, out W, out H, out stride);

    // 1) Estimate the white background colour from 16x16 corner patches.
    double bgR = 0, bgG = 0, bgB = 0; long cn = 0;
    int patch = 16;
    for (int cy = 0; cy < 2; cy++) {
      for (int cx = 0; cx < 2; cx++) {
        int x0 = cx == 0 ? 0 : W - patch;
        int y0 = cy == 0 ? 0 : H - patch;
        for (int y = y0; y < y0 + patch; y++) {
          for (int x = x0; x < x0 + patch; x++) {
            int i = y * stride + x * 3;
            bgB += buf[i]; bgG += buf[i + 1]; bgR += buf[i + 2]; cn++;
          }
        }
      }
    }
    if (cn > 0) { bgR /= cn; bgG /= cn; bgB /= cn; }

    // 2) Flood-fill background from the borders.
    bool[] bg = new bool[W * H];
    int[] queue = new int[W * H];
    int qh = 0, qt = 0;
    for (int x = 0; x < W; x++) { QueueIfBg(buf, stride, W, x, 0, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut); QueueIfBg(buf, stride, W, x, H - 1, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut); }
    for (int y = 0; y < H; y++) { QueueIfBg(buf, stride, W, 0, y, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut); QueueIfBg(buf, stride, W, W - 1, y, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut); }
    while (qh < qt) {
      int p = queue[qh++];
      int px = p % W, py = p / W;
      if (px > 0) QueueIfBg(buf, stride, W, px - 1, py, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut);
      if (px < W - 1) QueueIfBg(buf, stride, W, px + 1, py, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut);
      if (py > 0) QueueIfBg(buf, stride, W, px, py - 1, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut);
      if (py < H - 1) QueueIfBg(buf, stride, W, px, py + 1, bg, queue, ref qt, bgR, bgG, bgB, tol, lightCut, satCut);
    }

    // 2b) Optional enclosed-white punch-out (removes white gaps between coins/objects that the border flood cannot reach).
    if (punchHoles) {
      for (int y = 0; y < H; y++) {
        for (int x = 0; x < W; x++) {
          int idx = y * W + x;
          if (bg[idx]) continue;
          bool whiteHole;
          IsBgLike(buf, stride, x, y, bgR, bgG, bgB, tol + 8, 235, 22, out whiteHole);
          if (whiteHole) bg[idx] = true;
        }
      }
    }

    // 3) Connected components of foreground pixels; keep by area.
    int[] label = new int[W * H];
    bool[] keep = new bool[W * H];
    int[] compQueue = new int[W * H];
    int[] compPixels = new int[W * H];
    int curLabel = 0;
    int largestLabel = -1, largestArea = -1;
    int keptCount = 0;
    for (int y = 0; y < H; y++) {
      for (int x = 0; x < W; x++) {
        int idx = y * W + x;
        if (bg[idx] || label[idx] != 0) continue;
        curLabel++;
        int ch = 0, ct = 0;
        compQueue[ct++] = idx; label[idx] = curLabel;
        while (ch < ct) {
          int p = compQueue[ch++];
          compPixels[ch - 1] = p;
          int px = p % W, py = p / W;
          if (px > 0) AddFg(px - 1, py, W, bg, label, compQueue, ref ct, curLabel);
          if (px < W - 1) AddFg(px + 1, py, W, bg, label, compQueue, ref ct, curLabel);
          if (py > 0) AddFg(px, py - 1, W, bg, label, compQueue, ref ct, curLabel);
          if (py < H - 1) AddFg(px, py + 1, W, bg, label, compQueue, ref ct, curLabel);
        }
        if (ct > largestArea) { largestArea = ct; largestLabel = curLabel; }
        if (!keepLargest && ct >= minArea) {
          for (int k = 0; k < ct; k++) keep[compPixels[k]] = true;
          keptCount++;
        }
      }
    }
    if (keepLargest && largestLabel > 0) {
      // Second pass: mark pixels of the largest component.
      for (int i = 0; i < W * H; i++) if (label[i] == largestLabel) keep[i] = true;
      keptCount = 1;
    }
    if (keptCount == 0) return "ERROR: no foreground component kept in " + srcPath;

    // 4) Erode the kept mask to remove anti-aliased white fringes; find content bbox.
    for (int e = 0; e < erode; e++) {
      bool[] next = new bool[W * H];
      for (int y = 1; y < H - 1; y++) {
        for (int x = 1; x < W - 1; x++) {
          int idx = y * W + x;
          if (!keep[idx]) continue;
          if (!keep[idx - 1] || !keep[idx + 1] || !keep[idx - W] || !keep[idx + W]) continue;
          next[idx] = true;
        }
      }
      keep = next;
    }
    int minX = W, minY = H, maxX = -1, maxY = -1;
    for (int y = 0; y < H; y++) {
      for (int x = 0; x < W; x++) {
        if (!keep[y * W + x]) continue;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (maxX < minX || maxY < minY) return "ERROR: empty mask after erode in " + srcPath;
    int bw = maxX - minX + 1, bh = maxY - minY + 1;

    // 5) Premultiplied source bitmap (transparent pixels carry zero RGB so scaling cannot bleed white).
    using (Bitmap src = new Bitmap(W, H, PixelFormat.Format32bppPArgb)) {
      BitmapData sd = src.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.WriteOnly, PixelFormat.Format32bppPArgb);
      int sst = sd.Stride;
      byte[] sbuf = new byte[sst * H];
      for (int y = 0; y < H; y++) {
        for (int x = 0; x < W; x++) {
          if (!keep[y * W + x]) continue;
          int si = y * stride + x * 3;
          int di = y * sst + x * 4;
          sbuf[di] = buf[si];
          sbuf[di + 1] = buf[si + 1];
          sbuf[di + 2] = buf[si + 2];
          sbuf[di + 3] = 255;
        }
      }
      Marshal.Copy(sbuf, 0, sd.Scan0, sbuf.Length);
      src.UnlockBits(sd);

      int padPx = (int)Math.Round(size * pad);
      int avail = size - padPx * 2;
      double scale = Math.Min((double)avail / bw, (double)avail / bh);
      if (scale > 1.0) scale = 1.0;
      int dstW = Math.Max(1, (int)Math.Round(bw * scale));
      int dstH = Math.Max(1, (int)Math.Round(bh * scale));
      int dstX = (int)Math.Round((size - dstW) / 2.0);
      int dstY = align == "bottom" ? size - padPx - dstH : (int)Math.Round((size - dstH) / 2.0);

      using (Bitmap tmp = new Bitmap(size, size, PixelFormat.Format32bppPArgb)) {
        using (Graphics g = Graphics.FromImage(tmp)) {
          g.Clear(Color.FromArgb(0, 0, 0, 0));
          g.CompositingMode = CompositingMode.SourceCopy;
          g.InterpolationMode = InterpolationMode.HighQualityBicubic;
          g.PixelOffsetMode = PixelOffsetMode.HighQuality;
          g.SmoothingMode = SmoothingMode.HighQuality;
          using (ImageAttributes ia = new ImageAttributes()) {
            ia.SetWrapMode(WrapMode.TileFlipXY);
            g.DrawImage(src, new Rectangle(dstX, dstY, dstW, dstH), minX, minY, bw, bh, GraphicsUnit.Pixel, ia);
          }
        }

        BitmapData td = tmp.LockBits(new Rectangle(0, 0, size, size), ImageLockMode.ReadOnly, PixelFormat.Format32bppPArgb);
        int tst = td.Stride;
        byte[] tbuf = new byte[tst * size];
        Marshal.Copy(td.Scan0, tbuf, 0, tbuf.Length);
        tmp.UnlockBits(td);

        // Straight-alpha ARGB output.
        using (Bitmap outp = new Bitmap(size, size, PixelFormat.Format32bppArgb)) {
          BitmapData od = outp.LockBits(new Rectangle(0, 0, size, size), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
          int ost = od.Stride;
          byte[] obuf = new byte[ost * size];
          for (int y = 0; y < size; y++) {
            for (int x = 0; x < size; x++) {
              int ti = y * tst + x * 4;
              int a = tbuf[ti + 3];
              if (a == 0) continue;
              int oi = y * ost + x * 4;
              obuf[oi] = (byte)Math.Min(255, (tbuf[ti] * 255 + a / 2) / a);
              obuf[oi + 1] = (byte)Math.Min(255, (tbuf[ti + 1] * 255 + a / 2) / a);
              obuf[oi + 2] = (byte)Math.Min(255, (tbuf[ti + 2] * 255 + a / 2) / a);
              obuf[oi + 3] = (byte)a;
            }
          }
          Marshal.Copy(obuf, 0, od.Scan0, obuf.Length);
          outp.UnlockBits(od);
          System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(outPath));
          outp.Save(outPath, ImageFormat.Png);
        }
      }
    }
    return "ok " + bw + "x" + bh + " bg=" + ((int)Math.Round(bgR)) + "," + ((int)Math.Round(bgG)) + "," + ((int)Math.Round(bgB));
  }

  static void IsBgLike(byte[] buf, int stride, int x, int y, double bgR, double bgG, double bgB, int tol, int lightCut, int satCut, out bool ok) {
    int i = y * stride + x * 3;
    int b = buf[i], g = buf[i + 1], r = buf[i + 2];
    double d = Math.Max(Math.Abs(r - bgR), Math.Max(Math.Abs(g - bgG), Math.Abs(b - bgB)));
    int mn = Math.Min(r, Math.Min(g, b));
    int mx = Math.Max(r, Math.Max(g, b));
    ok = d <= tol || (mn >= lightCut && (mx - mn) <= satCut);
  }

  static void QueueIfBg(byte[] buf, int stride, int W, int x, int y, bool[] bg, int[] queue, ref int qt, double bgR, double bgG, double bgB, int tol, int lightCut, int satCut) {
    int idx = y * W + x;
    if (bg[idx]) return;
    bool ok;
    IsBgLike(buf, stride, x, y, bgR, bgG, bgB, tol, lightCut, satCut, out ok);
    if (!ok) return;
    bg[idx] = true;
    queue[qt++] = idx;
  }

  static void AddFg(int x, int y, int W, bool[] bg, int[] label, int[] queue, ref int ct, int curLabel) {
    int idx = y * W + x;
    if (bg[idx] || label[idx] != 0) return;
    label[idx] = curLabel;
    queue[ct++] = idx;
  }
}
'@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing

$rawBase = Join-Path $Root 'art\incoming\generated'
$artBase = Join-Path $Root 'public\assets\art'

# raw -> output mapping.  size: square canvas px; align: bottom (anchorY 0.96) or center;
# tol: flood background max-channel distance; erode: mask erosion px; pad: margin fraction;
# minArea: minimum kept connected component px; largest: keep only largest component;
# lightCut/satCut: light low-saturation background rule; holes: punch enclosed near-white gaps.
$entries = @(
  # --- scene props (transparent, bottom anchored) ---
  @{ id='prop-pillar';       src='scene\z-image-turbo_00067_.png'; out='props\prop-pillar.png';       size=512; align='bottom'; tol=24; erode=1; pad=0.04; minArea=150;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='prop-rubble';       src='scene\z-image-turbo_00087_.png'; out='props\prop-rubble.png';       size=512; align='bottom'; tol=24; erode=1; pad=0.04; minArea=150;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='prop-brazier';      src='scene\z-image-turbo_00090_.png'; out='props\prop-brazier.png';      size=512; align='bottom'; tol=46; erode=2; pad=0.04; minArea=300;  largest=$false; lightCut=225; satCut=32; holes=$false },
  @{ id='prop-chest-closed'; src='scene\z-image-turbo_00093_.png'; out='props\prop-chest-closed.png'; size=512; align='bottom'; tol=24; erode=1; pad=0.04; minArea=150;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='prop-chest-open';   src='scene\z-image-turbo_00095_.png'; out='props\prop-chest-open.png';   size=512; align='bottom'; tol=24; erode=1; pad=0.04; minArea=150;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='prop-fallen-hero';  src='scene\z-image-turbo_00131_.png'; out='props\prop-fallen-hero.png';  size=512; align='bottom'; tol=24; erode=1; pad=0.04; minArea=4000; largest=$false; lightCut=150; satCut=55; holes=$false },
  # --- ground loot (transparent, bottom anchored for ground piles / centre for floaters handled in-game) ---
  @{ id='loot-gold';         src='loot\z-image-turbo_00101_.png';  out='loot\loot-gold.png';         size=192; align='bottom'; tol=30; erode=2; pad=0.04; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$true  },
  @{ id='loot-emberDust';    src='loot\z-image-turbo_00105_.png';  out='loot\loot-emberDust.png';    size=128; align='center'; tol=22; erode=2; pad=0.06; minArea=3000; largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='loot-shard';        src='loot\z-image-turbo_00107_.png';  out='loot\loot-shard.png';        size=128; align='center'; tol=24; erode=3; pad=0.06; minArea=1000; largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='loot-gloamResidue'; src='loot\z-image-turbo_00110_.png';  out='loot\loot-gloamResidue.png'; size=128; align='center'; tol=24; erode=1; pad=0.06; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false },
  # --- UI icons (transparent, centred; keep all components >= minArea so two pause bars / voice waves survive) ---
  @{ id='rarity-common';     src='ui\z-image-turbo_00071_.png';    out='ui\rarity-common.png';       size=64;  align='center'; tol=24; erode=2; pad=0.08; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='rarity-magic';      src='ui\z-image-turbo_00073_.png';    out='ui\rarity-magic.png';        size=64;  align='center'; tol=24; erode=2; pad=0.08; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='rarity-rare';       src='ui\z-image-turbo_00118_.png';    out='ui\rarity-rare.png';         size=64;  align='center'; tol=24; erode=2; pad=0.08; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='rarity-legendary';  src='ui\z-image-turbo_00124_.png';    out='ui\rarity-legendary.png';    size=64;  align='center'; tol=24; erode=2; pad=0.08; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='rarity-set';        src='ui\z-image-turbo_00079_.png';    out='ui\rarity-set.png';          size=64;  align='center'; tol=24; erode=2; pad=0.08; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='icon-pause';        src='ui\z-image-turbo_00080_.png';    out='ui\icon-pause.png';          size=128; align='center'; tol=24; erode=3; pad=0.08; minArea=1000; largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='icon-arrow';        src='ui\z-image-turbo_00083_.png';    out='ui\icon-arrow.png';          size=128; align='center'; tol=24; erode=2; pad=0.08; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false },
  @{ id='icon-voice';        src='ui\z-image-turbo_00142_.png';    out='ui\icon-voice.png';          size=128; align='center'; tol=24; erode=2; pad=0.06; minArea=500;  largest=$false; lightCut=238; satCut=16; holes=$false }
)

$okCount = 0
foreach ($e in $entries) {
  if ($Only -ne '' -and $e.id -ne $Only) { continue }
  $src = Join-Path $rawBase $e.src
  $out = Join-Path $artBase $e.out
  if (-not (Test-Path -LiteralPath $src)) {
    Write-Output ("MISSING " + $e.id + " <- " + $e.src)
    continue
  }
  $msg = [D18Art]::Export($src, $out, $e.size, $e.align, $e.tol, $e.erode, $e.pad, $e.minArea, $e.largest, $e.lightCut, $e.satCut, $e.holes)
  if ($msg.StartsWith('ok')) {
    $len = (Get-Item -LiteralPath $out).Length
    Write-Output ($e.id + ": " + $msg + " -> " + $e.out + " (" + $len + " B)")
    $okCount++
  } else {
    Write-Output ($e.id + ": " + $msg)
  }
}
Write-Output ("done " + $okCount + " files")
