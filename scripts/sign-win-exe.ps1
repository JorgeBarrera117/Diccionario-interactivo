param(
  [Parameter(Mandatory = $true)]
  [string[]]$Files
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$cfgPath = Join-Path $root 'signing\windows-signing.json'
if (-not (Test-Path $cfgPath)) {
  throw "Missing signing config at $cfgPath"
}

$cfg = Get-Content $cfgPath -Raw | ConvertFrom-Json
$pfxPath = Join-Path $root $cfg.pfxFile
$secPass = ConvertTo-SecureString -String $cfg.password -Force -AsPlainText
$cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($pfxPath, $secPass)

foreach ($f in $Files) {
  if (-not (Test-Path $f)) {
    throw "File to sign not found: $f"
  }
  $sig = Set-AuthenticodeSignature -FilePath $f -Certificate $cert -HashAlgorithm SHA256 -TimestampServer "http://timestamp.digicert.com"
  if ($sig.Status -eq 'HashMismatch' -or $sig.Status -eq 'NotSigned') {
    throw "Authenticode signing failed for ${f}: $($sig.StatusMessage)"
  }
  Write-Host "SIGNED_OK: $f | Status=$($sig.Status) | Subject=$($sig.SignerCertificate.Subject) | TimeStamper=$($sig.TimeStamperCertificate.Subject)"
}
