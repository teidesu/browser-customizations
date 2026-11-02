// ==UserScript==
// @name        Fandom TOC scroll spy
// @namespace   github.com/teidesu/browser-customizations
// @version     1.0.0
// @description Highlights the current section in the table of contents
// @match       https://*.fandom.com/wiki/*
// @grant       GM_addStyle
// ==/UserScript==

const toc = document.querySelector('.mw-parser-output > #toc')
if (toc) {
  GM_addStyle(`
    #toc a.toc-spy-active {
      font-weight: 700;
      box-shadow: inset 2px 0 currentColor;
      padding-left: 6px;
    }
  `)

  const entries = [...toc.querySelectorAll('a[href^="#"]')]
    .map((link) => ({ link, target: document.getElementById(decodeURIComponent(link.hash.slice(1))) }))
    .filter((e) => e.target)

  let active = null
  let scheduled = false
  const update = () => {
    scheduled = false
    let current = null
    for (const entry of entries) {
      if (entry.target.getBoundingClientRect().top > 80) break
      current = entry
    }
    if (current === active) return
    active?.link.classList.remove('toc-spy-active')
    current?.link.classList.add('toc-spy-active')
    active = current
    if (!current || toc.scrollHeight <= toc.clientHeight) return
    const linkBox = current.link.getBoundingClientRect()
    const tocBox = toc.getBoundingClientRect()
    if (linkBox.top < tocBox.top || linkBox.bottom > tocBox.bottom) {
      toc.scrollTop += linkBox.top - tocBox.top - tocBox.height / 2
    }
  }

  addEventListener('scroll', () => {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(update)
  }, { passive: true })
  update()
}
