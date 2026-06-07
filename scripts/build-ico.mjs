import toIco from 'to-ico'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const resDir = resolve('resources')
const sizes = [16, 24, 32, 48, 64, 128, 256]

const buffers = await Promise.all(
  sizes.map(async (s) => readFile(resolve(resDir, `icon-${s}.png`)))
)

const ico = await toIco(buffers)
const outPath = resolve(resDir, 'icon.ico')
await writeFile(outPath, ico)
console.log(`icon.ico gerado: ${ico.length} bytes em ${outPath}`)
