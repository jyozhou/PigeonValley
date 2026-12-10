import { build, context } from 'esbuild'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, rm, rmdir, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { promisify } from 'node:util'
import { validateContent } from '../src/content.ts'
import { validateCampaigns } from '../src/campaign.ts'
import { writeSounds } from './sounds.mjs'
import { effectCues, nativeMotifs, shotTimbres, shotVariants } from '../src/sound-cues.ts'

const target = process.argv[2] ?? 'all'
const serve = process.argv.includes('--serve')
if (!['web', 'wechat', 'all'].includes(target) || (serve && target !== 'web')) {
  throw new Error('Expected web, wechat or all. --serve is only available for web.')
}
validateContent()
validateCampaigns()
// Discard artwork and cues left by an earlier build in these generated directories.
async function removeRetiredAssets(out) {
  const entries = async dir => {
    try { return await readdir(dir, { withFileTypes: true }) }
    catch (error) { if (error.code === 'ENOENT') return []; throw error }
  }
  const music = out + '/music'
  for (const pack of await entries(music)) {
    if (!pack.isDirectory()) continue
    const dir = music + '/' + pack.name
    for (const file of await entries(dir)) {
      if (file.isFile() && (file.name.endsWith('.mp3') || file.name === 'game.js'))
        await rm(dir + '/' + file.name)
    }
    if (!(await entries(dir)).length) await rmdir(dir)
  }
  if (!(await entries(music)).length) {
    try { await rmdir(music) } catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const gallery = new Set(await readdir('art/gallery'))
  for (const file of await entries(out + '/gallery'))
    if (file.isFile() && /\.(?:png|jpg)$/.test(file.name) && !gallery.has(file.name))
      await rm(out + '/gallery/' + file.name)
  const cues = new Set([...effectCues, ...shotTimbres.flatMap(voice => shotVariants.map(level => `shot-${voice}-${level}`))])
  for (const file of await entries(out + '/sound'))
    if (file.isFile() && /\.(?:wav|mp3)$/.test(file.name) && !cues.has(file.name.slice(0, -4)))
      await rm(out + '/sound/' + file.name)
  for (const file of ['soundtrack.html', 'album.js', 'album.js.map'])
    await rm(out + '/' + file, {force:true})
}

async function prepare(name, out = 'dist/' + name) {
  await removeRetiredAssets(out)
  await mkdir(out, { recursive: true })
  await mkdir(out + '/gallery', { recursive: true })
  if (!serve) await writeSounds(out + '/sound')
  if (name === 'wechat') {
    for (const base of nativeMotifs) {
      await copyFile('art/music-core/' + base + '.mp3', out + '/sound/' + base + '.mp3')
      await rm(out + '/sound/' + base + '.wav', {force:true})
    }
  }
  const options = {
    bundle: true,
    format: 'iife',
    target: 'es2018',
    sourcemap: name === 'web',
    minify: name === 'wechat',
    loader: { '.jpg': 'file', '.png': 'file' },
    assetNames: 'art/[name]',
    plugins: [{
      name: 'chapter-artwork',
      setup(builder) {
        builder.onLoad({ filter: /[\\/]art[\\/]gallery[\\/].*\.(png|jpg)$/ }, async ({path}) => {
          const destination = 'gallery/' + basename(path)
          await copyFile(path, resolve(out, destination))
          return { contents: 'export default ' + JSON.stringify(destination), loader: 'js', watchFiles: [path] }
        })
      },
    }],
  }
  if (name === 'web') {
    return {
      ...options,
      entryPoints: { game: 'src/platform/web.ts', index: 'web/index.html',
        studio: 'web/workshop.ts', workshop: 'web/workshop.html' },
      loader: { ...options.loader, '.html': 'copy' },
      outdir: out,
    }
  }
  const manifest = JSON.parse(await readFile('wechat/game.json','utf8'))
  manifest.subpackages = [{ name: 'gallery', root: 'gallery/' }]
  await writeFile(out + '/gallery/game.js', '// Chapter artwork.\n')
  await writeFile(`${out}/game.json`,JSON.stringify(manifest,null,2)+'\n')
  const config = JSON.parse(await readFile('wechat/project.config.json', 'utf8'))
  const appId = process.env.PIGEON_WECHAT_APPID
  if (appId) {
    if (!/^wx[0-9a-f]{16}$/i.test(appId)) throw new Error('Invalid PIGEON_WECHAT_APPID')
    config.appid = appId
  }
  await writeFile(`${out}/project.config.json`, JSON.stringify(config, null, 2) + '\n')
  return {
    ...options,
    entryPoints: [`src/platform/${name}.ts`],
    outfile: `${out}/game.js`,
  }
}

function previewSounds(out) {
  const generator = resolve('scripts/sounds.mjs')
  const cueFile = resolve('src/sound-cues.ts')
  let builtRevision
  return {
    name: 'preview-sounds',
    setup(builder) {
      builder.onLoad({ filter: /[\\/]platform[\\/]audio\.ts$/ }, async ({ path }) => {
        const watchFiles = [generator, resolve('scripts/instrument-tones.mjs'), cueFile]
        try {
          const hash = createHash('sha256')
          for (const input of watchFiles) hash.update(await readFile(input))
          const revision = hash.digest('hex').slice(0, 12)
          if (revision !== builtRevision) {
            await promisify(execFile)(process.execPath, [generator, resolve(out, 'sound')], { windowsHide: true })
            builtRevision = revision
          }
          const source = await readFile(path, 'utf8')
          return { contents: `const __PIGEON_AUDIO_REVISION__ = '${revision}'\n${source}`, loader: 'ts', watchFiles }
        } catch (error) {
          return { errors: [{ text: error.message }], watchFiles }
        }
      })
    },
  }
}

if (serve) {
  const out = 'dist/web-dev'
  const options = await prepare('web', out)
  const dev = await context({
    ...options,
    define: { __PIGEON_LIVE_PREVIEW__: 'true' },
    plugins: [...options.plugins, previewSounds(out)],
  })
  await dev.watch()
  const { port } = await dev.serve({ host: '127.0.0.1', port: 4173, servedir: out })
  console.log(`鸽谷预览 http://127.0.0.1:${port}`)
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => { await dev.dispose(); process.exit(0) })
  }
} else {
  const targets = target === 'all' ? ['web', 'wechat'] : [target]
  await Promise.all(targets.map(async name => {
    const options = await prepare(name)
    await build(options)
    console.log(options.outfile ?? options.outdir + '/game.js')
  }))
}
