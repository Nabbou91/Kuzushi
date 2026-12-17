# Installe sur ce PC le programme de GitHub (« runner ») qui récupère le son des liens YouTube pour Tako.
# Dossier : C:\actions-runner. Démarre avec Windows, sans fenêtre. Pour l'enlever : supprimer le runner dans
# GitHub (Settings › Actions › Runners), le fichier « Tako runner.vbs » du dossier Démarrage, et C:\actions-runner.
$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
foreach ($c in 'git', 'node', 'yt-dlp', 'ffmpeg', 'gh') { Write-Host ("{0} : {1}" -f $c, (Get-Command $c).Source) }
$v = (gh api repos/actions/runner/releases/latest --jq .tag_name).TrimStart('v')
New-Item -ItemType Directory -Force C:\actions-runner | Out-Null
Set-Location C:\actions-runner
if (-not (Test-Path .\config.cmd)) {
  $zip = "actions-runner-win-x64-$v.zip"
  Write-Host "Téléchargement du runner $v"
  Invoke-WebRequest "https://github.com/actions/runner/releases/download/v$v/$zip" -OutFile $zip
  Expand-Archive $zip -DestinationPath . -Force; Remove-Item $zip
}
$tok = gh api -X POST repos/Nabbou91/kuzushi-fiches/actions/runners/registration-token --jq .token
.\config.cmd --unattended --url https://github.com/Nabbou91/kuzushi-fiches --token $tok --name pc-maison --labels tako --work _work --replace
$vbs = Join-Path ([Environment]::GetFolderPath('Startup')) 'Tako runner.vbs'
Set-Content -Encoding ascii $vbs 'CreateObject("WScript.Shell").Run "cmd /c cd /d C:\actions-runner && run.cmd", 0, False'
Start-Process wscript.exe -ArgumentList "`"$vbs`""
Write-Host "Runner installé et lancé."
