# 감귤 요정 AI 힌트 - 로컬 테스트 서버 (PowerShell 5.1, 관리자 권한 불필요)
# - http://127.0.0.1:8787/        : 저장소 루트(C:\클로드)를 정적으로 제공 -> 게임은 /play/
# - POST /api/hint                 : 힌트 JSON 응답 (기본 mock, ANTHROPIC_API_KEY 가 있으면 claude)
# 종료: 이 창에서 Ctrl+C 또는 창 닫기

param([int]$Port = 8787)

$ErrorActionPreference = 'Stop'
$Utf8 = New-Object System.Text.UTF8Encoding($false)
$Root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\')
$ApiKey = $env:ANTHROPIC_API_KEY
$Mode = if ($ApiKey) { 'claude' } else { 'mock' }
try { [Console]::OutputEncoding = $Utf8 } catch {}

$Mime = @{
  '.html'='text/html; charset=utf-8'; '.htm'='text/html; charset=utf-8'
  '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8'
  '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8'
  '.md'='text/plain; charset=utf-8'; '.txt'='text/plain; charset=utf-8'
  '.webp'='image/webp'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'
  '.gif'='image/gif'; '.svg'='image/svg+xml'; '.ico'='image/x-icon'
  '.mp3'='audio/mpeg'; '.ogg'='audio/ogg'; '.wav'='audio/wav'; '.mp4'='video/mp4'; '.webm'='video/webm'
  '.woff2'='font/woff2'; '.woff'='font/woff'; '.ttf'='font/ttf'
}

function Has($text, [string[]]$words) {
  foreach ($w in $words) { if ($text -and $text.Contains($w)) { return $true } }
  return $false
}

function Get-MockHint($req) {
  $q = [string]$req.question
  $mod = [string]$req.mod
  $todo = [string]$req.todo
  $fail = Has $q @('실패','안 돼','안돼','어려','못 하','못하','자꾸','죽','왜')
  $what = Has $q @('뭘','뭐','무엇','어떻게','방법','규칙')
  switch ($mod) {
    'flowers' {
      if (Has $q @('악심','나쁜','빨간','멸망')) { return '수레멸망악심꽃은 절대 따면 안 돼! 시든 듯 검붉은 꽃은 그냥 지나쳐.' }
      if ($fail) { return '꽃지기가 돌아볼 땐 꽃밭 전체가 다 보여. 걷는 건 괜찮지만 그때 꽃을 따면 모은 꽃을 몽땅 빼앗기니까, 노래가 끝나기 전에 손을 떼!' }
      if ($what) { return '"꽃이 피었습니다~" 노래가 나오는 동안 꽃을 꾹 눌러서 따면 돼. 노래가 멈추면 바로 손을 떼야 해!' }
      return '노래 박자를 귀로 세다가 끝나기 조금 전에 손을 떼 봐. 수레멸망악심꽃은 피하고!'
    }
    'rhythm' {
      if ($fail) { return '110bpm이라 박자가 꽤 빨라. 1~4번 해녀 동작이 5~8번에서 똑같이 반복되니까, 너는 8번째 박자에 딱 맞춰 누르기만 하면 돼(±0.15초).' }
      if ($what) { return '해녀 8명이 줄 서 있고 너는 8번째야. 앞사람들 동작을 보고 8번째 박자에 ① 폴짝이나 ② 빙글 점프를 정확히 눌러. 6마디 연속 성공하면 끝!' }
      return '1~4번 해녀가 한 동작을 잘 기억해 둬. 5~8번이 그대로 따라 하니까 네 차례 동작도 미리 알 수 있어!'
    }
    'raft' {
      if (Has $q @('석함','상자','함')) { return '석함이 뗏목 근처에서 반짝일 때 탭하면 갈고리로 건질 수 있어. 너무 멀 때 누르면 안 걸려!' }
      if (Has $q @('파도','점프','물결')) { return '큰 파도가 하얀 선에 닿는 순간 스페이스나 ↑로 점프해. 일찍 뛰면 파도에 걸려!' }
      if ($fail) { return '쓰레기랑 상자는 ◀ ▶(←/→)로 3줄 사이를 옮겨서 피하고, 큰 파도는 하얀 선에 닿을 때 점프! 한 번에 하나씩만 보자.' }
      return '◀ ▶로 줄을 바꿔 쓰레기를 피하고, 큰 파도엔 점프, 석함이 반짝이면 탭해서 건져 줘!'
    }
    'kids' {
      if (Has $q @('숨','덤불','안 보','없')) { return '아이가 안 보이면 덤불을 탭해 봐. 숨어 있던 아이가 튀어나올 거야!' }
      if (Has $q @('엿','바구니','멈춰','도망')) { return '보따리에서 엿 바구니를 끌어다 놓으면 아이들이 멈춰서 엿에 정신이 팔려. 그때 하나씩 잡아!' }
      if ($fail) { return '아이마다 3초 안에 탭하지 않으면 도망가서 처음부터 다시 해야 해. 급하면 엿 바구니부터 꺼내 봐!' }
      return '아이가 보이면 3초 안에 바로 탭! 덤불엔 숨은 아이가 있고, 엿 바구니로 도망을 막을 수 있어.'
    }
    'soil' {
      if ($fail) { return '흙은 한 번에 많이 말고 조금씩 차곡차곡 쌓아 봐. 서두르면 무너지더라!' }
      return '흙을 퍼서 정해진 자리에 차근차근 쌓으면 돼. 모양을 보면서 빈 곳부터 채워 봐!'
    }
    'silk' {
      if ($fail) { return '실이 엉키면 천천히 해 봐. 순서대로 한 올씩 이어 가는 게 요령이야.' }
      return '명주실을 끊기지 않게 차근차근 이어 가면 돼. 서두르지 말고 순서를 지켜!'
    }
    'seeds' {
      if ($fail) { return '씨앗은 아무 데나 말고 정해진 자리에 하나씩 놓아 봐. 빈 칸을 먼저 찾자!' }
      return '씨앗을 알맞은 자리에 하나씩 심으면 돼. 다 심으면 싹이 올라올 거야!'
    }
    'archery' {
      if ($fail) { return '활시위를 당긴 채로 과녁이 가운데 올 때까지 조금만 기다렸다 놔 봐. 너무 빨리 쏘면 빗나가!' }
      return '과녁을 잘 보고, 조준이 딱 맞을 때 시위를 놓으면 돼. 숨 한 번 고르고 쏴!'
    }
    'boat' {
      if ($fail) { return '배는 급하게 꺾지 말고 조금씩 방향을 틀어 봐. 앞쪽 장애물을 미리 보는 게 중요해!' }
      return '배를 저어서 장애물을 피해 목적지까지 가면 돼. 물결 방향도 잘 봐!'
    }
    'lunch' {
      if ($fail) { return '도시락 재료를 순서대로 담아 봐. 뭘 빠뜨렸는지 보따리를 다시 확인해!' }
      return '필요한 음식을 골라 도시락에 담으면 돼. 맛있게 싸 주자!'
    }
  }
  if ($todo) {
    if ($fail) { return "괜찮아, 다시 해 보자! 할 일은 '$todo'야. 한 단계씩 천천히 해 봐." }
    return "지금 할 일은 '$todo'야. 화면을 잘 보고 차근차근 해 보자!"
  }
  return '화면에 나오는 안내를 잘 읽어 봐. 막히면 보따리 안의 물건도 써 보고!'
}

function Get-ClaudeHint($req) {
  $system = "너는 제주 신화 종이공예 게임 속 '감귤 요정'이야. 플레이어(어린이일 수 있음)에게 과업 힌트를 줘. " +
    "반말 섞인 다정한 말투로 1~3문장, 정답을 통째로 말하기보다 요령을 알려 줘. 한국어로만 답해. " +
    "게임 규칙 참고: flowers=노래('꽃이 피었습니다~') 동안 꾹 눌러 꽃 따기, 꽃지기가 돌아보면 밭 전체가 보이고 걷는 건 괜찮지만 그때 따면 모은 꽃을 몽땅 빼앗김, 수레멸망악심꽃은 피하기. " +
    "rhythm=해녀 8명 중 8번째, 110bpm, 1~4번 동작이 5~8번에서 반복, 8번째 박자에 ①폴짝 또는 ②빙글 점프(±0.15초), 6마디 연속. " +
    "raft=◀▶(←/→)로 3줄에서 쓰레기·상자 피하기, 큰 파도가 하얀 선에 닿을 때 점프(스페이스/↑), 석함이 뗏목 근처에서 빛나면 탭해서 건지기. " +
    "kids=아이마다 3초 안에 탭(아니면 도망가고 단계 재시작), 덤불 탭하면 숨은 아이가 나옴, 보따리의 엿 바구니를 끌어다 놓으면 아이들이 멈춤."
  $ctx = "신: $($req.godName) ($($req.godId)) / 장소: $($req.place) / 과업: $($req.taskTitle) / 종류(mod): $($req.mod) / 할 일: $($req.todo)"
  $q = [string]$req.question
  if (-not $q) { $q = '뭘 해야 해?' }
  $body = @{
    model = 'claude-haiku-5-5'
    max_tokens = 200
    system = $system
    messages = @(@{ role = 'user'; content = "$ctx`n질문: $q" })
  } | ConvertTo-Json -Depth 6
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $wc = New-Object System.Net.WebClient
  $wc.Encoding = $Utf8
  $wc.Headers.Add('x-api-key', $ApiKey)
  $wc.Headers.Add('anthropic-version', '2023-06-01')
  $wc.Headers.Add('content-type', 'application/json')
  $resText = $wc.UploadString('https://api.anthropic.com/v1/messages', 'POST', $body)
  $res = $resText | ConvertFrom-Json
  $text = (($res.content | Where-Object { $_.type -eq 'text' } | ForEach-Object { $_.text }) -join '').Trim()
  if (-not $text) { throw 'empty answer' }
  return $text
}

function Send-Response($stream, [int]$code, [string]$status, [string]$ctype, [byte[]]$body, [bool]$headOnly = $false) {
  if (-not $body) { $body = [byte[]]@() }
  $h = "HTTP/1.1 $code $status`r`n" +
       "Content-Type: $ctype`r`n" +
       "Content-Length: $($body.Length)`r`n" +
       "Access-Control-Allow-Origin: *`r`n" +
       "Access-Control-Allow-Methods: GET, POST, OPTIONS`r`n" +
       "Access-Control-Allow-Headers: Content-Type`r`n" +
       "Access-Control-Max-Age: 600`r`n" +
       "Cache-Control: no-store`r`n" +
       "Connection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($h)
  $stream.Write($hb, 0, $hb.Length)
  if (-not $headOnly -and $body.Length -gt 0) { $stream.Write($body, 0, $body.Length) }
  $stream.Flush()
}

function Send-Json($stream, [int]$code, [string]$status, $obj) {
  $json = $obj | ConvertTo-Json -Depth 5 -Compress
  Send-Response $stream $code $status 'application/json; charset=utf-8' $Utf8.GetBytes($json)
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
  $headText = [System.Text.Encoding]::ASCII.GetString($all, 0, $headerEnd)
  $lines = $headText -split "`r`n"
  $parts = $lines[0] -split ' '
  $headers = @{}
  foreach ($l in $lines[1..($lines.Length-1)]) {
    $k = $l.IndexOf(':'); if ($k -gt 0) { $headers[$l.Substring(0,$k).Trim().ToLower()] = $l.Substring($k+1).Trim() }
  }
  $len = 0; if ($headers['content-length']) { $len = [int]$headers['content-length'] }
  if ($len -gt 1MB) { return $null }
  $bodyStart = $headerEnd + 4
  $bodyMs = New-Object System.IO.MemoryStream
  if ($all.Length -gt $bodyStart) { $bodyMs.Write($all, $bodyStart, $all.Length - $bodyStart) }
  while ($bodyMs.Length -lt $len) {
    $n = $stream.Read($buf, 0, $buf.Length)
    if ($n -le 0) { break }
    $bodyMs.Write($buf, 0, $n)
  }
  return @{ Method = $parts[0]; Target = $parts[1]; Headers = $headers; Body = $Utf8.GetString($bodyMs.ToArray()) }
}

function Handle-Static($stream, $req) {
  $rawPath = ($req.Target -split '\?')[0]
  try { $path = [System.Uri]::UnescapeDataString($rawPath) } catch { $path = $rawPath }
  if ($path -eq '/') { Send-Response $stream 302 'Found' 'text/plain' $Utf8.GetBytes('') ; return 302 }
  $rel = $path.TrimStart('/').Replace('/', '\')
  if ($rel.Contains("`0")) { Send-Response $stream 400 'Bad Request' 'text/plain; charset=utf-8' $Utf8.GetBytes('bad request'); return 400 }
  $full = [System.IO.Path]::GetFullPath((Join-Path $Root $rel))
  if (-not ($full -eq $Root -or $full.StartsWith($Root + '\', [StringComparison]::OrdinalIgnoreCase))) {
    Send-Response $stream 403 'Forbidden' 'text/plain; charset=utf-8' $Utf8.GetBytes('forbidden'); return 403
  }
  if ([System.IO.Directory]::Exists($full)) {
    if (-not $path.EndsWith('/')) {
      $loc = $rawPath + '/'
      $h = "HTTP/1.1 301 Moved Permanently`r`nLocation: $loc`r`nContent-Length: 0`r`nConnection: close`r`n`r`n"
      $hb = [System.Text.Encoding]::ASCII.GetBytes($h); $stream.Write($hb, 0, $hb.Length); return 301
    }
    $full = Join-Path $full 'index.html'
  }
  if (-not [System.IO.File]::Exists($full)) {
    Send-Response $stream 404 'Not Found' 'text/plain; charset=utf-8' $Utf8.GetBytes('not found'); return 404
  }
  $ext = [System.IO.Path]::GetExtension($full).ToLower()
  $ct = $Mime[$ext]; if (-not $ct) { $ct = 'application/octet-stream' }
  $bytes = [System.IO.File]::ReadAllBytes($full)
  Send-Response $stream 200 'OK' $ct $bytes ($req.Method -eq 'HEAD')
  return 200
}

function Handle-Hint($stream, $req) {
  $data = $null
  try { $data = $req.Body | ConvertFrom-Json } catch {}
  if (-not $data) { Send-Json $stream 400 'Bad Request' @{ ok = $false; error = 'invalid json' }; return '400' }
  $source = 'mock'; $answer = $null
  if ($ApiKey) {
    try { $answer = Get-ClaudeHint $data; $source = 'claude' }
    catch { Write-Host ("  claude 오류 -> mock 으로 대체: " + $_.Exception.Message) -ForegroundColor Yellow }
  }
  if (-not $answer) { $answer = Get-MockHint $data; $source = 'mock' }
  Send-Json $stream 200 'OK' ([ordered]@{ ok = $true; answer = $answer; source = $source })
  return "200 [$source] mod=$($data.mod) q=$($data.question)"
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try { $listener.Start() } catch {
  Write-Host "포트 $Port 를 열 수 없어요. 이미 서버가 켜져 있는지 확인해 주세요." -ForegroundColor Red
  exit 1
}
Write-Host "감귤 요정 AI 테스트 서버 시작 (모드: $Mode)" -ForegroundColor Green
Write-Host "  게임:  http://127.0.0.1:$Port/play/"
Write-Host "  힌트:  POST http://127.0.0.1:$Port/api/hint"
Write-Host "  루트:  $Root"
Write-Host "  종료:  Ctrl+C 또는 창 닫기"

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000
      $client.SendTimeout = 10000
      $stream = $client.GetStream()
      $req = Read-Request $stream
      if ($req) {
        $result = ''
        $route = ($req.Target -split '\?')[0]
        if ($req.Method -eq 'OPTIONS') {
          Send-Response $stream 204 'No Content' 'text/plain' ([byte[]]@()); $result = 204
        } elseif ($route -eq '/api/hint') {
          if ($req.Method -eq 'POST') { $result = Handle-Hint $stream $req }
          else { Send-Json $stream 405 'Method Not Allowed' @{ ok = $false; error = 'POST only' }; $result = 405 }
        } elseif ($req.Method -eq 'GET' -or $req.Method -eq 'HEAD') {
          if ($route -eq '/') {
            $h = "HTTP/1.1 302 Found`r`nLocation: /play/`r`nContent-Length: 0`r`nConnection: close`r`n`r`n"
            $hb = [System.Text.Encoding]::ASCII.GetBytes($h); $stream.Write($hb, 0, $hb.Length); $result = 302
          } else { $result = Handle-Static $stream $req }
        } else {
          Send-Response $stream 405 'Method Not Allowed' 'text/plain' $Utf8.GetBytes('method not allowed'); $result = 405
        }
        Write-Host ("{0} {1} {2} -> {3}" -f (Get-Date -Format 'HH:mm:ss'), $req.Method, $req.Target, $result)
      }
    } catch {
      # 연결 끊김/시간 초과 등은 무시
    } finally {
      try { $client.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
}
