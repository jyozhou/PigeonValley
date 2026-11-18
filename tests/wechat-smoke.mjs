import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'

const bundle = await readFile('dist/wechat/game.js', 'utf8')
const callbacks = new Map()
const frames = []
const labels = []
const store = new Map()
const canvasContext = {
  fillText: value => labels.push(value),
  createLinearGradient: () => ({ addColorStop() {} }),
}
for (const method of ['fillRect', 'beginPath', 'arc', 'fill', 'stroke', 'moveTo', 'lineTo',
  'setTransform', 'save', 'rect', 'clip', 'restore', 'strokeRect']) {
  canvasContext[method] = () => {}
}
const canvas = { width: 0, height: 0, getContext: () => canvasContext }
const wx = {
  createCanvas: () => canvas,
  getWindowInfo: () => ({ windowWidth: 360, windowHeight: 640, pixelRatio: 2 }),
  getLaunchOptionsSync: () => ({ query: { seed: '123' } }),
  getStorageSync: key => store.get(key),
  setStorageSync: (key, value) => store.set(key, value),
}
for (const method of ['onHide', 'onShow', 'onWindowResize', 'onTouchStart', 'onTouchMove', 'onTouchEnd', 'onTouchCancel']) {
  wx[method] = callback => callbacks.set(method, callback)
}
let now = 0
function boot() {
  callbacks.clear()
  frames.length = 0
  runInNewContext(bundle, { wx, requestAnimationFrame: callback => frames.push(callback), Date: { now: () => now } })
}
boot()

function frame(ms = 17) {
  assert.equal(frames.length, 1)
  now += ms
  labels.length = 0
  frames.shift()()
}

function touch(method, x, y, identifier = 1) {
  callbacks.get(method)({ changedTouches: [{ clientX: x, clientY: y, identifier }] })
}

function press(x, y) {
  touch('onTouchStart', x, y)
  touch('onTouchEnd', x, y)
}

frame()
assert.equal(canvas.width, 720)
assert.equal(canvas.height, 1280)
assert.ok(labels.includes('进入训练房'))
press(180, 416)
frame()
assert.ok(labels.includes('短划起飞'))
touch('onTouchStart', 180, 390)
touch('onTouchMove', 180, 335)
touch('onTouchEnd', 180, 335)
frame()
assert.ok(labels.includes('点射风铃'))
touch('onTouchStart', 180, 390)
frame(350)
callbacks.get('onHide')()
frame(120_000)
assert.deepEqual(labels, [])
callbacks.get('onShow')()
frame()
assert.ok(labels.includes('暂停'))
touch('onTouchEnd', 180, 390)
press(180, 474)
frame()
assert.ok(labels.includes('开始挑战'))
press(180, 476)
frame()
assert.ok(labels.includes('风门'))
assert.equal(JSON.parse(store.get('pigeon-valley.a')).run.room, 'gate')
assert.equal(JSON.parse(store.get('pigeon-valley.a')).run.seed, 123)
for (let index = 0; index < 170 && !labels.includes('打开了风门宝箱'); index++) {
  if (index % 10 === 0) press(230, 310)
  frame()
}
assert.ok(labels.includes('打开了风门宝箱'))
press(180, 383)
frame()
assert.ok(labels.includes('选择下一间房'))
press(180, 383)
frame()
assert.ok(labels.includes('选择下一间房'), 'A repeated reward press must not select a room')
boot()
frame()
assert.ok(labels.includes('继续挑战'))
press(180, 418)
frame()
assert.ok(labels.includes('选择下一间房'))
press(180, 501)
frame()
assert.ok(labels.includes('苇叶笛 · 管乐'))
console.log('微信构建通过入口测试，覆盖触摸、暂停、清房、换装、重启和续玩。')
