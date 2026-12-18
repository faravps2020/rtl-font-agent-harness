@echo off
setlocal
rem Close DeepSeek Harness first. Place this file beside DeepSeek Harness.exe.
rem An optional first argument is a different installation folder.
rem Set DSH_RTL_NO_PAUSE=1 only for unattended runs.
set "DSH_RTL_SELF=%~f0"
set "DSH_RTL_TARGET=%~1"
set "DSH_RTL_MODE=restore"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; try { $text=[IO.File]::ReadAllText($env:DSH_RTL_SELF); $parts=$text -split '(?m)^# POWERSHELL_PAYLOAD\r?$',2; if ($parts.Count -ne 2) { throw 'Missing script payload.' }; & ([scriptblock]::Create($parts[1])) } catch { Write-Host ('ERROR: '+$_.Exception.Message) -ForegroundColor Red; exit 1 }"
set "DSH_RTL_RC=%ERRORLEVEL%"
if not defined DSH_RTL_NO_PAUSE pause
exit /b %DSH_RTL_RC%

# POWERSHELL_PAYLOAD
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$PatchVersion = '1.1.0'
$Marker = 'dsh-rtl-patch-v1'
$EntryPath = 'dsh/node_modules/@deepseek-ai/dsh-web-frontend/dist/index.html'
$AssetBase = 'dsh/node_modules/@deepseek-ai/dsh-web-frontend/dist/assets/'
$Utf8 = New-Object System.Text.UTF8Encoding($false)

function Get-Sha256Bytes([byte[]]$Bytes) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash($Bytes))).Replace('-', '').ToLowerInvariant() }
    finally { $sha.Dispose() }
}
function Get-Sha256File([string]$Path) {
    $sha = [Security.Cryptography.SHA256]::Create()
    $stream = [IO.File]::OpenRead($Path)
    try { return ([BitConverter]::ToString($sha.ComputeHash($stream))).Replace('-', '').ToLowerInvariant() }
    finally { $stream.Dispose(); $sha.Dispose() }
}
function Read-Exact($Stream, [int]$Count) {
    $buffer = New-Object byte[] $Count
    $done = 0
    while ($done -lt $Count) {
        $countRead = $Stream.Read($buffer, $done, $Count - $done)
        if ($countRead -eq 0) { throw 'Unexpected end of archive.' }
        $done += $countRead
    }
    return ,$buffer
}
function Read-Asar([string]$Path) {
    $stream = [IO.File]::OpenRead($Path)
    try {
        $prefix = Read-Exact $stream 16
        $pickleSize = [BitConverter]::ToUInt32($prefix, 0)
        $headerSize = [BitConverter]::ToUInt32($prefix, 4)
        $payloadSize = [BitConverter]::ToUInt32($prefix, 8)
        $jsonSize = [BitConverter]::ToUInt32($prefix, 12)
        if ($pickleSize -ne 4 -or $headerSize -lt 8 -or $headerSize -gt 67108864 -or
            $payloadSize -ne ($headerSize - 4) -or $jsonSize -gt ($headerSize - 8) -or
            (8L + $headerSize) -gt $stream.Length) { throw 'Unsupported or damaged ASAR header.' }
        $header = $Utf8.GetString((Read-Exact $stream ([int]$jsonSize))) | ConvertFrom-Json
        return [pscustomobject]@{ Header = $header; DataStart = 8L + $headerSize; Length = $stream.Length }
    } finally { $stream.Dispose() }
}
function Find-Entry($Header, [string]$Path) {
    $entry = $Header
    foreach ($part in $Path.Split('/')) {
        if ($null -eq $entry.files) { throw ('Archive path missing: ' + $Path) }
        $property = $entry.files.PSObject.Properties[$part]
        if ($null -eq $property) { throw ('Archive path missing: ' + $Path) }
        $entry = $property.Value
    }
    return $entry
}
function Read-AsarBytes([string]$Path, $Archive, [string]$EntryPath) {
    $entry = Find-Entry $Archive.Header $EntryPath
    if ($entry.unpacked -or $entry.link -or $null -eq $entry.offset -or
        [long]$entry.size -lt 0 -or [long]$entry.size -gt 16777216) {
        throw ('Unsupported archive entry: ' + $EntryPath)
    }
    $position = $Archive.DataStart + [long]$entry.offset
    if ($position -lt $Archive.DataStart -or $position + [long]$entry.size -gt $Archive.Length) {
        throw ('Invalid archive offset: ' + $EntryPath)
    }
    $stream = [IO.File]::OpenRead($Path)
    try {
        $stream.Position = $position
        $bytes = Read-Exact $stream ([int]$entry.size)
        if ($null -ne $entry.integrity -and $entry.integrity.algorithm -eq 'SHA256' -and
            (Get-Sha256Bytes $bytes) -ne $entry.integrity.hash) {
            throw ('Archive entry checksum failed: ' + $EntryPath)
        }
        return ,$bytes
    } finally { $stream.Dispose() }
}
function New-PackedEntry([byte[]]$Bytes, [long]$Offset) {
    $digest = Get-Sha256Bytes $Bytes
    # All generated files are smaller than a single integrity block.
    return [pscustomobject][ordered]@{
        size = $Bytes.Length; offset = $Offset.ToString([Globalization.CultureInfo]::InvariantCulture)
        integrity = [pscustomobject][ordered]@{
            algorithm = 'SHA256'; hash = $digest; blockSize = 4194304; blocks = @($digest)
        }
    }
}
function Write-PatchedAsar([string]$Source, [string]$Destination, $Archive, $Edits) {
    $dataLength = $Archive.Length - $Archive.DataStart
    $nextOffset = $dataLength
    foreach ($edit in $Edits) {
        $slash = $edit.Path.LastIndexOf('/')
        $directory = Find-Entry $Archive.Header $edit.Path.Substring(0, $slash)
        $name = $edit.Path.Substring($slash + 1)
        $entry = New-PackedEntry $edit.Bytes $nextOffset
        $directory.files | Add-Member -NotePropertyName $name -NotePropertyValue $entry -Force
        $nextOffset += $edit.Bytes.Length
    }
    $headerJson = ConvertTo-Json -InputObject $Archive.Header -Depth 100 -Compress
    $headerBytes = $Utf8.GetBytes($headerJson)
    $padding = (4 - ($headerBytes.Length % 4)) % 4
    $headerSize = 8 + $headerBytes.Length + $padding
    $inputStream = [IO.File]::OpenRead($Source)
    $outputStream = [IO.File]::Open($Destination, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
    try {
        $writer = New-Object IO.BinaryWriter($outputStream)
        $writer.Write([uint32]4)
        $writer.Write([uint32]$headerSize)
        $writer.Write([uint32]($headerSize - 4))
        $writer.Write([uint32]$headerBytes.Length)
        $writer.Write($headerBytes)
        if ($padding) { $writer.Write((New-Object byte[] $padding)) }
        $inputStream.Position = $Archive.DataStart
        $inputStream.CopyTo($outputStream)
        foreach ($edit in $Edits) { $writer.Write([byte[]]$edit.Bytes) }
        $writer.Flush()
        $outputStream.Flush($true)
    } finally { $inputStream.Dispose(); $outputStream.Dispose() }
    $check = Read-Asar $Destination
    foreach ($edit in $Edits) {
        $actual = Read-AsarBytes $Destination $check $edit.Path
        if ((Get-Sha256Bytes $actual) -ne (Get-Sha256Bytes $edit.Bytes)) {
            throw ('Patched entry verification failed: ' + $edit.Path)
        }
    }
}
function Write-AtomicText([string]$Path, [string]$Text) {
    $temp = $Path + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
    try {
        [IO.File]::WriteAllText($temp, $Text, $Utf8)
        try {
            if ([IO.File]::Exists($Path)) { [IO.File]::Replace($temp, $Path, [System.Management.Automation.Language.NullString]::Value) }
            else { [IO.File]::Move($temp, $Path) }
        } catch {
            # Some managed folders permit writes but not rename/replace operations.
            # The per-backup manifest already holds the same recovery information.
            [IO.File]::Copy($temp, $Path, $true)
        }
        if ([IO.File]::ReadAllText($Path, $Utf8) -ne $Text) { throw 'Recovery state verification failed.' }
    } finally { if ([IO.File]::Exists($temp)) { try { [IO.File]::Delete($temp) } catch { } } }
}
function Commit-Archive([string]$Source, [string]$Destination, [string]$ExpectedHash, [string]$Recovery, [string]$RecoveryHash) {
    # Prefer an atomic replacement. A verified full backup also supports volumes
    # that allow copying but do not support atomic replacement.
    try {
        try { [IO.File]::Replace($Source, $Destination, [System.Management.Automation.Language.NullString]::Value) }
        catch {
            Write-Host 'Atomic replacement unavailable; copying with the verified recovery backup.'
            [IO.File]::Copy($Source, $Destination, $true)
        }
        if ((Get-Sha256File $Destination) -ne $ExpectedHash) { throw 'Installed archive checksum failed.' }
    } catch {
        $failure = $_.Exception.Message
        try {
            if ((Get-Sha256File $Recovery) -ne $RecoveryHash) { throw 'Recovery backup checksum failed.' }
            [IO.File]::Copy($Recovery, $Destination, $true)
            $recoveredHash = Get-Sha256File $Destination
            if ($recoveredHash -eq $ExpectedHash) { return }
            if ($recoveredHash -ne $RecoveryHash) { throw 'Recovery copy checksum failed.' }
        } catch {
            throw ('Archive replacement failed. The verified original is at: ' + $Recovery + '. Details: ' + $failure)
        }
        throw ('Archive replacement failed; the original was restored automatically. Details: ' + $failure)
    }
}
function Assert-AppClosed([string]$AppRoot) {
    foreach ($process in @(Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue)) {
        $path = $null
        try { $path = $process.Path } catch { }
        if (!$path -or [string]::Equals([IO.Path]::GetDirectoryName($path), $AppRoot, [StringComparison]::OrdinalIgnoreCase)) {
            throw 'Close DeepSeek Harness completely, including its tray icon, then run this BAT again.'
        }
    }
}

$Javascript = @'
/* DeepSeek Harness Persian display patch v1.1.0: assistant and user messages. Fonts are untouched. */
(() => {
  'use strict';
  if (window.__DSH_RTL_V11__) return;
  window.__DSH_RTL_V11__ = true;
  const USER_ROOT = '.__USER_BUBBLE_CLASS__';
  const ROOT = '__ROOT_SELECTOR__,' + USER_ROOT;
  const SKIP = 'pre,code,kbd,samp,script,style,svg,button,.katex,.mermaid,[data-dsh-rtl-math]';
  const BLOCKS = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dt,dd,figcaption';
  const arabic = /\p{Script=Arabic}/u;
  const letter = /\p{Letter}/u;
  const pending = new Set();
  let timer = null;

  function proseText(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.parentElement && node.parentElement.closest(SKIP)
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    let text = '', node;
    while ((node = walker.nextNode())) text += node.nodeValue + ' ';
    return text;
  }
  function direction(text) {
    for (const character of text) {
      if (arabic.test(character) && letter.test(character)) return 'rtl';
    }
    return 'ltr';
  }
  function mark(element, attribute, dir) {
    if (element.getAttribute(attribute) !== '') element.setAttribute(attribute, '');
    if (element.getAttribute('dir') !== dir) element.setAttribute('dir', dir);
  }
  function patch(root) {
    if (!root.isConnected) return;
    mark(root, 'data-dsh-rtl-root', direction(proseText(root)));
    for (const element of root.querySelectorAll(BLOCKS)) {
      if (!element.closest(SKIP)) {
        mark(element, 'data-dsh-rtl-block', direction(proseText(element)));
      }
    }
    for (const element of root.querySelectorAll('ul,ol,table')) {
      if (!element.closest(SKIP)) {
        mark(element, 'data-dsh-rtl-structure', direction(proseText(element)));
      }
    }
    for (const element of root.querySelectorAll('pre,.katex,.mermaid')) {
      mark(element, 'data-dsh-rtl-technical', 'ltr');
    }
    for (const element of root.querySelectorAll('a,button,code,kbd,samp')) {
      if (element.closest('pre,.katex,.mermaid')) continue;
      mark(element, 'data-dsh-rtl-inline', element.matches('a,button') ? 'auto' : 'ltr');
    }
  }
  function flush() {
    timer = null;
    const roots = Array.from(pending);
    pending.clear();
    for (const root of roots) patch(root);
  }
  function enqueue(node) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element) return;
    const owner = element.closest(ROOT);
    if (owner) pending.add(owner);
    for (const root of element.querySelectorAll(ROOT)) pending.add(root);
    if (pending.size && timer === null) timer = window.setTimeout(flush, 50);
  }
  function start() {
    for (const root of document.querySelectorAll(ROOT)) patch(root);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') enqueue(record.target);
        else {
          const element = record.target.nodeType === Node.ELEMENT_NODE ? record.target : null;
          const owner = element && element.closest(ROOT);
          if (owner) pending.add(owner);
          for (const node of record.addedNodes) enqueue(node);
        }
      }
      if (pending.size && timer === null) timer = window.setTimeout(flush, 50);
    });
    observer.observe(document.documentElement, {childList: true, characterData: true, subtree: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
})();
'@
$Stylesheet = @'
/* DeepSeek Harness paragraph direction only. No font preferences are changed. */
[data-dsh-rtl-root], [data-dsh-rtl-root] [data-dsh-rtl-block] {
  text-align: start !important;
  unicode-bidi: isolate;
}
[data-dsh-rtl-root] ul[data-dsh-rtl-structure],
[data-dsh-rtl-root] ol[data-dsh-rtl-structure] {
  padding-inline-start: 2em !important;
  padding-inline-end: 0 !important;
}
[data-dsh-rtl-root] blockquote[data-dsh-rtl-block][dir="rtl"] {
  border-left: 0 !important;
  border-right: 2px solid var(--dsw-alias-label-caption, #888) !important;
  padding-left: 0 !important;
  padding-right: 14px !important;
}
[data-dsh-rtl-root] [data-dsh-rtl-technical] {
  direction: ltr !important;
  text-align: left !important;
  unicode-bidi: isolate;
}
[data-dsh-rtl-root] [data-dsh-rtl-inline] {
  unicode-bidi: isolate;
}
[data-dsh-rtl-root] [data-dsh-rtl-inline][dir="ltr"] {
  direction: ltr !important;
}
'@

$operationLock = $null
$tempArchive = $null
try {
    $scriptDirectory = [IO.Path]::GetDirectoryName($env:DSH_RTL_SELF)
    if ($env:DSH_RTL_TARGET) { $appRoot = [IO.Path]::GetFullPath($env:DSH_RTL_TARGET) }
    elseif (Test-Path -LiteralPath (Join-Path $scriptDirectory 'resources\app.asar') -PathType Leaf) { $appRoot = $scriptDirectory }
    else { $appRoot = Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness' }
    $appRoot = $appRoot.TrimEnd('\', '/')
    $resources = Join-Path $appRoot 'resources'
    $archivePath = Join-Path $resources 'app.asar'
    if (!(Test-Path -LiteralPath $archivePath -PathType Leaf)) {
        throw 'app.asar was not found. Put this BAT beside DeepSeek Harness.exe, or drag the installation folder onto this BAT.'
    }
    Assert-AppClosed $appRoot
    $operationLock = [IO.File]::Open((Join-Path $resources '.dsh-rtl-operation.lock'), [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
    $backupRoot = Join-Path $resources 'dsh-rtl-backups'
    $statePath = Join-Path $backupRoot 'current.json'
    $state = $null
    if ([IO.File]::Exists($statePath)) {
        $state = [IO.File]::ReadAllText($statePath, $Utf8) | ConvertFrom-Json
        if ($state.schema -ne 1 -or !$state.originalSha256 -or !$state.patchedSha256) { throw 'Invalid RTL backup state. No changes were made.' }
    }
    Write-Host ('Installation: ' + $appRoot)
    Write-Host 'Checking archive checksum...'
    $currentHash = Get-Sha256File $archivePath

    if ($env:DSH_RTL_MODE -eq 'restore') {
        if ($null -eq $state) { throw 'No RTL backup was found for this installation. No changes were made.' }
        if ($currentHash -eq $state.originalSha256) {
            Write-Host 'Already restored. Font settings and conversations are untouched.' -ForegroundColor Green
            exit 0
        }
        if ($currentHash -ne $state.patchedSha256) {
            throw 'The application archive has changed (possibly after an update). Refusing to restore an older version over it. No changes were made.'
        }
        if ($state.backupName -notmatch '^\d{8}-\d{6}-[0-9a-f]{8}$') { throw 'Invalid backup folder name.' }
        $originalPath = Join-Path (Join-Path $backupRoot $state.backupName) 'app.asar.original'
        if (!(Test-Path -LiteralPath $originalPath -PathType Leaf)) { throw 'The original backup is missing.' }
        if ((Get-Sha256File $originalPath) -ne $state.originalSha256) { throw 'Backup checksum failed. No changes were made.' }
        $tempArchive = Join-Path $resources ('app.asar.rtl-' + [guid]::NewGuid().ToString('N') + '.tmp')
        [IO.File]::Copy($originalPath, $tempArchive, $false)
        if ((Get-Sha256File $tempArchive) -ne $state.originalSha256) { throw 'Restore copy verification failed.' }
        Assert-AppClosed $appRoot
        if ((Get-Sha256File $archivePath) -ne $currentHash) { throw 'The archive changed while restoring. Run the BAT again after closing the application.' }
        Commit-Archive $tempArchive $archivePath $state.originalSha256 $originalPath $state.originalSha256
        Write-Host 'Restored the exact original app.asar. Your selected font, settings, and chats were preserved.' -ForegroundColor Green
        exit 0
    }

    $sourceArchivePath = $archivePath
    $baseHash = $currentHash
    $isUpgrade = $false
    if ($null -ne $state -and $currentHash -eq $state.patchedSha256 -and $state.patchVersion -eq $PatchVersion) {
        Write-Host 'RTL patch is already installed. No changes were needed.' -ForegroundColor Green
        exit 0
    }
    if ($null -ne $state -and $currentHash -eq $state.patchedSha256) {
        if ($state.patchVersion -ne '1.0.0') { throw 'This installed patch version is not supported for an automatic upgrade.' }
        if ($state.backupName -notmatch '^\d{8}-\d{6}-[0-9a-f]{8}$') { throw 'Invalid backup folder name.' }
        $sourceArchivePath = Join-Path (Join-Path $backupRoot $state.backupName) 'app.asar.original'
        if (!(Test-Path -LiteralPath $sourceArchivePath -PathType Leaf)) { throw 'The original backup is required to upgrade safely.' }
        if ((Get-Sha256File $sourceArchivePath) -ne $state.originalSha256) { throw 'Original backup checksum failed. No changes were made.' }
        $baseHash = $state.originalSha256
        $isUpgrade = $true
        Write-Host 'Upgrading the existing RTL patch; keeping the first original backup.'
    }
    $archive = Read-Asar $sourceArchivePath
    $manifestBytes = Read-AsarBytes $sourceArchivePath $archive 'package.json'
    $manifest = $Utf8.GetString($manifestBytes) | ConvertFrom-Json
    if ($manifest.name -ne '@deepseek-ai/dsh-desktop') { throw 'This archive is not the expected DeepSeek Harness desktop application.' }
    $html = $Utf8.GetString((Read-AsarBytes $sourceArchivePath $archive $EntryPath))
    if ($html.Contains($Marker)) { throw 'A patch marker exists but does not match the saved backup. No changes were made.' }
    if ($html -notmatch '(?i)</head>') { throw 'Unsupported frontend HTML. No changes were made.' }
    $cssLinks = [regex]::Matches($html, 'href="\./assets/([^"/]+\.css)"')
    $rootClass = $null
    foreach ($link in $cssLinks) {
        $cssText = $Utf8.GetString((Read-AsarBytes $sourceArchivePath $archive ($AssetBase + $link.Groups[1].Value)))
        $match = [regex]::Match($cssText, '\.(_markdown_[A-Za-z0-9]+_\d+)\{[^{}]*font:var\(--dsw-font-markdown-base\)')
        if ($match.Success) { $rootClass = $match.Groups[1].Value; break }
    }
    if (!$rootClass) { throw 'The Markdown renderer differs from this supported build. No changes were made.' }
    $chatPath = 'dsh/node_modules/@deepseek-ai/dsh-client-ui-chat/lib/client.js'
    $chatSource = $Utf8.GetString((Read-AsarBytes $sourceArchivePath $archive $chatPath))
    $map = [regex]::Match($chatSource, 'var MessageItem_module_css_default = \{([\s\S]*?)\};')
    $bubbleMatch = [regex]::Match($map.Groups[1].Value, '"bubble"\s*:\s*"([A-Za-z0-9_-]+)"')
    if (!$bubbleMatch.Success -or !$chatSource.Contains('function UserContent(') -or !$chatSource.Contains('conversation.user.text')) {
        throw 'The user message renderer differs from this supported build. No changes were made.'
    }
    $userBubbleClass = $bubbleMatch.Groups[1].Value
    $assets = Find-Entry $archive.Header ($AssetBase.TrimEnd('/'))
    foreach ($name in @('dsh-rtl-v1.js', 'dsh-rtl-v1.css')) {
        if ($null -ne $assets.files.PSObject.Properties[$name]) { throw ('Unexpected existing asset: ' + $name) }
    }
    $Javascript = $Javascript.Replace('__ROOT_SELECTOR__', '.' + $rootClass)
    $Javascript = $Javascript.Replace('__USER_BUBBLE_CLASS__', $userBubbleClass)
    $tags = "`n    <!-- $Marker -->`n    <link rel=`"stylesheet`" href=`"./assets/dsh-rtl-v1.css`" />`n    <script defer src=`"./assets/dsh-rtl-v1.js`"></script>`n  "
    $html = [regex]::Replace($html, '(?i)</head>', ($tags + '</head>'))
    $edits = @(
        [pscustomobject]@{Path = $EntryPath; Bytes = $Utf8.GetBytes($html)},
        [pscustomobject]@{Path = $AssetBase + 'dsh-rtl-v1.js'; Bytes = $Utf8.GetBytes($Javascript)},
        [pscustomobject]@{Path = $AssetBase + 'dsh-rtl-v1.css'; Bytes = $Utf8.GetBytes($Stylesheet)}
    )
    $tempArchive = Join-Path $resources ('app.asar.rtl-' + [guid]::NewGuid().ToString('N') + '.tmp')
    Write-Host 'Building and verifying the patched archive...'
    Write-PatchedAsar $sourceArchivePath $tempArchive $archive $edits
    $patchedHash = Get-Sha256File $tempArchive
    if ($isUpgrade) { $backupName = $state.backupName }
    else { $backupName = (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 8) }
    $backupDirectory = Join-Path $backupRoot $backupName
    [void][IO.Directory]::CreateDirectory($backupDirectory)
    $backupPath = Join-Path $backupDirectory 'app.asar.original'
    Write-Host 'Saving and verifying the original backup...'
    if (!$isUpgrade) { [IO.File]::Copy($sourceArchivePath, $backupPath, $false) }
    if ((Get-Sha256File $backupPath) -ne $baseHash) { throw 'The original archive changed while backing up. No patch was applied.' }
    if ($isUpgrade) {
        $previousStatePath = Join-Path $backupDirectory ('state-before-upgrade-' + [guid]::NewGuid().ToString('N') + '.json')
        [IO.File]::WriteAllText($previousStatePath, (ConvertTo-Json -InputObject $state -Depth 5), $Utf8)
    }
    $newState = [pscustomobject][ordered]@{
        schema = 1; patchVersion = $PatchVersion; applicationVersion = $manifest.version
        createdAt = [DateTime]::UtcNow.ToString('o'); backupName = $backupName
        originalSha256 = $baseHash; patchedSha256 = $patchedHash; markdownClass = $rootClass; userBubbleClass = $userBubbleClass
    }
    $stateJson = ConvertTo-Json -InputObject $newState -Depth 5
    [IO.File]::WriteAllText((Join-Path $backupDirectory 'manifest.json'), $stateJson, $Utf8)
    Assert-AppClosed $appRoot
    if ((Get-Sha256File $archivePath) -ne $currentHash) { throw 'The archive changed before patching. No patch was applied.' }
    # Commit the recovery state first, then atomically replace only the application archive.
    Write-AtomicText $statePath $stateJson
    Commit-Archive $tempArchive $archivePath $patchedHash $backupPath $baseHash
    Write-Host 'RTL patch installed. Open DeepSeek Harness to see the change.' -ForegroundColor Green
    Write-Host 'User and assistant Persian messages: RTL. English and code: LTR. Fonts and chats: unchanged.'
    Write-Host ('Backup: ' + $backupPath)
    exit 0
} catch {
    Write-Host ('ERROR: ' + $_.Exception.Message) -ForegroundColor Red
    Write-Host 'The operation stopped. Keep the backup folder for recovery.'
    exit 1
} finally {
    if ($tempArchive -and [IO.File]::Exists($tempArchive)) {
        try { [IO.File]::Delete($tempArchive) } catch { }
    }
    if ($operationLock) { $operationLock.Dispose() }
}
