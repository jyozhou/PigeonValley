import { build, context } from 'esbuild'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { promisify } from 'node:util'
import { pathToFileURL } from 'node:url'
import { validateContent } from '../src/content.ts'
import { validateCampaigns } from '../src/campaign.ts'
import { writeSounds } from './sounds.mjs'
import { musicCues, nativeAudioFiles } from '../src/sound-cues.ts'
import { isRecording, recordingIds, recordingPack, recordingPath } from '../src/music-library.ts'
import { chosenMusic, parseMusicProgram } from '../src/music-program.ts'

const target = process.argv[2] ?? 'all'
const serve = process.argv.includes('--serve')
if (!['web', 'wechat', 'all'].includes(target) || (serve && target !== 'web')) {
  throw new Error('Expected web, wechat or all. --serve is only available for web.')
}
validateContent()
validateCampaigns()
const scoreFlag = process.argv.indexOf('--score')
if (scoreFlag !== -1 && (target !== 'wechat' || !process.argv[scoreFlag+1]))
  throw new Error('Use wechat --score <exported music program.json>')
const program = scoreFlag === -1 ? null : parseMusicProgram(JSON.parse(await readFile(process.argv[scoreFlag+1], 'utf8')))

async function pruneOldMusic(out, tracks) {
  const music = out + '/music'
  await mkdir(music, {recursive:true})
  const keep = new Set(tracks.map(recordingPath))
  const packs = new Set(tracks.map(recordingPack))
  for (const pack of await readdir(music, {withFileTypes:true})) {
    if (!pack.isDirectory()) continue
    const directory = music + '/' + pack.name
    for (const file of await readdir(directory, {withFileTypes:true})) {
      if (!file.isFile()) continue
      const path = `music/${pack.name}/${file.name}`
      if ((file.name.endsWith('.mp3') && !keep.has(path)) || (file.name === 'game.js' && !packs.has(pack.name)))
        await rm(out + '/' + path)
    }
    if (!(await readdir(directory)).length) await rmdir(directory)
  }
}

async function prepare(name, out = program ? 'dist/wechat-curated' : `dist/${name}`) {
  const tracks = program ? [...new Set(musicCues.map(cue=>chosenMusic(cue,program)).filter(isRecording))] : recordingIds
  const packs = [...new Set(tracks.map(recordingPack))]
  await mkdir(out, { recursive: true })
  await mkdir(out + '/gallery', { recursive: true })
  if (!serve) await writeSounds(out + '/sound', name !== 'wechat')
  if (name === 'wechat') {
    for (const base of nativeAudioFiles) {
      await copyFile('art/music-core/' + base + '.mp3', out + '/sound/' + base + '.mp3')
      await rm(out + '/sound/' + base + '.wav', {force:true})
    }
  }
  if (program) await pruneOldMusic(out, tracks)
  for (const pack of packs) {
    const dir = `${out}/music/${pack}`
    await mkdir(dir, { recursive: true })
    if (name === 'wechat') await writeFile(dir + '/game.js','// Music subpackage.\n')
  }
  await Promise.all(tracks.map(id => copyFile(`art/music/${id}.mp3`,`${out}/${recordingPath(id)}`)))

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
      entryPoints: { game: 'src/platform/web.ts', index: 'web/index.html', album: 'web/album.ts', soundtrack: 'web/soundtrack.html',
        studio: 'web/workshop.ts', workshop: 'web/workshop.html' },
      loader: { ...options.loader, '.html': 'copy' },
      outdir: out,
    }
  }
  const manifest = JSON.parse(await readFile('wechat/game.json','utf8'))
  manifest.subpackages = packs.map(pack => ({ name: 'score-' + pack, root: `music/${pack}/` }))
  manifest.subpackages.push({ name: 'gallery', root: 'gallery/' })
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
    define: { __PIGEON_SCORE_PROGRAM__: JSON.stringify(program),__PIGEON_PACKED_TRACKS__: JSON.stringify(program?tracks:null) },
    entryPoints: [`src/platform/${name}.ts`],
    outfile: `${out}/game.js`,
  }
}

function previewSounds(out) {
  const generator = resolve('scripts/sounds.mjs')
  const cueFile = resolve('src/sound-cues.ts')
  const catalogFile = resolve('src/music-library.ts')
  const copies = new Map()
  let builtRevision
  return {
    name: 'preview-sounds',
    setup(builder) {
      builder.onLoad({ filter: /[\\/]platform[\\/]audio\.ts$/ }, async ({ path }) => {
        const watchFiles = [generator, resolve('scripts/instrument-tones.mjs'), resolve('src/flight-song.ts'), cueFile, catalogFile]
        try {
          const hash = createHash('sha256')
          for (const input of watchFiles) hash.update(await readFile(input))
          const revision = hash.copy().digest('hex').slice(0, 12)
          if (revision !== builtRevision) {
            await promisify(execFile)(process.execPath, [generator, resolve(out, 'sound')], { windowsHide: true })
            builtRevision = revision
          }
          const catalog = await import(pathToFileURL(catalogFile).href + '?rev=' + revision)
          for (const id of catalog.recordingIds) {
            const file = resolve('art/music', id + '.mp3')
            const stamp = (await stat(file)).mtimeMs
            const destination = catalog.recordingPath(id)
            watchFiles.push(file)
            if (copies.get(destination) !== stamp) {
              await mkdir(dirname(resolve(out, destination)), { recursive: true })
              await copyFile(file, resolve(out, destination))
              copies.set(destination, stamp)
            }
            hash.update(destination + ':' + stamp)
          }
          const assetRevision = hash.digest('hex').slice(0, 12)
          const source = await readFile(path, 'utf8')
          return { contents: `const __PIGEON_AUDIO_REVISION__ = '${assetRevision}'\n${source}`, loader: 'ts', watchFiles }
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
