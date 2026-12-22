import { gameImages } from './images.js'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const result = await build({
  entryPoints: ['src/bootstrap.js', 'styles/main.css'],
  outdir: 'dist',
  write: false,
  bundle: true,
  charset: 'utf8',
  target: 'es2020',
  format: 'iife',
  plugins: [gameImages()],
  loader: { '.svg': 'dataurl' },
  logLevel: 'warning',
})
const output = (ext) => result.outputFiles.find((file) => file.path.endsWith(ext)).text
const page = await readFile('src/page.html', 'utf8')
if (!page.includes('<!-- styles -->') || !page.includes('<!-- game -->'))
  throw Error('HTML 模板缺少样式或脚本插槽')
const html = page
  .replace('<!-- styles -->', () => '<style>' + output('.css') + '</style>')
  .replace('<!-- game -->', () => '<script>' + output('.js') + '</script>')
await mkdir('dist', { recursive: true })
await writeFile('dist/index.tmp', html)
await rename('dist/index.tmp', 'dist/index.html')
console.log('已生成 dist/index.html', (Buffer.byteLength(html) / 1048576).toFixed(2), 'MiB')
