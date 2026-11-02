import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const root = join(import.meta.dirname, '..')
const url = process.argv[2]
if (!url) {
  console.error('usage: pnpm login <url>')
  process.exit(1)
}

const config = JSON.parse(await readFile(join(root, 'agent-browser.json'), 'utf8'))
const extensions = config.extensions.map((e: string) => resolve(root, e)).join(',')

spawnSync('agent-browser', ['close'], { cwd: root })
console.log('log in, then quit the browser (cmd+q) to continue')
const res = spawnSync(config.executablePath, [
  `--user-data-dir=${resolve(root, config.profile)}`,
  // agent-browser launches with these, cookies are encrypted with a different key without them
  '--password-store=basic',
  '--use-mock-keychain',
  `--load-extension=${extensions}`,
  '--no-first-run',
  '--no-default-browser-check',
  url,
], { stdio: 'inherit' })
process.exit(res.status ?? 1)
