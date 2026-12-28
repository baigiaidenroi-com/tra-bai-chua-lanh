@echo off
chcp 65001 >nul
title 1-CLICK GOM 100% FULL CODE & MOI NGOC NGACH DU AN (V2.0 ZERO-DROP)
color 0B
set "GOM_SELF=%~f0"
set "GOM_DIR=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Console]::OutputEncoding=[Text.Encoding]::UTF8; $raw=[IO.File]::ReadAllText($env:GOM_SELF,[Text.Encoding]::UTF8); $m='#__GOM_PS_BEGIN__'; $idx=$raw.LastIndexOf($m); if($idx -lt 0){Write-Host '[LOI] Khong doc duoc ma PowerShell!' -ForegroundColor Red; exit 1}; Invoke-Expression $raw.Substring($idx)"
echo.
pause
exit /b
#__GOM_PS_BEGIN__
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "  1-CLICK GOM 100% TOAN BO DU AN — KHONG BO SOT 1 NGOC NGACH (V2.0 ZERO-DROP)" -ForegroundColor Yellow
Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host ""

$root = $env:GOM_DIR.TrimEnd('\')
$projName = Split-Path -Path $root -Leaf
$outDir = Join-Path $root "_BAN_GIAO_CHAT_MOI"
if (-not (Test-Path -LiteralPath $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }
$nowVN = (Get-Date).ToString("dd/MM/yyyy HH:mm:ss")

# 1. CHI LOAI DUNG THU MUC RONG/VONG LAP (KHONG BAO GIO LOAI assets, docs, archive_guides, backend, frontend, .github...)
$skipDirs = @('.git', 'node_modules', '__pycache__', '.venv', 'venv', '_BAN_GIAO_CHAT_MOI', '_BAN_GIAO_AUDIT', 'dist')

# Nhan dien du an Modular (co frontend/*.js) chi de toi uu ban .txt (CON BAN .ZIP LUON GOM 100% KE CA index.html & sandbox.html!)
$hasModularFe = (Test-Path -LiteralPath (Join-Path $root "frontend")) -and ((Get-ChildItem -LiteralPath (Join-Path $root "frontend") -Filter "*.js" -ErrorAction SilentlyContinue).Count -gt 0)

# Danh sach duoi Text pho bien (ngoai ra tu dong do byte null de gom ca duoi la!)
$textExts = @(
  '.gs', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte',
  '.css', '.scss', '.sass', '.less', '.html', '.htm', '.xml', '.svg',
  '.py', '.pyw', '.rb', '.php', '.java', '.kt', '.go', '.rs', '.c', '.cpp', '.h', '.cs',
  '.md', '.txt', '.rst', '.csv', '.tsv', '.sql', '.graphql',
  '.json', '.jsonc', '.webmanifest', '.yml', '.yaml', '.toml', '.ini', '.cfg', '.conf',
  '.bat', '.cmd', '.ps1', '.sh', '.bash', '.zsh',
  '.gitignore', '.gitattributes', '.editorconfig', '.npmrc', '.prettierrc', '.eslintrc', '.htaccess', '.env'
)

# Chi cac file khoa nhap lieu / chung chi private key thuan moi che toan bo noi dung (KHONG BAO GIO LOAI FILE CODE NHU 07D_Secret_Vault.gs!)
$purePrivKeyExts = @('.pem', '.p12', '.pfx', '.jks', '.keystore', '.key')

function Test-InSkippedDir([string]$relPath) {
  $parts = $relPath -split '[\\/]'
  for ($i = 0; $i -lt ($parts.Length - 1); $i++) {
    if ($skipDirs -contains $parts[$i]) { return $true }
  }
  return $false
}

function Test-IsEnvFile([string]$fileName) {
  if ($fileName -match '(?i)^\.env($|\.)') {
    if ($fileName -match '(?i)(example|sample|template)$') { return $false }
    return $true
  }
  return $false
}

function Test-IsTextFile([string]$fullPath, [string]$fileName, [string]$ext, [long]$len) {
  if (Test-IsEnvFile $fileName) { return $true }
  if ($textExts -contains $ext) { return $true }
  if ($fileName -in @('Dockerfile', 'Makefile', 'LICENSE', 'README', 'Procfile', 'CNAME')) { return $true }
  if ($purePrivKeyExts -contains $ext) { return $false }
  if ($len -eq 0) { return $true }
  if ($len -gt 5242880) { return $false }
  try {
    $fs = [IO.File]::OpenRead($fullPath)
    $bufLen = [Math]::Min([int]$len, 2048)
    $buf = New-Object byte[] $bufLen
    [void]$fs.Read($buf, 0, $bufLen)
    $fs.Close()
    foreach ($b in $buf) {
      if ($b -eq 0) { return $false }
    }
    return $true
  } catch {
    return $false
  }
}

function Redact-Secrets([string]$txt, [string]$fileName) {
  if ($null -eq $txt) { return '' }
  if (Test-IsEnvFile $fileName) {
    return [regex]::Replace($txt, '(?m)^(\s*[A-Za-z0-9_.-]+\s*=\s*)(.+)$', '$1[DA_AN_ENV_VALUE]')
  }
  $txt = [regex]::Replace($txt, 'AIza[0-9A-Za-z_-]{20,}', '[DA_AN_GEMINI_API_KEY]')
  $txt = [regex]::Replace($txt, 'gsk_[0-9A-Za-z]{20,}', '[DA_AN_GROQ_API_KEY]')
  $txt = [regex]::Replace($txt, 'AQ\.[0-9A-Za-z_-]{20,}', '[DA_AN_VERTEX_API_KEY]')
  $txt = [regex]::Replace($txt, 'ghp_[0-9A-Za-z]{20,}', '[DA_AN_GITHUB_TOKEN]')
  $txt = [regex]::Replace($txt, 'gho_[0-9A-Za-z]{20,}', '[DA_AN_GITHUB_OAUTH]')
  $txt = [regex]::Replace($txt, 'github_pat_[0-9A-Za-z_]{20,}', '[DA_AN_GITHUB_PAT]')
  $txt = [regex]::Replace($txt, 'sk-[0-9A-Za-z_-]{24,}', '[DA_AN_SECRET_KEY]')
  $txt = [regex]::Replace($txt, '(?i)(Bearer\s+)[0-9A-Za-z._-]{24,}', '$1[DA_AN_BEARER_TOKEN]')
  return $txt
}

# 2. QUET 100% TOAN BO TEP TRONG DU AN (KE CA TEP AN, ASSETS, HTML BUILD, 07D_Secret_Vault.gs...)
$allFiles = New-Object System.Collections.Generic.List[object]
$skippedCount = 0

Get-ChildItem -LiteralPath $root -Recurse -File -Force -ErrorAction SilentlyContinue | ForEach-Object {
  $rel = $_.FullName.Substring($root.Length + 1) -replace '\\', '/'
  if (Test-InSkippedDir $rel) { $skippedCount++; return }
  # Khong gom lai cac file .zip dong goi cu de tranh phinh dung luong
  $ext = $_.Extension.ToLower()
  if ($ext -eq '.zip' -and ($_.Name -match '(?i)^(FINAL_S16_|GOI_AUDIT_|S16_AUDIT_|S16_GS_|V15_|BACKUP_|1_CLICK_GOM_)')) {
    $skippedCount++
    return
  }
  if ($_.Name -eq '.s16_gh_config.json') { $skippedCount++; return }
  $isPrivBin = ($purePrivKeyExts -contains $ext)
  $isText = if ($isPrivBin) { $false } else { Test-IsTextFile $_.FullName $_.Name $ext $_.Length }
  $allFiles.Add([PSCustomObject]@{
    Rel       = $rel
    Full      = $_.FullName
    Name      = $_.Name
    Ext       = $ext
    Length    = $_.Length
    IsText    = $isText
    IsPrivBin = $isPrivBin
  })
}

$sortedFiles = $allFiles | Sort-Object Rel
$textFiles = @($sortedFiles | Where-Object { $_.IsText })
$binFiles  = @($sortedFiles | Where-Object { -not $_.IsText })

# Phat hien Phien ban & Build ID
$verDetected = $projName
$coreJsPath = Join-Path $root "frontend\js_core.js"
$verJsonPath = Join-Path $root "version.json"
if (Test-Path -LiteralPath $coreJsPath) {
  $cCore = [IO.File]::ReadAllText($coreJsPath, [Text.Encoding]::UTF8)
  $mVer = [regex]::Match($cCore, "CLIENT_VERSION\s*:\s*'([^']+)'")
  $mBld = [regex]::Match($cCore, "BUILD_ID\s*:\s*'([^']+)'")
  if ($mVer.Success) { $verDetected = $mVer.Groups[1].Value + $(if ($mBld.Success) { " (" + $mBld.Groups[1].Value + ")" } else { "" }) }
} elseif (Test-Path -LiteralPath $verJsonPath) {
  $verDetected = ([IO.File]::ReadAllText($verJsonPath, [Text.Encoding]::UTF8) -replace '\s+', ' ').Trim()
}

# 3. XAY DUNG CAY THU MUC 100%, MANIFEST & BAN DO HAM (FUNCTION INDEX)
$treeLines = New-Object System.Collections.Generic.List[string]
$binTreeLines = New-Object System.Collections.Generic.List[string]
$funcMapLines = New-Object System.Collections.Generic.List[string]
$totalLinesAll = 0
$totalBytesAll = 0L

foreach ($f in $sortedFiles) {
  $totalBytesAll += $f.Length
  $kbStr = [math]::Round($f.Length / 1KB, 1).ToString() + " KB"
  if ($f.IsText) {
    $raw = [IO.File]::ReadAllText($f.Full, [Text.Encoding]::UTF8)
    if ($null -eq $raw) { $raw = '' }
    $linesCnt = ($raw -split "`n").Count
    $totalLinesAll += $linesCnt
    $treeLines.Add(('- [TEXT] ' + $f.Rel + ' (' + $linesCnt + ' dong | ' + $kbStr + ')'))
    if ($f.Ext -in @('.gs', '.js', '.ts', '.py')) {
      $rxFn = if ($f.Ext -eq '.py') { '^\s*def\s+([A-Za-z0-9_]+)\s*\(' } else { '(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(' }
      $matches = [regex]::Matches($raw, $rxFn, [Text.RegularExpressions.RegexOptions]::Multiline)
      if ($matches.Count -gt 0) {
        $fnNames = @(); foreach ($m in $matches) { $fnNames += $m.Groups[1].Value }
        $uniq = $fnNames | Select-Object -Unique
        $funcMapLines.Add('### ' + $f.Rel + ' (' + $uniq.Count + ' ham):')
        $funcMapLines.Add(($uniq -join ', '))
      }
    }
  } else {
    $tag = if ($f.IsPrivBin) { '[KEY_DA_AN]' } else { '[ASSET/BIN]' }
    $binTreeLines.Add(('- ' + $tag + ' ' + $f.Rel + ' (' + $kbStr + ')'))
  }
}

# Doc tai lieu song (neu co)
function Read-DocSafe([string]$relP, [int]$maxChars) {
  $fp = Join-Path $root $relP
  if (-not (Test-Path -LiteralPath $fp)) { return '' }
  $t = Redact-Secrets ([IO.File]::ReadAllText($fp, [Text.Encoding]::UTF8)) (Split-Path $relP -Leaf)
  if ($t.Length -gt $maxChars) { return $t.Substring(0, $maxChars) + "`r`n...(xem day du trong file " + $relP + ")..." }
  return $t
}

$geminiMd   = Read-DocSafe "GEMINI.md" 3500
$handoverMd = Read-DocSafe "docs\HANDOVER.md" 2500
$progressMd = Read-DocSafe "PROGRESS_LOG.md" 2500

# 4. TAO SUPER PROMPT AUDIT & BAN GIAO (XAC NHAN DU 100% MOI NGOC NGACH)
$sp = New-Object System.Collections.Generic.List[string]
$sp.Add("# SUPER PROMPT AUDIT & BAN GIAO FULL 100% DU AN — " + $projName)
$sp.Add("Thoi diem gom code (Gio VN): " + $nowVN)
$sp.Add("Phien ban hien tai: " + $verDetected)
$sp.Add("Che do dong goi: V2.0 ZERO-DROP — GOM 100% MOI NGOC NGACH (KHONG LOAI FILE CODE THEO TEN secret/token, GOM DU CA assets/, index.html, sandbox.html, docs/, scripts/)!")
$sp.Add("Tong quy mo trong ZIP: " + $sortedFiles.Count + " tep (" + $textFiles.Count + " tep ma nguon/tai lieu [" + $totalLinesAll + " dong] + " + $binFiles.Count + " tep anh/binary | Tong goc: " + [math]::Round($totalBytesAll / 1MB, 2) + " MB)")
$sp.Add("Thu muc duy nhat duoc loai tru de tranh vong lap: " + ($skipDirs -join ', '))
$sp.Add("Luu y an toan: Moi tep ma nguon (ke ca 07D_Secret_Vault.gs, auth/token...) DEU CO MAT DAY DU 100%; chi cac chuoi API Key that ben trong noi dung (neu co) moi duoc thay bang [DA_AN_...].")
$sp.Add("")
$sp.Add("## 1. VAI TRO & NHIEM VU AUDIT CHO AI")
$sp.Add("Ban la Senior Full-Stack Architect, Security Auditor & Game Economy Specialist. Hay giai nen `GOI_AUDIT_FULL_CODE_DU_AN.zip` (da chua DU 100% du an ke ca assets/, index.html, sandbox.html, scripts/ de chay thang `qa_auditor` khong thieu bat ky tep nao!) va thuc hien **Kiem Toan Toan Dien (Deep Audit)** theo 6 truc:")
$sp.Add("1. **Bao mat & Phan quyen (Security & Auth):** Xac thuc Admin/Test, lo ID/PIN, XSS/Injection, khoa Che Do Khoi Dong (PREVIEW) & Tuan Thi (EXAM_LOCK) ca FE lan BE.")
$sp.Add("2. **So Cai & Kinh Te Game (Ledger & Economy):** Kiem tra moi luong cong/tru Vang co di qua 1 cua `Ledger` + `LockService` khong, chong dup giao dich (`txId`), chong exploit mua/ban/mo Ruong/VIP/Combo/PvP.")
$sp.Add("3. **Dong bo & Race Condition (GAS / Cache / Vault):** Khoa theo khoi, gioi han 50.000 ky tu o Sheet (Drive JSON Vault), xoa Cache dung luc, xu ly mang yeu/mat mang (Draft recovery).")
$sp.Add("4. **Logic UI & Event Bindings:** Kiem tra cac nut `data-act`, modal dong/mo, luong Mua -> Balo -> Su dung, responsive PC/Mobile, may RAM yeu.")
$sp.Add("5. **Hieu nang & Quota Google Apps Script:** Diem nghen doc/ghi Sheet trong vong lap, so lan goi API, thoi gian thuc thi < 30s.")
$sp.Add("6. **De xuat sua loi theo muc do uu tien (P0 Nghiem trong -> P1 Quan trong -> P2 Toi uu):** Chi ro TEN FILE + SO DONG / TEN HAM + NGUYEN NHAN + DOAN CODE VA HOAN CHINH.")
$sp.Add("")
$sp.Add("## 2. RANG BUOC BAT DI BAT DICH KHI DE XUAT SUA CODE")
$sp.Add("- Giu nguyen 100% giao dien goc Neo-Brutalism (`frontend/css_theme.css` KHOA SHA-256, chi mo rong CSS o `frontend/css_v15_addons.css`).")
$sp.Add("- Moi tep `.gs` va `.js/.css` phai <= 420 dong; khong trung ten ham global; 100% Tieng Viet co dau, xung `thay` - goi `ban` (khong goi `be`), mui gio GMT+7.")
$sp.Add("- Khi huong dan sua code: cung cap CHINH XAC ten file, doan neo (anchor) va khoi code day du de copy-paste, khong noi chung chung.")
if ($geminiMd) {
  $sp.Add("")
  $sp.Add("## 3. HIEN PHAP DU AN (GEMINI.md)")
  $sp.Add($geminiMd)
}
if ($handoverMd) {
  $sp.Add("")
  $sp.Add("## 4. HO SO BAN GIAO SONG (docs/HANDOVER.md)")
  $sp.Add($handoverMd)
} elseif ($progressMd) {
  $sp.Add("")
  $sp.Add("## 4. TRANG THAI TIEN DO (PROGRESS_LOG.md)")
  $sp.Add($progressMd)
}
$sp.Add("")
$sp.Add("## 5. DANH SACH 100% TEP MA NGUON & TAI LIEU (" + $textFiles.Count + " TEP)")
$sp.Add(($treeLines -join "`r`n"))
if ($binTreeLines.Count -gt 0) {
  $sp.Add("")
  $sp.Add("## 5B. DANH SACH 100% TEP ANH / DO HOA / BINARY DA DONG GOI TRONG ZIP (" + $binTreeLines.Count + " TEP)")
  $sp.Add(($binTreeLines -join "`r`n"))
}
$sp.Add("")
$sp.Add("## 6. BAN DO HAM TOAN HE THONG (FUNCTION INDEX)")
$sp.Add(($funcMapLines -join "`r`n"))
$sp.Add("")
$sp.Add("## 7. LENH BAT DAU NGAY")
$sp.Add("Hay giai nen `GOI_AUDIT_FULL_CODE_DU_AN.zip` (hoac doc `FULL_CODE_SNAPSHOT_DONG_GOI.txt`), chay thu bo kiem dinh QA neu co va bao cao ket qua Audit chi tiet (P0 -> P1 -> P2) theo 6 truc o tren!")

$spText = $sp -join "`r`n"
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
$spPath = Join-Path $outDir "SUPER_PROMPT_AUDIT_VA_BAN_GIAO.txt"
[IO.File]::WriteAllText($spPath, $spText, $utf8NoBom)

# 5. DONG GOI 100% VAO ZIP (GIU NGUYEN CAU TRUC THU MUC + TAT CA ANH/BINARY + TAT CA CODE) VA XUAT SNAPSHOT .TXT
$stageDir = Join-Path $outDir "_tmp_audit_stage"
if (Test-Path -LiteralPath $stageDir) { Remove-Item -LiteralPath $stageDir -Recurse -Force }
New-Item -ItemType Directory -Path $stageDir | Out-Null

$bundle = New-Object System.Text.StringBuilder
[void]$bundle.AppendLine($spText)
[void]$bundle.AppendLine("`r`n================================================================================")
[void]$bundle.AppendLine("TOAN BO MA NGUON & TAI LIEU DU AN (100% ZERO-DROP — DA AN TOAN HOA API KEYS)")
[void]$bundle.AppendLine("================================================================================")

$manifest = New-Object System.Collections.Generic.List[string]
$manifest.Add("MANIFEST KIEM KE 100% DU AN — " + $projName + " (" + $nowVN + ")")
$manifest.Add("Tong so tep dong goi trong ZIP: " + $sortedFiles.Count + " (" + $textFiles.Count + " text + " + $binFiles.Count + " binary)")
$manifest.Add("Thu muc loai tru (chi tranh vong lap/thu vien ngoai): " + ($skipDirs -join ', '))
$manifest.Add("--------------------------------------------------------------------------------")

foreach ($f in $sortedFiles) {
  $destPath = Join-Path $stageDir ($f.Rel -replace '/', '\')
  $destParent = Split-Path -Path $destPath -Parent
  if (-not (Test-Path -LiteralPath $destParent)) { New-Item -ItemType Directory -Path $destParent -Force | Out-Null }

  if ($f.IsText) {
    $cleanRaw = Redact-Secrets ([IO.File]::ReadAllText($f.Full, [Text.Encoding]::UTF8)) $f.Name
    [IO.File]::WriteAllText($destPath, $cleanRaw, $utf8NoBom)
    $manifest.Add("[OK-TEXT] " + $f.Rel + " (" + $f.Length + " bytes)")

    # Trong file .txt 1-tep: neu du an Modular (da co day du frontend/*.js), bo ghi lap 2 file build HTML (nhung .ZIP VAN CO DAY DU 100%!)
    $skipInTxt = $hasModularFe -and ($f.Rel -eq 'index.html' -or $f.Rel -eq 'sandbox.html')
    if ($skipInTxt) {
      [void]$bundle.AppendLine("`r`n########## FILE BIEN DICH: " + $f.Rel + " (DA DONG GOI NGUYEN VEN TRONG FILE .ZIP — XEM MA GOC TAI frontend/) ##########")
    } else {
      [void]$bundle.AppendLine("`r`n########## BAT DAU FILE: " + $f.Rel + " ##########")
      [void]$bundle.AppendLine($cleanRaw)
      [void]$bundle.AppendLine("########## KET THUC FILE: " + $f.Rel + " ##########")
    }
  } elseif ($f.IsPrivBin) {
    [IO.File]::WriteAllText($destPath, "[DA_AN_PRIVATE_KEY_BINARY]", $utf8NoBom)
    $manifest.Add("[OK-KEY-MASKED] " + $f.Rel)
  } else {
    [IO.File]::Copy($f.Full, $destPath, $true)
    $manifest.Add("[OK-BINARY] " + $f.Rel + " (" + $f.Length + " bytes)")
  }
}

$manifestText = $manifest -join "`r`n"
[IO.File]::WriteAllText((Join-Path $outDir "MANIFEST_KIEM_KE_100_PHAN_TRAM.txt"), $manifestText, $utf8NoBom)
[IO.File]::WriteAllText((Join-Path $stageDir "MANIFEST_KIEM_KE_100_PHAN_TRAM.txt"), $manifestText, $utf8NoBom)
[IO.File]::WriteAllText((Join-Path $stageDir "SUPER_PROMPT_AUDIT_VA_BAN_GIAO.txt"), $spText, $utf8NoBom)

$fullTxtPath = Join-Path $outDir "FULL_CODE_SNAPSHOT_DONG_GOI.txt"
[IO.File]::WriteAllText($fullTxtPath, $bundle.ToString(), $utf8NoBom)

$zipOut = Join-Path $outDir "GOI_AUDIT_FULL_CODE_DU_AN.zip"
if (Test-Path -LiteralPath $zipOut) { Remove-Item -LiteralPath $zipOut -Force }
[IO.Compression.ZipFile]::CreateFromDirectory($stageDir, $zipOut, [IO.Compression.CompressionLevel]::Optimal, $false)
Remove-Item -LiteralPath $stageDir -Recurse -Force

try { Set-Clipboard -Value $spText } catch {}

$zipMb = [math]::Round((Get-Item -LiteralPath $zipOut).Length / 1MB, 2)
$txtKb = [math]::Round((Get-Item -LiteralPath $fullTxtPath).Length / 1KB, 1)
Write-Host ("[THANH CONG 100%] Da gom DU " + $sortedFiles.Count + " tep (" + $textFiles.Count + " code/doc + " + $binFiles.Count + " anh/binary | " + $totalLinesAll + " dong) vao:" ) -ForegroundColor Green
Write-Host ("  " + $outDir) -ForegroundColor White
Write-Host ""
Write-Host "  1. SUPER_PROMPT_AUDIT_VA_BAN_GIAO.txt  -> DA TU COPY VAO CLIPBOARD (Chi can Ctrl+V)!" -ForegroundColor Yellow
Write-Host ("  2. GOI_AUDIT_FULL_CODE_DU_AN.zip       -> " + $zipMb + " MB (DU 100% MOI NGOC NGACH — Keo tha vao ChatGPT/Claude/Gemini!)") -ForegroundColor Cyan
Write-Host ("  3. FULL_CODE_SNAPSHOT_DONG_GOI.txt     -> " + $txtKb + " KB (1 tep duy nhat cho AI khong nhan ZIP!)") -ForegroundColor Cyan
Write-Host "  4. MANIFEST_KIEM_KE_100_PHAN_TRAM.txt  -> Bang kiem ke tung file, xac nhan 0 bo sot!" -ForegroundColor Green
Write-Host "  [AN TOAN] Giu nguyen 100% file code (ke ca 07D_Secret_Vault.gs) & tu dong che chuoi API Key that!" -ForegroundColor DarkGreen

Start-Process explorer.exe $outDir
