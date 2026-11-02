// ==UserScript==
// @name        Fandom TOC scroll spy
// @namespace   github.com/teidesu/browser-customizations
// @version     1.3.0
// @description Highlights the current section in the table of contents
// @match       https://*.fandom.com/wiki/*
// @grant       GM_addStyle
// ==/UserScript==

const toc = document.querySelector('.mw-parser-output > #toc')
if (toc) {
  GM_addStyle(`
    .mw-parser-output > #toc {
      position: relative;
    }
    #toc a.toc-spy-active,
    #toc a.toc-spy-active .tocnumber {
      color: var(--theme-link-color);
    }
    .toc-spy-marker {
      position: absolute;
      left: 0;
      top: 0;
      width: 2px;
      background: var(--theme-link-color);
      transition: transform 150ms ease-out, height 150ms ease-out, opacity 150ms;
      pointer-events: none;
    }
  `)

  const marker = document.createElement('div')
  marker.className = 'toc-spy-marker'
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
    active?.link.classList.remove('toc-spy-active')
    active = current
    if (!current) {
      marker.style.opacity = '0'
      return
    }
    current.link.classList.add('toc-spy-active')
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
