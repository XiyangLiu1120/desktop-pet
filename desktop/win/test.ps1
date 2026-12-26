# 自动检查（GitHub 的 Windows 机器上跑）：装、开、敲键盘、点、拖、右键，截整个屏幕
param($Root)
$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices;
public static class U {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte v, byte s, uint f, UIntPtr e);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
}
'@
[U]::SetProcessDPIAware() | Out-Null
$exe = "$env:LOCALAPPDATA\Programs\MyDesktopPet\MyDesktopPet.exe"; $area = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea; $px = $area.Right - 564; $py = $area.Bottom - 315
"screen $($area.Width)x$($area.Height), pet at $px,$py"
function Front { $s = New-Object Text.StringBuilder 200; [U]::GetClassName([U]::GetForegroundWindow(), $s, 200) | Out-Null; "$s" }
function Shot($n) { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; $g = [Drawing.Graphics]::FromImage($i); $g.CopyFromScreen($b.Location, [Drawing.Point]::Empty, $b.Size); $i.Save("$Root\shot-win-$n.png") }
function Tap($v) { [U]::keybd_event($v, 0, 0, [UIntPtr]::Zero); Start-Sleep -m 60; [U]::keybd_event($v, 0, 2, [UIntPtr]::Zero); Start-Sleep -m 60 }
function Aim($x, $y) { [U]::SetCursorPos($x, $y) | Out-Null; [U]::mouse_event(1, 1, 0, 0, [UIntPtr]::Zero); Start-Sleep -m 30 }
function Button($f) { [U]::mouse_event($f, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -m 60 }
function Go($name, $wait, $vars, $arg, [scriptblock]$do) {
  $env:PET_TEST = "$Root\state-$name.json"; $env:PET_WAIT = $wait; Remove-Item $env:PET_TEST -ea 0; foreach ($k in 'PET_WINDOW', 'PET_JS') { Remove-Item "env:$k" -ea 0 }; foreach ($k in $vars.Keys) { Set-Item "env:$k" $vars[$k] }
  $p = if ($arg) { Start-Process $exe -ArgumentList "`"$arg`"" -PassThru } else { Start-Process $exe -PassThru }
  if ($do) { & $do }; if (-not $p.WaitForExit($wait + 20000)) { "$name did not stop"; $p.Kill() }; "== $name"; if (Test-Path $env:PET_TEST) { Get-Content $env:PET_TEST } else { 'NO STATE' }
}
$note = Start-Process notepad.exe -PassThru; Start-Sleep 3
Go 'keys' 24000 @{} "$PWD\test.deskpet" {
  Start-Sleep 12; "front $(Front)"; foreach ($v in 65, 83, 68, 70) { Tap $v }; Shot 'keys'
  Aim ($px + 200) ($py + 275); Start-Sleep -m 500; Aim ($px + 202) ($py + 276); Start-Sleep -m 500; Button 2; Button 4; Start-Sleep -m 500; "front after click $(Front)"
  Button 2; foreach ($i in 1..10) { Aim ($px + 202 - 20 * $i) ($py + 276 - 15 * $i) }; Start-Sleep -m 300; Button 4; Start-Sleep -m 600; "front after drag $(Front)"
  Button 8; Button 16; Start-Sleep 1; Shot 'menu'; Tap 27; Tap 27
}
Go 'look' 9000 @{ PET_WINDOW = 'look'; PET_JS = 'look|for(const [i,v] of [["scale",60],["opacity",50]]){const n=document.getElementById(i);n.value=v;n.dispatchEvent(new Event("input"))}' } $null { Start-Sleep 7; Shot 'look' }
Go 'small' 7000 @{} $null { Start-Sleep 5; Shot 'small' }
Remove-Item -Recurse "$env:APPDATA\MyDesktopPet"; Copy-Item test.deskpet "$env:USERPROFILE\Downloads\"
Go 'downloads' 6000 @{} $null $null
Remove-Item -Recurse "$env:APPDATA\MyDesktopPet"; Remove-Item "$env:USERPROFILE\Downloads\test.deskpet"
Go 'hello' 7000 @{} $null { Start-Sleep 5; Shot 'hello' }
