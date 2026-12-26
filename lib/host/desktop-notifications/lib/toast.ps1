# dsh-windows-notify - send one Windows notification.
#
# Every piece of text arrives through environment variables, so the Node caller
# never has to quote, escape, or encode anything:
#   DSH_NOTIFY_TITLE  toast title (line 1)
#   DSH_NOTIFY_BODY   toast body  (line 2, optional)
#   DSH_NOTIFY_APPID  AppUserModelID the toast is attributed to
#   DSH_NOTIFY_SOUND  'true' (default) / 'false' to mute the notification
#   DSH_NOTIFY_KIND   approval | question | error | complete | account | info
#   DSH_NOTIFY_POPUP  'false' to keep the native Windows banner after all
#
# Layout: the plugin raises a DSH-styled banner (lib/popup.ps1, painted from the
# theme options in the profile) and puts the same notification into the Action
# Center with its popup suppressed. The native banner is only used when the
# banner helper cannot start, or when Windows says now is not a good moment
# (Do Not Disturb, fullscreen, presentation mode) - then Windows decides.
#
# Toast lanes, each tried only when the previous one throws:
#   1. WinRT toast under the caller's AppUserModelID (DSH's own id, so the
#      notification shows as "DeepSeek Harness").
#   2. WinRT toast under the built-in Windows PowerShell AppUserModelID, which
#      is registered on every Windows 10/11 install.
#   3. A tray balloon in the notification area.
# Exit code 0 means at least one layer fired.

$ErrorActionPreference = 'Stop'

$title = [string]$env:DSH_NOTIFY_TITLE
$body = [string]$env:DSH_NOTIFY_BODY
$appId = [string]$env:DSH_NOTIFY_APPID
$kind = [string]$env:DSH_NOTIFY_KIND
$sound = ($env:DSH_NOTIFY_SOUND -ne 'false')
$popupEnabled = ($env:DSH_NOTIFY_POPUP -ne 'false')

$fallbackAppId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'

if ([string]::IsNullOrWhiteSpace($title)) { $title = 'DSH' }
if ($null -eq $body) { $body = '' }
if ([string]::IsNullOrWhiteSpace($appId)) { $appId = 'com.deepseek.dsh' }

# The Host half puts the topic word on the first line: the original Chinese from
# an unpatched build, Russian from a patched one. Both fold to one stable key,
# and the key is rendered in the DSH interface language — Russian when the UI is
# Russian, English for every other language. The words live in the
# dsh-notify-link bundle (locale/notify.<lang>.json), so a new language is a new
# file rather than a code change.
$labelSources = [ordered]@{
    '需要你确认权限'          = 'notify.approval'
    '正在等待你的选择'        = 'notify.question'
    '任务完成'                = 'notify.complete'
    '执行出错'                = 'notify.error'
    '需要登录'                = 'notify.account'
    'Требуется подтверждение' = 'notify.approval'
    'Ожидает вашего ответа'   = 'notify.question'
    'Задача завершена'        = 'notify.complete'
    'Ошибка'                  = 'notify.error'
    'Требуется вход'          = 'notify.account'
}
# Longest first, so a short source never shadows a longer one that starts with it.
$labelOrder = @($labelSources.Keys | Sort-Object -Property Length -Descending)

<# Every marker file the dsh-notify-link Host half may have published. #>
function Get-MarkerPaths {
    $paths = New-Object System.Collections.Generic.List[string]
    $roots = @($env:TEMP, [System.IO.Path]::GetTempPath())
    if (-not [string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) {
        $roots += (Join-Path $env:LOCALAPPDATA 'Temp')
    }
    foreach ($root in $roots) {
        if ([string]::IsNullOrWhiteSpace($root)) { continue }
        $candidate = Join-Path $root 'dsh-notify-link.json'
        if (-not $paths.Contains($candidate)) { $paths.Add($candidate) }
    }
    return $paths
}

<# The first readable marker, or $null. #>
function Get-Marker {
    foreach ($path in (Get-MarkerPaths)) {
        if (-not (Test-Path -LiteralPath $path)) { continue }
        try { return (Get-Content -LiteralPath $path -Raw | ConvertFrom-Json) } catch { }
    }
    return $null
}

<# Two-letter tag the Client half published for the DSH interface, or ''. #>
function Get-InterfaceLanguage {
    $marker = Get-Marker
    if ($null -eq $marker) { return '' }
    $tag = [string]$marker.lang
    if ([string]::IsNullOrWhiteSpace($tag)) { return '' }
    return ($tag -split '[-_]')[0].ToLowerInvariant()
}

<# Two-letter tag of the Windows display language, or ''. #>
function Get-SystemLanguage {
    # Windows PowerShell reports CurrentUICulture as the *installation* language
    # (en-US on a Russian MUI install), so the user's own display language is
    # asked for first and the culture is only a last resort.
    try {
        # One `List<WinUserLanguage>` rather than an array: indexing it directly
        # would enumerate members and concatenate every tag ("ru en-US"), so the
        # tags are taken through the pipeline instead.
        $tags = @(Get-WinUserLanguageList -ErrorAction Stop | ForEach-Object { [string]$_.LanguageTag })
        foreach ($tag in $tags) {
            if ([string]::IsNullOrWhiteSpace($tag)) { continue }
            return (($tag -split '[\s\-_]+')[0]).ToLowerInvariant()
        }
    } catch { }
    try {
        $culture = [System.Globalization.CultureInfo]::CurrentUICulture
        if ($null -ne $culture -and -not [string]::IsNullOrWhiteSpace($culture.TwoLetterISOLanguageName)) {
            return $culture.TwoLetterISOLanguageName.ToLowerInvariant()
        }
    } catch { }
    return ''
}

<# Label words for one language, with English as the per-key fallback. #>
function Get-Labels {
    param([string]$Language)

    $words = @{}
    $directories = New-Object System.Collections.Generic.List[string]
    $marker = Get-Marker
    if ($null -ne $marker -and -not [string]::IsNullOrWhiteSpace([string]$marker.localeDir)) {
        $directories.Add([string]$marker.localeDir)
    }
    # OpenCode Old UI vendored layout: the dictionaries are shipped by the sibling
    # dsh-notify host at lib/host/notify/locale, not under the old profile package.
    $bundledLocale = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\notify\locale'))
    if (Test-Path -LiteralPath $bundledLocale) { $directories.Add($bundledLocale) }

    foreach ($directory in $directories) {
        foreach ($name in @("notify.$Language.json", 'notify.en.json')) {
            $path = Join-Path $directory $name
            if (-not (Test-Path -LiteralPath $path)) { continue }
            try {
                $dictionary = Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
                foreach ($property in $dictionary.PSObject.Properties) {
                    if (-not $words.ContainsKey($property.Name)) { $words[$property.Name] = [string]$property.Value }
                }
            } catch {
                # an unreadable dictionary must not stop the toast
            }
        }
    }
    return $words
}

<# Rewrite one leading topic word into the current language. #>
function Set-LabelPrefix {
    param([string]$Value, [hashtable]$Words)

    if ([string]::IsNullOrEmpty($Value)) { return $Value }
    foreach ($source in $labelOrder) {
        if (-not $Value.StartsWith($source, [System.StringComparison]::Ordinal)) { continue }
        $word = [string]$Words[$labelSources[$source]]
        if ([string]::IsNullOrWhiteSpace($word)) { return $Value }
        return $word + $Value.Substring($source.Length)
    }
    return $Value
}

# The accent colour needs a kind even when an older Host half cannot send one,
# so it is derived from the topic word before that word is rewritten.
if ([string]::IsNullOrWhiteSpace($kind)) {
    $probe = if ([string]::IsNullOrWhiteSpace($body)) { $title } else { $body }
    foreach ($source in $labelOrder) {
        if ($probe.StartsWith($source, [System.StringComparison]::Ordinal)) {
            $kind = $labelSources[$source].Replace('notify.', '')
            break
        }
    }
}
if ([string]::IsNullOrWhiteSpace($kind)) { $kind = 'info' }

# Russian when either the DSH interface or Windows itself runs in Russian;
# English for every other combination. These two dictionaries ship with the
# bundle, so a third language is one more file plus a branch here.
$language = 'en'
foreach ($candidate in @((Get-InterfaceLanguage), (Get-SystemLanguage))) {
    if ($candidate -eq 'ru') { $language = 'ru'; break }
}
$labels = Get-Labels $language
$title = Set-LabelPrefix $title $labels
$body = Set-LabelPrefix $body $labels

function Send-WinRtToast {
    param(
        [string]$AppId,
        [string]$Title,
        [string]$Body,
        [bool]$PlaySound,
        [bool]$SuppressPopup = $false
    )

    [void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
    [void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]

    $template = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
    $nodes = $template.GetElementsByTagName('text')
    [void]$nodes.Item(0).AppendChild($template.CreateTextNode($Title))
    if (-not [string]::IsNullOrEmpty($Body)) {
        [void]$nodes.Item(1).AppendChild($template.CreateTextNode($Body))
    }

    $audio = $template.CreateElement('audio')
    if ($PlaySound) { $audio.SetAttribute('silent', 'false') } else { $audio.SetAttribute('silent', 'true') }
    [void]$template.DocumentElement.AppendChild($audio)

    $toast = New-Object Windows.UI.Notifications.ToastNotification $template
    try { $toast.Priority = [Windows.UI.Notifications.ToastNotificationPriority]::High } catch { }
    # SuppressPopup keeps the Action Center entry but silences the banner *and*
    # its sound, which is why the banner helper plays the sound itself.
    if ($SuppressPopup) { try { $toast.SuppressPopup = $true } catch { } }

    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($AppId).Show($toast)
}

<#
    Whether Windows currently allows a notification banner. Do Not Disturb,
    presentation mode and fullscreen apps all answer "no", and then the native
    lane is the right one: the notification still reaches the Action Center but
    nothing jumps over what the user is doing.
#>
function Test-NotificationsAccepted {
    try {
        if ($null -eq ('DshNotifyState' -as [type])) {
            Add-Type -TypeDefinition @'
using System.Runtime.InteropServices;
public static class DshNotifyState {
    [DllImport("shell32.dll")]
    public static extern int SHQueryUserNotificationState(out int state);
}
'@
        }
        $state = 0
        $hr = [DshNotifyState]::SHQueryUserNotificationState([ref]$state)
        if ($hr -ne 0) { return $true }
        return ($state -eq 5)   # QUNS_ACCEPTS_NOTIFICATIONS
    } catch {
        return $true
    }
}

<#
    The DSH profile that owns this package: lib -> package -> node_modules
    -> profile. Only the theme preference is read from it.
#>
function Get-ProfileTheme {
    param([string]$ProfileRoot)

    # OpenCode Old UI: the click/locale bridge also publishes the live UI colour
    # scheme reported by the Client half; it wins over the static profile file.
    $marker = Get-Marker
    if ($null -ne $marker) {
        $live = [string]$marker.theme
        if ($live -eq 'dark' -or $live -eq 'light') { return $live }
    }
    if ([string]::IsNullOrWhiteSpace($ProfileRoot)) { return 'system' }

    foreach ($file in @('cordis.patch.yml', 'cordis.yml')) {
        $path = Join-Path $ProfileRoot $file
        if (-not (Test-Path -LiteralPath $path)) { continue }
        $text = Get-Content -LiteralPath $path -Raw -ErrorAction SilentlyContinue
        if ([string]::IsNullOrEmpty($text)) { continue }
        $block = [regex]::Match($text, '(?ms)^\s*-\s*id:\s*ui-theme\s*$.*?(?=^\s*-\s*id:|\z)')
        if (-not $block.Success) { continue }
        $pref = [regex]::Match($block.Value, '(?m)^\s*preference:\s*[''"]?([A-Za-z-]+)')
        if ($pref.Success) { return $pref.Groups[1].Value }
    }
    return 'system'
}

<# Resolve 'system' through the Windows app theme (the toast theme switch). #>
function Resolve-ThemeMode {
    param([string]$Mode)

    if ($Mode -eq 'dark' -or $Mode -eq 'light') { return $Mode }
    try {
        $value = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' -Name AppsUseLightTheme -ErrorAction Stop).AppsUseLightTheme
        if ($value -eq 1) { return 'light' }
    } catch { }
    return 'dark'
}

<# Start the DSH-styled banner in its own hidden process; it closes itself. #>
function Start-PopupBanner {
    param(
        [string]$Title,
        [string]$Body,
        [string]$Kind,
        [string]$Theme,
        [bool]$PlaySound
    )

    $script = Join-Path $PSScriptRoot 'popup.ps1'
    if (-not (Test-Path -LiteralPath $script)) { return $null }

    $env:DSH_POPUP_TITLE = $Title
    $env:DSH_POPUP_BODY = $Body
    $env:DSH_POPUP_KIND = $Kind
    $env:DSH_POPUP_THEME = $Theme
    $env:DSH_POPUP_MS = '8000'
    # Pass the exact session when the Host half knows it; the banner otherwise
    # falls back to resolving the title through dsh-notify-link.
    $env:DSH_POPUP_SESSION = [string]$env:DSH_NOTIFY_SESSION
    if ($PlaySound) { $env:DSH_POPUP_SOUND = 'true' } else { $env:DSH_POPUP_SOUND = 'false' }

    $executable = 'powershell.exe'
    try {
        $own = (Get-Process -Id $PID -ErrorAction Stop).Path
        if (-not [string]::IsNullOrWhiteSpace($own)) { $executable = $own }
    } catch { }

    $arguments = @('-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', $script)
    try {
        return Start-Process -FilePath $executable -ArgumentList $arguments -PassThru -WindowStyle Hidden -ErrorAction Stop
    } catch {
        return $null
    }
}

# OpenCode Old UI: the vendored script lives at lib/host/desktop-notifications/lib,
# so the original three Split-Path levels no longer point at the DSH profile.
# Prefer the directory passed by impl.js (DSH_NOTIFY_PROFILE_DIR), then the
# standard DSH environment, then the legacy layout only if it really is a profile.
$profileRoot = ''
foreach ($candidate in @([string]$env:DSH_NOTIFY_PROFILE_DIR, [string]$env:DSH_PROFILE_DIR)) {
    if ([string]::IsNullOrWhiteSpace($candidate)) { continue }
    if ((Test-Path -LiteralPath (Join-Path $candidate 'cordis.patch.yml')) -or (Test-Path -LiteralPath (Join-Path $candidate 'cordis.yml'))) { $profileRoot = $candidate; break }
}
if ([string]::IsNullOrWhiteSpace($profileRoot) -and -not [string]::IsNullOrWhiteSpace($env:DSH_HOME) -and -not [string]::IsNullOrWhiteSpace($env:DSH_PROFILE)) {
    $candidate = Join-Path $env:DSH_HOME ('profiles\' + $env:DSH_PROFILE)
    if ((Test-Path -LiteralPath (Join-Path $candidate 'cordis.patch.yml')) -or (Test-Path -LiteralPath (Join-Path $candidate 'cordis.yml'))) { $profileRoot = $candidate }
}
if ([string]::IsNullOrWhiteSpace($profileRoot)) {
    $legacy = Split-Path (Split-Path (Split-Path $PSScriptRoot))
    if ((Test-Path -LiteralPath (Join-Path $legacy 'cordis.patch.yml')) -or (Test-Path -LiteralPath (Join-Path $legacy 'cordis.yml'))) { $profileRoot = $legacy }
}
$theme = Resolve-ThemeMode (Get-ProfileTheme $profileRoot)

if ($popupEnabled -and (Test-NotificationsAccepted)) {
    $banner = Start-PopupBanner -Title $title -Body $body -Kind $kind -Theme $theme -PlaySound $sound
    if ($null -ne $banner) {
        $alive = $false
        try { $alive = -not $banner.WaitForExit(1500) } catch { $alive = $false }
        if ($alive) {
            # The banner already carries the message; keep the Action Center copy.
            try { Send-WinRtToast -AppId $appId -Title $title -Body $body -PlaySound $false -SuppressPopup $true } catch { }
            exit 0
        }
    }
}

try {
    Send-WinRtToast -AppId $appId -Title $title -Body $body -PlaySound $sound
    exit 0
} catch { }

try {
    Send-WinRtToast -AppId $fallbackAppId -Title $title -Body $body -PlaySound $sound
    exit 0
} catch { }

try {
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    $tray = New-Object System.Windows.Forms.NotifyIcon
    $tray.Icon = [System.Drawing.SystemIcons]::Information
    $tray.BalloonTipTitle = $title
    $tray.BalloonTipText = $body
    $tray.Visible = $true
    $tray.ShowBalloonTip(6000)
    Start-Sleep -Seconds 7
    $tray.Visible = $false
    $tray.Dispose()
    exit 0
} catch { }

exit 1
