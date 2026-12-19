# 신들의 섬, 탐라 - 내 컴퓨터 테스트 서버 (PowerShell 5.1, 관리자 권한 불필요)
# - http://127.0.0.1:8787/play/      : 게임 (저장소 루트를 그대로 보여 줌)
# AI귤요정 (하위 에이전트가 답함)
# - POST /api/ask                    : 질문을 tools/fairy-chat/inbox/<id>.json 에 넣고 {id} 를 돌려줌
# - GET  /api/answer?id=<id>         : tools/fairy-chat/outbox/<id>.txt 가 생기면 답을 돌려줌
# 회원가입·로그인·기록 (가입자와 기록은 tools/data/*.json, GitHub에 올라가지 않음)
# - POST /api/signup  {id, pw}       : 가입. 비밀번호는 PBKDF2-SHA256(무작위 소금, 10만 번) 해시로만 저장
# - POST /api/login   {id, pw}       : 로그인. 맞으면 토큰을 돌려줌 (토큰은 서버 메모리에만, 서버를 끄면 풀림)
# - POST /api/logout                 : 로그아웃
# - GET  /api/me                     : 토큰이 살아 있는지
# - GET  /api/record                 : 내 게임 기록 받기
# - POST /api/record  {기록}          : 내 게임 기록 저장
# 토큰은 Authorization: Bearer <토큰> 머리글로 보낸다.
# 종료: 이 창에서 Ctrl+C 또는 창 닫기

param([int]$Port = 8787)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web.Extensions
$Utf8 = New-Object System.Text.UTF8Encoding($false)
$Json = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$Json.MaxJsonLength = 8MB
$Root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\')
$Chat = Join-Path $PSScriptRoot 'fairy-chat'
$Inbox = Join-Path $Chat 'inbox'
$Outbox = Join-Path $Chat 'outbox'
$Data = Join-Path $PSScriptRoot 'data'
$UsersFile = Join-Path $Data 'users.json'
$RecordsFile = Join-Path $Data 'records.json'
New-Item -ItemType Directory -Force $Inbox, $Outbox, $Data | Out-Null
try { [Console]::OutputEncoding = $Utf8 } catch {}

$Mime = @{
  '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'
  '.json'='application/json; charset=utf-8'; '.md'='text/plain; charset=utf-8'; '.txt'='text/plain; charset=utf-8'
  '.webp'='image/webp'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.svg'='image/svg+xml'; '.ico'='image/x-icon'
  '.mp3'='audio/mpeg'; '.mp4'='video/mp4'; '.webm'='video/webm'; '.woff2'='font/woff2'; '.woff'='font/woff'; '.ttf'='font/ttf'
}

# ---------- JSON 파일 저장소 ----------
# PowerShell은 사전 안에 사전을 넣으면 포장해 버려 JSON으로 못 쓴다.
# 그래서 가입자는 "아이디 -> 글자·숫자만 든 사전", 기록은 "아이디 -> JSON 글"로 들고 있다가 한 줄씩 이어 쓴다.
function Read-Text([string]$file) { if ([System.IO.File]::Exists($file)) { $t = [System.IO.File]::ReadAllText($file, $Utf8); if ($t.Trim()) { return $t } }; return $null }
function Write-Text([string]$file, [string]$text) {
  $tmp = "$file.tmp"
  [System.IO.File]::WriteAllText($tmp, $text, $Utf8)
  [System.IO.File]::Copy($tmp, $file, $true); [System.IO.File]::Delete($tmp)
}
function Flat-Dict($h) {
  $d = New-Object 'System.Collections.Generic.Dictionary[string,object]'
  foreach ($k in $h.Keys) { $v = $h[$k]; if ($v -is [System.Management.Automation.PSObject]) { $v = $v.PSObject.BaseObject }; $d[[string]$k] = $v }
  return ,$d
}
$Users = @{}     # 아이디 -> { algo, iter, salt, hash, created }
$Records = @{}   # 아이디 -> @{ json = '기록 JSON 글'; updated }
$t = Read-Text $UsersFile
if ($t) { $o = $Json.DeserializeObject($t); foreach ($k in $o.Keys) { $Users[$k] = Flat-Dict $o[$k] } }
$t = Read-Text $RecordsFile
if ($t) { $o = $Json.DeserializeObject($t); foreach ($k in $o.Keys) { $Records[$k] = @{ json = $Json.Serialize($o[$k]['data']); updated = [string]$o[$k]['updated'] } } }
function Save-Users {
  $parts = foreach ($k in $Users.Keys) { $Json.Serialize([string]$k) + ':' + $Json.Serialize($Users[$k]) }
  Write-Text $UsersFile ('{' + ($parts -join ",`n") + '}')
}
function Save-Records {
  $parts = foreach ($k in $Records.Keys) { $Json.Serialize([string]$k) + ':{"updated":' + $Json.Serialize($Records[$k].updated) + ',"data":' + $Records[$k].json + '}' }
  Write-Text $RecordsFile ('{' + ($parts -join ",`n") + '}')
}
$Sessions = @{}                      # 토큰 -> { id, exp }
$Fails = @{}                         # 아이디 -> { n, until }

# ---------- 비밀번호 해시 (되돌릴 수 없음) ----------
$Iter = 100000
function New-Bytes([int]$n) { $b = New-Object byte[] $n; $r = [System.Security.Cryptography.RandomNumberGenerator]::Create(); $r.GetBytes($b); $r.Dispose(); return ,$b }
function Get-PwHash([string]$pw, [byte[]]$salt, [int]$iter) {
  $k = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($pw, $salt, $iter, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
  try { return ,$k.GetBytes(32) } finally { $k.Dispose() }
}
function Same-Bytes([byte[]]$a, [byte[]]$b) {
  if ($a.Length -ne $b.Length) { return $false }
  $d = 0; for ($i = 0; $i -lt $a.Length; $i++) { $d = $d -bor ($a[$i] -bxor $b[$i]) }
  return $d -eq 0
}
$DummySalt = New-Bytes 16

# ---------- HTTP ----------
function Send-Response($stream, [int]$code, [string]$status, [string]$ctype, [byte[]]$body, [bool]$headOnly = $false) {
  if (-not $body) { $body = [byte[]]@() }
  $h = "HTTP/1.1 $code $status`r`nContent-Type: $ctype`r`nContent-Length: $($body.Length)`r`n" +
       "Cache-Control: no-store`r`nX-Content-Type-Options: nosniff`r`nConnection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($h)
  $stream.Write($hb, 0, $hb.Length)
  if (-not $headOnly -and $body.Length -gt 0) { $stream.Write($body, 0, $body.Length) }
  $stream.Flush()
}
function Send-Json($stream, [int]$code, $obj) {
  $status = @{ 200 = 'OK'; 400 = 'Bad Request'; 401 = 'Unauthorized'; 403 = 'Forbidden'; 404 = 'Not Found'; 405 = 'Method Not Allowed'; 409 = 'Conflict'; 413 = 'Payload Too Large'; 429 = 'Too Many Requests'; 500 = 'Internal Server Error' }[$code]
  Send-Response $stream $code $status 'application/json; charset=utf-8' $Utf8.GetBytes($Json.Serialize($obj))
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
  if ($len -gt 256KB) { return @{ Method = $parts[0]; Target = $parts[1]; Headers = $headers; Body = ''; TooBig = $true } }
  $bodyStart = $headerEnd + 4
  $bodyMs = New-Object System.IO.MemoryStream
  if ($all.Length -gt $bodyStart) { $bodyMs.Write($all, $bodyStart, $all.Length - $bodyStart) }
  while ($bodyMs.Length -lt $len) { $n = $stream.Read($buf, 0, $buf.Length); if ($n -le 0) { break }; $bodyMs.Write($buf, 0, $n) }
  return @{ Method = $parts[0]; Target = $parts[1]; Headers = $headers; Body = $Utf8.GetString($bodyMs.ToArray()) }
}
function Read-Body($req) { try { return $Json.DeserializeObject($req.Body) } catch { return $null } }

function Handle-Static($stream, $req) {
  $rawPath = ($req.Target -split '\?')[0]
  try { $path = [System.Uri]::UnescapeDataString($rawPath) } catch { $path = $rawPath }
  $rel = $path.TrimStart('/').Replace('/', '\')
  $full = [System.IO.Path]::GetFullPath((Join-Path $Root $rel))
  # 저장소 밖, 대화 기록, 가입자·기록 폴더, .git 은 보여 주지 않는다
  if (-not ($full -eq $Root -or $full.StartsWith($Root + '\', [StringComparison]::OrdinalIgnoreCase)) -or
      $full.StartsWith($Chat, [StringComparison]::OrdinalIgnoreCase) -or
      $full.StartsWith($Data, [StringComparison]::OrdinalIgnoreCase) -or $full -match '\\\.git(\\|$)') {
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

# ---------- AI귤요정 ----------
function Handle-Ask($stream, $req) {
  $data = Read-Body $req
  $q = if ($data -and $data.ContainsKey('question')) { ([string]$data['question']).Trim() } else { '' }
  if (-not $q -or $q.Length -gt 300) { Send-Json $stream 400 @{ ok = $false; error = 'question 1~300자' }; return '400' }
  $id = (Get-Date -Format 'HHmmss') + '-' + ([guid]::NewGuid().ToString('N').Substring(0, 6))
  $ctx = 'null'; if ($data.ContainsKey('context') -and $data['context']) { $ctx = $Json.Serialize($data['context']) }
  $job = '{"id":' + $Json.Serialize($id) + ',"time":' + $Json.Serialize([string](Get-Date -Format 's')) + ',"question":' + $Json.Serialize($q) + ',"context":' + $ctx + '}'
  [System.IO.File]::WriteAllText((Join-Path $Inbox "$id.json"), $job, $Utf8)
  Send-Json $stream 200 @{ ok = $true; id = $id }
  return "200 ask $id"
}
function Handle-Answer($stream, $req) {
  $id = ''
  if ($req.Target -match '[?&]id=([0-9A-Za-z\-]{6,40})') { $id = $Matches[1] }
  if (-not $id) { Send-Json $stream 400 @{ ok = $false }; return '400' }
  $f = Join-Path $Outbox "$id.txt"
  if ([System.IO.File]::Exists($f)) {
    $a = [System.IO.File]::ReadAllText($f, $Utf8).Trim()
    if ($a) { Send-Json $stream 200 @{ ok = $true; done = $true; answer = $a }; return "200 answer $id" }
  }
  Send-Json $stream 200 @{ ok = $true; done = $false }
  return '200 wait'
}

# ---------- 회원가입·로그인·기록 ----------
function New-Session([string]$id) {
  $t = -join ((New-Bytes 32) | ForEach-Object { $_.ToString('x2') })
  $Sessions[$t] = @{ id = $id; exp = (Get-Date).AddDays(7) }
  return $t
}
function Get-User($req) {
  $a = $req.Headers['authorization']
  if (-not $a -or $a -notmatch '^Bearer ([0-9a-f]{64})$') { return $null }
  $s = $Sessions[$Matches[1]]
  if (-not $s -or $s.exp -lt (Get-Date)) { if ($s) { $Sessions.Remove($Matches[1]) }; return $null }
  return $s.id
}
function Read-Cred($req) {
  $d = Read-Body $req
  if (-not $d -or -not $d.ContainsKey('id') -or -not $d.ContainsKey('pw')) { return $null }
  return @{ id = ([string]$d['id']).Trim().ToLower(); pw = [string]$d['pw'] }
}
function Handle-Signup($stream, $req) {
  $c = Read-Cred $req
  if (-not $c) { Send-Json $stream 400 @{ ok = $false; error = '아이디와 비밀번호를 적어 주세요.' }; return '400' }
  if ($c.id -notmatch '^[a-z0-9_]{4,16}$') { Send-Json $stream 400 @{ ok = $false; error = '아이디는 영어 소문자, 숫자, _ 로 4~16자예요.' }; return '400' }
  if ($c.pw.Length -lt 6 -or $c.pw.Length -gt 64) { Send-Json $stream 400 @{ ok = $false; error = '비밀번호는 6~64자예요.' }; return '400' }
  if ($Users.ContainsKey($c.id)) { Send-Json $stream 409 @{ ok = $false; error = '이미 있는 아이디예요. 다른 아이디를 골라 주세요.' }; return '409' }
  $salt = New-Bytes 16
  $Users[$c.id] = Flat-Dict @{ algo = 'pbkdf2-sha256'; iter = $Iter; salt = [Convert]::ToBase64String($salt); hash = [Convert]::ToBase64String((Get-PwHash $c.pw $salt $Iter)); created = (Get-Date -Format 's') }
  Save-Users
  Send-Auth $stream $c.id $null
  return "200 signup $($c.id)"
}
function Handle-Login($stream, $req) {
  $c = Read-Cred $req
  if (-not $c) { Send-Json $stream 400 @{ ok = $false; error = '아이디와 비밀번호를 적어 주세요.' }; return '400' }
  $f = $Fails[$c.id]
  if ($f -and $f.until -gt (Get-Date)) { Send-Json $stream 429 @{ ok = $false; error = '여러 번 틀려서 1분 동안 로그인할 수 없어요.' }; return '429' }
  $u = $null; if ($Users.ContainsKey($c.id)) { $u = $Users[$c.id] }
  if ($u) { $ok = Same-Bytes (Get-PwHash $c.pw ([Convert]::FromBase64String($u['salt'])) ([int]$u['iter'])) ([Convert]::FromBase64String($u['hash'])) }
  else { $null = Get-PwHash $c.pw $DummySalt $Iter; $ok = $false }   # 없는 아이디도 같은 시간이 걸리게
  if (-not $ok) {
    if (-not $f) { $f = @{ n = 0; until = Get-Date }; $Fails[$c.id] = $f }
    $f.n++; if ($f.n -ge 5) { $f.n = 0; $f.until = (Get-Date).AddMinutes(1) }
    Send-Json $stream 401 @{ ok = $false; error = '아이디나 비밀번호가 맞지 않아요.' }; return "401 login $($c.id)"
  }
  $Fails.Remove($c.id)
  $rec = $null; if ($Records.ContainsKey($c.id)) { $rec = $Records[$c.id].json }
  Send-Auth $stream $c.id $rec
  return "200 login $($c.id)"
}
function Send-Raw($stream, [int]$code, [string]$json) { Send-Response $stream $code 'OK' 'application/json; charset=utf-8' $Utf8.GetBytes($json) }
function Send-Auth($stream, [string]$id, $recJson) {
  if (-not $recJson) { $recJson = 'null' }
  Send-Raw $stream 200 ('{"ok":true,"id":' + $Json.Serialize($id) + ',"token":"' + (New-Session $id) + '","record":' + $recJson + '}')
}
function Handle-Logout($stream, $req) {
  if ($req.Headers['authorization'] -match '^Bearer ([0-9a-f]{64})$') { $Sessions.Remove($Matches[1]) }
  Send-Json $stream 200 @{ ok = $true }; return '200 logout'
}
function Handle-Record($stream, $req) {
  $id = Get-User $req
  if (-not $id) { Send-Json $stream 401 @{ ok = $false; error = '다시 로그인해 주세요.' }; return '401' }
  if ($req.Method -eq 'GET') {
    $rec = 'null'; if ($Records.ContainsKey($id)) { $rec = $Records[$id].json }
    Send-Raw $stream 200 ('{"ok":true,"record":' + $rec + '}'); return "200 record get $id"
  }
  if ($req.TooBig) { Send-Json $stream 413 @{ ok = $false; error = '기록이 너무 커요.' }; return '413' }
  $d = Read-Body $req
  if (-not ($d -is [System.Collections.IDictionary])) { Send-Json $stream 400 @{ ok = $false; error = '기록 형식이 맞지 않아요.' }; return '400' }
  # 받은 글을 그대로 두지 않고, 한 번 읽은 것을 다시 JSON으로 써서 깨끗한 JSON만 저장한다
  $Records[$id] = @{ json = $Json.Serialize($d); updated = [string](Get-Date -Format 's') }
  Save-Records
  Send-Json $stream 200 @{ ok = $true }; return "200 record save $id"
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try { $listener.Start() } catch { Write-Host "포트 $Port 를 열 수 없어요. 이미 서버가 켜져 있는지 확인해 주세요." -ForegroundColor Red; exit 1 }
Write-Host "탐라 테스트 서버 시작" -ForegroundColor Green
Write-Host "  게임:   http://127.0.0.1:$Port/play/"
Write-Host "  가입자: $UsersFile ($($Users.Count)명)"
Write-Host "  질문함: $Inbox"

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000; $client.SendTimeout = 10000
      $stream = $client.GetStream()
      $req = Read-Request $stream
      if ($req) {
        $route = ($req.Target -split '\?')[0]; $m = $req.Method
        $result = ''
        try {
          if ($route -like '/api/*' -and $m -eq 'POST' -and $req.Headers['origin'] -and $req.Headers['origin'] -notmatch "^http://(127\.0\.0\.1|localhost):$Port$") {
            Send-Json $stream 403 @{ ok = $false }; $result = '403 origin'   # 다른 사이트에서 보낸 요청은 막는다
          }
          elseif ($route -eq '/api/ask' -and $m -eq 'POST') { $result = Handle-Ask $stream $req }
          elseif ($route -eq '/api/answer' -and $m -eq 'GET') { $result = Handle-Answer $stream $req }
          elseif ($route -eq '/api/signup' -and $m -eq 'POST') { $result = Handle-Signup $stream $req }
          elseif ($route -eq '/api/login' -and $m -eq 'POST') { $result = Handle-Login $stream $req }
          elseif ($route -eq '/api/logout' -and $m -eq 'POST') { $result = Handle-Logout $stream $req }
          elseif ($route -eq '/api/me' -and $m -eq 'GET') { $u = Get-User $req; if ($u) { Send-Json $stream 200 @{ ok = $true; id = $u } } else { Send-Json $stream 401 @{ ok = $false } }; $result = "me $u" }
          elseif ($route -eq '/api/record' -and ($m -eq 'GET' -or $m -eq 'POST')) { $result = Handle-Record $stream $req }
          elseif ($route -eq '/api/ping') { Send-Json $stream 200 @{ ok = $true; auth = $true }; $result = 200 }
          elseif ($route -like '/api/*') { Send-Json $stream 404 @{ ok = $false }; $result = 404 }
          elseif ($m -eq 'GET' -or $m -eq 'HEAD') { if ($route -eq '/') { Send-Redirect $stream '/play/'; $result = 302 } else { $result = Handle-Static $stream $req } }
          else { Send-Response $stream 405 'Method Not Allowed' 'text/plain' $Utf8.GetBytes('method not allowed'); $result = 405 }
        } catch {
          Write-Host ("  오류: " + $_.Exception.Message) -ForegroundColor Yellow
          try { Send-Json $stream 500 @{ ok = $false; error = '서버 오류가 났어요.' } } catch {}
          $result = 500
        }
        if ("$result" -ne '200 wait') { Write-Host ("{0} {1} {2} -> {3}" -f (Get-Date -Format 'HH:mm:ss'), $m, $route, $result) }
      }
    } catch { } finally { try { $client.Close() } catch {} }
  }
} finally { $listener.Stop() }
