# Post-process the external "Missing Art Pack" delivered to art/incoming/ (never modifies sources).
# Outputs go to public/assets/art/ (sprites, npc, boss, items, vfx, ui, maps).
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --all
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --sprites --npc --boss
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --icons --vfx --ui --maps
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --endings   # D-9: raw KEY_ENDING_* -> art/endings/*.jpg
#
# Processing rules:
#  - Grey-backdrop sprite sheets (#7A7A7A) -> per-cell border-median keying to alpha; every cell of a
#    sheet shares one crop rect (union bbox + padding) so scale and foot anchor stay identical.
#  - 4x4 player/enemy sheets -> 1024x1024 RGBA atlas (4x4 cells of 256px); 2x2 NPC sheet -> 768x768 (384px cells).
#  - Dark-backdrop sheets (#15151A / #17161C): content blocks are found by full-resolution column/row
#    projections with a noise floor, merged (closest-gap) to the nominal cols x rows, then bbox-cropped.
#  - VFX sheets (#000000 additive): equal 4x4 cells resampled 512 -> 256 into a 1024x1024 RGB atlas.
#  - Maps: 2720x1530 PNG -> 1920x1080 JPEG q82 under public/assets/art/maps/.
param(
  [string]$Root = (Split-Path -Parent $PSScriptRoot)
)

Add-Type -AssemblyName System.Drawing

$cs = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

public static class IncomingArt {
  // ---------------------------------------------------------------- low level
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

  static byte[] Load32(string path, out int W, out int H) {
    using (Bitmap src = new Bitmap(path)) {
      W = src.Width; H = src.Height;
      using (Bitmap b = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
        using (Graphics g = Graphics.FromImage(b)) {
          g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy;
          g.DrawImage(src, new Rectangle(0, 0, W, H), new Rectangle(0, 0, W, H), GraphicsUnit.Pixel);
        }
        BitmapData d = b.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] buf = new byte[d.Stride * H];
        Marshal.Copy(d.Scan0, buf, 0, buf.Length);
        b.UnlockBits(d);
        return buf;
      }
    }
  }

  static void SaveRgba(string path, int W, int H, byte[] rgba) {
    // rgba = R,G,B,A straight alpha
    using (Bitmap b = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      BitmapData d = b.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      byte[] row = new byte[d.Stride];
      for (int y = 0; y < H; y++) {
        for (int x = 0; x < W; x++) {
          int i = (y * W + x) * 4;
          row[x * 4] = rgba[i + 2]; row[x * 4 + 1] = rgba[i + 1]; row[x * 4 + 2] = rgba[i]; row[x * 4 + 3] = rgba[i + 3];
        }
        Marshal.Copy(row, 0, d.Scan0 + y * d.Stride, d.Stride);
      }
      b.UnlockBits(d);
      b.Save(path, ImageFormat.Png);
    }
  }

  static byte SampleByte(byte[] rgba, int W, int H, double fx, double fy, out double a) {
    int x0 = (int)Math.Floor(fx), y0 = (int)Math.Floor(fy);
    double tx = fx - x0, ty = fy - y0;
    double sa = 0;
    double[] acc = new double[3];
    for (int dy = 0; dy < 2; dy++) {
      for (int dx = 0; dx < 2; dx++) {
        int x = x0 + dx; if (x < 0) x = 0; if (x >= W) x = W - 1;
        int y = y0 + dy; if (y < 0) y = 0; if (y >= H) y = H - 1;
        double w = (dx == 0 ? 1 - tx : tx) * (dy == 0 ? 1 - ty : ty);
        int i = (y * W + x) * 4;
        double pa = rgba[i + 3] / 255.0 * w;
        acc[0] += rgba[i] * pa; acc[1] += rgba[i + 1] * pa; acc[2] += rgba[i + 2] * pa;
        sa += pa;
      }
    }
    a = sa;
    return (byte)Math.Max(0, Math.Min(255, Math.Round(sa > 1e-6 ? acc[0] / sa : 0)));
  }

  static void SampleRgba(byte[] rgba, int W, int H, double fx, double fy, out byte r, out byte g, out byte b, out byte a) {
    int x0 = (int)Math.Floor(fx), y0 = (int)Math.Floor(fy);
    double tx = fx - x0, ty = fy - y0;
    double sa = 0, sr = 0, sg = 0, sb = 0;
    for (int dy = 0; dy < 2; dy++) {
      for (int dx = 0; dx < 2; dx++) {
        int x = x0 + dx; if (x < 0) x = 0; if (x >= W) x = W - 1;
        int y = y0 + dy; if (y < 0) y = 0; if (y >= H) y = H - 1;
        double w = (dx == 0 ? 1 - tx : tx) * (dy == 0 ? 1 - ty : ty);
        int i = (y * W + x) * 4;
        double pa = rgba[i + 3] / 255.0 * w;
        sr += rgba[i] * pa; sg += rgba[i + 1] * pa; sb += rgba[i + 2] * pa;
        sa += pa;
      }
    }
    a = (byte)Math.Max(0, Math.Min(255, Math.Round(sa * 255)));
    if (sa > 1e-6) {
      r = (byte)Math.Max(0, Math.Min(255, Math.Round(sr / sa)));
      g = (byte)Math.Max(0, Math.Min(255, Math.Round(sg / sa)));
      b = (byte)Math.Max(0, Math.Min(255, Math.Round(sb / sa)));
    } else { r = g = b = 0; }
  }

  // ---------------------------------------------------------------- grey backdrop keying
  // Returns straight-alpha RGBA (R,G,B,A) for the whole sheet region [x0..x0+w, y0..y0+h].
  // Per-cell background is the median of the 10px border ring; alpha ramps over [lo..hi] of max channel diff.
  static byte[] KeyGreyRegion(byte[] bgr, int stride, int x0, int y0, int w, int h, double lo, double hi, out int bgR, out int bgG, out int bgB) {
    int ring = Math.Min(10, Math.Min(w, h) / 8);
    List<int> rs = new List<int>(), gs = new List<int>(), bs = new List<int>();
    for (int y = 0; y < h; y += 2) {
      for (int x = 0; x < w; x += 2) {
        if (x >= ring && x < w - ring && y >= ring && y < h - ring) continue;
        int i = (y0 + y) * stride + (x0 + x) * 3;
        bs.Add(bgr[i]); gs.Add(bgr[i + 1]); rs.Add(bgr[i + 2]);
      }
    }
    rs.Sort(); gs.Sort(); bs.Sort();
    bgR = rs[rs.Count / 2]; bgG = gs[gs.Count / 2]; bgB = bs[bs.Count / 2];
    byte[] rgba = new byte[w * h * 4];
    for (int y = 0; y < h; y++) {
      int ro = (y0 + y) * stride;
      for (int x = 0; x < w; x++) {
        int i = ro + (x0 + x) * 3;
        int b = bgr[i], g = bgr[i + 1], r = bgr[i + 2];
        int dr = r - bgR, dg = g - bgG, db = b - bgB;
        int diff = Math.Max(Math.Abs(dr), Math.Max(Math.Abs(dg), Math.Abs(db)));
        double a = (diff - lo) / (hi - lo);
        if (a < 0) a = 0; if (a > 1) a = 1;
        int o = (y * w + x) * 4;
        if (a > 0) {
          // un-premultiply the backdrop blend for soft edges so no grey halo remains
          double inv = 1.0 / Math.Max(a, 0.2);
          int fr = (int)Math.Round(bgR + dr * inv), fg = (int)Math.Round(bgG + dg * inv), fb = (int)Math.Round(bgB + db * inv);
          rgba[o] = (byte)Math.Max(0, Math.Min(255, fr));
          rgba[o + 1] = (byte)Math.Max(0, Math.Min(255, fg));
          rgba[o + 2] = (byte)Math.Max(0, Math.Min(255, fb));
          rgba[o + 3] = (byte)Math.Round(a * 255);
        }
      }
    }
    return rgba;
  }

  static void BboxAlpha(byte[] rgba, int W, int H, int x0, int y0, int x1, int y1, int alphaThr, out int minX, out int minY, out int maxX, out int maxY, out int count) {
    minX = x1; minY = y1; maxX = x0; maxY = y0; count = 0;
    for (int y = y0; y <= y1; y++) {
      for (int x = x0; x <= x1; x++) {
        if (rgba[(y * W + x) * 4 + 3] >= alphaThr) {
          count++;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
  }

  /// Build a transparent sprite atlas from an evenly gridded grey-backdrop sheet.
  /// All cells share the union-bbox crop so scale is identical; returns "cols,rows,cell,anchorX,anchorY,side,cropX,cropY" plus logs.
  /// cleanCorners: overwrite the four sheet-corner pixels with their inward neighbour before keying. Some delivered
  /// sheets (D8 SPR_DROWNED/ARCHIVIST/FURNACE_KNIGHT, and CH1 SPR_THRALL) carry a single dark pixel snapped to a
  /// corner; left alone it expands the union bbox to the full cell and skews the foot anchor for every cell.
  public static string BuildGreyAtlas(string src, string outPng, int cols, int rows, int outCell, int pad, bool cleanCorners) {
    int W, H, stride;
    byte[] bgr = Load24(src, out W, out H, out stride);
    if (cleanCorners) {
      int[,] corners = new int[,] { { 0, 0, 1, 1 }, { W - 1, 0, W - 2, 1 }, { 0, H - 1, 1, H - 2 }, { W - 1, H - 1, W - 2, H - 2 } };
      for (int k = 0; k < 4; k++) {
        int cx = corners[k, 0], cy = corners[k, 1], nx = corners[k, 2], ny = corners[k, 3];
        int ci = cy * stride + cx * 3, ni = ny * stride + nx * 3;
        bgr[ci] = bgr[ni]; bgr[ci + 1] = bgr[ni + 1]; bgr[ci + 2] = bgr[ni + 2];
      }
    }
    int cw = W / cols, ch = H / rows;
    byte[][] cells = new byte[cols * rows][];
    int[] cellCw = new int[cols * rows], cellCh = new int[cols * rows];
    int uMinX = int.MaxValue, uMinY = int.MaxValue, uMaxX = -1, uMaxY = -1;
    StringBuilder sb = new StringBuilder();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int k = r * cols + c;
        int bgR, bgG, bgB;
        // lo=15 drops the faint diffuse contact-shadow halo (so crops never cut a visible shadow rectangle);
        // hi=38 keeps antialiased silhouettes crisp. Stronger shadow directly under the feet stays as soft alpha.
        byte[] rgba = KeyGreyRegion(bgr, stride, c * cw, r * ch, cw, ch, 15, 38, out bgR, out bgG, out bgB);
        cells[k] = rgba; cellCw[k] = cw; cellCh[k] = ch;
        int minX, minY, maxX, maxY, count;
        BboxAlpha(rgba, cw, ch, 0, 0, cw - 1, ch - 1, 40, out minX, out minY, out maxX, out maxY, out count);
        if (count < 50) throw new Exception("Cell " + r + "," + c + " of " + Path.GetFileName(src) + " looks empty (count=" + count + ")");
        if (minX < uMinX) uMinX = minX; if (minY < uMinY) uMinY = minY;
        if (maxX > uMaxX) uMaxX = maxX; if (maxY > uMaxY) uMaxY = maxY;
        sb.AppendLine(string.Format(CultureInfo.InvariantCulture, "  r{0}c{1} bg=({2},{3},{4}) bbox=({5},{6})-({7},{8})", r, c, bgR, bgG, bgB, minX, minY, maxX, maxY));
      }
    }
    int uw = uMaxX - uMinX + 1, uh = uMaxY - uMinY + 1;
    int side = Math.Max(uw, uh) + 2 * pad;
    int maxSide = Math.Min(cw, ch);
    if (side > maxSide) side = maxSide;
    int ucX = (uMinX + uMaxX + 1) / 2, ucY = (uMinY + uMaxY + 1) / 2;
    int sx = ucX - side / 2, sy = ucY - side / 2;
    if (sx < 0) sx = 0; if (sy < 0) sy = 0;
    if (sx + side > cw) sx = cw - side; if (sy + side > ch) sy = ch - side;
    // foot anchor = union bbox centre X / bottom + small gap
    double footX = (uMinX + uMaxX + 1) / 2.0, footY = Math.Min(ch - 0.5, uMaxY + 1.0 + Math.Max(1.0, side * 0.012));
    double anchorX = (footX - sx) / side, anchorY = (footY - sy) / side;

    int AW = cols * outCell, AH = rows * outCell;
    byte[] atlas = new byte[AW * AH * 4];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        byte[] cell = cells[r * cols + c];
        for (int oy = 0; oy < outCell; oy++) {
          for (int ox = 0; ox < outCell; ox++) {
            double fx = sx + ((ox + 0.5) / outCell) * side - 0.5;
            double fy = sy + ((oy + 0.5) / outCell) * side - 0.5;
            byte rr, gg, bb, aa;
            SampleRgba(cell, cw, ch, fx, fy, out rr, out gg, out bb, out aa);
            int di = ((r * outCell + oy) * AW + (c * outCell + ox)) * 4;
            atlas[di] = rr; atlas[di + 1] = gg; atlas[di + 2] = bb; atlas[di + 3] = aa;
          }
        }
      }
    }
    SaveRgba(outPng, AW, AH, atlas);
    sb.AppendLine(string.Format(CultureInfo.InvariantCulture, "  union=({0},{1})-({2},{3}) crop=({4},{5},side={6}) out={7}x{8} cell={9} anchor=({10:0.####},{11:0.####})",
      uMinX, uMinY, uMaxX, uMaxY, sx, sy, side, AW, AH, outCell, anchorX, anchorY));
    sb.Insert(0, string.Format(CultureInfo.InvariantCulture, "{0},{1},{2},{3:0.####},{4:0.####}\n", cols, rows, outCell, anchorX, anchorY));
    return sb.ToString();
  }

  /// Cut a single figure out of a grey-backdrop image -> square transparent PNG.
  public static string CutGreyFigure(string src, string outPng, int outSide, double padFrac) {
    return CutGreyFigure(src, outPng, outSide, padFrac, false);
  }

  /// cleanCorners: overwrite the four sheet-corner pixels with their inward neighbour before keying
  /// (the delivered B4 Hollow Sovereign P1–P3 raws carry a single dark pixel snapped to (2047,2047)).
  public static string CutGreyFigure(string src, string outPng, int outSide, double padFrac, bool cleanCorners) {
    int W, H, stride;
    byte[] bgr = Load24(src, out W, out H, out stride);
    if (cleanCorners) {
      int[,] corners = new int[,] { { 0, 0, 1, 1 }, { W - 1, 0, W - 2, 1 }, { 0, H - 1, 1, H - 2 }, { W - 1, H - 1, W - 2, H - 2 } };
      for (int k = 0; k < 4; k++) {
        int cx = corners[k, 0], cy = corners[k, 1], nx = corners[k, 2], ny = corners[k, 3];
        int ci = cy * stride + cx * 3, ni = ny * stride + nx * 3;
        bgr[ci] = bgr[ni]; bgr[ci + 1] = bgr[ni + 1]; bgr[ci + 2] = bgr[ni + 2];
      }
    }
    int bgR, bgG, bgB;
    byte[] rgba = KeyGreyRegion(bgr, stride, 0, 0, W, H, 15, 38, out bgR, out bgG, out bgB);
    // bbox ignores faint vignette / 1px border noise: require alpha >= 160 (diff > ~24)
    int minX, minY, maxX, maxY, count;
    BboxAlpha(rgba, W, H, 0, 0, W - 1, H - 1, 160, out minX, out minY, out maxX, out maxY, out count);
    int bw = maxX - minX + 1, bh = maxY - minY + 1;
    int side = (int)Math.Round(Math.Max(bw, bh) * (1.0 + 2.0 * padFrac));
    if (side > Math.Min(W, H)) side = Math.Min(W, H);
    int sx = (minX + maxX + 1) / 2 - side / 2, sy = (minY + maxY + 1) / 2 - side / 2;
    if (sx < 0) sx = 0; if (sy < 0) sy = 0;
    if (sx + side > W) sx = W - side; if (sy + side > H) sy = H - side;
    byte[] outp = new byte[outSide * outSide * 4];
    for (int oy = 0; oy < outSide; oy++) {
      for (int ox = 0; ox < outSide; ox++) {
        double fx = sx + ((ox + 0.5) / outSide) * side - 0.5;
        double fy = sy + ((oy + 0.5) / outSide) * side - 0.5;
        byte rr, gg, bb, aa;
        SampleRgba(rgba, W, H, fx, fy, out rr, out gg, out bb, out aa);
        int di = (oy * outSide + ox) * 4;
        outp[di] = rr; outp[di + 1] = gg; outp[di + 2] = bb; outp[di + 3] = aa;
      }
    }
    SaveRgba(outPng, outSide, outSide, outp);
    return string.Format(CultureInfo.InvariantCulture, "bg=({0},{1},{2}) bbox=({3},{4})-({5},{6}) crop=({7},{8},side={9}) -> {10}x{10} ({11})",
      bgR, bgG, bgB, minX, minY, maxX, maxY, sx, sy, side, outSide, Path.GetFileName(outPng));
  }

  // ---------------------------------------------------------------- dark backdrop sheets (icons / crests / tabs)
  static List<int[]> Runs1D(int[] counts) {
    List<int[]> runs = new List<int[]>();
    int n = counts.Length, start = -1;
    for (int i = 0; i < n; i++) {
      if (counts[i] > 0 && start < 0) start = i;
      else if (counts[i] <= 0 && start >= 0) { runs.Add(new int[] { start, i - 1 }); start = -1; }
    }
    if (start >= 0) runs.Add(new int[] { start, n - 1 });
    return runs;
  }

  static List<int[]> MergeToCount(List<int[]> runs, int target, string label) {
    // Pass 1: absorb tiny fragments (<= 10px wide, e.g. floating glints / seam slivers) into their nearest
    // neighbour by gap. Without this, two adjacent tiny gaps can pair two large icons together by mistake.
    while (runs.Count > target) {
      int ti = -1, tiW = int.MaxValue;
      for (int k = 0; k < runs.Count; k++) {
        int w = runs[k][1] - runs[k][0] + 1;
        if (w <= 10 && w < tiW) { ti = k; tiW = w; }
      }
      if (ti < 0) break;
      if (ti == 0) { runs[1][0] = runs[0][0]; runs.RemoveAt(0); continue; }
      if (ti == runs.Count - 1) { runs[ti - 1][1] = runs[ti][1]; runs.RemoveAt(ti); continue; }
      int gapL = runs[ti][0] - runs[ti - 1][1];
      int gapR = runs[ti + 1][0] - runs[ti][1];
      int wL = runs[ti - 1][1] - runs[ti - 1][0] + 1, wR = runs[ti + 1][1] - runs[ti + 1][0] + 1;
      if (gapL < gapR || (gapL == gapR && wL <= wR)) { runs[ti - 1][1] = runs[ti][1]; runs.RemoveAt(ti); }
      else { runs[ti + 1][0] = runs[ti][0]; runs.RemoveAt(ti); }
    }
    // Pass 2: classic closest-gap merging until the requested block count is reached.
    while (runs.Count > target && runs.Count > 1) {
      int best = 0, bestGap = int.MaxValue;
      for (int k = 0; k < runs.Count - 1; k++) {
        int gap = runs[k + 1][0] - runs[k][1];
        if (gap < bestGap) { bestGap = gap; best = k; }
      }
      runs[best][1] = runs[best + 1][1];
      runs.RemoveAt(best + 1);
    }
    if (runs.Count != target) throw new Exception(label + ": expected " + target + " content blocks but found " + runs.Count);
    return runs;
  }

  /// Dark sheet -> per-cell content via connected components (assigned to nominal cells by centroid),
  /// bbox refined with a lower threshold inside a locally bounded window, then fitted + centred on the output plate.
  public static string CutDarkBlocks(string src, string outDir, string[] names, int cols, int rows, int outSize, int coreThr, int refineThr, int refineNoiseMin, double padFrac) {
    int W, H, stride;
    byte[] bgr = Load24(src, out W, out H, out stride);
    int cw = W / cols, ch = H / rows;
    int total = cols * rows;
    int[] cMinX = new int[total], cMinY = new int[total], cMaxX = new int[total], cMaxY = new int[total];
    int[] cComps = new int[total];
    for (int i = 0; i < total; i++) { cMinX[i] = W; cMinY[i] = H; cMaxX[i] = -1; cMaxY[i] = -1; }
    byte[] fg = new byte[W * H];
    for (int y = 0; y < H; y++) {
      int ro = y * stride;
      for (int x = 0; x < W; x++) {
        int i = ro + x * 3;
        int m = Math.Max(bgr[i], Math.Max(bgr[i + 1], bgr[i + 2]));
        if (m > coreThr) fg[y * W + x] = 1;
      }
    }
    int[] stack = new int[W * H];
    int minArea = 120;
    for (int sy = 0; sy < H; sy++) {
      for (int sx = 0; sx < W; sx++) {
        int sIdx = sy * W + sx;
        if (fg[sIdx] == 0) continue;
        int sp = 0; stack[sp++] = sIdx; fg[sIdx] = 0;
        int area = 0, minX = W, minY = H, maxX = -1, maxY = -1; long sumX = 0, sumY = 0;
        while (sp > 0) {
          int idx2 = stack[--sp]; int px = idx2 % W, py = idx2 / W;
          area++; sumX += px; sumY += py;
          if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py;
          for (int dy = -1; dy <= 1; dy++) {
            int ny = py + dy; if (ny < 0 || ny >= H) continue;
            for (int dx = -1; dx <= 1; dx++) {
              if (dx == 0 && dy == 0) continue;
              int nx = px + dx; if (nx < 0 || nx >= W) continue;
              int nIdx = ny * W + nx;
              if (fg[nIdx] != 0) { fg[nIdx] = 0; stack[sp++] = nIdx; }
            }
          }
        }
        if (area < minArea) continue;
        int cc = (int)(sumX / area) / cw; if (cc >= cols) cc = cols - 1;
        int rr = (int)(sumY / area) / ch; if (rr >= rows) rr = rows - 1;
        int cell = rr * cols + cc;
        cComps[cell]++;
        if (minX < cMinX[cell]) cMinX[cell] = minX; if (maxX > cMaxX[cell]) cMaxX[cell] = maxX;
        if (minY < cMinY[cell]) cMinY[cell] = minY; if (maxY > cMaxY[cell]) cMaxY[cell] = maxY;
      }
    }
    StringBuilder sb = new StringBuilder();
    sb.AppendLine(Path.GetFileName(src) + ":");
    int cBgR = 22, cBgG = 22, cBgB = 27;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int idx = r * cols + c;
        string name = idx < names.Length ? names[idx] : ("cell-" + r + "-" + c);
        if (cComps[idx] == 0) throw new Exception("Cell r" + r + "c" + c + " of " + Path.GetFileName(src) + " has no content component");
        // Refinement window: core bbox +/- 160px (thin chains / dim fingertips sit far above the bright core),
        // but never past the midpoint towards a neighbouring cell's core bbox.
        int wx0 = Math.Max(0, cMinX[idx] - 160), wy0 = Math.Max(0, cMinY[idx] - 160);
        int wx1 = Math.Min(W - 1, cMaxX[idx] + 160), wy1 = Math.Min(H - 1, cMaxY[idx] + 160);
        if (c > 0 && cComps[idx - 1] > 0) wx0 = Math.Max(wx0, (cMinX[idx] + cMaxX[idx - 1]) / 2);
        if (c < cols - 1 && cComps[idx + 1] > 0) wx1 = Math.Min(wx1, (cMaxX[idx] + cMinX[idx + 1]) / 2);
        if (r > 0 && cComps[idx - cols] > 0) wy0 = Math.Max(wy0, (cMinY[idx] + cMaxY[idx - cols]) / 2);
        if (r < rows - 1 && cComps[idx + cols] > 0) wy1 = Math.Min(wy1, (cMaxY[idx] + cMinY[idx + cols]) / 2);
        if (wx0 > cMinX[idx]) wx0 = cMinX[idx]; if (wx1 < cMaxX[idx]) wx1 = cMaxX[idx];
        if (wy0 > cMinY[idx]) wy0 = cMinY[idx]; if (wy1 < cMaxY[idx]) wy1 = cMaxY[idx];
        int w = wx1 - wx0 + 1, h = wy1 - wy0 + 1;
        int[] colCnt = new int[w], rowCnt = new int[h];
        for (int y = wy0; y <= wy1; y++) {
          int ro = y * stride;
          for (int x = wx0; x <= wx1; x++) {
            int i = ro + x * 3;
            int m = Math.Max(bgr[i], Math.Max(bgr[i + 1], bgr[i + 2]));
            if (m > refineThr) { colCnt[x - wx0]++; rowCnt[y - wy0]++; }
          }
        }
        int bx0 = wx1, bx1 = wx0, by0 = wy1, by1 = wy0;
        for (int x = 0; x < w; x++) if (colCnt[x] >= refineNoiseMin) { if (wx0 + x < bx0) bx0 = wx0 + x; if (wx0 + x > bx1) bx1 = wx0 + x; }
        for (int y = 0; y < h; y++) if (rowCnt[y] >= refineNoiseMin) { if (wy0 + y < by0) by0 = wy0 + y; if (wy0 + y > by1) by1 = wy0 + y; }
        int minX = bx0, maxX = bx1, minY = by0, maxY = by1;
        if (maxX < minX || maxY < minY) { minX = cMinX[idx]; maxX = cMaxX[idx]; minY = cMinY[idx]; maxY = cMaxY[idx]; }
        int bw = maxX - minX + 1, bh = maxY - minY + 1;
        double contentMax = 1.0 - 2.0 * padFrac;
        double scale = Math.Min(outSize * contentMax / bw, outSize * contentMax / bh);
        int padSrc = (int)Math.Round(outSize * padFrac / scale);
        int cx0 = Math.Max(0, minX - padSrc), cy0 = Math.Max(0, minY - padSrc);
        int cx1 = Math.Min(W - 1, maxX + padSrc), cy1 = Math.Min(H - 1, maxY + padSrc);
        int cropW = cx1 - cx0 + 1, cropH = cy1 - cy0 + 1;
        int dw = (int)Math.Round(cropW * scale), dh = (int)Math.Round(cropH * scale);
        double contentCx = ((minX + maxX + 1) / 2.0 - cx0) * scale;
        double contentCy = ((minY + maxY + 1) / 2.0 - cy0) * scale;
        int ox0 = (int)Math.Round(outSize / 2.0 - contentCx);
        int oy0 = (int)Math.Round(outSize / 2.0 - contentCy);
        if (ox0 < 0) ox0 = 0; if (oy0 < 0) oy0 = 0;
        if (ox0 + dw > outSize) ox0 = outSize - dw; if (oy0 + dh > outSize) oy0 = outSize - dh;
        byte[] outp = new byte[outSize * outSize * 3];
        for (int i = 0; i < outSize * outSize; i++) { outp[i * 3] = (byte)cBgB; outp[i * 3 + 1] = (byte)cBgG; outp[i * 3 + 2] = (byte)cBgR; }
        for (int oy = 0; oy < dh; oy++) {
          double fy = cy0 + ((oy + 0.5) / dh) * cropH - 0.5;
          int y0 = (int)Math.Floor(fy); double ty = fy - y0;
          for (int ox = 0; ox < dw; ox++) {
            double fx = cx0 + ((ox + 0.5) / dw) * cropW - 0.5;
            int x0 = (int)Math.Floor(fx); double tx = fx - x0;
            double accB = 0, accG = 0, accR = 0;
            for (int dy = 0; dy < 2; dy++) {
              int yy = y0 + dy; if (yy < cy0) yy = cy0; if (yy > cy1) yy = cy1;
              for (int dx = 0; dx < 2; dx++) {
                int xx = x0 + dx; if (xx < cx0) xx = cx0; if (xx > cx1) xx = cx1;
                double wt = (dx == 0 ? 1 - tx : tx) * (dy == 0 ? 1 - ty : ty);
                int i = yy * stride + xx * 3;
                accB += bgr[i] * wt; accG += bgr[i + 1] * wt; accR += bgr[i + 2] * wt;
              }
            }
            int o = ((oy0 + oy) * outSize + (ox0 + ox)) * 3;
            outp[o] = (byte)Math.Max(0, Math.Min(255, Math.Round(accB)));
            outp[o + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(accG)));
            outp[o + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(accR)));
          }
        }
        using (Bitmap b = new Bitmap(outSize, outSize, PixelFormat.Format24bppRgb)) {
          BitmapData d = b.LockBits(new Rectangle(0, 0, outSize, outSize), ImageLockMode.WriteOnly, PixelFormat.Format24bppRgb);
          for (int y = 0; y < outSize; y++) Marshal.Copy(outp, y * outSize * 3, d.Scan0 + y * d.Stride, outSize * 3);
          b.UnlockBits(d);
          b.Save(Path.Combine(outDir, name + ".png"), ImageFormat.Png);
        }
        sb.AppendLine(string.Format(CultureInfo.InvariantCulture, "  {0,-22} comps={1} core=({2},{3})-({4},{5}) bbox=({6},{7})-({8},{9}) [{10}x{11}] dest=({12},{13}) {14}x{15} -> {16}x{16}",
          name, cComps[idx], cMinX[idx], cMinY[idx], cMaxX[idx], cMaxY[idx], minX, minY, maxX, maxY, bw, bh, ox0, oy0, dw, dh, outSize));
      }
    }
    return sb.ToString();
  }


  /// Cut each cell of an existing RGBA atlas, centre it on its own content bbox and export as outSize PNG.
  public static string CutAlphaCells(string srcPng, string outDir, string[] names, int cols, int rows, int outSize, double padFrac) {
    int W, H;
    byte[] bgra = Load32(srcPng, out W, out H);
    int stride = W * 4;
    // convert BGRA -> RGBA
    byte[] rgba = new byte[W * H * 4];
    for (int i = 0; i < W * H; i++) {
      rgba[i * 4] = bgra[i * 4 + 2]; rgba[i * 4 + 1] = bgra[i * 4 + 1]; rgba[i * 4 + 2] = bgra[i * 4]; rgba[i * 4 + 3] = bgra[i * 4 + 3];
    }
    int cw = W / cols, ch = H / rows;
    StringBuilder log = new StringBuilder();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int idx = r * cols + c;
        if (idx >= names.Length) continue;
        int x0 = c * cw, y0 = r * ch;
        int minX, minY, maxX, maxY, count;
        BboxAlpha(rgba, W, H, x0, y0, x0 + cw - 1, y0 + ch - 1, 40, out minX, out minY, out maxX, out maxY, out count);
        int bw = maxX - minX + 1, bh = maxY - minY + 1;
        int side = (int)Math.Round(Math.Max(bw, bh) * (1.0 + 2.0 * padFrac));
        if (side > Math.Min(cw, ch)) side = Math.Min(cw, ch);
        int sx = (minX + maxX + 1) / 2 - side / 2, sy = (minY + maxY + 1) / 2 - side / 2;
        if (sx < x0) sx = x0; if (sy < y0) sy = y0;
        if (sx + side > x0 + cw) sx = x0 + cw - side; if (sy + side > y0 + ch) sy = y0 + ch - side;
        byte[] outp = new byte[outSize * outSize * 4];
        for (int oy = 0; oy < outSize; oy++) {
          for (int ox = 0; ox < outSize; ox++) {
            double fx = sx + ((ox + 0.5) / outSize) * side - 0.5;
            double fy = sy + ((oy + 0.5) / outSize) * side - 0.5;
            byte rr, gg, bb, aa;
            SampleRgba(rgba, W, H, fx, fy, out rr, out gg, out bb, out aa);
            int di = (oy * outSize + ox) * 4;
            outp[di] = rr; outp[di + 1] = gg; outp[di + 2] = bb; outp[di + 3] = aa;
          }
        }
        SaveRgba(Path.Combine(outDir, names[idx] + ".png"), outSize, outSize, outp);
        log.AppendLine(string.Format(CultureInfo.InvariantCulture, "  {0,-8} bbox=({1},{2})-({3},{4}) [{5}x{6}] crop=({7},{8},side={9}) -> {10}x{10}", names[idx], minX, minY, maxX, maxY, bw, bh, sx, sy, side, outSize));
      }
    }
    return log.ToString();
  }

  /// Evenly gridded opaque sheet -> resampled RGB atlas (used for additive VFX sheets where glow sits near cell edges).
  public static string ResizeSheetEqual(string src, string outPng, int cols, int rows, int outCell) {
    int W, H, stride;
    byte[] bgr = Load24(src, out W, out H, out stride);
    int cw = (double)W / cols > 0 ? W / cols : 0; int ch = H / rows;
    int AW = cols * outCell, AH = rows * outCell;
    byte[] outp = new byte[AW * AH * 3];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        for (int oy = 0; oy < outCell; oy++) {
          double fy = r * ch + ((oy + 0.5) / outCell) * ch - 0.5;
          int y0 = (int)Math.Floor(fy); double ty = fy - y0;
          for (int ox = 0; ox < outCell; ox++) {
            double fx = c * cw + ((ox + 0.5) / outCell) * cw - 0.5;
            int x0 = (int)Math.Floor(fx); double tx = fx - x0;
            double accB = 0, accG = 0, accR = 0;
            for (int dy = 0; dy < 2; dy++) {
              int yy = y0 + dy; if (yy < 0) yy = 0; if (yy > H - 1) yy = H - 1;
              for (int dx = 0; dx < 2; dx++) {
                int xx = x0 + dx; if (xx < 0) xx = 0; if (xx > W - 1) xx = W - 1;
                double w = (dx == 0 ? 1 - tx : tx) * (dy == 0 ? 1 - ty : ty);
                int i = yy * stride + xx * 3;
                accB += bgr[i] * w; accG += bgr[i + 1] * w; accR += bgr[i + 2] * w;
              }
            }
            int o = ((r * outCell + oy) * AW + (c * outCell + ox)) * 3;
            outp[o] = (byte)Math.Max(0, Math.Min(255, Math.Round(accB)));
            outp[o + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(accG)));
            outp[o + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(accR)));
          }
        }
      }
    }
    using (Bitmap b = new Bitmap(AW, AH, PixelFormat.Format24bppRgb)) {
      BitmapData d = b.LockBits(new Rectangle(0, 0, AW, AH), ImageLockMode.WriteOnly, PixelFormat.Format24bppRgb);
      for (int y = 0; y < AH; y++) Marshal.Copy(outp, y * AW * 3, d.Scan0 + y * d.Stride, AW * 3);
      b.UnlockBits(d);
      b.Save(outPng, ImageFormat.Png);
    }
    return string.Format("{0} ({1}x{2}) -> {3} {4}x{5} cells of {6} ({7}x{8})", Path.GetFileName(src), W, H, Path.GetFileName(outPng), cols, rows, outCell, AW, AH);
  }
}
'@

Add-Type -TypeDefinition $cs -ReferencedAssemblies 'System.Drawing' -Language CSharp

$incoming = Join-Path $Root 'art\incoming'
$raw = Join-Path $Root 'art\raw'
$art = Join-Path $Root 'public\assets\art'
$sprites = Join-Path $art 'sprites'
$npc = Join-Path $art 'npc'
$boss = Join-Path $art 'boss'
$items = Join-Path $art 'items'
$vfx = Join-Path $art 'vfx'
$ui = Join-Path $art 'ui'
$maps = Join-Path $art 'maps'
foreach ($d in @($sprites, $npc, $boss, $items, $vfx, $ui, $maps)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }

$meta = @()

function Export-SpriteSheet {
  param([string]$Src, [string]$Key, [int]$Cols = 4, [int]$Rows = 4, [int]$OutCell = 256, [int]$Pad = 8, [switch]$CleanCorners)
  $out = Join-Path $sprites ($Key + '.png')
  $res = [IncomingArt]::BuildGreyAtlas($Src, $out, $Cols, $Rows, $OutCell, $Pad, [bool]$CleanCorners)
  $lines = $res -split "`n"
  $metaLine = $lines[0]
  Write-Output ("[{0}] {1}" -f $Key, ($metaLine))
  for ($i = 1; $i -lt $lines.Count; $i++) { if ($lines[$i].Trim()) { Write-Output $lines[$i] } }
  $parts = $metaLine -split ','
  $script:meta += [pscustomobject]@{
    key = $Key; file = "art/sprites/$Key.png"; cols = [int]$parts[0]; rows = [int]$parts[1]; cell = [int]$parts[2]
    anchorX = [double]$parts[3]; anchorY = [double]$parts[4]
  }
}

function Save-JpegResize {
  param([string]$SrcPath, [string]$OutPath, [int]$Width, [int]$Height, [int]$Quality)
  $src = [System.Drawing.Bitmap]::FromFile($SrcPath)
  $bmp = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $Width, $Height)), (New-Object System.Drawing.Rectangle(0, 0, $src.Width, $src.Height)), [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)
  $bmp.Save($OutPath, $codec, $params)
  $bmp.Dispose(); $src.Dispose()
}

if ($args -contains '--sprites') {
  Write-Output '=== sprites (4x4 -> 1024x1024 RGBA atlas, 256px cells) ==='
  Export-SpriteSheet -Src (Join-Path $incoming 'SPR_IRONBOUND.png') -Key 'ironbound'
  Export-SpriteSheet -Src (Join-Path $incoming 'SPR_GLOAMHUNTER.png') -Key 'gloamhunter'
  Export-SpriteSheet -Src (Join-Path $incoming 'SPR_CINDERWEAVER.png') -Key 'cinderweaver'
  Export-SpriteSheet -Src (Join-Path $incoming 'SPR_THRALL.png') -Key 'thrall'
  Export-SpriteSheet -Src (Join-Path $incoming 'SPR_KNIGHT.png') -Key 'knight'
  Export-SpriteSheet -Src (Join-Path $incoming 'SPR_BRIARHOUND.png') -Key 'briarhound'
  Export-SpriteSheet -Src (Join-Path $incoming 'SPR_SHRIKE.png') -Key 'shrike'
  # D-7 / D-8 / D-9: optional four-direction sheets for Chapter 2–4 enemies (skipped until delivered).
  $optSprites = @(
    @{ src = 'SPR_DROWNED.png'; key = 'drowned' },
    @{ src = 'SPR_ARCHIVIST.png'; key = 'archivist' },
    @{ src = 'SPR_SLAGHUSK.png'; key = 'slaghusk' },
    @{ src = 'SPR_FURNACE_KNIGHT.png'; key = 'furnaceKnight' },
    @{ src = 'SPR_HOLLOW_SENTINEL.png'; key = 'hollowSentinel' },
    @{ src = 'SPR_ECLIPSE_ACOLYTE.png'; key = 'eclipseAcolyte' }
  )
  foreach ($s in $optSprites) {
    $srcPath = Join-Path $incoming $s.src
    if (Test-Path $srcPath) { Export-SpriteSheet -Src $srcPath -Key $s.key -CleanCorners }
    else { Write-Output ('  SKIP (not delivered): ' + $s.src) }
  }
}

if ($args -contains '--npc') {
  Write-Output '=== npc hub sprites (2x2 -> 768x768 RGBA atlas, 384px cells) ==='
  Export-SpriteSheet -Src (Join-Path $incoming 'NPC_HUB_SPRITES.png') -Key 'npc-hub' -Cols 2 -Rows 2 -OutCell 384 -Pad 14
  # individual PNGs re-centred on each NPC's own bbox (row-major: mara, orrin, oldPell, elowen)
  $npcIds = @('mara', 'orrin', 'oldPell', 'elowen')
  Write-Output ([IncomingArt]::CutAlphaCells((Join-Path $sprites 'npc-hub.png'), $npc, $npcIds, 2, 2, 384, 0.06))
}

if ($args -contains '--boss') {
  Write-Output '=== boss phases (grey key -> 640x640 RGBA) ==='
  Write-Output ('  raw B1_BELLWARDEN: ' + [IncomingArt]::CutGreyFigure((Join-Path $raw 'B1_BELLWARDEN.png'), (Join-Path $boss 'bellwarden-p1.png'), 640, 0.05))
  Write-Output ('  P2: ' + [IncomingArt]::CutGreyFigure((Join-Path $incoming 'B1_BELLWARDEN_P2.png'), (Join-Path $boss 'bellwarden-p2.png'), 640, 0.05))
  Write-Output ('  P3: ' + [IncomingArt]::CutGreyFigure((Join-Path $incoming 'B1_BELLWARDEN_P3.png'), (Join-Path $boss 'bellwarden-p3.png'), 640, 0.05))
  # D-7 / D-8: Chapter 2 & 3 boss portraits. P1 comes from art/raw (already delivered);
  # P2 / P3 are optional incoming files — processed automatically once delivered.
  Write-Output ('  raw B2_TIDEBOUND_CURATOR: ' + [IncomingArt]::CutGreyFigure((Join-Path $raw 'B2_TIDEBOUND_CURATOR.png'), (Join-Path $boss 'curator-p1.png'), 640, 0.05))
  Write-Output ('  raw B3_MOLTEN_REGENT: ' + [IncomingArt]::CutGreyFigure((Join-Path $raw 'B3_MOLTEN_REGENT.png'), (Join-Path $boss 'regent-p1.png'), 640, 0.05))
  Write-Output ('  raw B4_HOLLOW_SOVEREIGN: ' + [IncomingArt]::CutGreyFigure((Join-Path $raw 'B4_HOLLOW_SOVEREIGN.png'), (Join-Path $boss 'sovereign-p1.png'), 640, 0.05, $true))
  $optBoss = @(
    @{ src = 'B2_CURATOR_P2.png'; out = 'curator-p2.png' },
    @{ src = 'B2_CURATOR_P3.png'; out = 'curator-p3.png' },
    @{ src = 'B3_REGENT_P2.png'; out = 'regent-p2.png' },
    @{ src = 'B3_REGENT_P3.png'; out = 'regent-p3.png' },
    @{ src = 'B4_HOLLOW_SOVEREIGN_P2.png'; out = 'sovereign-p2.png'; cleanCorners = $true },
    @{ src = 'B4_HOLLOW_SOVEREIGN_P3.png'; out = 'sovereign-p3.png'; cleanCorners = $true }
  )
  foreach ($b in $optBoss) {
    $srcPath = Join-Path $incoming $b.src
    if (Test-Path $srcPath) {
      $clean = [bool]$b.cleanCorners
      Write-Output ('  ' + $b.src + ': ' + [IncomingArt]::CutGreyFigure($srcPath, (Join-Path $boss $b.out), 640, 0.05, $clean))
    } else {
      Write-Output ('  SKIP (not delivered): ' + $b.src)
    }
  }
}

if ($args -contains '--endings') {
  Write-Output '=== ending key art (raw 2720x1530 -> 1600x900 JPEG q85) ==='
  $endingsDir = Join-Path $art 'endings'
  New-Item -ItemType Directory -Force -Path $endingsDir | Out-Null
  $endingKeys = @('rekindle', 'shatter', 'bear')
  foreach ($k in $endingKeys) {
    $src = Join-Path $raw ('KEY_ENDING_' + $k.ToUpper() + '.png')
    $out = Join-Path $endingsDir ('ending-' + $k + '.jpg')
    if (-not (Test-Path $src)) { Write-Output ('  MISSING ' + $src); continue }
    Save-JpegResize -SrcPath $src -OutPath $out -Width 1600 -Height 900 -Quality 85
    $len = [Math]::Round((Get-Item $out).Length / 1KB, 1)
    Write-Output ("  KEY_ENDING_{0}.png -> ending-{1}.jpg ({2} KB)" -f $k.ToUpper(), $k, $len)
  }
}

if ($args -contains '--icons') {
  Write-Output '=== missing item icons (4x2 -> 256px opaque PNG, uniform #16161B charcoal plate) ==='
  $names = @('oathkeepersBand', 'brandbearersGauntlets', 'lastEmberPendant', 'cinderCirclet', 'legendaryEssence', 'oathHalberd', 'woodBuckler', 'sunKiteShield')
  Write-Output ([IncomingArt]::CutDarkBlocks((Join-Path $incoming 'ICON_SHEET_MISSING_01.png'), $items, $names, 4, 2, 256, 58, 46, 2, 0.07))
}

if ($args -contains '--vfx') {
  Write-Output '=== vfx sheets (4x4 equal cells 512 -> 256, 1024x1024 RGB atlas) ==='
  Write-Output ('  ' + [IncomingArt]::ResizeSheetEqual((Join-Path $incoming 'VFX_SHEET_01.png'), (Join-Path $vfx 'vfx-01.png'), 4, 4, 256))
  Write-Output ('  ' + [IncomingArt]::ResizeSheetEqual((Join-Path $incoming 'VFX_SHEET_02.png'), (Join-Path $vfx 'vfx-02.png'), 4, 4, 256))
}

if ($args -contains '--ui') {
  Write-Output '=== class crests (3x2 -> 256px) ==='
  $crestNames = @('crest-ironbound', 'crest-gloamhunter', 'crest-cinderweaver', 'crest-ironbound-dim', 'crest-gloamhunter-dim', 'crest-cinderweaver-dim')
  Write-Output ([IncomingArt]::CutDarkBlocks((Join-Path $incoming 'UI_CLASS_CRESTS.png'), $ui, $crestNames, 3, 2, 256, 58, 46, 2, 0.07))
  Write-Output '=== tab icons (4x2 -> 128px) ==='
  $tabNames = @('tab-skills', 'tab-talents', 'tab-attributes', 'tab-inventory', 'tab-quests', 'tab-codex', 'tab-save', 'tab-settings')
  Write-Output ([IncomingArt]::CutDarkBlocks((Join-Path $incoming 'UI_TAB_ICONS.png'), $ui, $tabNames, 4, 2, 128, 58, 46, 2, 0.07))
}

if ($args -contains '--maps') {
  Write-Output '=== maps (2720x1530 -> 1920x1080 JPEG q82) ==='
  $mapKeys = @('ch1-hub', 'ch1-a', 'ch1-b', 'ch1-boss', 'ch2-hub', 'ch2-a', 'ch2-b', 'ch2-boss', 'ch3-hub', 'ch3-a', 'ch3-b', 'ch3-boss', 'ch4-hub', 'ch4-a', 'ch4-b', 'ch4-boss')
  foreach ($k in $mapKeys) {
    $id = 'MAP_' + ($k.ToUpper() -replace 'CH(\d)-', 'CH$1_')
    $src = Join-Path $incoming ($id + '.png')
    $out = Join-Path $maps ('map-' + $k + '.jpg')
    if (-not (Test-Path $src)) { Write-Output ("  MISSING " + $src); continue }
    Save-JpegResize -SrcPath $src -OutPath $out -Width 1920 -Height 1080 -Quality 82
    $len = [Math]::Round((Get-Item $out).Length / 1KB, 1)
    Write-Output ("  {0} -> map-{1}.jpg ({2} KB)" -f $id, $k, $len)
  }
}

if ($args -contains '--all') {
  & $PSCommandPath --sprites --npc --boss --icons --vfx --ui --maps
  exit $LASTEXITCODE
}

# write atlas metadata (sprites + npc) whenever sprite/npc outputs are generated
if ($args -contains '--sprites' -or $args -contains '--npc') {
  $existing = @()
  $metaPath = Join-Path $sprites 'atlas.json'
  if (Test-Path $metaPath) { try { $existing = (Get-Content $metaPath -Raw -Encoding UTF8 | ConvertFrom-Json).sheets } catch { $existing = @() } }
  $merged = @{}
  foreach ($e in $existing) { $merged[$e.key] = $e }
  foreach ($m in $meta) { $merged[$m.key] = $m }
  $ordered = @($merged.Values | Sort-Object key)
  $json = [pscustomobject]@{ cellSource = 'scripts/process-incoming-art.ps1'; sheets = $ordered } | ConvertTo-Json -Depth 5
  Set-Content -Path $metaPath -Value $json -Encoding UTF8
  Write-Output ("wrote " + $metaPath)
}
