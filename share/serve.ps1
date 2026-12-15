# 신들의 섬, 탐라 — 같은 네트워크에 기획서와 게임을 공유하는 작은 웹 서버
# 실행: powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 8080]
# 종료: 이 창에서 Ctrl+C
param([int]$Port = 8080)

$root = Split-Path -Parent $PSScriptRoot   # C:\클로드
# 이 두 주소만 열어 둔다. 폴더의 다른 파일은 보이지 않는다.
$routes = @{
  '/'            = Join-Path $root 'share\기획서.html'
  '/index.html'  = Join-Path $root 'share\기획서.html'
  '/game'        = Join-Path $root 'game\index.html'
  '/game/'       = Join-Path $root 'game\index.html'
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $Port)
$listener.Start()
$ips = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' } | ForEach-Object IPAddress
Write-Host "서버 시작 (포트 $Port)"
foreach ($ip in $ips) { Write-Host "  기획서: http://${ip}:$Port/" ; Write-Host "  게임:   http://${ip}:$Port/game/" }
Write-Host "종료하려면 Ctrl+C"

$utf8 = New-Object System.Text.UTF8Encoding $false
function Send-Response($stream, [int]$code, [string]$status, [byte[]]$body, [string]$type) {
  $head = "HTTP/1.1 $code $status`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($head)
  $stream.Write($hb, 0, $hb.Length)
  if ($body.Length) { $stream.Write($body, 0, $body.Length) }
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 5000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 4096, $true)
      $line = $reader.ReadLine()
      while ($true) { $h = $reader.ReadLine(); if ($null -eq $h -or $h -eq '') { break } }
      if (-not $line) { continue }
      $parts = $line.Split(' ')
      $method = $parts[0]
      $path = ($parts[1] -split '\?')[0]
      $who = $client.Client.RemoteEndPoint.ToString()
      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        Send-Response $stream 405 'Method Not Allowed' $utf8.GetBytes('405') 'text/plain; charset=utf-8'
      } elseif ($routes.ContainsKey($path) -and (Test-Path $routes[$path])) {
        $bytes = [System.IO.File]::ReadAllBytes($routes[$path])
        if ($method -eq 'HEAD') { $bytes = [byte[]]@() }
        Send-Response $stream 200 'OK' $bytes 'text/html; charset=utf-8'
        Write-Host "$(Get-Date -Format HH:mm:ss)  $who  $path  200"
      } else {
        Send-Response $stream 404 'Not Found' $utf8.GetBytes('<h1>404</h1><p><a href="/">기획서로 가기</a></p>') 'text/html; charset=utf-8'
        Write-Host "$(Get-Date -Format HH:mm:ss)  $who  $path  404"
      }
      $stream.Flush()
    } catch {
      Write-Host "오류: $($_.Exception.Message)"
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
