param([string]$Template, [string]$Art, [string]$Sounds, [string]$Out)
Add-Type -A System.Web.Extensions
$js = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$js.MaxJsonLength = [int]::MaxValue
$p = $js.DeserializeObject([IO.File]::ReadAllText("$Art\project.json"))
$names = @{ 'Title/Title'='title'; 'Pier/Pier'='pier'; 'Play Button/Play'='play'; 'Settings Button/Settings'='settings'; 'Shop Button/Shop'='shop' }
$map = [ordered]@{}
foreach ($t in $p.targets) {
  foreach ($c in $t.costumes) {
    $key = if ($t.name -eq 'Fish') { $c.name } else { $names["$($t.name)/$($c.name)"] }
    if ($key -and $t.name -ne 'Fish') { $map[$key] = [IO.File]::ReadAllText("$Art\$($c.md5ext)", [Text.Encoding]::UTF8) }
  }
}
$json = ($map.GetEnumerator() | ForEach-Object { $js.Serialize($_.Key) + ':' + $js.Serialize($_.Value) }) -join ",`n"
$html = [IO.File]::ReadAllText($Template).Replace('/*__ART__*/{}', "{`n$json`n}")
$sfx = (Get-ChildItem "$Sounds\*.mp3" | Sort-Object Name | ForEach-Object { "$($_.BaseName):'$([Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName)))'" }) -join ",`n"
$html = $html.Replace('/*__SFX__*/{}', "{`n$sfx`n}")
$html = $html.Replace('/*__SEALIFE__*/', [IO.File]::ReadAllText("$PSScriptRoot\deep.js"))
$html = $html.Replace('/*__AQUARIUM__*/', [IO.File]::ReadAllText("$PSScriptRoot\aquarium.js"))
$html = $html.Replace('/*__VARIANTS__*/', [IO.File]::ReadAllText("$PSScriptRoot\variants.js") + "`n" + [IO.File]::ReadAllText("$PSScriptRoot\fishart.js"))
$songs = (Get-ChildItem "$PSScriptRoot\..\music\*.mp3" | Sort-Object Name | ForEach-Object { "$($_.BaseName):'$([Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName)))'" }) -join ",`n"
$html = $html.Replace('/*__MUSIC__*/{}', "{`n$songs`n}")
[IO.File]::WriteAllText($Out, $html, (New-Object Text.UTF8Encoding $false))
"art entries: $($map.Count); output bytes: $((Get-Item $Out).Length)"
