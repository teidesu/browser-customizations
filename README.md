# browser-customizations

- `scripts/*.user.js`: install with Violentmonkey (open the raw file URL)
- `styles/*.user.{css,less}`: install with Stylus (open the raw file URL)

Test locally: `pnpm try <url> <files...>` (needs Node 24+ and `agent-browser`). Launches agent-browser (Helium, see `agent-browser.json`) with real Violentmonkey + Stylus and installs the files into them.
