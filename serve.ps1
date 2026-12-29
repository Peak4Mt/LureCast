# Serves LureCast and its music to this computer only, at http://localhost:8766/
$root = $PSScriptRoot
$server = New-Object Net.HttpListener
$server.Prefixes.Add('http://localhost:8766/')
$server.Start()
Write-Output 'LureCast is at http://localhost:8766/'
while ($server.IsListening) {
  $c = $server.GetContext()
  try {
    $path = $c.Request.Url.AbsolutePath.TrimStart('/')
    if ($path -eq '') { $path = 'LureCast.html' }
    if ($path -notmatch '^(LureCast\.html|music/LureCast__[123]_(Day|Night|Rainy)\.mp3)$') { $c.Response.StatusCode = 404; $c.Response.Close(); continue }
    $bytes = [IO.File]::ReadAllBytes((Join-Path $root $path))
    $from = 0; $to = $bytes.Length - 1
    $c.Response.ContentType = if ($path -like '*.mp3') { 'audio/mpeg' } else { 'text/html; charset=utf-8' }
    $c.Response.Headers.Add('Accept-Ranges', 'bytes')
    $c.Response.Headers.Add('Cache-Control', 'no-store')
    if ($c.Request.Headers['Range'] -match 'bytes=(\d+)-(\d*)') {
      $from = [int]$matches[1]
      if ($matches[2]) { $to = [math]::Min($to, [int]$matches[2]) }
      $c.Response.StatusCode = 206
      $c.Response.Headers.Add('Content-Range', "bytes $from-$to/$($bytes.Length)")
    }
    $part = New-Object byte[] ($to - $from + 1)
    [Array]::Copy($bytes, $from, $part, 0, $part.Length)
    $c.Response.ContentLength64 = $part.Length
    $c.Response.Close($part, $false)   # send without holding up other requests
  } catch {}
}
