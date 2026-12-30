$root = (Resolve-Path (Join-Path $PSScriptRoot 'dist')).Path
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add('http://127.0.0.1:4174/')
$listener.Start()
while ($listener.IsListening) {
  $context = $listener.GetContext()
  $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/'))
  if ([string]::IsNullOrEmpty($relative)) { $relative = 'index.html' }
  $path = [IO.Path]::GetFullPath((Join-Path $root $relative))
  if (-not $path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) { $context.Response.StatusCode = 403; $context.Response.Close(); continue }
  if (Test-Path -LiteralPath $path -PathType Leaf) {
    $bytes = [IO.File]::ReadAllBytes($path)
    $context.Response.ContentType = switch ([IO.Path]::GetExtension($path).ToLowerInvariant()) { '.html' {'text/html; charset=utf-8'} '.css' {'text/css; charset=utf-8'} '.js' {'text/javascript; charset=utf-8'} '.png' {'image/png'} '.svg' {'image/svg+xml'} default {'application/octet-stream'} }
    $context.Response.ContentLength64 = $bytes.Length
    $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } else { $context.Response.StatusCode = 404 }
  $context.Response.Close()
}
