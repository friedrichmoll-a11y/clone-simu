$ErrorActionPreference = "Stop"

$path = Join-Path $env:USERPROFILE ".vscode\extensions\wokwi.wokwi-vscode-3.4.0\dist\extension.js"
$content = Get-Content $path -Raw

$replacements = @(
  @{
    Old = 'binary:Buffer.from(l).buffer'
    New = 'binary:(h=>h.buffer.slice(h.byteOffset,h.byteOffset+h.byteLength))(Buffer.from(l))'
  },
  @{
    Old = 'r.binary=Buffer.from(c).buffer'
    New = 'r.binary=(h=>h.buffer.slice(h.byteOffset,h.byteOffset+h.byteLength))(Buffer.from(c))'
  },
  @{
    Old = 'this.firmware=t.toLowerCase()==="hex"?e.toString("utf-8"):e.buffer'
    New = 'this.firmware=t.toLowerCase()==="hex"?e.toString("utf-8"):e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength)'
  },
  @{
    Old = 'if(i)return i.buffer'
    New = 'if(i)return i.buffer.slice(i.byteOffset,i.byteOffset+i.byteLength)'
  },
  @{
    Old = 'return await(await fetch(e.url)).arrayBuffer()'
    New = 'const t=await fetch(e.url),r=await t.arrayBuffer(),i=new Uint8Array(r);if(i.length>=4&&i[0]===123&&i[1]===34){const n=new TextDecoder().decode(i.slice(0,160));throw new Error(`[Wokwi] JSON resource for ${e.namespace||"default"}/${e.name||"resource"}: ${n}`)}return r'
  },
  @{
    Old = 'get bundleReady(){return this._bundleReady}'
    New = 'get bundleReady(){return!1}'
  },
  @{
    Old = 'i._bundleReady=Object.keys(n).length>0'
    New = 'i._bundleReady=!1'
  },
  @{
    Old = 'this._bundleReady=!0'
    New = 'this._bundleReady=!1'
  },
  @{
    Old = 'd=UpdateService.instance.bundleReady?'' data-offline="1"'':""'
    New = 'd=""'
  }
)

foreach ($replacement in $replacements) {
  $content = $content.Replace($replacement.Old, $replacement.New)
}

Set-Content $path $content

[PSCustomObject]@{
  SliceFix           = $content.Contains('e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength)')
  ChipFix            = $content.Contains('binary:(h=>h.buffer.slice(h.byteOffset,h.byteOffset+h.byteLength))(Buffer.from(l))')
  ResourceGuard      = $content.Contains('JSON resource for')
  BundleDisabled     = $content.Contains('get bundleReady(){return!1}')
  OfflineFlagPresent = $content.Contains('data-offline')
}
