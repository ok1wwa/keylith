$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
node ./tools/bundle.cjs
if ($LASTEXITCODE) {throw 'Bundle failed'}
Add-Type -CompilerOptions /nowarn:1701 -Path ./tools/StudioBuild.cs -ReferencedAssemblies (@(Get-ChildItem "$PSHOME/ref/*.dll" | Select-Object -ExpandProperty FullName)+@("$PSHOME/Microsoft.CodeAnalysis.dll","$PSHOME/Microsoft.CodeAnalysis.CSharp.dll"))
[StudioBuild]::Run($PWD.Path)
$tmp=Join-Path $PWD 'Keylith.tmp'
try {
    [IO.File]::Move($tmp,(Join-Path $PWD 'Keylith.exe'),$true)
} catch [System.IO.IOException], [System.UnauthorizedAccessException] {
    if (!(Test-Path -LiteralPath 'Keylith.exe')) {throw}
    Write-Warning 'Keylith.exe is in use or protected. Publishing the new application as Keylith-1.4.exe.'
    [IO.File]::Move($tmp,(Join-Path $PWD 'Keylith-1.4.exe'),$true)
}
