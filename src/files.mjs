import crypto from 'node:crypto'
import fs from 'node:fs'
import { dirname, join } from 'node:path'

export function digest(value) {
  if (typeof value === 'string') {
    return crypto.createHash('sha256').update(value).digest('hex')
  }
  const stringified = JSON.stringify(value)
  return crypto.createHash('sha256').update(stringified).digest('hex')
}

export function load(path) {
  try {
    const content = fs.readFileSync(path, 'utf8')
    return JSON.parse(content)
  } catch (err) {
    if (err.code === 'ENOENT') {
      return undefined
    }
    throw err
  }
}

export function writeAtomic(path, value) {
  const dir = dirname(path)
  const name = crypto.randomUUID()
  const tmp = join(dir, `.${name}`)

  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  try {
    fs.writeFileSync(tmp, JSON.stringify(value) + '\n', { mode: 0o600, flag: 'wx', flush: true })
    fs.renameSync(tmp, path)
  } finally {
    fs.rmSync(tmp, { force: true })
  }
}

export function event(file, fields) {
  const row = { ...fields, at: new Date().toISOString() }
  fs.appendFileSync(file, JSON.stringify(row) + '\n', { mode: 0o600, flush: true })
}
