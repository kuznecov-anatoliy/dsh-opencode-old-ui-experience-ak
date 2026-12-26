# dsh-desktop-notifications - one DSH-styled popup banner.
#
# Replaces the native Windows toast banner with a window painted from the same
# palette the DSH dark theme uses, so a dark DSH never shows a white toast.
# The native toast is still raised by toast.ps1 (with its banner suppressed),
# so the notification keeps its Action Center entry.
#
# Everything arrives through environment variables:
#   DSH_POPUP_TITLE  first line (session name)
#   DSH_POPUP_BODY   second line (what happened)
#   DSH_POPUP_KIND   approval | question | error | complete | account | info
#   DSH_POPUP_THEME  dark | light (already resolved by toast.ps1)
#   DSH_POPUP_MS     visible time in milliseconds (default 8000)
#   DSH_POPUP_SOUND  'true' to play the Windows notification sound
#   DSH_POPUP_SESSION session id, when the Host half knows it
#
# A click brings the DSH window forward and asks the running Host to open the
# session through the dsh-notify-link plugin; when that plugin is absent the
# banner still focuses the window and closes.
#
# Exit code 0 means the banner was shown and closed normally.

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

$title = [string]$env:DSH_POPUP_TITLE
$body = [string]$env:DSH_POPUP_BODY
$kind = [string]$env:DSH_POPUP_KIND
$theme = [string]$env:DSH_POPUP_THEME
$sessionId = [string]$env:DSH_POPUP_SESSION
$milliseconds = 8000
[void][int]::TryParse([string]$env:DSH_POPUP_MS, [ref]$milliseconds)

if ($milliseconds -lt 2000) { $milliseconds = 2000 }
if ([string]::IsNullOrWhiteSpace($title)) { $title = 'DeepSeek Harness' }
if ($null -eq $body) { $body = '' }
if ([string]::IsNullOrWhiteSpace($theme)) { $theme = 'dark' }

# Keep the card a fixed size: a long body is clamped instead of stretching the
# window, so every banner in the corner looks the same.
$titleLimit = 54
$bodyLimit = 110

function Limit-Text([string]$value, [int]$limit) {
    if ($null -eq $value) { return '' }
    $flat = ($value -replace '\s+', ' ').Trim()
    if ($flat.Length -le $limit) { return $flat }
    $cut = $flat.Substring(0, $limit)
    $space = $cut.LastIndexOf(' ')
    if ($space -gt 20) { $cut = $cut.Substring(0, $space) }
    $cut = $cut.TrimEnd(' ', ',', ';', ':', '.', '·', '-', '—')
    return $cut + '…'
}

$title = Limit-Text $title $titleLimit
$body = Limit-Text $body $bodyLimit

function Brush([string]$hex) {
    New-Object System.Windows.Media.SolidColorBrush ([System.Windows.Media.ColorConverter]::ConvertFromString($hex))
}

# DSH dark palette, sampled from the running GUI: #151517 chat, #1B1B1C chrome.
$palette = if ($theme -eq 'light') {
    @{ bg = '#F9F9FA'; border = '#D8D9DB'; title = '#1E1F22'; body = '#4B4D51'; footer = '#7C7F84'; shadow = 0.22 }
} else {
    @{ bg = '#1B1B1C'; border = '#3B3B3C'; title = '#DCDEE1'; body = '#ADB0B3'; footer = '#85888C'; shadow = 0.55 }
}

# Accent follows the same state colours the sidebar dots use.
$accents = @{
    approval = '#E3A34B'
    question = '#4C86E8'
    error    = '#E5544B'
    complete = '#4CAF7D'
    account  = '#4C86E8'
    info     = '#5B8DDC'
}
$accent = $accents[$kind]
if ([string]::IsNullOrWhiteSpace($accent)) { $accent = $accents['info'] }

# --- Click behaviour -------------------------------------------------------
# The banner is its own process, so it reaches the running Host over the
# loopback route published by dsh-notify-link and then brings the DSH window
# forward. Either step may fail without breaking the dismiss.

Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class DshBanner {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder sb, int max);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder sb, int max);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
}
'@

<#
    Find the visible (or hidden-in-tray) DSH window. Matching the title keeps a
    plain Chrome window with the same window class out of the result.
#>
function Find-DshWindow {
    $script:dshWindow = [IntPtr]::Zero
    $callback = [DshBanner+EnumWindowsProc]{
        param($hWnd, $lParam)
        $className = New-Object System.Text.StringBuilder 256
        [void][DshBanner]::GetClassName($hWnd, $className, 256)
        if ($className.ToString() -ne 'Chrome_WidgetWin_1') { return $true }
        $text = New-Object System.Text.StringBuilder 512
        [void][DshBanner]::GetWindowText($hWnd, $text, 512)
        if ($text.ToString() -like '*DeepSeek Harness*') { $script:dshWindow = $hWnd }
        return $true
    }
    [void][DshBanner]::EnumWindows($callback, [IntPtr]::Zero)
    return $script:dshWindow
}

<# Restore and activate the DSH window. #>
function Show-DshWindow {
    $target = Find-DshWindow
    if ($target -eq [IntPtr]::Zero) { return $false }
    if (-not [DshBanner]::IsWindowVisible($target)) { [void][DshBanner]::ShowWindow($target, 5) }
    if ([DshBanner]::IsIconic($target)) { [void][DshBanner]::ShowWindow($target, 9) }
    [void][DshBanner]::BringWindowToTop($target)
    return [DshBanner]::SetForegroundWindow($target)
}

<# Ask the Host to open one session; the marker file carries its origin. #>
function Send-OpenRequest {
    param([string]$SessionId, [string]$Title)

    $markers = @()
    if (-not [string]::IsNullOrWhiteSpace($env:TEMP)) { $markers += (Join-Path $env:TEMP 'dsh-notify-link.json') }
    if (-not [string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) { $markers += (Join-Path $env:LOCALAPPDATA 'Temp\dsh-notify-link.json') }

    $origin = ''
    foreach ($marker in $markers) {
        if (-not (Test-Path -LiteralPath $marker)) { continue }
        try {
            $info = Get-Content -LiteralPath $marker -Raw | ConvertFrom-Json
            $candidate = [string]$info.origin
            if ($candidate -match '^http://(127\.0\.0\.1|localhost):\d+$') { $origin = $candidate; break }
        } catch {
            # unreadable marker: try the next location
        }
    }
    if ($origin -eq '') { return $false }

    $payload = @{}
    if (-not [string]::IsNullOrWhiteSpace($SessionId)) { $payload.sessionId = $SessionId }
    if (-not [string]::IsNullOrWhiteSpace($Title)) { $payload.title = $Title }
    if ($payload.Count -eq 0) { return $false }

    try {
        # The title may be Cyrillic; send explicit UTF-8 bytes, because
        # Invoke-RestMethod would encode a plain string as ASCII and mangle it.
        $json = $payload | ConvertTo-Json -Compress
        $body = [System.Text.Encoding]::UTF8.GetBytes($json)
        Invoke-RestMethod -Uri "$origin/__dsh-notify-link/open" -Method Post -ContentType 'application/json; charset=utf-8' -Body $body -TimeoutSec 2 | Out-Null
        return $true
    } catch {
        return $false
    }
}

<# One click: raise DSH, then open the session the banner announced. #>
function Invoke-BannerClick {
    try { [void](Show-DshWindow) } catch { }
    try { [void](Send-OpenRequest -SessionId $env:DSH_POPUP_SESSION -Title $env:DSH_POPUP_TITLE) } catch { }
}

$window = New-Object System.Windows.Window
$window.WindowStyle = [System.Windows.WindowStyle]::None
$window.AllowsTransparency = $true
$window.Background = [System.Windows.Media.Brushes]::Transparent
$window.ShowInTaskbar = $false
$window.Topmost = $true
$window.ShowActivated = $false
$window.ResizeMode = [System.Windows.ResizeMode]::NoResize
$window.SizeToContent = [System.Windows.SizeToContent]::Height
$window.Width = 330
$window.MinHeight = 130
$window.Opacity = 0

$shadow = New-Object System.Windows.Media.Effects.DropShadowEffect
$shadow.Color = [System.Windows.Media.Colors]::Black
$shadow.BlurRadius = 22
$shadow.ShadowDepth = 5
$shadow.Opacity = $palette.shadow

$card = New-Object System.Windows.Controls.Border
$card.Background = Brush $palette.bg
$card.BorderBrush = Brush $palette.border
$card.BorderThickness = [System.Windows.Thickness]::new(1)
$card.CornerRadius = [System.Windows.CornerRadius]::new(10)
$card.Padding = [System.Windows.Thickness]::new(16, 16, 18, 14)
$card.Effect = $shadow

$grid = New-Object System.Windows.Controls.Grid
$colBar = New-Object System.Windows.Controls.ColumnDefinition
$colBar.Width = [System.Windows.GridLength]::new(3)
$colBody = New-Object System.Windows.Controls.ColumnDefinition
$colBody.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
[void]$grid.ColumnDefinitions.Add($colBar)
[void]$grid.ColumnDefinitions.Add($colBody)

$bar = New-Object System.Windows.Controls.Border
$bar.Background = Brush $accent
$bar.CornerRadius = [System.Windows.CornerRadius]::new(2)
$bar.Margin = [System.Windows.Thickness]::new(0, 1, 0, 1)
[System.Windows.Controls.Grid]::SetColumn($bar, 0)

$panel = New-Object System.Windows.Controls.DockPanel
$panel.LastChildFill = $true
$panel.Margin = [System.Windows.Thickness]::new(12, 0, 0, 0)
[System.Windows.Controls.Grid]::SetColumn($panel, 1)

$font = New-Object System.Windows.Media.FontFamily 'Segoe UI Variable Text, Segoe UI'

$footerBlock = New-Object System.Windows.Controls.TextBlock
$footerBlock.Text = 'DeepSeek Harness'
$footerBlock.FontFamily = $font
$footerBlock.FontSize = 10.5
$footerBlock.Foreground = Brush $palette.footer
$footerBlock.Margin = [System.Windows.Thickness]::new(0, 10, 0, 0)
[System.Windows.Controls.DockPanel]::SetDock($footerBlock, [System.Windows.Controls.Dock]::Bottom)

$text = New-Object System.Windows.Controls.StackPanel

$titleBlock = New-Object System.Windows.Controls.TextBlock
$titleBlock.Text = $title
$titleBlock.FontFamily = $font
$titleBlock.FontSize = 13.5
$titleBlock.FontWeight = [System.Windows.FontWeights]::SemiBold
$titleBlock.Foreground = Brush $palette.title
$titleBlock.TextWrapping = [System.Windows.TextWrapping]::Wrap
$titleBlock.TextTrimming = [System.Windows.TextTrimming]::CharacterEllipsis
$titleBlock.MaxHeight = 40

$bodyBlock = New-Object System.Windows.Controls.TextBlock
$bodyBlock.FontFamily = $font
$bodyBlock.FontSize = 12
$bodyBlock.Foreground = Brush $palette.body
$bodyBlock.TextWrapping = [System.Windows.TextWrapping]::Wrap
$bodyBlock.Margin = [System.Windows.Thickness]::new(0, 4, 0, 0)
$bodyBlock.MaxHeight = 52

# The first segment of the second line is the topic word ("Approval required").
# Paint it in the state colour and a heavier weight so the eye lands on it
# before reading the details that follow.
$separator = $body.IndexOf(' · ')
if ($separator -gt 0) {
    $topicRun = New-Object System.Windows.Documents.Run($body.Substring(0, $separator))
    $topicRun.FontWeight = [System.Windows.FontWeights]::Bold
    $topicRun.Foreground = Brush $accent
    $detailRun = New-Object System.Windows.Documents.Run($body.Substring($separator))
    $detailRun.Foreground = Brush $palette.body
    [void]$bodyBlock.Inlines.Add($topicRun)
    [void]$bodyBlock.Inlines.Add($detailRun)
} else {
    $bodyBlock.Text = $body
}

[void]$text.Children.Add($titleBlock)
if (-not [string]::IsNullOrWhiteSpace($body)) { [void]$text.Children.Add($bodyBlock) }

[void]$panel.Children.Add($footerBlock)
[void]$panel.Children.Add($text)
[void]$grid.Children.Add($bar)
[void]$grid.Children.Add($panel)
$card.Child = $grid
$window.Content = $card

# Click: raise DSH, open the announced session, then dismiss the banner.
$window.Add_MouseLeftButtonUp({
    Invoke-BannerClick
    $window.Close()
}.GetNewClosure())

$window.Show()
$window.UpdateLayout()

$area = [System.Windows.SystemParameters]::WorkArea
$window.Left = $area.Right - $window.ActualWidth - 16
$window.Top = $area.Bottom - $window.ActualHeight - 16

if ($env:DSH_POPUP_SOUND -eq 'true') {
    try { [System.Media.SystemSounds]::Notification.Play() } catch { }
}

$fadeIn = New-Object System.Windows.Media.Animation.DoubleAnimation
$fadeIn.From = 0
$fadeIn.To = 1
$fadeIn.Duration = [System.Windows.Duration]::new([TimeSpan]::FromMilliseconds(160))
$window.BeginAnimation([System.Windows.Window]::OpacityProperty, $fadeIn)

$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromMilliseconds($milliseconds)
$timer.Add_Tick({
    $timer.Stop()
    $window.Close()
})
$timer.Start()

$window.Add_Closed({ [System.Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown() })
[System.Windows.Threading.Dispatcher]::Run()
exit 0



