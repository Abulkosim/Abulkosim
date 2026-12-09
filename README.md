<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/apps-dark.svg" />
  <img src="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/apps-light.svg" alt="Apps: Margin, Claude Code and Codex usage limits across accounts. Wick, keeps your computer awake. Counterpart, lets your AI agent talk to someone else's AI agent. Stet, a daily briefing for people who build with AI. Tonearm, a mini player for the Spotify desktop app in the menu bar. Weir, internet speed and connection checks from the menu bar. With downloads, stars and the last release of each." width="840" />
</picture>
<a href="https://github.com/Abulkosim/typeprose">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/typeprose-dark.svg" />
  <img src="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/typeprose-light.svg" alt="typeprose: typing practice on real prose from public-domain books, showing today's passage mid-run" width="840" />
</picture>
</a>
<a href="https://github.com/Abulkosim/earthrise">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/earthrise-dark.svg" />
  <img src="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/earthrise-light.svg" alt="Earthrise: sunlight, Earth contact and power at the Moon's south pole, a team project that took first place in Uzbekistan at NASA Space Apps 2026 and goes to the global round next, with a screenshot of the app" width="840" />
</picture>
</a>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/cadence-dark.svg" />
  <img src="https://raw.githubusercontent.com/Abulkosim/Abulkosim/562561491beda0eddc2f49a1f83729adfea35728/cadence-light.svg" alt="Releases per day since the first release, and the latest releases" width="840" />
</picture>

### Install

```sh
brew install --cask abulkosim/tap/wick
brew install --cask abulkosim/tap/weir
brew install --cask abulkosim/tap/tonearm
npm install -g @abulkosim/counterpart
```

Margin and the Windows and Linux builds are on each app's page: [Margin](https://github.com/Abulkosim/margin), [Wick](https://github.com/Abulkosim/wick), [Counterpart](https://github.com/Abulkosim/counterpart), [Stet](https://github.com/Abulkosim/stet), [Tonearm](https://github.com/Abulkosim/tonearm), [Weir](https://github.com/Abulkosim/weir).

### How I ship

I build every release in CI, with checksums and build provenance you can check with `gh attestation verify`. Updates are signed and install only when you say so. No telemetry. No account.

### Also

- **[realsoft-chrome-extension](https://github.com/Abulkosim/realsoft-chrome-extension)** Signs RealSoft employees in to the office Wi-Fi in one click. 73 people use it, from the [Chrome Web Store](https://chromewebstore.google.com/detail/realsoft/hhekakkemegiocboammljekhcefhfhgb).
- **[skills](https://github.com/Abulkosim/skills)** Agent skills for merge request descriptions, release notes and meeting summaries.

### Upstream

Pull requests to projects I build on:

- [tauri-apps/plugins-workspace#3839](https://github.com/tauri-apps/plugins-workspace/pull/3839) Tray windows open on the tray's monitor on macOS.
- [tauri-apps/plugins-workspace#3830](https://github.com/tauri-apps/plugins-workspace/pull/3830) An SMAppService launcher for autostart on macOS.
- [tauri-apps/tao#1460](https://github.com/tauri-apps/tao/pull/1460) The cursor position uses its own monitor's scale on macOS.
- [vueuse/vueuse#5639](https://github.com/vueuse/vueuse/pull/5639) Terminating a web worker rejects its pending promise.

<sub>The cards above are drawn from the GitHub API every six hours by [scripts/render.mjs](scripts/render.mjs), set in Inter and JetBrains Mono (SIL Open Font License). Downloads count installers, not update checks. The typeprose passage changes daily.</sub>
