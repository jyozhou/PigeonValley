export const audioLevels = [
  { name: '轻声', gain: .45 },
  { name: '标准', gain: 1 },
  { name: '响亮', gain: 1.32 },
] as const

export const normalLevel = 1
export function readLevel(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < audioLevels.length
    ? value : normalLevel
}
