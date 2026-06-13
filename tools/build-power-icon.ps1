# Builds assets/symbol-power.png — the official Flesh and Blood power (attack)
# symbol as a white nib on a transparent background, for use on the damage
# dice and dark card faces.
#
# Source: LSS's symbol, as shipped in Talishar's open-source client
#   https://raw.githubusercontent.com/Talishar/Talishar-FE/main/src/img/symbols/symbol-attack.png
# That PNG is the full "coin" (black ring + yellow disc + black nib); this
# script keeps only the interior nib and recolors it white, antialiasing
# preserved via per-pixel alpha. Re-run if the source art ever changes.
#
#   powershell -File tools/build-power-icon.ps1

Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$srcUrl = "https://raw.githubusercontent.com/Talishar/Talishar-FE/main/src/img/symbols/symbol-attack.png"
$srcPng = Join-Path $env:TEMP "fab-symbol-attack.png"
Invoke-WebRequest -Uri $srcUrl -OutFile $srcPng

$src = [System.Drawing.Bitmap]::FromFile($srcPng)
$W = $src.Width; $H = $src.Height
$cx = ($W - 1) / 2.0; $cy = ($H - 1) / 2.0; $rInner = $W * 0.40
$out = New-Object System.Drawing.Bitmap($W, $H, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
for ($y = 0; $y -lt $H; $y++) {
  for ($x = 0; $x -lt $W; $x++) {
    $p = $src.GetPixel($x, $y)
    $dist = [math]::Sqrt(($x - $cx) * ($x - $cx) + ($y - $cy) * ($y - $cy))
    $a = 0
    if ($dist -lt $rInner -and $p.A -gt 40) {
      $lum = ($p.R * 0.3 + $p.G * 0.59 + $p.B * 0.11)
      $d = 255 - ($lum * 1.15)
      if ($d -lt 0) { $d = 0 }; if ($d -gt 255) { $d = 255 }
      $a = [int]$d
    }
    $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($a, 255, 255, 255))
  }
}
$dest = Join-Path $root "assets\symbol-power.png"
$tmp = "$dest.tmp"
$out.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
$src.Dispose(); $out.Dispose()
Move-Item -Force $tmp $dest
Write-Host "Wrote $dest ($W x $H, white nib on transparent)"
