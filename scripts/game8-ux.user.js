// ==UserScript==
// @name        Game8 UX
// @namespace   github.com/teidesu/browser-customizations
// @version     1.0.0
// @description Game8 guides: debloat, wider and denser article layout, sticky table of contents
// @match       https://game8.co/*
// @grant       GM_addStyle
// @run-at      document-start
// ==/UserScript==

GM_addStyle(`
  :root {
    .p-archiveContent__side > :not(.ux-toc),
    .drawer_survey,
    .a-announce,
    .a-outline,
    .archive-style-wrapper > figure.a-figure:first-child,
    .p-archiveHeader__buttons,
    .p-archiveContent__main > .track_mario,
    .p-archiveContent__main > .c-container--top20,
    .p-archiveContent__main > .c-container:has(.c-authorProfile, [class*="author"]),
    .p-archiveFeedback,
    .p-archiveBreadcrumb,
    .l-footerGame {
      display: none !important;
    }

    .p-archiveBody__container {
      width: auto;
      max-width: 1600px;
    }
    .p-archiveBody__main {
      flex: 1 1 auto;
      width: auto;
      min-width: 0;
    }
    .p-archiveContent__container {
      max-width: none;
    }
    .p-archiveContent__main {
      flex: 1 1 auto;
      min-width: 0;
      max-width: none;
    }
    .p-archiveContent__side {
      flex: none;
      min-width: 240px;
      max-width: 240px;
    }

    .p-rootHeaderWrapper.fixed .p-rootHeader__catch {
      box-sizing: border-box;
      max-width: 1600px;
      padding: 0 12px;
    }

    .p-archiveHeader__content {
      display: flex;
      flex-direction: row;
      gap: 16px;
      margin-top: 4px;
      font-size: 13px;
      opacity: 0.7;
    }
    .p-archiveHeader__content > * {
      width: auto;
    }
    .p-archiveHeader__content * {
      font-size: inherit;
    }
    .p-archiveHeader__title {
      margin-bottom: 0;
    }

    .archive-style-wrapper :is(.a-header--2, .a-header--3, .a-header--4) {
      clear: both;
      scroll-margin-top: 64px;
    }
    .archive-style-wrapper .a-header--2 {
      margin: 24px 0 12px;
    }
    .archive-style-wrapper :is(.a-header--3, .a-header--4) {
      margin: 16px 0 8px;
    }
    .archive-style-wrapper > :is(table, .a-table, div:not(.imageLink)) {
      clear: both;
    }
    .archive-style-wrapper > :is(figure.a-figure, .imageLink):has(+ p.a-paragraph) {
      float: right;
      clear: right;
      width: 45%;
      margin: 0 0 12px 16px;
    }
    .archive-style-wrapper > p.a-paragraph:has(> a.a-btn:only-child) {
      display: flow-root;
    }
    .archive-style-wrapper a.a-btn {
      display: inline-block;
      width: auto;
      min-height: 0;
      padding: 2px 14px;
      font-size: 13px;
    }

    .ux-toc {
      position: sticky;
      top: 64px;
      max-height: calc(100vh - 72px);
      overflow-y: auto;
      font-size: 13px;
      line-height: 1.35;
    }
    .ux-toc a {
      display: block;
      padding: 3px 8px;
      border-left: 2px solid transparent;
      color: inherit;
      opacity: 0.75;
    }
    .ux-toc a:hover {
      opacity: 1;
    }
    .ux-toc a.ux-toc__h3 {
      padding-left: 20px;
    }
    .ux-toc a.ux-toc--active {
      border-left-color: currentColor;
      opacity: 1;
    }
  }
`)

function addToc() {
  const side = document.querySelector('.p-archiveContent__side')
  const headings = [...document.querySelectorAll('.archive-style-wrapper > :is(h2, h3)[id]')]
  if (!side || !headings.length) return

  const toc = document.createElement('nav')
  toc.className = 'ux-toc'
  const links = headings.map((heading) => {
    const link = document.createElement('a')
    link.href = `#${heading.id}`
    link.textContent = heading.textContent.trim()
    link.className = `ux-toc__${heading.tagName.toLowerCase()}`
    return link
  })
  toc.append(...links)
  side.prepend(toc)

  let active = null
  let frame = 0
  const update = () => {
    frame = 0
    const remaining = document.documentElement.scrollHeight - innerHeight - scrollY
    const threshold = 80 + (innerHeight - 80) * Math.max(0, 1 - remaining / innerHeight)
    let index = 0
    headings.forEach((heading, i) => {
      if (heading.getBoundingClientRect().top < threshold) index = i
    })
    if (links[index] === active) return
    active?.classList.remove('ux-toc--active')
    active = links[index]
    active.classList.add('ux-toc--active')
    const linkRect = active.getBoundingClientRect()
    const tocRect = toc.getBoundingClientRect()
    if (linkRect.top < tocRect.top || linkRect.bottom > tocRect.bottom) active.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(update) }, { passive: true })
  update()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addToc, { once: true })
else addToc()
