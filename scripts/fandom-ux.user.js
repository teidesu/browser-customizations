// ==UserScript==
// @name        Fandom UX
// @namespace   github.com/teidesu/browser-customizations
// @downloadURL https://github.com/teidesu/browser-customizations/raw/main/scripts/fandom-ux.user.js
// @updateURL   https://github.com/teidesu/browser-customizations/raw/main/scripts/fandom-ux.user.js
// @version     2.3.1
// @description Debloated Fandom wikis: compact layout, TOC sidebar with scroll spy, better search
// @match       https://*.fandom.com/*
// @grant       none
// @inject-into page
// @run-at      document-start
// ==/UserScript==

const RESULTS_PER_PAGE = '100'
const EXTRA_SUGGESTIONS = 15
const THUMBNAIL_SIZE = '96'

const CSS = `
  #global-top-navigation,
  #global-explore-navigation,
  .fandom-community-header__background,
  .community-header-wrapper,
  .page__right-rail,
  .page-side-tools__wrapper,
  .community-navigation__fandom-heart,
  .fandom-sticky-header .global-action__item.register,
  .global-footer,
  .page-footer__trfc-147,
  #articleComments:has([class*="ArticleAnonymousComments_"]),
  #highlight__main-container,
  .notifications-placeholder,
  .spotlight-dot,
  .spotlight-card,
  .table-progress-tracking-anon-header,
  body:has(.global-action__item.sign-in) :is(.page-header__action-button[href="#articleComments"], #collections-save-button) {
    display: none !important;
  }

  body:has(.global-action__item.sign-in) .page-header__actions > .page-header__action-button:not(
    [href="#articleComments"],
    #collections-save-button,
    .page-header__action-button:not([href="#articleComments"], #collections-save-button) ~ *
  )::before {
    display: none !important;
  }

  #community-navigation {
    transform: translateY(100%) !important;
    transition: none !important;
  }

  html {
    scroll-behavior: auto !important;
  }

  body {
    background-color: var(--theme-page-background-color) !important;
  }

  .main-container {
    margin-left: 0 !important;
    width: 100% !important;
  }

  .resizable-container {
    box-sizing: border-box !important;
    width: 100% !important;
    max-width: 1600px !important;
    margin: 0 auto !important;
    padding: 0 16px !important;
  }

  .page {
    display: block !important;
    margin-top: 8px !important;
    padding: 0 !important;
    border-top: none !important;
  }

  .page__main {
    width: auto !important;
    max-width: none !important;
    padding: 12px 20px !important;
    border-radius: 6px !important;
  }

  .page-header {
    margin-bottom: 4px !important;
  }

  .page-header__title {
    font-size: 26px !important;
    line-height: 1.25 !important;
  }

  .page-content {
    line-height: 1.5 !important;
  }

  .page-content p,
  .page-content li {
    line-height: inherit !important;
  }

  .mw-parser-output :is(h1, h2, h3, h4, h5, h6, .mw-headline) {
    scroll-margin-top: 60px;
  }

  .page-content .mw-parser-output :is(p, li, dd, dt, td, th, figcaption, blockquote, .pi-data-value, [role="note"]) a:not(:has(img), #toc a, .mw-editsection a) {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
    text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
  }

  .mw-parser-output > #toc {
    position: relative;
  }

  #toc a.ux-toc-active,
  #toc a.ux-toc-active .tocnumber {
    color: var(--theme-link-color);
  }

  .ux-toc-marker {
    position: absolute;
    left: 0;
    top: 0;
    width: 2px;
    background: var(--theme-link-color);
    transition: transform 150ms ease-out, height 150ms ease-out, opacity 150ms;
    pointer-events: none;
  }

  @media (min-width: 1200px) {
    .page__main:has(.mw-parser-output > #toc) {
      padding-left: 280px !important;
    }

    .mw-parser-output > #toc {
      position: fixed !important;
      top: 58px;
      left: max(32px, calc((100vw - 1600px) / 2 + 32px));
      display: block !important;
      width: 240px !important;
      max-height: calc(100vh - 70px) !important;
      overflow-y: auto !important;
      margin: 0 !important;
      font-size: 13px;
      z-index: 1;
    }
  }

  .search-app__suggestions-box {
    max-height: calc(100vh - 60px);
    overflow-y: auto;
    padding: 6px 8px !important;
  }

  .search-app__suggestion {
    padding: 4px 10px !important;
    font-size: 14px !important;
    line-height: 1.35 !important;
  }

  .search-app__suggestions-list:has([data-ux-thumb]) .search-app__suggestion-link {
    position: relative;
    display: block;
    min-height: 32px;
    padding-left: 42px;
    align-content: center;
  }

  .search-app__suggestions-list:has([data-ux-thumb]) .search-app__suggestion-link::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    width: 32px;
    height: 32px;
    translate: 0 -50%;
    border-radius: 4px;
    background: var(--ux-thumb, none) center / cover no-repeat;
  }

  .unified-search__layout {
    display: grid !important;
    grid-template-columns: 160px minmax(0, 1fr) !important;
    gap: 24px !important;
  }

  .unified-search__layout > * {
    grid-column: auto !important;
    width: auto !important;
    max-width: none !important;
  }

  .unified-search__layout__right-rail,
  .unified-search__result__link {
    display: none !important;
  }

  .unified-search__results {
    display: grid !important;
    grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
    gap: 4px 24px;
  }

  .unified-search__result {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin: 0 !important;
    padding: 6px 0 !important;
  }

  .unified-search__result__header {
    font-size: 15px !important;
    margin: 0 0 2px !important;
  }

  .unified-search__result__content {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    font-size: 13px !important;
    line-height: 1.4 !important;
  }

  .ux-result-thumb {
    flex: none;
    width: 48px;
    height: 48px;
    object-fit: cover;
    border-radius: 4px;
  }

  .ux-result-thumb:not([src]) {
    visibility: hidden;
  }
`

function injectStyle() {
  const style = document.createElement('style')
  style.textContent = CSS
  if (document.documentElement) {
    document.documentElement.append(style)
    return
  }
  new MutationObserver((_, observer) => {
    if (!document.documentElement) return
    observer.disconnect()
    document.documentElement.append(style)
  }).observe(document, { childList: true })
}

function getApiUrl() {
  const scriptPath = window.mw?.config.get('wgScriptPath') ?? location.pathname.match(/^(.*?)\/wiki\//)?.[1] ?? ''
  return new URL(`${scriptPath}/api.php`, location.origin)
}

async function fetchPageImages(requestedTitles) {
  const getBaseTitle = (title) => title.split('/')[0]
  const titles = [...new Set([...requestedTitles, ...requestedTitles.map(getBaseTitle)])]
  const images = new Map()
  for (let i = 0; i < titles.length; i += 50) {
    const url = getApiUrl()
    url.search = new URLSearchParams({
      action: 'query',
      prop: 'pageimages',
      piprop: 'thumbnail',
      pithumbsize: THUMBNAIL_SIZE,
      pilimit: '50',
      titles: titles.slice(i, i + 50).join('|'),
      redirects: '1',
      format: 'json',
      formatversion: '2',
    })
    const data = await originalFetch(url).then((r) => r.json()).catch(() => null)
    if (!data?.query) continue
    const aliases = new Map()
    for (const { from, to } of [...(data.query.normalized ?? []), ...(data.query.redirects ?? [])]) {
      aliases.set(to, [...(aliases.get(to) ?? []), from, ...(aliases.get(from) ?? [])])
    }
    for (const page of data.query.pages ?? []) {
      if (!page.thumbnail) continue
      for (const title of [page.title, ...(aliases.get(page.title) ?? [])]) images.set(title, page.thumbnail.source)
    }
  }
  for (const title of requestedTitles) {
    const baseImage = images.get(getBaseTitle(title))
    if (!images.has(title) && baseImage) images.set(title, baseImage)
  }
  return images
}

function getLinkTitle(link) {
  const index = link.pathname.indexOf('/wiki/')
  return index === -1 ? null : decodeURIComponent(link.pathname.slice(index + 6)).replaceAll('_', ' ')
}

const suggestionImages = new Map()
const suggestionRedirects = new Map()

function applySuggestionImages() {
  for (const link of document.querySelectorAll('.search-app__suggestion-link')) {
    const isQueryResult = !link.closest('.search-app__suggestions-list')?.previousElementSibling?.matches('.search-app__heading')
    const title = getLinkTitle(link)
    const image = isQueryResult && (suggestionImages.get(title) ?? suggestionImages.get(suggestionRedirects.get(title)))
    if (image) {
      link.style.setProperty('--ux-thumb', `url("${image}")`)
      link.dataset.uxThumb = ''
    } else {
      link.style.removeProperty('--ux-thumb')
      delete link.dataset.uxThumb
    }
  }
}

async function addSuggestions(responsePromise, query, signal) {
  const apiUrl = getApiUrl()
  apiUrl.search = new URLSearchParams({
    action: 'query',
    list: 'prefixsearch',
    pssearch: query,
    pslimit: String(EXTRA_SUGGESTIONS),
    format: 'json',
  })
  const extraPromise = originalFetch(apiUrl, { signal }).then((r) => r.json()).catch(() => null)

  const response = await responsePromise
  const data = await response.clone().json().catch(() => null)
  const extra = await extraPromise
  if (!Array.isArray(data?.suggestions)) return response

  for (const { title } of extra?.query?.prefixsearch ?? []) {
    if (!data.suggestions.includes(title)) data.suggestions.push(title)
  }
  for (const [from, to] of Object.entries(data.redirects ?? {})) suggestionRedirects.set(from, to)
  for (const [title, id] of Object.entries(data.ids ?? {})) {
    if (data.images?.[id]) suggestionImages.set(title, data.images[id])
  }
  const missing = data.suggestions.filter((title) => !suggestionImages.has(title))
  if (missing.length) {
    fetchPageImages(missing).then((images) => {
      for (const [title, image] of images) suggestionImages.set(title, image)
      applySuggestionImages()
    })
  }

  return new Response(JSON.stringify(data), {
    status: response.status,
    statusText: response.statusText,
    headers: { 'content-type': 'application/json' },
  })
}

const originalFetch = window.fetch
window.fetch = function (input, init) {
  const response = originalFetch.call(this, input, init)
  const params = new URL(input instanceof Request ? input.url : String(input), location.href).searchParams
  if (params.get('controller') !== 'UnifiedSearchSuggestions') return response
  return addSuggestions(response, params.get('query') ?? '', init?.signal)
}

function setupTocSpy() {
  const toc = document.querySelector('.mw-parser-output > #toc')
  if (!toc) return

  const marker = document.createElement('div')
  marker.className = 'ux-toc-marker'
  marker.style.opacity = '0'
  toc.append(marker)

  const entries = [...toc.querySelectorAll('a[href^="#"]')]
    .map((link) => ({ link, target: document.getElementById(decodeURIComponent(link.hash.slice(1))) }))
    .filter((e) => e.target)

  const findCurrentEntry = () => {
    const maxScroll = document.documentElement.scrollHeight - innerHeight
    const zone = Math.min(innerHeight, maxScroll)
    const progress = zone > 0 ? Math.min(1, Math.max(0, 1 - (maxScroll - scrollY) / zone)) : 0
    const threshold = 80 + (innerHeight - 80) * progress
    let current = entries[0] ?? null
    for (const entry of entries) {
      if (entry.target.getBoundingClientRect().top > threshold) break
      current = entry
    }
    return current
  }

  const findHashEntry = () => {
    const id = decodeURIComponent(location.hash.slice(1))
    return entries.find((e) => e.target.id === id) ?? null
  }

  let pinned = findHashEntry()
  let active = null
  let scheduled = false
  const update = () => {
    scheduled = false
    const current = pinned ?? findCurrentEntry()
    if (current === active) return
    active?.link.classList.remove('ux-toc-active')
    active = current
    if (!current) {
      marker.style.opacity = '0'
      return
    }
    current.link.classList.add('ux-toc-active')
    marker.style.opacity = '1'
    marker.style.transform = `translateY(${current.link.offsetTop}px)`
    marker.style.height = `${current.link.offsetHeight}px`

    if (toc.scrollHeight <= toc.clientHeight) return
    const linkBox = current.link.getBoundingClientRect()
    const tocBox = toc.getBoundingClientRect()
    if (linkBox.top < tocBox.top || linkBox.bottom > tocBox.bottom) {
      toc.scrollTo({ top: toc.scrollTop + linkBox.top - tocBox.top - tocBox.height / 2, behavior: 'instant' })
    }
  }

  const scheduleUpdate = () => {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(update)
  }

  for (const type of ['wheel', 'touchmove', 'keydown', 'mousedown']) {
    addEventListener(type, () => {
      pinned = null
    }, { passive: true, capture: true })
  }
  toc.addEventListener('click', (e) => {
    pinned = entries.find((entry) => entry.link === e.target.closest('a')) ?? pinned
    scheduleUpdate()
  })
  addEventListener('hashchange', () => {
    pinned = findHashEntry()
    scheduleUpdate()
  })
  addEventListener('scroll', scheduleUpdate, { passive: true })
  update()
}

async function addResultThumbnails() {
  const pending = new Map()
  for (const title of document.querySelectorAll('.unified-search__result__title')) {
    const img = document.createElement('img')
    img.className = 'ux-result-thumb'
    img.loading = 'lazy'
    img.alt = ''
    img.addEventListener('error', () => img.removeAttribute('src'), { once: true })
    if (title.dataset.thumbnail) img.src = title.dataset.thumbnail
    else if (title.dataset.title) pending.set(title.dataset.title, img)
    title.closest('.unified-search__result').prepend(img)
  }
  if (!pending.size) return
  const images = await fetchPageImages([...pending.keys()])
  for (const [title, img] of pending) {
    const image = images.get(title)
    if (image) img.src = image
  }
}

const PROGRESS_CHECKBOX_SELECTOR = '.table-progress-checkbox-cell input[type="checkbox"][data-table-id][data-tpt-row-id]'

const isLoggedOut = () => !window.mw?.config.get('wgUserName')
const getProgressKey = (input) => `ux-progress:${input.dataset.tableId}:${input.dataset.tptRowId}`

function setProgressChecked(input, checked) {
  const cell = input.closest('.table-progress-checkbox-cell')
  input.checked = checked
  cell.dataset.sortValue = checked ? '1' : '0'
  // jquery.tablesorter reads jQuery's data cache, which Fandom also writes
  window.jQuery?.(cell).data('sortValue', Number(checked))
}

function restoreProgressCheckbox(input) {
  const checked = localStorage.getItem(getProgressKey(input)) === '1'
  const sortValue = checked ? '1' : '0'
  if (input.checked !== checked || input.closest('.table-progress-checkbox-cell').dataset.sortValue !== sortValue) {
    setProgressChecked(input, checked)
  }
}

function restoreLocalProgress() {
  if (!isLoggedOut()) return
  for (const input of document.querySelectorAll(PROGRESS_CHECKBOX_SELECTOR)) restoreProgressCheckbox(input)
}

function interceptProgressEvent(event) {
  if (!event.target.closest?.('.table-progress-checkbox-cell') || !isLoggedOut()) return
  event.stopImmediatePropagation()
  if (event.type !== 'change' || !event.target.matches(PROGRESS_CHECKBOX_SELECTOR)) return

  const key = getProgressKey(event.target)
  const checked = event.target.checked
  if (checked) localStorage.setItem(key, '1')
  else localStorage.removeItem(key)
  for (const input of document.querySelectorAll(PROGRESS_CHECKBOX_SELECTOR)) {
    if (getProgressKey(input) === key) setProgressChecked(input, checked)
  }
}

injectStyle()

for (const type of ['click', 'change', 'input']) addEventListener(type, interceptProgressEvent, true)

new MutationObserver((records) => {
  if (!isLoggedOut()) return
  for (const { target } of records) {
    const input = target.matches('.table-progress-checkbox-cell') && target.querySelector(PROGRESS_CHECKBOX_SELECTOR)
    if (input) restoreProgressCheckbox(input)
  }
}).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-sort-value'] })

if (/\/wiki\/Special:Search$/.test(location.pathname)) {
  const url = new URL(location.href)
  if (!url.searchParams.has('limit')) {
    url.searchParams.set('limit', RESULTS_PER_PAGE)
    location.replace(url)
  }
}

let suggestionImagesScheduled = false
new MutationObserver(() => {
  if (suggestionImagesScheduled) return
  suggestionImagesScheduled = true
  requestAnimationFrame(() => {
    suggestionImagesScheduled = false
    applySuggestionImages()
  })
}).observe(document, { childList: true, subtree: true })

function addPrerenderRules() {
  if (!HTMLScriptElement.supports?.('speculationrules')) return
  const script = document.createElement('script')
  script.type = 'speculationrules'
  script.textContent = JSON.stringify({
    prerender: [{
      where: {
        and: [
          { href_matches: '/wiki/*', relative_to: 'document' },
          { not: { selector_matches: 'a[href*="?"], a[href*="Special:"], a[href^="#"], a.new' } },
        ],
      },
      eagerness: 'moderate',
    }],
  })
  document.head.append(script)
}

function setupPage() {
  addPrerenderRules()
  setupTocSpy()
  addResultThumbnails()
  restoreLocalProgress()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupPage, { once: true })
else setupPage()
