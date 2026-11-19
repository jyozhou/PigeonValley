import { build, context } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { validateContent } from '../src/content.ts'
import { validateCampaigns } from '../src/campaign.ts'
import { writeSounds } from './sounds.mjs'

const target = process.argv[2] ?? 'all'
const serve = process.argv.includes('--serve')
if (!['web', 'wechat', 'all'].includes(target) || (serve && target !== 'web')) {
  throw new Error('Expected web, wechat or all. --serve is only available for web.')
}
validateContent()
validateCampaigns()

async function prepare(name, out = `dist/${name}`) {
  await mkdir(out, { recursive: true })
  await mkdir(out + '/art', { recursive: true })
  await Promise.all(['wind-valley.jpg', 'star-kiln.jpg', 'tide-court.jpg', 'aling-display.png']
    .map(file => copyFile(`art/${file}`, `${out}/art/${file}`)))
  await writeSounds(out + '/sound')

  const options = {
    bundle: true,
    format: 'iife',
    target: 'es2018',
    sourcemap: name === 'web',
    minify: name === 'wechat',
  }
  if (name === 'web') {
    return {
      ...options,
      entryPoints: { game: 'src/platform/web.ts', index: 'web/index.html' },
      loader: { '.html': 'copy' },
      outdir: out,
    }
  }
  await copyFile('wechat/game.json', `${out}/game.json`)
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

if (serve) {
  const out = 'dist/web-dev'
  const dev = await context({
    ...await prepare('web', out),
    banner: { js: "new EventSource('/esbuild').addEventListener('change', () => location.reload());" },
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
    console.log(`dist/${name}/game.js`)
  }))
}
