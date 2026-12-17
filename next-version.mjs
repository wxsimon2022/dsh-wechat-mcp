import { pathToFileURL } from 'node:url'

export function nextVersion(version) {
  const match = /^(0|[1-9]\d*)\.(\d)\.(0|[1-9]\d?)$/.exec(version)
  if (!match) throw new Error('需要正式版本号，第二位范围 0–9，第三位范围 0–99')
  const next = Number(match[2]) * 100 + Number(match[3]) + 1
  const major = BigInt(match[1]) + BigInt(Math.floor(next / 1000))
  return [major, Math.floor(next / 100) % 10, next % 100].join('.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(nextVersion(process.argv[2]))
}
