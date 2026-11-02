import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const extensions = [
  { name: 'Violentmonkey', repo: 'violentmonkey/violentmonkey', asset: /^Violentmonkey-mv3-.*\.zip$/ },
  { name: 'Stylus', repo: 'openstyles/stylus', asset: /^stylus-chrome-mv3-.*\.zip$/ },
]

const [url, ...files] = process.argv.slice(2)
const styles = files.filter((f) => /\.user\.(css|less|styl)$/.test(f))
const scripts = files.filter((f) => f.endsWith('.user.js'))
if (!url || !files.length || styles.length + scripts.length !== files.length) {
  console.error('usage: pnpm try <url> <file.user.js|file.user.{css,less,styl}>...')
  process.exit(1)
}

function runAgentBrowser(args: string[], input?: string) {
  const res = spawnSync('agent-browser', args, { input, encoding: 'utf8' })
  if (res.status !== 0) throw new Error(`agent-browser ${args.join(' ').slice(0, 200)}\n${res.stdout}${res.stderr}`)
  return res.stdout.trim()
}

function evaluateInPage(js: string) {
  return JSON.parse(runAgentBrowser(['eval', '--stdin'], js))
}

async function downloadExtension({ name, repo, asset }: (typeof extensions)[number]) {
  const dir = join(root, '.extensions', name)
  if (existsSync(dir)) return dir

  const release = await (await fetch(`https://api.github.com/repos/${repo}/releases/latest`)).json()
  const file = release.assets?.find((a: { name: string }) => asset.test(a.name))
  if (!file) throw new Error(`${repo}: no release asset matching ${asset}`)
  const res = await fetch(file.browser_download_url)
  if (!res.ok) throw new Error(`${file.browser_download_url}: HTTP ${res.status}`)

  await mkdir(join(root, '.extensions'), { recursive: true })
  const tmp = await mkdtemp(join(root, '.extensions', `.${name}-`))
  try {
    await writeFile(join(tmp, 'ext.zip'), Buffer.from(await res.arrayBuffer()))
    const unzip = spawnSync('unzip', ['-q', join(tmp, 'ext.zip'), '-d', join(tmp, 'ext')], { stdio: 'inherit' })
    if (unzip.status !== 0) throw new Error(`unzip failed for ${file.name}`)
    await rename(join(tmp, 'ext'), dir)
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
  console.log(`downloaded ${name} ${release.tag_name}`)
  return dir
}

function prepareExtensions(): Record<string, string> | null {
  runAgentBrowser([...launchArgs, 'open', 'chrome://extensions'])
  return evaluateInPage(`(async () => {
    const infos = await chrome.developerPrivate.getExtensionsInfo()
    const ids = {}
    for (const name of ${JSON.stringify(extensions.map((e) => e.name))}) {
      const info = infos.find((i) => i.name === name && i.state === 'ENABLED')
      if (!info) return null
      if (info.userScriptsAccess?.isEnabled && !info.userScriptsAccess.isActive) {
        await chrome.developerPrivate.updateExtensionConfiguration({ extensionId: info.id, userScriptsAccess: true })
      }
      ids[name] = info.id
    }
    return ids
  })()`)
}

const extensionDirs = await Promise.all(extensions.map(downloadExtension))
const launchArgs = ['--profile', join(root, '.browser-profile'), ...extensionDirs.flatMap((d) => ['--extension', d])]
let ids = prepareExtensions()
if (!ids) {
  runAgentBrowser(['close'])
  ids = prepareExtensions()
  if (!ids) throw new Error('extensions failed to load, check chrome://extensions')
}

if (styles.length) {
  runAgentBrowser(['open', `chrome-extension://${ids.Stylus}/manage.html`])
  for (const file of styles) {
    const sourceCode = await readFile(file, 'utf8')
    console.log(evaluateInPage(`API.usercss.install({ sourceCode: ${JSON.stringify(sourceCode)} }).then((s) => 'Stylus: installed ' + s.name)`))
  }
}

if (scripts.length) {
  runAgentBrowser(['open', `chrome-extension://${ids.Violentmonkey}/options/index.html`])
  for (const file of scripts) {
    const code = await readFile(file, 'utf8')
    console.log(evaluateInPage(`chrome.runtime.sendMessage({ cmd: 'ParseScript', data: { code: ${JSON.stringify(code)} } })
      .then((r) => ['Violentmonkey: ' + r.update.message + ' ' + r.update.meta.name, ...(r.errors ?? [])].join('\\n'))`))
  }
}

console.log(runAgentBrowser(['open', url]))
