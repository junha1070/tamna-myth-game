# AI귤요정 - 내 컴퓨터 테스트 서버 (PowerShell 5.1, 관리자 권한 불필요)
# - http://127.0.0.1:8787/play/   : 게임 (저장소 루트를 그대로 보여 줌)
# - POST /api/ask                 : 질문을 tools/fairy-chat/inbox/<id>.json 에 넣고 {id} 를 돌려줌
# - GET  /api/answer?id=<id>      : tools/fairy-chat/outbox/<id>.txt 가 생기면 답을 돌려줌
# 답은 하위 에이전트(Claude Code의 서브 에이전트)가 inbox를 읽고 outbox에 써서 만든다.
# 종료: 이 창에서 Ctrl+C 또는 창 닫기

param([int]$Port = 8787)

$ErrorActionPreference = 'Stop'
$Utf8 = New-Object System.Text.UTF8Encoding($false)
$Root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\')
$Chat = Join-Path $PSScriptRoot 'fairy-chat'
$Inbox = Join-Path $Chat 'inbox'
$Outbox = Join-Path $Chat 'outbox'
New-Item -ItemType Directory -Force $Inbox, $Outbox | Out-Null
try { [Console]::OutputEncoding = $Utf8 } catch {}

$Mime = @{
  '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'
  '.json'='application/json; charset=utf-8'; '.md'='text/plain; charset=utf-8'; '.txt'='text/plain; charset=utf-8'
  '.webp'='image/webp'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.svg'='image/svg+xml'; '.ico'='image/x-icon'
  '.mp3'='audio/mpeg'; '.mp4'='video/mp4'; '.webm'='video/webm'; '.woff2'='font/woff2'; '.woff'='font/woff'; '.ttf'='font/ttf'
}

function Send-Response($stream, [int]$code, [string]$status, [string]$ctype, [byte[]]$body, [bool]$headOnly = $false) {
  if (-not $body) { $body = [byte[]]@() }
  $h = "HTTP/1.1 $code $status`r`nContent-Type: $ctype`r`nContent-Length: $($body.Length)`r`n" +
       "Cache-Control: no-store`r`nConnection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($h)
  $stream.Write($hb, 0, $hb.Length)
  if (-not $headOnly -and $body.Length -gt 0) { $stream.Write($body, 0, $body.Length) }
  $stream.Flush()
}
function Send-Json($stream, [int]$code, [string]$status, $obj) {
  Send-Response $stream $code $status 'application/json; charset=utf-8' $Utf8.GetBytes(($obj | ConvertTo-Json -Depth 6 -Compress))
}
function Send-Redirect($stream, [string]$loc) {
  $h = "HTTP/1.1 302 Found`r`nLocation: $loc`r`nContent-Length: 0`r`nConnection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($h); $stream.Write($hb, 0, $hb.Length)
}

function Read-Request($stream) {
  $buf = New-Object byte[] 65536
  $ms = New-Object System.IO.MemoryStream
  $headerEnd = -1
  while ($headerEnd -lt 0) {
    $n = $stream.Read($buf, 0, $buf.Length)
    if ($n -le 0) { return $null }
    $ms.Write($buf, 0, $n)
    $all = $ms.ToArray()
    for ($i = [Math]::Max(0, $all.Length - $n - 3); $i -le $all.Length - 4; $i++) {
      if ($all[$i] -eq 13 -and $all[$i+1] -eq 10 -and $all[$i+2] -eq 13 -and $all[$i+3] -eq 10) { $headerEnd = $i; break }
    }
    if ($ms.Length -gt 1MB) { return $null }
  }
  $all = $ms.ToArray()
  $lines = [System.Text.Encoding]::ASCII.GetString($all, 0, $headerEnd) -split "`r`n"
  $parts = $lines[0] -split ' '
  $headers = @{}
  foreach ($l in $lines[1..($lines.Length-1)]) { $k = $l.IndexOf(':'); if ($k -gt 0) { $headers[$l.Substring(0,$k).Trim().ToLower()] = $l.Substring($k+1).Trim() } }
  $len = 0; if ($headers['content-length']) { $len = [int]$headers['content-length'] }
  if ($len -gt 64KB) { return $null }
  $bodyStart = $headerEnd + 4
  $bodyMs = New-Object System.IO.MemoryStream
  if ($all.Length -gt $bodyStart) { $bodyMs.Write($all, $bodyStart, $all.Length - $bodyStart) }
  while ($bodyMs.Length -lt $len) { $n = $stream.Read($buf, 0, $buf.Length); if ($n -le 0) { break }; $bodyMs.Write($buf, 0, $n) }
  return @{ Method = $parts[0]; Target = $parts[1]; Body = $Utf8.GetString($bodyMs.ToArray()) }
}

function Handle-Static($stream, $req) {
  $rawPath = ($req.Target -split '\?')[0]
  try { $path = [System.Uri]::UnescapeDataString($rawPath) } catch { $path = $rawPath }
  $rel = $path.TrimStart('/').Replace('/', '\')
  $full = [System.IO.Path]::GetFullPath((Join-Path $Root $rel))
  # 저장소 밖과 대화 기록 폴더는 보여 주지 않는다
  if (-not ($full -eq $Root -or $full.StartsWith($Root + '\', [StringComparison]::OrdinalIgnoreCase)) -or
      $full.StartsWith($Chat, [StringComparison]::OrdinalIgnoreCase) -or $full -match '\\\.git(\\|$)') {
    Send-Response $stream 403 'Forbidden' 'text/plain; charset=utf-8' $Utf8.GetBytes('forbidden'); return 403
  }
  if ([System.IO.Directory]::Exists($full)) {
    if (-not $path.EndsWith('/')) { Send-Redirect $stream ($rawPath + '/'); return 302 }
    $full = Join-Path $full 'index.html'
  }
  if (-not [System.IO.File]::Exists($full)) { Send-Response $stream 404 'Not Found' 'text/plain; charset=utf-8' $Utf8.GetBytes('not found'); return 404 }
  $ct = $Mime[[System.IO.Path]::GetExtension($full).ToLower()]; if (-not $ct) { $ct = 'application/octet-stream' }
  Send-Response $stream 200 'OK' $ct ([System.IO.File]::ReadAllBytes($full)) ($req.Method -eq 'HEAD')
  return 200
}

function Handle-Ask($stream, $req) {
  $data = $null
  try { $data = $req.Body | ConvertFrom-Json } catch {}
  $q = if ($data) { ([string]$data.question).Trim() } else { '' }
  if (-not $q -or $q.Length -gt 300) { Send-Json $stream 400 'Bad Request' @{ ok = $false; error = 'question 1~300자' }; return '400' }
  $id = (Get-Date -Format 'HHmmss') + '-' + ([guid]::NewGuid().ToString('N').Substring(0, 6))
  $job = [ordered]@{ id = $id; time = (Get-Date -Format 's'); question = $q; context = $data.context }
  [System.IO.File]::WriteAllText((Join-Path $Inbox "$id.json"), ($job | ConvertTo-Json -Depth 6), $Utf8)
  Send-Json $stream 200 'OK' @{ ok = $true; id = $id }
  return "200 ask $id q=$q"
}

function Handle-Answer($stream, $req) {
  $id = ''
  if ($req.Target -match '[?&]id=([0-9A-Za-z\-]{6,40})') { $id = $Matches[1] }
  if (-not $id) { Send-Json $stream 400 'Bad Request' @{ ok = $false }; return '400' }
  $f = Join-Path $Outbox "$id.txt"
  if ([System.IO.File]::Exists($f)) {
    $a = [System.IO.File]::ReadAllText($f, $Utf8).Trim()
    if ($a) { Send-Json $stream 200 'OK' @{ ok = $true; done = $true; answer = $a }; return "200 answer $id" }
  }
  Send-Json $stream 200 'OK' @{ ok = $true; done = $false }
  return "200 wait $id"
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try { $listener.Start() } catch { Write-Host "포트 $Port 를 열 수 없어요. 이미 서버가 켜져 있는지 확인해 주세요." -ForegroundColor Red; exit 1 }
Write-Host "AI귤요정 테스트 서버 시작" -ForegroundColor Green
Write-Host "  게임: http://127.0.0.1:$Port/play/  (여행하기 화면에서 귤요정을 눌러요)"
Write-Host "  질문함: $Inbox"
Write-Host "  답함:   $Outbox"

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000; $client.SendTimeout = 10000
      $stream = $client.GetStream()
      $req = Read-Request $stream
      if ($req) {
        $route = ($req.Target -split '\?')[0]
        if ($route -eq '/api/ask' -and $req.Method -eq 'POST') { $result = Handle-Ask $stream $req }
        elseif ($route -eq '/api/answer' -and $req.Method -eq 'GET') { $result = Handle-Answer $stream $req }
        elseif ($route -eq '/api/ping') { Send-Json $stream 200 'OK' @{ ok = $true }; $result = 200 }
        elseif ($req.Method -eq 'GET' -or $req.Method -eq 'HEAD') {
          if ($route -eq '/') { Send-Redirect $stream '/play/'; $result = 302 } else { $result = Handle-Static $stream $req }
        } else { Send-Response $stream 405 'Method Not Allowed' 'text/plain' $Utf8.GetBytes('method not allowed'); $result = 405 }
        if ($route -ne '/api/answer' -or "$result" -notmatch 'wait') { Write-Host ("{0} {1} {2} -> {3}" -f (Get-Date -Format 'HH:mm:ss'), $req.Method, $req.Target, $result) }
      }
    } catch { } finally { try { $client.Close() } catch {} }
  }
} finally { $listener.Stop() }
