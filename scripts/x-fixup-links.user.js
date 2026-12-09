// ==UserScript==
// @name        X Fixup Links
// @namespace   github.com/teidesu/browser-customizations
// @downloadURL https://github.com/teidesu/browser-customizations/raw/main/scripts/x-fixup-links.user.js
// @updateURL   https://github.com/teidesu/browser-customizations/raw/main/scripts/x-fixup-links.user.js
// @version     1.0.1
// @description X: "Copy link" copies fixupx.com links without a/s params
// @match       https://x.com/*
// @grant       none
// @inject-into page
// @run-at      document-start
// ==/UserScript==

function rewriteUrl(text) {
  const url = URL.parse(text)
  if (url?.hostname !== 'x.com' && url?.hostname !== 'twitter.com') return text
  url.hostname = 'fixupx.com'
  url.searchParams.delete('a')
  url.searchParams.delete('s')
  return url.href
}

const writeText = navigator.clipboard.writeText.bind(navigator.clipboard)
navigator.clipboard.writeText = (text) => writeText(rewriteUrl(text))

document.addEventListener('copy', (e) => {
  const text = getSelection().toString()
  const fixed = rewriteUrl(text)
  if (fixed === text) return
  e.clipboardData.setData('text/plain', fixed)
  e.preventDefault()
})
