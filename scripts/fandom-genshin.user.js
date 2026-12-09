// ==UserScript==
// @name        Fandom Genshin
// @namespace   github.com/teidesu/browser-customizations
// @downloadURL https://github.com/teidesu/browser-customizations/raw/main/scripts/fandom-genshin.user.js
// @updateURL   https://github.com/teidesu/browser-customizations/raw/main/scripts/fandom-genshin.user.js
// @version     1.0.1
// @description Genshin Impact Fandom wiki: links to matching Game8 guides and HoYoWiki entries, quick searches
// @match       https://genshin-impact.fandom.com/wiki/*
// @grant       GM_xmlhttpRequest
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_addStyle
// @connect     game8.co
// @connect     sg-act-public-api.hoyolab.com
// @run-at      document-start
// ==/UserScript==

const FOUND_TTL = 7 * 24 * 60 * 60 * 1000
const NOT_FOUND_TTL = 60 * 60 * 1000
const ARTICLE_SELECTOR = 'body.ns-0.action-view:not(.mainpage)'
const BAR_HEIGHT = '28px'

GM_addStyle(`
  ${ARTICLE_SELECTOR} .page-header::after {
    content: "";
    display: block;
    height: ${BAR_HEIGHT};
  }
  .page-header:has(> .ux-genshin-links)::after {
    content: none !important;
  }
  .ux-genshin-links {
    display: flex;
    align-items: center;
    gap: 16px;
    height: ${BAR_HEIGHT};
    overflow-x: auto;
    scrollbar-width: none;
    font-size: 13px;
    line-height: 1.4;
    white-space: nowrap;
  }
  .ux-genshin-links__group {
    display: flex;
    flex: none;
    align-items: center;
    gap: 6px;
  }
  .ux-genshin-links__label {
    font-weight: 600;
    opacity: 0.7;
  }
  .ux-genshin-chip {
    flex: none;
    box-sizing: border-box;
    padding: 1px 10px;
    overflow: hidden;
    border: 1px solid var(--theme-border-color);
    border-radius: 999px;
    color: var(--theme-link-color);
    text-overflow: ellipsis;
  }
  .ux-genshin-chip--match {
    width: 200px;
  }
  a.ux-genshin-chip:hover {
    border-color: var(--theme-link-color);
    text-decoration: none;
  }
  .ux-genshin-chip--muted {
    border-style: dashed;
    color: inherit;
    opacity: 0.6;
  }
`)

const normalize = (text) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim()
const toWords = (text) => normalize(text).split(/[^a-z0-9]+/).filter(Boolean).map((w) => w.replace(/s$/, ''))

function request(details) {
  return new Promise((resolve, reject) => {
    GM_xmlhttpRequest({ timeout: 15000, ...details, onload: resolve, onerror: reject, ontimeout: reject })
  })
}

function parseJson(res) {
  return typeof res.response === 'string' ? JSON.parse(res.response) : res.response
}

function getFreshCache(key) {
  const hit = GM_getValue(key)
  return hit && Date.now() - hit.at < (hit.value ? FOUND_TTL : NOT_FOUND_TTL) ? hit : null
}

async function resolveAndCache(key, resolve) {
  const value = await resolve()
  GM_setValue(key, { at: Date.now(), value })
  return value
}

async function findGame8Guide(name) {
  const res = await request({
    url: `https://game8.co/api/suggestions?game_id=1032&search=${encodeURIComponent(name)}`,
    responseType: 'json',
  })
  const data = parseJson(res)
  if (res.status !== 200 || !Array.isArray(data?.archives)) throw new Error(`game8 suggestions: HTTP ${res.status}`)

  const query = normalize(name)
  const rank = (title) => {
    const rest = normalize(title).slice(query.length)
    if (/^ best\b/.test(rest)) return 0
    if (/event|banner|fan art|debut|contest/.test(rest)) return 2
    return 1
  }
  const candidates = data.archives
    .map((archive) => ({
      url: `https://game8.co/games/Genshin-Impact/archives/${archive.id}`,
      title: archive.title.replace(/\s*\|\s*Genshin Impact\s*$/, '').trim(),
    }))
    .filter(({ title }) => normalize(title) === query || normalize(title).startsWith(`${query} `))
    .sort((a, b) => rank(a.title) - rank(b.title))
  return candidates[0] ?? null
}

async function findHoyowikiEntry(name, categories) {
  const res = await request({
    url: `https://sg-act-public-api.hoyolab.com/hoyowiki/genshin/wapi/search?keyword=${encodeURIComponent(name)}`,
    headers: { 'Referer': 'https://wiki.hoyolab.com/', 'x-rpc-language': 'en-us' },
    responseType: 'json',
  })
  const data = parseJson(res)
  if (data?.retcode !== 0) throw new Error(`hoyowiki search: ${data?.message ?? `HTTP ${res.status}`}`)

  const query = normalize(name)
  const categoryWords = new Set(categories.flatMap(toWords))
  const getSections = (entry) => [entry.menu?.name, ...(entry.menu?.sub_menus ?? []).map((m) => m.name)].filter(Boolean)
  const getScore = (entry) => getSections(entry).flatMap(toWords).filter((w) => categoryWords.has(w)).length

  let best = null
  for (const entry of data.data?.list ?? []) {
    if (normalize(entry.name) !== query) continue
    if (!best || getScore(entry) > getScore(best)) best = entry
  }
  if (!best) return null
  return {
    url: `https://wiki.hoyolab.com/pc/genshin/entry/${best.entry_page_id}`,
    title: `${best.name} · ${getSections(best).at(-1) ?? ''}`,
  }
}

function createChip(text, href, modifiers = []) {
  const chip = document.createElement(href ? 'a' : 'span')
  chip.className = ['ux-genshin-chip', ...modifiers.map((m) => `ux-genshin-chip--${m}`)].join(' ')
  chip.textContent = text
  chip.title = text
  if (href) {
    chip.href = href
    chip.target = '_blank'
    chip.rel = 'noopener'
  }
  return chip
}

function createMatchChip(match) {
  return match ? createChip(match.title, match.url, ['match']) : createChip('no match', null, ['match', 'muted'])
}

function createMatchSlot(key, resolve) {
  const cached = getFreshCache(key)
  if (cached) return createMatchChip(cached.value)

  const placeholder = createChip('…', null, ['match', 'muted'])
  resolveAndCache(key, resolve).then(
    (match) => placeholder.replaceWith(createMatchChip(match)),
    (error) => {
      console.warn('[fandom-genshin]', error)
      placeholder.replaceWith(createChip('lookup failed', null, ['match', 'muted']))
    },
  )
  return placeholder
}

function createGroup(label, ...chips) {
  const group = document.createElement('span')
  group.className = 'ux-genshin-links__group'
  const labelEl = document.createElement('span')
  labelEl.className = 'ux-genshin-links__label'
  labelEl.textContent = label
  group.append(labelEl, ...chips)
  return group
}

function addLinksBar() {
  const header = document.querySelector('.page-header')
  const pageTitle = header?.querySelector('.page-header__title')?.textContent.trim()
  if (!header || !pageTitle || !document.body.matches(ARTICLE_SELECTOR)) return

  const name = pageTitle.split('/')[0].replace(/\s*\([^)]*\)$/, '')
  const categories = [...document.querySelectorAll('.page-footer__categories a, .page-header__categories a')]
    .filter((a) => a.href.includes('Category:'))
    .map((a) => a.textContent.trim())

  const bar = document.createElement('div')
  bar.className = 'ux-genshin-links'
  bar.append(
    createGroup(
      'Search',
      createChip('Game8', `https://game8.co/games/Genshin-Impact/search?q=${encodeURIComponent(name)}`),
      createChip('HoYoLAB', `https://www.hoyolab.com/search?keyword=${encodeURIComponent(name)}`),
      createChip('YouTube', `https://www.youtube.com/results?search_query=${encodeURIComponent(`genshin impact ${name}`)}`),
      createChip('Google', `https://www.google.com/search?q=${encodeURIComponent(`genshin impact ${name}`)}`),
    ),
    createGroup('Game8', createMatchSlot(`game8:${name}`, () => findGame8Guide(name))),
    createGroup('HoYoWiki', createMatchSlot(`hoyowiki:${pageTitle}`, () => findHoyowikiEntry(name, categories))),
  )
  header.append(bar)
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addLinksBar, { once: true })
else addLinksBar()
