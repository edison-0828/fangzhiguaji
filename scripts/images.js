import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises'
import { basename, join, relative, resolve } from 'node:path'

// Preserve the original sprite keys. Only large opaque background illustrations use lossy WebP.
const keys = {
  battle: [115, 120, 40, 55],
  extras: [130, 130, 52, 72],
  monsters: [115, 120, 45, 64],
  villagers: [110, 110, 60, 80],
}
const backgrounds = new Set(['map', 'town', 'hall', 'floors', 'ranges', 'vista', 'trail'])
const cache = 'node_modules/.cache/eternal-night'
const recipe = await readFile(new URL(import.meta.url))
async function encode(name, source) {
  let image = sharp(source)
  if (keys[name]) {
    const [r, b, g, d] = keys[name]
    const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > r && data[i + 2] > b && data[i + 1] < g && Math.abs(data[i] - data[i + 2]) < d)
        data[i + 3] = 0
    }
    image = sharp(data, { raw: info })
  }
  // Only this strip is sampled by the forest road.
  if (name === 'trail') image = image.extract({ left: 0, top: 943, width: 1254, height: 311 })
  return image
    .webp(
      backgrounds.has(name)
        ? { quality: 94, smartSubsample: true, effort: 4 }
        : { lossless: true, effort: 3 },
    )
    .toBuffer()
}

export function gameImages() {
  const sizes = []
  return {
    name: 'game-images',
    setup(build) {
      build.onResolve({ filter: /\.png$/ }, ({ path, resolveDir }) => ({
        path: relative(process.cwd(), resolve(resolveDir, path)) + '.webp',
        namespace: 'packed',
      }))
      build.onLoad({ filter: /.*/, namespace: 'packed' }, async ({ path }) => {
        const filename = resolve(path.slice(0, -5))
        const name = basename(filename, '.png')
        const source = await readFile(filename)
        const id = createHash('sha256')
          .update(recipe)
          .update(sharp.versions.sharp)
          .update(name)
          .update(source)
          .digest('hex')
        const file = join(cache, id + '.webp')
        let contents
        try {
          contents = await readFile(file)
        } catch (err) {
          if (err.code !== 'ENOENT') throw err
          contents = await encode(name, source)
          await mkdir(cache, { recursive: true })
          const tmp = file + '.' + process.pid + '.tmp'
          await writeFile(tmp, contents)
          await rename(tmp, file)
        }
        sizes.push({ name, original: source.length, packed: contents.length })
        return { contents, loader: 'dataurl', watchFiles: [filename] }
      })
      build.onEnd(() => {
        const mib = (key) => (sizes.reduce((n, item) => n + item[key], 0) / 1048576).toFixed(2)
        console.log(
          sizes.length + ' 张位图 · ' + mib('original') + ' → ' + mib('packed') + ' MiB（内嵌前）',
        )
        if (process.env.ASSET_REPORT) console.table(sizes.sort((a, b) => b.packed - a.packed))
      })
    },
  }
}
