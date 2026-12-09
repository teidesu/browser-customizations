# browser-customizations

Userscripts (`scripts/<name>.user.js`, for Violentmonkey) and userstyles (`styles/<name>.user.{css,less,styl}`, UserCSS for Stylus). Plain files, no build step: the file in the repo is what gets installed.

## Writing

Userscript: standard `==UserScript==` header with `@name`, `@namespace` (`github.com/teidesu/browser-customizations`), `@downloadURL` + `@updateURL` (`https://github.com/teidesu/browser-customizations/raw/main/<path>`), `@version`, `@description`, `@match`, `@grant` (`none` if no GM APIs needed), `@run-at` when not idle.

Userstyle: UserCSS header with `@name`, `@namespace` (same as userscripts), `@updateURL` (same raw URL scheme), `@version`, `@description`. Scope rules with `@-moz-document domain(...)` / `url-prefix(...)` / `regexp(...)`. Prefer `@preprocessor default`; `@var` is fine.

Bump `@version` on every change to an existing file.

Prefer userstyles when CSS alone does the job. Prefer stable selectors (ids, aria/data attributes, roles) over hashed class names; when hashed classes are the only option use `[class^="foo_"]`/`[class*="..."]`.

## Live testing (mandatory)

Always verify in a real browser before reporting done:

```sh
pnpm try <url> scripts/foo.user.js [styles/bar.user.css ...]
```

The browser is Helium (not Chrome for Testing, which many sites block) with real Violentmonkey and Stylus (latest releases, downloaded once into `.extensions/`) and a persistent profile (`.browser-profile/`), configured in `agent-browser.json`, so any `agent-browser` command run from the repo root launches that setup. `pnpm try` downloads the extensions if missing, launches/reuses the default session, installs/updates the given files in the extensions, then opens `<url>`. Rerun after every edit; reinstalling updates in place (matched by `@name` + `@namespace`). Install errors (bad metadata, parse errors) fail the command.

Then inspect with `agent-browser` (load the `agent-browser` skill if unfamiliar):

- `agent-browser console` for script logs, `agent-browser --json errors` for script exceptions (plain `errors` output prints them blank).
- `agent-browser screenshot <path>` then Read it to look at the result. Use the scratchpad dir for screenshots. Check before/after when changing visuals.
- `agent-browser eval '<js>'` for computed styles, DOM checks. It runs in the page world, so script-internal variables may not be visible there; verify via the DOM.
- `agent-browser snapshot` / `click` / `pushstate` to exercise SPA navigation and dynamic content (most sites lazy-render, so test that the script survives re-renders).
- `agent-browser set media dark` to check both color schemes when relevant.

agent-browser needs to run outside the sandbox.

The profile keeps everything installed so far. `pnpm try` also uninstalls entries whose `@namespace` is used by a repo file but whose `@name` no longer exists in the repo (renamed/merged/deleted files). Anything else stale can be removed via the extension UI (`chrome-extension://<id>/manage.html` for Stylus, `.../options/index.html` for Violentmonkey) or by deleting `.browser-profile/`.

Avoid needless reloads on bot-protected sites (Cloudflare challenges kick in fast). If a page needs login or shows a challenge, ask the user to run `! pnpm login <url>`: it closes the automated session and opens Helium on the same profile without automation attached (bot checks like Turnstile fail in the automated window). The user logs in and quits it, then rerun `pnpm try`; the profile keeps the cookies.
