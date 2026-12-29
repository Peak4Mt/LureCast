# LureCast

An idle fishing game in a single web page. Open `LureCast.html` in a browser to play.

Farther from shore and deeper water means rarer fish. Rarities and ranges change with day, night and rain. There are 346 species, sea-floor trash and treasure, gear upgrades and an aquarium.

## Files

| Path | Contents |
|---|---|
| `LureCast.html` | The built game, with music and sounds embedded |
| `LureCast Fish Guide.png` | Every fish with its name and rarity |
| `source/` | The files the game is built from |
| `music/` | The song tracks |
| `serve.ps1` | Optional local server at http://localhost:8766/ |

## Building

Edit the files in `source/`, not `LureCast.html`, then run this from the project folder in PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File source\build.ps1 -Template source\template.html -Art source\art -Sounds source\sounds -Out LureCast.html
```
