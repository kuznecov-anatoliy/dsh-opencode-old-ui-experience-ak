# Reference — dsh-opencode-old-ui-experience-ak 0.1.5

This is the detailed companion to the [README](../README.md) for package version **0.1.5**. It keeps the detailed behaviour notes and labels the older 0.1.3/0.1.4 verification measurements as history. Version 0.1.5 is a compatibility patch for DSH 0.4.0-rc.1: `engines.dsh` is `>=0.3.0-rc.5 <1.0.0-0`, `messageRewind` passes `sessionIds` in `workspace/session-stop`, and `fileDrag` uses DSH 0.4's `workspaceFiles.readBytes` location contract with a DSH 0.3 fallback. [CHANGELOG.md](../CHANGELOG.md) is the authoritative change list. Where this summary and the source disagree, the source and [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) are authoritative.

This reference covers the whole package: installation detail, the compatibility surface, every declared setting, each optional feature with its boundaries, development, architecture and the full limitations list. How to perform a future release is in [RELEASING.md](RELEASING.md).

## Contents

- [Installation reference](#installation-reference)
- [Sidebar and theme](#sidebar-and-theme)
- [Settings reference](#settings-reference)
- [Notifications in detail](#notifications-in-detail)
- [Subagent waiting in detail](#subagent-waiting-in-detail)
- [Agent cards and delegation in detail](#agent-cards-and-delegation-in-detail)
- [Right-bar pin in detail](#right-bar-pin-in-detail)
- [Compact button in detail](#compact-button-in-detail)
- [File drag in detail](#file-drag-in-detail)
- [Message rewind in detail](#message-rewind-in-detail)
- [Development and build](#development-and-build)
- [Architecture](#architecture)
- [Full limitations and known risks](#full-limitations-and-known-risks)
- [Provenance and licenses](#provenance-and-licenses)

## Installation reference

### Requirements

- **Documented and tested targets:** the documented target remains Windows x64 DSH Desktop. For 0.1.5 the installed **DSH Desktop 0.4.0-rc.1** was exercised by the automated suite, and a recorded isolated Web-host smoke used DSH 0.4.0-rc.1 with the candidate's byte-identical `lib/client.js` and equivalent host code (two vendored host files only had CRLF→LF normalization for the final commit/package). **0.3.0-rc.5** is the earlier verified baseline (0.1.4); for 0.1.5 only the legacy file-drag read branch is covered by unit tests, not a fresh end-to-end run on 0.3.0-rc.5. Linux, macOS and a separate DSH Web product are not supported or verified.
- **`engines.dsh: >=0.3.0-rc.5 <1.0.0-0` is loader admission only.** DSH's actual evaluator (`@deepseek-ai/dsh-app-boot` `evaluatePluginCompatibility`) checks the range with semver prereleases included. The installed 0.4.0-rc.1 runtime accepts this range; the test matrix admits `0.3.0-rc.5`, `0.4.0-rc.1`, `0.5.0-rc.1` and `0.9.9`, and rejects boundary fixtures `1.0.0-0`, `1.0.0-alpha.1`, `1.0.0`, `1.0.1`, `0.3.0-rc.4` and `0.2.9`. Plain semver without prerelease inclusion is stricter for release candidates and is not the check DSH performs. Acceptance does not mean an untested DSH version works: **future 0.4.x–0.9.x builds are unknown territory**, may break internal APIs and may require a plugin fix. No automatic compatibility recovery is provided. If a newer DSH breaks the bundle, pin a known working DSH version.
- **Node.js >= 22** is declared in `engines.node`. For 0.1.5, stock CLI **Node v24.16.0** ran `node scripts/build-client.mjs --check`, while the full 76-test suite ran through installed DSH Desktop 0.4.0-rc.1's Electron executable in Node mode with embedded **Node v24.22.3** and **Electron 44.11.5**. The earlier 0.1.4 measurement was 71 tests on DSH Desktop 0.3.0-rc.5 with the same embedded Node/Electron versions. Stock CLI Node cannot resolve the DSH runtime peers inside `app.asar` (see [Tests](#tests)). npm or pnpm is needed to build, pack and run package scripts from the source repository.
- Installing a plugin into a profile requires DSH itself and its CLI or Plugin Manager. A global `dsh` command is not guaranteed to be on `PATH` in DSH Desktop; when it is not, call the CLI of the installed DSH directly.
- `koffi` is a real runtime dependency: a native Win32 FFI module for tray flashing. `package.json` pins it **exactly to `koffi` `3.3.8`**, without `^` or `~`, for reproducible installs consistent with the tested native build. The host imports `@deepseek-ai/schemastery` and `@deepseek-ai/dsh-tools` are peer dependencies **satisfied by the installed DSH runtime**; do not install them from npm or replace them with your own copies. There are no `devDependencies`: `npm run build:client` and the test scripts need no `npm install` of their own.

### Install version 0.1.5

Version 0.1.5 is published through **two release routes: npm registry and GitHub Release**. The [GitHub Release `v0.1.5`](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases/tag/v0.1.5) was published on 2026-12-28 at 13:00:36 UTC (16:00:36 MSK) and npm `dsh-opencode-old-ui-experience-ak@0.1.5` at 13:36:55 UTC (16:36:55 MSK); npm's `latest` dist-tag is `0.1.5`. The checks recorded in this reference were performed on the locally built 0.1.5 tarball, not on a post-publication download. The published tarball is an immutable pack-time snapshot: its bundled docs may retain the pre-publication "prepared"/"publication is separate" wording, and the current post-release `main` docs are not inside it.

- **npm registry:** after the fresh-profile bootstrap and `allowBuilds` permission below, install the exact version through DSH's Plugin Manager CLI:

  ```powershell
  dsh plugin --profile old-ui-test add dsh-opencode-old-ui-experience-ak@0.1.5
  ```

  npm verifies the package against the registry's integrity metadata. The published registry record lists `latest` = `0.1.5`, tarball shasum `be519866ea878c1cceee6eb85c5cfce4e9e249a8` and integrity `sha512-2cuu04vcAIP5E5dSJeSk+bQQ1bxD7gTOOguc6t1O6Lmf4kjVoGJ7iB6DvcHzrzqc+btb8c8xUNl+WSp5vKF5+g==` (unpacked size 1,029,673 bytes; 40 files). The registry's availability is real; the recorded local install smoke was run on the local tarball, not on a registry download.

- **GitHub Release tarball:** download `dsh-opencode-old-ui-experience-ak-0.1.5.tgz` and its separately recorded `.sha256` and `.sha512` sidecars from the published [`v0.1.5` release](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases/tag/v0.1.5). Verify both digests; if either does not match, do not install the file. The published asset is 282,334 bytes with SHA-256 `2a8e3f73eb583414aaac29d85e132a24d1c2fc656fc750b4802ee96e8e7c9a1f` and SHA-512 `d9cbaed38bdc0083f913975225e4a4f9b410d5bc43ee04ce3a0b9ceadd4ee8b99fe248d5a0627b881e83bdc1f3af3a9cf9bb5bf1cf3150d97e592a79bca179fa`. Pass the downloaded tarball to the same CLI as in step 4 below. The archive digest is not embedded in the archive itself because editing any packed document changes the archive bytes.

**Historical releases are not substitutes.** npm records `0.1.4` as published on 2026-12-27; it is npm-only (no GitHub Release `v0.1.4` was created), and that tarball is the older release with `engines.dsh: >=0.3.0-rc.5 <0.4.0-0`, not this 0.1.5 build. The public `v0.1.3` GitHub Release asset is frozen and predates documentation cleanup. Do not install either older binary under the impression that it is 0.1.5, and do not rebuild or replace their assets.

#### Post-release documentation status (2026-12-28)

The publication is complete, and the published `0.1.5` tarball is unchanged by this docs-only commit: SHA-256 `2a8e3f73eb583414aaac29d85e132a24d1c2fc656fc750b4802ee96e8e7c9a1f`, SHA-512 `d9cbaed38bdc0083f913975225e4a4f9b410d5bc43ee04ce3a0b9ceadd4ee8b99fe248d5a0627b881e83bdc1f3af3a9cf9bb5bf1cf3150d97e592a79bca179fa`. Tag `v0.1.5` remains on commit `395c4d83593b13c4ba3736e327a3762f5b4c5b7d`, and the GitHub Release assets were not replaced. The published tarball's bundled README/CHANGELOG/REFERENCE/RELEASING are the pack-time snapshot, not this post-release text; see the [CHANGELOG note](../CHANGELOG.md#post-release-documentation-note-2026-12-28). The recorded local verification and install smoke remain pack-time evidence on the locally built tarball (DSH 0.4.0-rc.1; 76/76 tests; legacy file-drag branch unit-only on 0.3.0-rc.5; native Windows UI/notifications manual QA not performed), not a post-publication download check.

#### Fresh isolated profile: verified sequence

The local 0.1.5 tarball was checked before publication with the packaged fresh-profile sequence on Windows x64 using installed DSH Desktop 0.4.0-rc.1's bundled CLI and pnpm. The earlier 0.3.0-rc.5 baseline used the same broad sequence with its own bundled tool versions. Start with a **new empty directory** as `DSH_HOME`; this leaves existing DSH profiles untouched. Set it in the same PowerShell session before the first CLI command, substituting a path you control:

```powershell
$env:DSH_HOME = 'C:\temp\dsh-old-ui-test-home'
```

The profile name `old-ui-test` is used throughout; substitute another name consistently if desired. A global `dsh` command is not guaranteed to be on `PATH`; when it is absent, call the CLI bundled with the installed DSH directly. If `DSH_HOME` is not set, DSH uses its normal `%USERPROFILE%\.dsh` directory.

1. **Verify the artifact first.** For the GitHub Release route compare both separately recorded SHA-256 and SHA-512 sidecars against the downloaded tarball; do not install on a mismatch. For the npm route use the exact version specifier and npm's integrity verification.
2. **Bootstrap the profile before writing `allowBuilds` (both routes).** Run the install subcommand with no package argument. `--profile <name>` goes before the forwarded pnpm arguments:

   ```powershell
   dsh plugin --profile old-ui-test install
   ```

   On a fresh `DSH_HOME` this initializes `$env:DSH_HOME\profiles\old-ui-test`, creating `package.json`, `cordis.patch.yml`, `pnpm-lock.yaml` and `pnpm-workspace.yaml`, and exits **0** (the earlier 0.3.0-rc.5 run reported `Already up to date`). The CLI creates `pnpm-workspace.yaml` during this initialization, so the permission cannot be written before the bootstrap.
3. **Allow `koffi`'s build script before the first `add` (both routes).** Open the generated `$env:DSH_HOME\profiles\old-ui-test\pnpm-workspace.yaml`. Keep its existing keys (`packages`, `nodeLinker`, `autoInstallPeers`) and add:

   ```yaml
   allowBuilds:
     koffi@3.3.8: true
   ```

   Save the file. The syntax varies by pnpm version; follow the installer message for your version. With the tested setup the permission must be present before the first add.
4. **Make the only first add for your chosen route.** For the checksum-verified GitHub Release tarball:

   ```powershell
   dsh plugin --profile old-ui-test add .\dsh-opencode-old-ui-experience-ak-0.1.5.tgz
   ```

   For the npm route use instead the exact-version command shown at the start of this section. Do not run both routes in the same profile and do not add twice.
5. **Confirm success from discriminating signals.** A successful add exits **0**, prints normal pnpm completion naming `dsh-opencode-old-ui-experience-ak` version `0.1.5`, and registers `dsh-opencode-old-ui-experience-ak` in `dsh.profile.bundles` in the test profile's `package.json`. Check all of these:
   - process exit code is **0** and output reports normal completion, without `ERR_PNPM_IGNORED_BUILDS`;
   - the installed package's `package.json` reports `version: "0.1.5"` and `engines.dsh: ">=0.3.0-rc.5 <1.0.0-0"`, and `dsh-opencode-old-ui-experience-ak` is present in `dsh.profile.bundles` in `$env:DSH_HOME\profiles\old-ui-test\package.json`;
   - `dsh plugin --profile old-ui-test ignored-builds` reports no ignored build for `koffi` (in the earlier tested setup the output was `Automatically ignored builds during installation: None`).

   Native `@koromix/koffi-win32-x64/win32_x64/koffi.node` being present is **not** a success criterion: after a failed add with exit 1, the prebuilt binary was already present in the earlier profile while the bundle was unregistered (see below). Launch DSH on the isolated profile and inspect Plugin Manager only after the discriminating checks pass. This is an install smoke; live GUI and native-notification QA are separate. The local 0.1.5 check did not modify the production `desktop` profile.

### `allowBuilds`, `koffi`, and failure diagnostics

`allowBuilds: koffi@3.3.8: true` must be written to the **already initialized** profile's `pnpm-workspace.yaml` before its first `add`. Calling `add` directly in a new profile is not enough: the file must first be created by the bootstrap `install`, and the permission must then be saved before `add`. Without it, the first add in a clean initialized profile exits **1** and its output includes:

```text
[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: koffi@3.3.8
```

Observed failure details in DSH 0.3.0-rc.5 / pnpm 11.28.5:

- The add printed the dependency as added and wrote `dsh-opencode-old-ui-experience-ak` into the profile's `package.json` `dependencies`, but the process exited **1** and the bundle was **not** added to `dsh.profile.bundles`.
- The prebuilt native module `node_modules\@koromix\koffi-win32-x64\win32_x64\koffi.node` (1,060,352 bytes) was **already present** despite the ignored build script. Do not diagnose a missed build or infer success from whether `koffi.node` exists. The exit status, successful completion output, `dsh.profile.bundles` membership and ignored-builds state are the discriminating checks.
- `dsh plugin --profile <failed-profile> ignored-builds` listed `koffi`; the same command on the successful profile reported `None`.

#### Observed peer warning and retry limits

- A successful add still printed `[WARN] Issues with peer dependencies found. Run "pnpm peers check" to list them.` In the tested profile, `dsh plugin --profile old-ui-test peers check` exited 1 naming missing peers **`@deepseek-ai/dsh-tools`** and **`@deepseek-ai/schemastery`**. These are the package's declared `peerDependencies`, supplied by the installed DSH runtime and deliberately not auto-installed into the profile (`autoInstallPeers: false`). The warning did not prevent the tested CLI from exiting 0, registering the bundle, or installing `koffi`. Do not install duplicate runtime packages from npm because of this warning.
- **Do not retry an add in a profile where the first add failed.** After appending the permission to the failed profile and repeating the same `add`, the observed retry returned **exit 0** and ran `node_modules/koffi install ... Done`, yet the package still was **not** registered in `dsh.profile.bundles`. Treat that profile as unusable for installation. Discard the temporary test profile and its `DSH_HOME`, create a fresh one, bootstrap it, save `allowBuilds` before any `add`, and then make the first add once. These observations apply to the documented DSH 0.3.0-rc.5 environment; other DSH/pnpm versions are unverified.

### Build a local tarball

From the repository root in PowerShell:

```powershell
npm run build:client
npm pack
```

This produces `dsh-opencode-old-ui-experience-ak-0.1.5.tgz` in the destination for local testing; the published 0.1.5 artifact was packed with `--pack-destination` to a new directory outside the source tree before publication. `npm pack` creates a local tarball and does **not** publish anything. Packing runs the `prepack` script, which calls `node scripts/build-client.mjs --check`; if `lib/client.js` is missing or stale relative to `src/client/**`, `vendor/client/**` or the declared patches, packing stops with an error instead of producing a stale bundle. After editing client sources, run `npm run build:client` and then `npm pack`.

A tarball rebuilt from a different working tree is not byte-identical to another build: changed docs or generated output change the archive and its digest. Treat a local rebuild as a test artifact, not a replacement for an immutable release asset. The 0.1.5 `package.json` `files` list includes `docs/REFERENCE.md` and `docs/RELEASING.md` in addition to `lib/**`, `cordis.patch.yml`, `README.md`, `CHANGELOG.md`, `LICENSE` and `THIRD_PARTY_NOTICES.md`; `src/`, `vendor/`, `scripts/` and `tests/` remain source-repository-only. The published tarball's packed docs are the pack-time copies; the post-release docs on `main` are not in it.

### Historical artifacts: frozen v0.1.3 and the 0.1.4 correction

The GitHub Release tarball for `v0.1.3` was built **before** the English documentation cleanup. It still contains the older packaged README and `package.json` description with overstated scope, plus an older CHANGELOG snapshot. Those bytes are frozen with the release asset and are not rewritten by the repository README or `docs/`. The corrected public documentation is the repository README, this reference, `docs/RELEASING.md` and the changelog after they are committed.

The `0.1.4` patch was the new package for that correction: it updated the package version and description, refreshed the packaged README/CHANGELOG, added `docs/REFERENCE.md` and `docs/RELEASING.md` to `files`, and was built as a new tarball from its release commit. Its 0.1.4 changelog and pre-publication notes are historical snapshots from 2026-12-26. npm records `0.1.4` as published on 2026-12-27; it is npm-only (no GitHub Release `v0.1.4` was created), and that release is not rewritten or rebuilt by 0.1.5. Do not rebuild or re-upload the frozen `v0.1.3` asset, and do not issue different bytes under version `0.1.3`. The current 0.1.5 release is described above; its package docs were shipped as the pack-time snapshot in its immutable tarball. Later post-release repository docs on `main` are not in that tarball, and npm does not receive repository docs automatically.

### Desktop profile migration and backup

> **Warning.** There is no automatic migration from the old separate plugins. Do not keep old duplicates alongside this bundle: two sidebars/themes, two toast engines, two `delegate_agent` tools or two wait wrappers conflict. Test this bundle in an isolated profile first. The exact duplicate list depends on your profile.

Recommended order:

1. **Validate the isolated test profile:** loading with no composition errors, the settings form, every master toggle, and tray flashing/toasts on a real desktop. Confirm that you accept the destructive, messages-only behaviour of `messageRewind` (conversation rollback only; files on disk and external effects are not rolled back).
2. **Close DSH Desktop completely** and make a full backup of `%USERPROFILE%\.dsh\profiles\desktop` — including `node_modules`, `package.json`, `cordis.patch.yml`, lock and workspace files — somewhere outside the `profiles` directory. Do not touch the live desktop profile without a closed app and a backup.
3. **Remove only the old plugins that duplicate this bundle in your own profile.** Inspect `dsh.profile.bundles`, the profile `package.json`'s `dependencies`, and `cordis.patch.yml` to determine what is actually installed. Known older packages in this project's line that provide overlapping pieces include:
   - `dsh-opencode-suite` (a meta package that wired an older theme and sidebar package);
   - `dsh-opencode-task-agents`, `dsh-rightbar-pin`, `dsh-compact-button`, `dsh-notify`;
   - `dsh-file-drag`, `dsh-message-rewind`, `dsh-tray-flash`, `dsh-desktop-notifications`.

   Remove only the overlapping packages that your profile actually has, using the bundle list and dependency controls your DSH build or Plugin Manager supports. If `dsh-opencode-theme` or `dsh-opencode-classic-sidebar` are connected separately, remove those too: this package already contains the theme and sidebar. Separately connected `dsh-wait-subagent` or the old `dsh-agent-delegate` likewise duplicate functionality here. **Do not touch** stock `@deepseek-ai/*` packages or plugins that do not duplicate this bundle. Other local, private or unrelated tools are not components of this package, are not required for it, and need not be changed or carried into the new profile.
4. **Install `dsh-opencode-old-ui-experience-ak` 0.1.5** in the desktop profile by the method your DSH build supports and enable it. Use the exact npm version (`dsh-opencode-old-ui-experience-ak@0.1.5`) or the checksum-verified `v0.1.5` GitHub Release tarball; a local tgz built from the same sources is the alternative for testing. Do not use npm's older `0.1.4` or the frozen `v0.1.3` tarball as a substitute for 0.1.5.
5. **Carry over settings manually.** There is no automatic transfer. Some values are already built into the schema defaults: `tray.maxFlashSeconds: 1800`, `desktop.notifyComplete: false`. Set other differences from the old set (for example tray thresholds/behaviour, toast events, task-agent directories) in the new package's form; old override rows such as `tray-flash` or `desktop-notifications` do not apply to the `opencode-old-ui` row.
6. **Verify in live DSH:** sidebar and theme, each enabled toggle, absence of old rows in Plugin Manager, notifications. **Rollback:** close DSH, restore the saved profile from the backup, and restart the application.

For future version upgrades, follow the tested-versions and install notes of that release, back up first and test in isolation; a newer bundle is not guaranteed to preserve compatibility or to migrate settings automatically.

## Sidebar and theme

Both core pieces are mounted while the bundle is active and have no separate master toggle. Removing either requires disabling the bundle or building from modified source.

### Core theme

`dsh-opencode-theme` **0.1.2** is CSS only and scoped to DSH's dark theme (`html body[data-ds-dark-theme]`); the light DSH theme is not restyled. Its own header calls it an "OpenCode-like calm dark theme" and claims "Token overrides and two base rules only; no layout is changed", but that comment is stale: the stylesheet contains **29 rule blocks** — one token block plus 28 dark-scoped rules. Alongside near-black grey surfaces, one muted accent, denser radii and local Windows fonts (Segoe UI Variable Text with Segoe UI/system fallbacks; Cascadia Mono), those rules also set structural borders and separators (sidebar column, title strip, right panel, turn separators), composer focus rings, file-tree row text/icon colours with hover/focus treatment, settings-launcher colour, subagent/tool-call card margins, padding, borders and radius, a balance-chip `grid-column` alignment, activity-row colours and selection. DSH keeps its own layout and components, but the theme restyles dark colours and some controls, including dimension-affecting properties on those elements — it is not token-only and does not leave all geometry untouched.

### Core sidebar

`dsh-opencode-classic-sidebar` **0.3.0** (host half plus client) redraws the DSH sidebar region as two panes:

```text
[ project tiles ] [ sessions of the selected project ]
```

It registers in the `sidebar.workspaces` slot with priority `-1` and becomes the active occupant, replacing DSH's shipped WorkspaceBrowser inside that region. Data comes from the slot's standard props (`useWorkspaces`, `useSessions`) and navigation goes through the public `uiWorkspace` client service. It is **inside DSH's own collapsible sidebar**: collapsing DSH still leaves DSH's narrow rail. It is not a whole-app layout and has no independent collapse control. The name `dsh-opencode-classic-sidebar` is a historical component name; this is the bundle's own redraw inside DSH, not upstream OpenCode's sidebar.

What it carries:

- **Project tiles:** an `All` tile (every non-archived session across all projects), one tile per project with a stable colour hue, and a `+` tile that adds a project through the system folder picker via the same path the stock browser uses. The active project gets a ring.
- **New session:** a full-width button between the project header and its session list. When the sidebar is collapsed, DSH's standard button is used. The DSH brand row is hidden.
- **Session list for the selected project:** title and relative time; pinned sessions above others, marked sessions in bold, the current session filled. The `All` tile keeps every non-archived session reachable regardless of the selected project.
- **Subagent tree:** while a subagent session is open, its genealogy appears indented under the parent session; clicking opens the child's transcript. There is no permanent subagent list.
- **Attention markers:** a ring on a project with an open session, a rotating ring while working, an accelerated red pulse while waiting for a reply, and a green dot for an unviewed completed session. Dots appear only on project tiles; the `All` tile tooltip summarizes the state.
- **Session actions:** `…` on the row or right-click offers pin/unpin, mark/unmark (a local bookmark), rename, fork, copy id and archive. Restore is available from the archive view. Archiving does not delete the session.
- **Project actions:** right-click on a tile or `…` in the project header renames the project or removes it from the registry; the folder on disk is kept.
- **Archive view:** a switch in the project header shows archived sessions of all projects with a restore action.
- **Windows caption strip buttons:** Plugins and Schedules move from the sidebar navigation into the window title area beside the application menu and are no longer listed in the navigation list. Other platforms keep the standard list.
- **Balance chip:** remaining balance, spent today and total, above the settings row. Clicking opens the top-up page; Shift+click forces a refresh. The source is a logged-in DeepSeek account, or `DEEPSEEK_API_KEY` when there is no account.
- **OpenCode Go chip:** used share of the monthly quota, 5-hour and weekly limits, and reset time in its tooltip. Clicking opens the OpenCode Go console; Shift+click refreshes. It uses `OPENCODE_GO_API_KEY` and stays hidden without it. These are subscription quota percentages, not a monetary balance.

**Not implemented:** workspace search, drag-sorting and multi-select are absent. Session rename goes through the sidebar's own host route `/api/dsh-opencode-classic-sidebar/session-rename`.

## Settings reference

### Where settings live and how they apply

- The canonical schema is `Config` in [`lib/config.js`](../lib/config.js). It holds **eight volatile master booleans** (`MASTER_KEYS`) and **one volatile `options` object** that contains every fine setting. Defaults are computed by the schema; they are not duplicated by hand. `MASTER_DEFAULTS` sets all eight masters to `true`; `defaultOptions` is the complete plain default snapshot.
- The settings form registers in the `plugins.row.config` slot with the key `dsh-opencode-old-ui-experience-ak#opencode-old-ui`. The bundle has its own form because DSH 0.3.0-rc.5's stock Plugin Manager does not generate a page from the `Config` schema. The form is part of this package's client bundle and writes only through DSH's `configForms.mutate` service, with no own network requests or side effects.
- **Form language:** the form's own labels and descriptions are currently Russian. In the form, the eight masters sit at the top under «Основные функции» ("Main features"); the buttons are «Сохранить» ("Save") and «Сбросить» ("Reset"); fixed fields carry labels such as «Фиксировано» ("Fixed") and «Всегда выкл.» ("Always off"). Some other parts of the bundle, including the alternative toast snapshot, also contain Russian strings. DSH's own Plugin Manager text follows DSH's locale. This English reference translates the controls for documentation only.
- **Masters apply immediately.** Each master click writes its boolean and shows save/error state; masters are not part of the fine-settings draft. They mount or unmount their child plugins in both browser and host.
- **Fine settings use a draft.** Edits accumulate in a local draft with type and range validation; unsaved changes are highlighted with counts at group and subgroup level. A validation error disables saving. «Сохранить» applies all valid changes in one atomic `mutate`; «Сбросить» cancels unsaved edits and returns displayed values to the last saved state — it is **not** a factory reset. If the host rejects a write (for example, settings changed elsewhere), the form shows the error and keeps the draft.
- **Storage:** changes write overrides for the `opencode-old-ui` row in the **profile's** `cordis.patch.yml`, not into package files, and survive DSH restarts. Defaults come from the package schema.
- **Live updates:** the master flags and the single `options` object are volatile; DSH sends updates by subscription after a save. A changed fine setting rebuilds only the affected child plugin, and the waiter reads its options at call time. A package update or full disable, or an update of DSH itself, can still require an application restart. A request already sent to the host may keep running after its toggle is switched off; do not disable mid-operation.
- **Schema contract:** only fields declared in the schema are supported. Unknown nested keys already present in `options` may appear as generic controls, but DSH's `SettingsForms` runtime drops unknown nested fields on save; their persistence is not promised. The fixed fields stay disabled.

### Master toggles

All eight default to `true`. Their exact keys are top-level fields of `Config` and keys of the `opencode-old-ui` profile override.

| Key | Default | What it mounts or enables |
|---|---|---|
| `taskAgents` | `true` | The `task` tool and the task-agents client cards. |
| `rightbarPin` | `true` | The right-bar pin client that opens the right Files panel on session/project entry. |
| `compactButton` | `true` | The composer Compact button. |
| `notifications` | `true` | Tray/taskbar attention, optional toasts and their selected engine/transport. |
| `waitForSubagent` | `true` | Enables waiting in the always-mounted unified waiter adapter. |
| `agentDelegate` | `true` | The host-side `delegate_agent` tool. |
| `fileDrag` | `true` | The Files-panel-to-composer drag client. |
| `messageRewind` | `true` | The messages-only rewind host and client. |

### Field counts and fixed fields

The schema has **78 leaf settings: 75 editable and 3 fixed**:

| Group | Leaves | Editable | Fixed |
|---|---:|---:|---:|
| Task agents (`taskAgents.*`) | 5 | 2 | 3 |
| Notifications (`notifications.*`) | 68 | 68 | 0 |
| Subagent waiting (`waitForSubagent.*`) | 4 | 4 | 0 |
| Agent delegate (`agentDelegate.*`) | 1 | 1 | 0 |
| **Total** | **78** | **75** | **3** |

The three fixed fields are `taskAgents.toolName` (always `task`; read-only, marked fixed), `taskAgents.wait` (`false`, shown as always off) and `taskAgents.waitSubagent` (`false`, shown as always off). The host ignores manual YAML values for `taskAgents.toolName` and always registers `task`; `wait` and `waitSubagent` are forced off because the master `waitForSubagent` and its adapter own waiting. `agentDelegate.toolName` remains editable. The form groups contain 5 task-agent fields, 68 notification fields (2 general, 15 tray, 26 `dsh-notify`, 25 `dsh-desktop-notifications`), 4 wait fields and 1 delegate field.

### Task-agent settings

| Field | Default | Range / meaning |
|---|---|---|
| `taskAgents.agentsDirs` | `[]` | Array of strings: directories of markdown agent definitions. Empty uses the native `~/.config/opencode/agents` and `~/.config/opencode/agent`, in that order. When set, these directories replace the native pair; earlier matching names win. |
| `taskAgents.toolName` | `'task'` | **Fixed**, read-only; host always registers `task`. |
| `taskAgents.descriptionLimit` | `240` | Integer 3–4000; maximum agent description length in the tool schema. |
| `taskAgents.wait` | `false` | **Fixed**; internal task-agents wait is always off. |
| `taskAgents.waitSubagent` | `false` | **Fixed**; internal task-agents wrapper is always off. |

### Notification settings

`notifications.showToasts` (default `true`) and `notifications.toastEngine` (default `'dsh-notify'`; allowed values `'dsh-notify'` and `'dsh-desktop-notifications'`) are the two general fields. Both engine setting groups remain visible in the form; when an engine is not selected or toasts are off, its group is shown inactive, but values can be edited ahead of time and take effect when selected.

**Tray settings — `notifications.tray.*` (15 fields)**

| Field | Default | Range / meaning |
|---|---|---|
| `tray.flashCaption` | `true` | Also flash the window caption, not only the taskbar button. |
| `tray.onlyWhenUnfocused` | `true` | Fallback guard: suppresses flashing while DSH is focused when dot state is unknown, or when `stopWhenDotsClear` is off. It does not suppress known-dot flashes under the defaults. |
| `tray.flashUntilMouseMoves` | `true` | For a flash started while the window is already focused and no real dots are present, hold it until the pointer moves, the active session changes, foreground is lost or the deadline passes; real dots outrank this pointer wait. |
| `tray.maxFlashSeconds` | `1800` | Integer 0–86400; safety limit in seconds. `0` means no time limit. |
| `tray.ignoreInterrupted` | `true` | Skip interrupted, cancelled and stopped turns. |
| `tray.ignoreSubagent` | `true` | Skip subagent and fork sessions. |
| `tray.flashTimeout` | `0` | Integer 0–60000; `FlashWindowEx` `dwTimeout` in milliseconds. |
| `tray.flashCount` | `0` | Integer 0–100000; `FlashWindowEx` `uCount`; `0` flashes until the window is focused. |
| `tray.pollIntervalMs` | `1000` | Integer 200–5000; focus and window-liveness poll interval. |
| `tray.allowTestFlash` | `true` | Register loopback self-test routes for flashing. |
| `tray.trayBlink` | `true` | Blink the notification-area icon (alternating with transparent). |
| `tray.trayBlinkIntervalMs` | `600` | Integer 100–5000; tray icon blink half-period. |
| `tray.stopWhenDotsClear` | `true` | Flash while attention dots are lit; only the disappearance of all dots clears them. |
| `tray.virtualMainDot` | `true` | Give the main session a virtual unread dot. |
| `tray.dotsStaleSeconds` | `60` | Integer 5–3600; how long the client's dots report is trusted. |

**Toast settings — `notifications.notify.*` (engine `dsh-notify`, 26 fields) and `notifications.desktop.*` (engine `dsh-desktop-notifications`, 25 fields)**

In the table, a dash means the field does not exist in that engine's schema. Common fields use the same key under both prefixes.

| Field under `notify.*` / `desktop.*` | `dsh-notify` default | `desktop-notifications` default | Range / meaning |
|---|---|---|---|
| `appId` | `'com.deepseek.dsh'` | `'com.deepseek.dsh'` | String; notification AppUserModelID; default is DSH's own AUMID. |
| `sound` | `true` | `true` | Play the notification sound. |
| `powershellPath` | `''` | `''` | String; empty autodetects `powershell.exe`, then `pwsh.exe`. |
| `popup` | `true` | — | Show the engine's own WPF DSH banner instead of the native Windows toast. Its colours follow `theme`; a light DSH palette can produce a light banner. |
| `theme` | `'auto'` | — | `'auto'`, `'dark'` or `'light'`; `auto` follows DSH. |
| `useElectron` | — | `true` | Try the built-in Electron notification when the host runs in Electron's main process. |
| `notifyApproval` | `true` | `true` | Notify on an approval request. |
| `notifyQuestion` | `true` | `true` | Notify on a question waiting for an answer. |
| `notifyComplete` | `false` | `false` | Notify on task completion. |
| `notifyError` | `true` | `true` | Notify on an execution error. |
| `notifyAccount` | `true` | `true` | Notify when sign-in is needed. |
| `notifySubagent` | `false` | `false` | Notify on subagent completion. |
| `notifyWorkflow` | `false` | `false` | Notify on workflow completion. |
| `notifyOnMount` | `false` | `false` | Test notification on every plugin load. |
| `onlyRootSessions` | `true` | `true` | Completion notifications only for root sessions. |
| `useSessionTitle` | `true` | `true` | Show the session title as the first line. |
| `stripMarkdown` | `true` | `true` | Strip markdown markup from the text. |
| `titleMaxChars` | `54` | `60` | Integer 1–500; maximum length of the first line. |
| `bodyMaxChars` | `110` | `180` | Integer 1–2000; maximum length of the second line. |
| `titleCacheTtlMs` | `30000` | `30000` | Number ≥ 0; session title cache TTL in milliseconds. |
| `approvalDelayMs` | `0` | `0` | Number ≥ 0; approval notification delay; `0` is immediate. |
| `questionDelayMs` | `0` | `0` | Number ≥ 0; question notification delay; `0` is immediate. |
| `idleGraceMs` | `4000` | `4000` | Number ≥ 0; idle time after which a turn is considered complete. |
| `dedupeWindowMs` | `1500` | `1500` | Number ≥ 0; identical-notification suppression window. |
| `logEnabled` | `true` | `true` | Write the notification log. |
| `logPath` | `''` | `''` | String; empty means the engine's log in the `DSH_HOME` directory. |
| `logMaxBytes` | `262144` | `262144` | Number ≥ 0; log rotation size in bytes. |

### Subagent-wait settings

| Field | Default | Range / meaning |
|---|---|---|
| `waitForSubagent.maxWaitMs` | `0` | Integer ≥ 0; total wait budget in milliseconds for the call, including descendant polling. `0` means wait without limit. |
| `waitForSubagent.waitForDescendants` | `true` | Also wait for active descendants of the child. |
| `waitForSubagent.tools` | `['task', 'subagent', 'subagent_fork', 'delegate_agent']` | Array of tool names allowed to wait. The base list, the fixed `task` name and the configured `agentDelegate.toolName` are always added to your list. Can be extended with custom names; `'*'` allows any tool that returns an activation-shaped result. |
| `waitForSubagent.pollIntervalMs` | `1000` | Integer 10–60000; interval for rechecking descendant activity. |

### Delegation settings

| Field | Default | Range / meaning |
|---|---|---|
| `agentDelegate.toolName` | `'delegate_agent'` | String, editable; name of the delegation host tool. The provider is fixed to `spawn` and is not a form setting. The unified waiter follows this name. The rich-card patch only covers the default wire name `delegate_agent`. |

## Notifications in detail

`notifications` is one master feature with two layers:

1. **Primary — tray/taskbar attention.** While the master is on, the host and client halves of `dsh-tray-flash` are mounted. Flashing does not depend on toasts: with `showToasts: false` it still runs.
2. **Secondary — toasts.** `showToasts` (default `true`) plus exactly one `toastEngine`:
   - `dsh-notify` — primary renderer, the default;
   - `dsh-desktop-notifications` — alternative renderer built from a locally modified snapshot.

At most one toast **renderer** (engine) is active at a time. When the engine setting changes, the old renderer is disposed first and the new one mounted after. The `dsh-notify` **client transport** is different: it is mounted whenever notifications are on and `showToasts` is true, for either renderer, and supplies SSE and click routing (host routes come from the vendored `dsh-notify` host or from `notify-bridge` for the alternative). With `showToasts: false`, neither renderer nor the client transport is mounted and `notify-bridge` is not needed; the tray still flashes.

### Tray and taskbar attention

- **Uses Windows APIs.** `dsh-tray-flash` **0.5.2** belongs to the vendor project `xymy666/dsh-tray-flash` (MIT). Its notification-area icon and taskbar flashing rely on Windows APIs: the icon blinks by alternating the original icon with a fully transparent one, and the taskbar button flashes through `FlashWindowEx`. If the tray icon is unavailable the vendor falls back to flashing only the taskbar button.
- **Triggers and focus (defaults).** Triggers are a finished turn, waiting for tool approval, and a question to the user; interrupted turns and subagent/fork sessions are ignored by default. Flashing is **not** limited to an unfocused window. In `attention.mjs`, known attention dots start or keep a flash even while DSH is in the foreground. `onlyWhenUnfocused` is a fallback for unknown dot state or when `stopWhenDotsClear` is off. With the defaults (`stopWhenDotsClear: true`, `virtualMainDot: true`, `flashUntilMouseMoves: true`), a focused main-session turn raises a virtual dot and arms a pointer wait: it can keep flashing until the pointer moves, the active session changes, the window loses foreground, or `maxFlashSeconds` expires. Real dots outrank that pointer wait and sustain flashing while their report is live, but every flash still ends at the `maxFlashSeconds` deadline when non-zero; when dot reporting is stale or unknown, the focused-window fallback can stop it. A focused DSH window can therefore still flash.
- **Duration:** `tray.maxFlashSeconds` defaults to `1800` (30 minutes); `0` means no time limit. This is the package's own schema default.
- **Mechanism:** the native `koffi` module (Win32 FFI), pinned in dependencies. Win32 types are registered process-globally by name and reused; see the risk notes below.
- **Attention dots:** flashing continues while sidebar dots are lit (yellow — waiting for the user; green — unviewed completion). For the main session the vendor uses a virtual unread dot (`virtualMainDot`), which the focused-window pointer-wait path can sustain as described above.
- **Lifecycle:** see [Cleanup and reload behaviour](#cleanup-and-reload-behaviour).

### Toasts: the default `dsh-notify` engine

- Host half shows the engine's own WPF banner at the bottom right when `popup: true` (the default), or a native Windows toast when `popup: false`; it adds an entry to Windows Action Center through PowerShell scripts. Banner theme is `auto` (follows the live DSH palette, so a light DSH theme can give a light banner), `dark` or `light`; sound is on by default. `dsh-notify` **0.2.0** is an author-owned component.
- Default events: approval, question, error and sign-in-needed notify; task completion (`notifyComplete`), subagent and workflow completion, and the load-time test notification (`notifyOnMount`) are off. All event, delay, text, sound, theme and logging switches are in [Notification settings](#notification-settings).
- The client half does not draw toasts. It is the transport: it holds the SSE stream `/__dsh-notify/events` (with fallback polling at `/pending`), publishes the interface language and theme through `/__dsh-notify/locale`, and opens the right session on a banner click through the stock `uiWorkspace.openSession(sessionId)` call. It is mounted for both renderers whenever notifications and `showToasts` are on.
- Host routes `/__dsh-notify*` are reachable only over loopback and check the request source/origin; the event stream and queue are tied to the open session.

### Toasts: the alternative `dsh-desktop-notifications` engine

- **1.0.0** is a host-only, locally modified snapshot of the already Russified `FANLS05/dsh-desktop-notifications` component (MIT). This package vendors its snapshot and adds its own **`notify-bridge`** compatibility layer. Changes and attribution are in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
- Delivery takes two paths: the built-in Electron notification first, if the host runs in Electron's main process (`useElectron: true`); otherwise a PowerShell-WPF banner (`toast.ps1`).
- Effective default in this package is `notifyComplete: false` (carried over from the user profile; the vendored snapshot's own internal default differed, and the package schema overrides it). Other events match the primary engine: approval/question/error/sign-in on; subagent/workflow/load check off.
- **Why `notify-bridge` exists.** The vendored snapshot has no client half of its own and was built for the separate `dsh-notify-link` plugin, which this package does not mount. While the alternative engine is selected and toasts are on, the host root mounts `notify-bridge`, which:
  - publishes the marker `%TEMP%\dsh-notify-link.json` containing the GUI origin, pid, time, interface language/theme and the locale-dictionary path (the dictionaries are supplied by the vendored `lib/host/notify/locale`);
  - accepts a WPF banner click on `POST /__dsh-notify-link/open` (and the original `POST /__dsh-notify/open`);
  - serves the same loopback `/__dsh-notify*` routes: SSE `/events`, queue `/pending`, `/locale`, `/beacon`, `/state`. The `dsh-notify` transport in the browser is identical for both engines;
  - every 20 seconds, a shared heartbeat sends `: ping` (keep-alive) to every active SSE stream and in the same tick restores a missing `%TEMP%\dsh-notify-link.json` if it was deleted or lost after a failure — matching the heartbeat of the original `dsh-notify` host;
  - resolves the session by explicit `sessionId`, otherwise by exact title or a unique title prefix (the banner truncates long titles); if no client is connected, it queues the event until `/pending`.
- Therefore clicking a banner from the alternative engine is designed to open the session through the same transport. The bridge and queue logic are covered by tests; **the real toast appearance, clicking, sound and Action Center behaviour still need manual checking on a live desktop**, just as for the primary engine. The alternative engine is a locally modified snapshot and may lag behind upstream.
- The bridge works only on loopback, checks the `Host` header, rejects proxy headers and requires a same-origin `Origin`; it does not create notifications itself and is disposed when the engine or master is switched off.

### Cleanup and reload behaviour

- The tray-flash client is mounted through the composer's adapter with `inject: ['uiSession', 'uiSession.sessionStatus']` instead of the vendor's declared `['uiSession']`. In Cordis rc.5 the nested `uiSession.sessionStatus` service is unavailable without an explicit inject, and without the adapter a remount after OFF→ON failed. This adapter is in `src/client/root.js`; the raw vendor snapshot is unchanged.
- On client-only dispose/HMR while the `notifications` master is still on and the host tray is alive, the adapter makes a best-effort `DELETE /__tray-flash/dots` with `keepalive: true` and same-origin credentials, so stale counts do not remain live until `dotsStaleSeconds`. With `notifications: false` (the master ref is already false), it sends no `DELETE`.
- The generated patch `tray-clear-on-pagehide-only` moves the vendor's `clearOnUnload()` call from cleanup into a `pagehide` handler. When notifications are off, the host has already removed the `/__tray-flash/dots` route, so the former cleanup `DELETE` caused a 405 in the console. Now the vendor sends no `DELETE` during OFF cleanup and one `DELETE` on real page departure (`pagehide`); the adapter suppresses its own duplicate after the page is hidden (`pageHidden`).
- **Known harmless noise:** if the whole package is being unloaded or HMR-reloaded (host and client together) while `notifications` is on, that keepalive `DELETE` can still receive **405** because the host route has already gone. This is noise in the network/console log only at full-package unload/update; it does not affect the normal OFF→ON toggle cycle.

### Manual verification gap

The 76-test automated suite exercises basic tray client dot reporting/cleanup, notify-bridge loopback fence/routes/queues/SSE delivery/heartbeat, and renderer/transport mount selection (the earlier 0.1.4 run had 71 checks with the same coverage). Host `lib/host/tray-flash/src/attention.mjs`, `dots.mjs` and `tray.mjs` are loaded transitively (the tests import `lib/index.js`), but the suite does **not** call or exercise their host scheduler/flash rules; native rendering and the end-to-end browser `dsh-notify` SSE/click transport are not exercised by this automated suite. Earlier web-GUI checks of the original release explored the notification plumbing (routes responding, repeated OFF→ON cycles, clean console); the recorded 0.1.5 pre-release Web-host smoke observed the notify SSE connection. **No manual verification of the actual native behaviour on a live desktop is recorded:** real Windows toast appearance, sound, click routing, Action Center entries, physical tray/taskbar flashing, the tray icon and recovery after failure still need a human check on Windows. Do not read automated coverage as proof of those native effects or flash-decision rules.

## Subagent waiting in detail

The master `waitForSubagent` is one switch for every way of spawning a child. It is implemented by the package's own adapter [`lib/host/waiter/index.js`](../lib/host/waiter/index.js) (developed from the idea of `dsh-wait-subagent`). The adapter is always mounted as a single `tools/execute` listener; the master flag is read on every call, so OFF→ON does not create a second wrapper.

### Behaviour per tool

| Tool | With `waitForSubagent` on | With it off |
|---|---|---|
| `task` (OpenCode-style agents; tool name always `task`) | `task-agents` is mounted with forced `wait: false` and `waitSubagent: false`; the tool returns an activation immediately, and the adapter holds the result until the child completes. | Returns the activation immediately. |
| `subagent` (built-in DSH) | The tool itself is asynchronous; the adapter waits for the local child and returns the same result. | Asynchronous as usual. |
| `subagent_fork` (built-in DSH) | Same: waits for the local fork child. | Asynchronous as usual. |
| `delegate_agent` (this package) | Provider `spawn` creates a local child; the adapter waits for it. | Asynchronous as usual. |

### What "waiting" means

The adapter intercepts a tool result of the shape `{ kind: 'activation', name: '<child name>' }`, finds the local agent by that name, and holds the tool's return to the parent until the direct child becomes idle. With `waitForDescendants: true` (the default) it also waits for running descendants: it checks their busy state through local agent status at `pollIntervalMs` and exits after two clean checks in a row; idle, "parked" descendants do not hold the wait. The original tool result object is not modified. The child's final answer or error reaches the parent as the normal completion notice, not by replacing the tool result.

### Wait options

`maxWaitMs` (default `0`) is the waiting budget in milliseconds for the whole call, including descendant polling. At `0` it waits without limit; when the budget expires the adapter simply stops waiting and returns the original activation. `waitForDescendants` (default `true`) also waits for active descendants. `pollIntervalMs` (default `1000`, range 10–60000) sets the descendant recheck interval. `tools` lists tool names allowed to wait: the base names `task`, `subagent`, `subagent_fork`, `delegate_agent`, plus the configured `agentDelegate.toolName`, are always added even if your list omits them; `task` is fixed. You can add custom names. `'*'` allows any tool that returns an activation-shaped result; tools of other shapes are still ignored.

### Limitations and risks

- Only **local** children with a live local `Agent` are awaited. External provider agents (no local `Agent`) are not awaited: the adapter returns the tool result immediately. `delegate_agent` is fixed to the `spawn` provider; external routes of `task`/`subagent` are outside any guarantee.
- Only tools returning an activation-shaped result are covered. `workflow`, `workflow_ptc`, agent-team tools and other shapes — as well as `send_message`, `wait_agent` and `list_agents` — are not intercepted even with `'*'`.
- **`maxWaitMs: 0` is an unlimited wait.** If a child waits for an action from the blocked parent (for example, an answer to a question addressed only to the parent), a **mutual deadlock** is possible. Set a finite `maxWaitMs` or cancel the turn.
- **Waiting does not cancel the child.** Switching the master off, cancelling the parent, a timeout or unloading the plugin only stops the wait; the child's work continues. Turning the master off during an existing wait wakes it after a short poll (about 10 ms in the implementation) and returns the original result; turning it on again waits once.
- Waiting happens inside the tool call: the parent cannot do other work in parallel while waiting. If the catalogue shows descendants after the direct child becomes idle, polling adds `pollIntervalMs` steps and requires two consecutive clean checks (an empty descendant catalogue does not delay the exit).
- If `listDescendants()` returns a diagnostic (`kind: 'diagnostic'` — the catalogue branch is corrupt, unavailable or unsupported), it is not counted as a clean check. The adapter warns once per id/reason pair. A branch with a live local agent in `running` state is treated as busy and awaited (within `maxWaitMs`); an unknown branch without a running local agent produces a fail-open exit with a warning, so an unlimited wait does not hang forever. Already known running work is still awaited.
- If `task-agents` or a separately installed `dsh-wait-subagent` keeps its own waiting, you get double waiting or a violation of OFF. This package always forces `wait: false` / `waitSubagent: false` on the vendored `task-agents`; remove old wrappers from the profile.

## Agent cards and delegation in detail

- **`dsh-opencode-task-agents` 0.2.3** (author-owned, MIT) supplies the `task` tool and inline `tool.call.toolview` cards. Agent definitions are markdown files read from `~/.config/opencode/agents` and `~/.config/opencode/agent` unless `taskAgents.agentsDirs` is non-empty, in which case those directories are used instead (earlier directories win on duplicate names). Definitions supply the agent name, description and body; the body is prepended to the task prompt. `taskAgents.descriptionLimit` caps descriptions in the tool schema.
- The `task` tool name is fixed to `task`: the vendor cards are tied to that key, `taskAgents.toolName` is read-only in the form, and host-root ignores manual YAML values and always registers `task`.
- Cards appear for calls to `task`, `subagent`, `subagent_fork` and `send_message` from the vendor snapshot. The generated patch `delegate-agent-card-and-live-status` additionally registers the same `Card` for **`delegate_agent`**, the default wire name of this package's host tool. Cards show a coloured agent/type name, the task, live status and a timer, and expandable details. **Click behaviour:** clicking a resolved local card opens its child session when available; otherwise clicking toggles the details. The ~2-second tolerance bounds only status trust, not the click target. `canOpen` is computed from any matching non-external catalog `entry` regardless of age (it needs an `entry`, a non-external mode and `uiWorkspace.openSession`), not from the trust-checked child. So even a stale entry outside the tolerance can remain clickable: a failed or ambiguous card may still show or open a previous child's session. Before a matching local entry resolves, or for external children, clicking only toggles details. Manual click behaviour was not tested on a live desktop in this docs pass.
- `send_message` is a ping to an existing agent and keeps its own target semantics: the patch's `args.agent` preset fallback applies only to `delegate_agent`, not to pings or other toolviews. For a non-ping `delegate_agent` call the preset comes from `args.agent` or `meta.agent`.
- **Status handling — partial fix introduced in 0.1.3, unchanged through 0.1.5.** The trust check accepts a catalog entry when `createdAt >= callStart - 2000` ms; if `createdAt` is unavailable it falls back to activation metadata. Entries older than about two seconds are rejected, which reduces false `done`/`running`/`stopped` states from stale same-name/label entries. Entries created within the **~2-second tolerance** are still treated as this call's child: an earlier run's record can therefore still make an erroneous launch display `done`, `running` or `stopped` from the wrong child. This residual risk is not fixed. Without trust, a parent error stays `failed` and a live proven child follows the observed lifecycle. The suite's stale-join tests use entries 60–120 s old and do not exercise the two-second boundary.
- **Boundaries:** with a non-default `agentDelegate.toolName`, the host tool works under that name and the waiter follows it, but the static client card is not registered for it. `taskAgents.wait` and `taskAgents.waitSubagent` are forced off. The vendor's `toolName` remains fixed regardless of the editable delegate name.
- **`dsh-agent-delegate` 0.1.0** is the host-only `delegate_agent` tool: it delegates to a DSH Agent Preset by preset ID or unique display name, adds the live preset catalogue to the system prompt, and always uses the `spawn` provider. It has no separate client half. Its only fine setting is `agentDelegate.toolName` (editable; the waiter and host-root use the configured value, with `delegate_agent` as fallback). The rich card is covered only when that name is `delegate_agent`.

## Right-bar pin in detail

- The raw snapshot `dsh-rightbar-pin` **0.1.0** (author-owned, MIT) is client-only. On entering a session or project it opens DSH's right sidebar on the Files tab through `right.openTab('files')`; it does not close the panel afterwards.
- It adds a **Right sidebar pin** row to DSH General Settings (localized; Russian: «Фиксация правой панели»), persisted in `localStorage` under `dsh-rightbar-pin:enabled` as `'1'`/`'0'`. The stored default is on. The panel opens only when both the package master `rightbarPin` and this vendor row are enabled; turning the master off unmounts the client.
- The entry retries opening the Files tab a limited number of times while the host UI becomes ready. No fine settings exist in the package's own form. Its built-in description reads: "Open the right Sidebar with the Files page when you enter a session or project. Turn it off to keep the Sidebar as you left it."

## Compact button in detail

- **`dsh-compact-button` 0.1.0** (author-owned, MIT) is client-only. It adds a **Compact** button beside the composer controls; when clicked it invokes DSH's own built-in `/compact` command. It does not implement its own compaction.
- While a turn is active the control is disabled; while running it shows a spinner. Its locale provides English and Russian labels and messages (for example "Compact", "Compacting…", "Compact older conversation history (/compact)" and the error states for busy, cancelled, changed history and summary/commit/persistence failures).
- There are no fine settings; the sole switch is the master `compactButton`.

## File drag in detail

- **`dsh-file-drag` 0.4.1** (external, by Jiayu REN, MIT; locally modified snapshot) is client-only. Dragging is recognized from DSH right-sidebar **Files** rows (`[data-files-entry][data-files-path]`), carried with the private MIME type `application/x-dsh-file-path`, and dropped into the composer. It is not a general OS drag-and-drop importer: the composer claims OS file drags, while this plugin handles only its own drags from Files rows.
- **DSH 0.4 read contract and 0.3 fallback (0.1.5).** At drag start the row's `data-files-path` is captured as `absolutePath`, while the workspace-relative path remains the chip/mention path; the MIME payload is `{ path, absolutePath, type }`. Attachment upload and `window.__dshFileDrag.diagnose(path)` call `readBytesCompat`: first `files.readBytes(sessionId, { path: absolutePath }, {})` for DSH 0.4's `WorkspaceLocation` contract, then, if that call throws or returns a non-`ok` result, the legacy `files.readBytes(sessionId, relativePath, {})` for DSH 0.3. `diagnose` derives an absolute path from the Files root when given a relative path. On 0.4 a successful new-protocol read returns immediately; if the new protocol itself returns a real workspace error and the malformed legacy retry also fails, the reported diagnostic code may come from the fallback rather than the first error. The DSH 0.4.0-rc.1 pre-release Web-host smoke recorded a successful `diagnose('NOTES.md')` absolute-path byte read (78,988 bytes); unit tests cover both rejection styles and the drag-payload path. The legacy branch was not re-run end-to-end on an actual 0.3.0-rc.5 install, and no future internal API is detected or repaired automatically.
- **Drop modes** are `chip` (default), `attachment` and `mention`; the mode is stored in `localStorage` under `dsh-file-drag:mode`. The mode switch is the vendor's own control in DSH General Settings, not part of this package's schema. `chip` inserts an inline file card/reference; `attachment` uploads the file as an attachment when accepted; `mention` inserts an `@path` mention.
- **One-off Alt mode:** holding Alt during the drop forces a mention without changing the saved preference.
- **Folders and fallbacks:** a directory is never uploaded as an attachment. In `chip` mode (or for a directory) the plugin inserts a chip and falls back to a mention if that is not possible. In `attachment` mode, failure to attach falls back to a chip and then to a mention. In `mention` mode it inserts the mention (adding a trailing slash for directories).
- **Residue:** the vendor adds a document-level `dragend` handler (`document.addEventListener("dragend", ...)`) that is not removed on dispose and leaves `globalThis.__dshFileDrag` behind. Turning `fileDrag` off removes the active drag handlers and injected style, but that global listener remains until the page reloads. Re-test toggling on a live UI when in doubt.

## Message rewind in detail

`messageRewind` is a **messages-only, destructive** local fork of `dsh-message-rewind` **1.7.5** (MIT, Copyright (c) 2026 xCube007). Host and client halves are mounted by default when the master is on; there are no fine settings. Setting the master to `true` is acceptance of its destructive conversation behaviour.

### What the user sees

- Your own messages get **Edit** and **Roll back** actions (labels are localized by the fork). Rollback **attempts** to seed the replacement conversation's composer with the original text through DSH's draft initialization API (`conversation.input.requestDraftInitialization` with the session binding). If the binding or API is unavailable, the text is not restored; if the call throws, the failure is logged with `console.warn`. Either way the rollback has already happened. Edit sends the corrected text as a new prompt. Edit/rollback applies to the selected message and everything after it in the conversation.
- While a turn is active, the actions are blocked (`open-turn`); rewind does not interrupt a running turn. Do not switch the master off in the middle of an operation: a request already sent to the host may still complete.

### What happens on the host

- `inspect` returns only `{ unfinished, queued }` — whether the cut has an open turn and how many queued prompts were found. It does not read workspace snapshots, file lists, Git state or restore hints.
- For rollback/edit, the host builds a truncated branch: it forks the source session at the boundary before the target's turn (`ctx.sessionController.fork({ sessionId, atSeq: boundary })`). Cutting at the first message has no boundary, so a fresh session is created in the same workspace. A carried pin moves to the replacement branch and is applied before source cleanup is attempted.
- A fork copies the source prefix as-is. Pending queued prompts inherited from before the cut are removed from the child's queue before use; if a queued item cannot be cleared, the new child is purged and rollback fails with no result instead of running stale work. For edit, the corrected prompt is then queued to the new branch.
- `execute` first creates the truncated replacement and returns `{ sessionId, sourceSessionId }`; it does not itself wait for source cleanup. In the normal UI flow the client then opens the replacement conversation. If opening it fails, the client does not ask for the source to be purged, and the source stays available as the UI still shows it.
- After the replacement opens, the client waits about 200 ms and then asynchronously requests **best-effort purge** of the source session, with a bounded request timeout. The host tries to detach a live source, remove its session-log directory (up to six attempts, 250 ms apart), and clear archive/pin registry traces, workspace accounting and the projection cache. If the source cannot be detached or the log directory cannot be removed, it tries to archive the source to hide it from the sidebar. Purge returns `removed: true` only when the log directory was actually deleted; a successful archive fallback (`removed: false, archivedOnly: true`) and a failed cleanup (`removed: false, archivedOnly: false`) both return `removed: false`. The client logs a warning whenever `removed !== true`, and either outcome leaves the replacement branch in place. Deletion of the original log is therefore **not guaranteed**: the usual flow creates a truncated replacement and initiates asynchronous cleanup, with a possible archive fallback.
- The success response contains only `{ sessionId, sourceSessionId }`. The host ignores legacy payload fields such as `rewindFiles: true` or `withFiles`: messages-only is a host invariant, not a UI preference. The old file-list UI, "Restore file changes" checkbox, file errors/warnings and file RESTORE code (`files.js`) were removed from the fork.

### Restrictions

- Built-in command messages (`command/run`) can be rolled back but **not edited**: an edit is rejected with `command-not-editable`, so a slash command is never re-sent as a model-visible message.
- A message containing non-text blocks (for example attachments) can be rolled back but **not edited** (`attachments`).
- An empty replacement is rejected (`empty-message`). Invalid targets and missing sessions are rejected. An active turn blocks both actions.
- A request already handed to the host can continue after the toggle is turned off; the client's already-running operation is not a cancellation point.

### What rewind never touches

- **Workspace files are not restored or modified by rewind.** Created, changed or deleted project files stay as the agent left them. Commands, network calls, databases, deployments and other external effects are not undone.
- **DSH's independent `@deepseek-ai/dsh-workspace-changes` service** may keep its own utility snapshots regardless; `messageRewind` does not depend on it, does not call it, and does not disable it. Those records are not a file undo for this plugin and are not consumed here.
- The assistant's final answer and the rewritten conversation after an edit come from the model's new run; this is not a replay of the old run.

Use it only on test or disposable sessions. This is not the Git-backed `/undo` described in the V1 TUI docs: it is a conversation-only, destructive rewind.

## Development and build

### Source layout

```text
package.json                  DSH package manifest (bundle.patch, dsh.client, exports, scripts)
cordis.patch.yml              single row: id opencode-old-ui -> package name
lib/config.js                 canonical Config schema, MASTER_KEYS, defaultOptions
lib/index.js                  host root: composition of child Cordis plugins
lib/host/                     vendored host halves, own waiter/ and notify-bridge/
src/client/root.js            author-owned client composer
src/client/settings-form.js   author-owned settings form (React from the runtime)
vendor/client/                9 client snapshots: 6 unchanged raw + 3 locally modified
                              (message-rewind, classic-sidebar, file-drag) + manifest.json with
                              SHA-256 and localModifications
scripts/build-client.mjs      deterministic client build, no external dependencies
lib/client.js                 GENERATED bundle — do not edit by hand
tests/                        node:test contract and unit tests
docs/                         reference and release docs (packed in 0.1.5)
```

`src/`, `vendor/`, `scripts/` and `tests/` are part of the source repository and are **not** in the tarball. The 0.1.5 `package.json` `files` list includes `lib/**`, `cordis.patch.yml`, `README.md`, `CHANGELOG.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `docs/REFERENCE.md` and `docs/RELEASING.md`. In a packed tarball the README and docs are the copies from pack time. Their relative links between the packaged README, docs and notices resolve inside an installed package; links to source-only paths are labelled as repository-only.

### Client build

```powershell
npm run build:client                    # node scripts/build-client.mjs -> lib/client.js
node scripts/build-client.mjs --check   # rebuild in memory and compare byte-for-byte
```

The script uses only Node >= 22 built-in modules, without esbuild or external dependencies. It validates `vendor/client/manifest.json` and the SHA-256 of every snapshot (six unchanged raw + three locally modified: message-rewind's messages-only fork, classic-sidebar's comment sanitisation, and file-drag's DSH 0.4 read adaptation with 0.3 fallback), normalizes line endings, applies declared behavioural patches (`generatedPatches`, implemented by `VENDOR_GENERATED_PATCHES` in the generator) to the embedded copy, replaces exactly one `window.__ModuleLoader__.load(` call in each vendor file with the internal `__dshRegister(`, and embeds the sources as JavaScript into a single factory `window.__ModuleLoader__.load({ id: 'dsh-opencode-old-ui-experience-ak', ... })`. `react` stays external and comes from the DSH runtime. The build is deterministic, prints the SHA-256 and writes atomically. `--check` rebuilds in memory and exits non-zero if `lib/client.js` is missing or stale.

At the 0.1.5 verification on 2026-12-28, stock CLI Node v24.16.0 ran `node scripts/build-client.mjs --check` and reported:

```text
check: OK — lib/client.js is up to date (385914 bytes, sha256:88d96b090b63117cea9b551dd3d5a740277049e01767d53fc93f4d7be75413a4)
```

`lib/client.js` was rebuilt with the standard generator for the modified file-drag snapshot; the manifest SHA-256 matches its bytes. No generator logic was changed for 0.1.5. For history, the 0.1.4 verification on 2026-12-26 reported (its runtime was unchanged from 0.1.3):

```text
check: OK — lib/client.js is up to date (383596 bytes, sha256:fa49d690c7aa3c942152daa78cce3a23f98e69c1ee37d1d44c092fa5c84ce347)
```

Raw snapshots are never edited by hand without updating the manifest. Changing snapshot bytes requires updating its SHA-256 and, for an intentional fork, declaring `locallyModified` and `localModifications`. Behavioural patches for raw snapshots do not edit the vendor files; the generator applies them from explicit declarations. The settings form and root are embedded into `lib/client.js` at build time too: edit `src/client/*.js`, then rebuild.

### Generated patches

- **`tray-clear-on-pagehide-only` (dsh-tray-flash 0.5.2).** In the generated bundle, `clearOnUnload()` is moved from plugin cleanup into a separate `pagehide` handler (`const clearOnPageHide = () => clearOnUnload()`). With notifications off, host has already removed `/__tray-flash/dots`, so the former cleanup `DELETE` caused a 405. Now cleanup sends no `DELETE` when notifications are off; a real page departure (`pagehide`) sends one. The patch is checked **fail-closed**: before applying, the generator counts every occurrence of `clearOnUnload` in the whole snapshot and requires exactly two (one `function clearOnUnload(` declaration and one call), plus exactly one match of the expected text block; after applying it requires exactly two occurrences again and the single call must be inside the `pagehide` handler. Any mismatch stops the build. The raw file `vendor/client/tray-flash/client.js` and its SHA-256 are unchanged; the patch is declared in `vendor/client/manifest.json` (`generatedPatches`). Cleanup for client-only dispose/HMR while the master is on is done by the adapter in `src/client/root.js`.
- **`delegate-agent-card-and-live-status` (dsh-opencode-task-agents 0.2.3).** Registers the existing `Card` for wire key `delegate_agent`, reads the preset from `args.agent`/`meta.agent` for non-ping `delegate_agent` calls without changing `send_message` (where `agent` is the target child), and suppresses a false `failed` only when the parent's error result is matched to a live or already observed child provably tied to this call (`entry`/`timing`, activation meta or fresh `createdAt`). A launch error without a proven child remains `failed`. Raw snapshot `vendor/client/task-agents/client.js` and its SHA-256 are unchanged; the patch is declared in the manifest and guarded pre/post.
- Generated patches are declared only for `dsh-tray-flash` and `dsh-opencode-task-agents` (applied to the embedded copy; their raw snapshots remain unchanged). Declared local snapshot modifications belong to `dsh-message-rewind` (messages-only fork), `dsh-opencode-classic-sidebar` (comment sanitisation) and `dsh-file-drag` (DSH 0.4 WorkspaceLocation read with DSH 0.3 fallback, absolute path in drag payload); the other six snapshots are unmodified apart from the registration replacement. For every snapshot the generator replaces the single registration call with `__dshRegister(`.

### Tests

```powershell
npm test                           # package.json: node --test tests/*.test.mjs
node --test tests/*.test.mjs       # the same directly
```

**Important Node note.** The functional suites `host-message-rewind.test.mjs`, `client-message-rewind.test.mjs` and `client-file-drag.test.mjs` are self-contained and their files run on stock Node >= 22. The other suites, including `host-config.test.mjs`, load the real runtime of the installed DSH: `@deepseek-ai/schemastery`, `@deepseek-ai/dsh-tools`, Cordis and the actual `dsh-app-boot` compatibility evaluator. Stock Node that cannot read inside `app.asar` fails in `tests/helpers/runtime.mjs` with "DSH runtime node_modules not found" on a plain `npm test` — **that is expected, not a package bug.** Run the full suite in Node mode using the executable of the installed DSH Desktop (`ELECTRON_RUN_AS_NODE=1`). Example for the standard per-user installation:

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
$dshExe = "$env:LOCALAPPDATA\Programs\DeepSeek Harness\DeepSeek Harness.exe"
$testFiles = (Get-ChildItem .\tests\*.test.mjs).FullName
& $dshExe --test $testFiles 2>&1 | Out-Host
Write-Output ("exit code: $LASTEXITCODE")
Remove-Item Env:ELECTRON_RUN_AS_NODE
```

The pipeline `2>&1 | Out-Host` makes PowerShell wait for the GUI application and show its output; the exit code remains in `$LASTEXITCODE`. Adjust `$dshExe` if DSH Desktop is installed elsewhere. With a normal Node and an unpacked runtime, point `DSH_RUNTIME_MODULES` (or `DSH_RUNTIME_DIR`) at it; for the waiter test set `DSH_CORDIS_ENTRY` to the Cordis entry. These are module and contract checks in Node; they do not replace manual testing of the live GUI, real tray, PowerShell toasts or clicking them on the desktop.

**Verification of the 0.1.5 release (2026-12-28)** used two runtimes. Stock CLI **Node v24.16.0** ran `node scripts/build-client.mjs --check`: OK for the bundle above. The full suite ran through the installed Windows x64 DSH Desktop 0.4.0-rc.1 **Electron executable in Node mode** with `ELECTRON_RUN_AS_NODE=1`, `--test --test-concurrency=1`, and every `tests/*.test.mjs` path as arguments (embedded Node v24.22.3, Electron 44.11.5). Result: `tests 76`, `pass 76`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`. The new checks are the real installed DSH compatibility evaluator over manifest fixtures (including runtime version `0.4.0-rc.1`), the `workspace/session-stop` payload assertion (`sessionIds` plus legacy `sessionId`), and three `dsh-file-drag` contract tests: DSH 0.4 `WorkspaceLocation` read/diagnose, DSH 0.3 relative-path fallback for both thrown and structured-error rejection, and attachment drag carrying `absolutePath` then reading that absolute path. Stock CLI Node cannot read the DSH runtime peers inside `app.asar`; a plain `npm test` under it fails in `tests/helpers/runtime.mjs`. These checks do not cover native manual gaps or host tray-scheduler rules described in this reference.

**Historical independent verification of the 0.1.4 release-candidate source (2026-12-26)** also used two runtimes. Stock CLI Node v24.16.0 ran the build check; OK for that release's unchanged bundle hash `fa49d690…cce347`. Its 71-test suite ran through installed DSH Desktop 0.3.0-rc.5 Electron in Node mode with embedded Node v24.22.3 / Electron 44.11.5: `tests 71`, `pass 71`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`. The 0.1.4 runtime/client sources were unchanged from 0.1.3. Those figures are history and are not the 0.1.5 result.

Test files in `tests/`:

- `client-contract.test.mjs` — contract of the built client bundle: one external loader call, lazy factory materialisation, live mount/unmount, notification matrix, tray remount regression (adapter with `uiSession.sessionStatus`), tray cleanup lifecycle (OFF suppresses `DELETE`; HMR with master on sends one keepalive `DELETE`; `pagehide` de-duplicates; listeners do not leak), fail-closed guard for `clearOnUnload`, races and fault tolerance.
- `form-settings.test.mjs` — form registration in the slot, coverage of all 78 `defaultOptions` leaves, fixed `taskAgents.toolName`/`wait`/`waitSubagent`, editable `agentDelegate.toolName`, generic controls for unknown keys, eight masters, groups and subgroups, draft/save/reset, read modes.
- `host-message-rewind.test.mjs` — messages-only host contract: `inspect`/`execute` with and without `rewindFiles:true` do not read `workspaceChanges` and preserve the bytes of control files (created/changed/deleted by the agent); clean `prepareCut`; edit/rollback/fork/queue/commands; refusal during an open turn and for invalid targets; a successful purge targets only the old session's log, not workspace files.
- `client-message-rewind.test.mjs` — executes the client from the built `lib/client.js`: renders actions and dialog without a file list or checkbox; edit sends corrected text and only dialog payload; rollback path supplies source text for draft restoration where the test harness provides the API; success opens the new branch; running/`unfinished` blocks actions.
- `client-task-agents.test.mjs` — task-agent cards and status semantics, including `delegate_agent` card registration and the stale-join regressions added for 0.1.3.
- `client-file-drag.test.mjs` — 0.1.5 checks against the manifest-hash-covered `vendor/client/file-drag/client.js` snapshot (the input verified byte-for-byte by the client build): a DSH 0.4 WorkspaceLocation read succeeds without a legacy call; a DSH 0.3-shaped host is retried after both thrown and structured-error rejection; and attachment drag carries the captured `absolutePath`, reads that absolute path, and delivers the file bytes/name to the composer drop path. It is a VM contract test, not a live desktop drag.
- `host-composer.test.mjs` — host root: child-plugin composition for all masters, notification matrix (tray primary, exactly one toast engine), ordered switching, volatile updates, dispose.
- `host-config.test.mjs` — exports/manifest, `engines.dsh` evaluated by the installed DSH 0.4.0-rc.1 `evaluatePluginCompatibility` (including prerelease admission and 1.0.0-0 rejection), `Config`, defaults and bounds, fixed `taskAgents.toolName`/`wait`/`waitSubagent`, neutrality of model-facing tool descriptions, effective waiter tool list.
- `host-notify-bridge.test.mjs` — bridge loopback limits, click/queue/SSE, title-based session resolution, marker and locale, heartbeat pings and marker recovery, dispose.
- `waiter-adapter.test.mjs` — adapter on the real Cordis from the DSH runtime: ON/OFF for the four tools, timeouts, cancellation, dispose, descendants, diagnostic catalogue branches, errors.
- `tests/helpers/runtime.mjs` — resolver for runtime peers used by tests.

## Architecture

```text
cordis.patch.yml: one insert row
  id: opencode-old-ui  ->  dsh-opencode-old-ui-experience-ak
                 |
                 +--> lib/index.js  (host root, exports Config/apply)  <-- lib/config.js
                 |       |
                 |       +-- always: classic-sidebar, waiter (OFF = pass-through)
                 |       +-- by master: task-agents, agent-delegate, message-rewind,
                 |       |               tray-flash, notify OR notify-bridge+desktop-notifications
                 |
                 +--> lib/client.js  (one bundle, package id, external: react)
                         |
                         +-- always: classic-sidebar, theme, settings-form
                         +-- by master: task-agents, rightbar-pin, compact-button, file-drag,
                                         message-rewind, tray-flash, notify transport (when showToasts)
```

- **One package → one patch row → one host root → one client bundle.** `cordis.patch.yml` inserts only the `opencode-old-ui` row; `package.json` declares `dsh.bundle.patch`, `dsh.client` (`platform: web`, `immediately`, `external: ['react']`, union `inject` of client packages) and the export `./client` → `lib/client.js`. The `platform: "web"` value is the DSH client runtime marker, not a DSH Web product claim.
- **Host root (`lib/index.js`)** exports `Config`, `name` and `apply(ctx, config)`. It reads the eight volatile masters and the one volatile `options` object, builds the desired set of child Cordis plugins and, through a serial queue, mounts or unmounts them as child fibers (`ctx.plugin(module, plainConfig)` / `fiber.dispose()`). Before mounting a new composition, removed/changed children are disposed; the core (`classic-sidebar`) and the single waiter are not restarted. A failing child is logged and does not crash the others. The `task` name is fixed: host root always passes `task-agents` `toolName: 'task'` and ignores manual `options.taskAgents.toolName`; the editable `delegate_agent` name comes from `agentDelegate.toolName`.
- **Unified waiter (`lib/host/waiter/index.js`)** is always mounted. It receives live closures `isEnabled()` and `getOptions()` from host root that read volatile refs at call time. Both the master and the wait options therefore need no adapter remount.
- **`notify-bridge` (`lib/host/notify-bridge/index.js`)** is an author-owned host plugin mounted only when the alternative toast engine is selected. It provides the loopback transport and marker described in [Notifications in detail](#notifications-in-detail). Its 20-second heartbeat pings active SSE streams and restores a lost marker.
- **Client composer (`src/client/root.js`)** is a Cordis plugin with `inject: ['slots']`. It receives DSH's `SyncedConfigRef` for the masters and `options` (`.get()`, `.getSnapshot()`, `.subscribe()`), subscribes to changes and mounts/unmounts vendor client halves through `ctx.plugin(plugin, {})`. Factories are materialised lazily and cached, so re-enabling gets the same plugin object; the core (`classic-sidebar`, `theme`, `settings-form`) is not remounted. For `dsh-tray-flash`, the composer supplies the adapter with extended `inject` described under [Cleanup and reload behaviour](#cleanup-and-reload-behaviour), and tracks `pagehide`/`pageshow` with a `pageHidden` flag. A rejected child `apply` is released through `dispose`.
- **Settings form** is part of the same client bundle but a separate child Cordis plugin, `createOldUiSettingsFormPlugin(require)`. It registers in `plugins.row.config` and writes only through DSH's `configForms.mutate`, with no own network requests or side effects.
- **Volatile contract:** masters are top-level `z.boolean().default(true).volatile()`. The whole `options` object is one volatile object: host gets a stable reference with `.get()` and listens to `loader/volatile-update`; the browser receives a synchronised snapshot for the form and for the toast-transport mount decision. There are no ordinary non-volatile fields in `Config`; defaults are computed by the schema in `lib/config.js` and not duplicated by hand.
- **Vendoring:** `lib/host/` holds host halves (including PowerShell scripts, locales and assets). `vendor/client/` holds nine client snapshots: six unchanged raw and three explicitly locally modified (`dsh-message-rewind`, messages-only; `dsh-opencode-classic-sidebar`, only a sanitised comment-path example; `dsh-file-drag`, DSH 0.4 WorkspaceLocation read with a DSH 0.3 fallback and absolute drag payload) with SHA-256 and `localModifications` in `manifest.json`. The generator applies the declared behavioural patches `tray-clear-on-pagehide-only` to tray-flash and `delegate-agent-card-and-live-status` to task-agents. Which host files were changed and how is listed in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Full limitations and known risks

- **Windows APIs and platform scope.** The documented and tested target is Windows x64 DSH Desktop; Linux, macOS and a DSH Web product are unsupported and unverified, and no evidence is presented that the bundle works there. Tray/taskbar flashing and the PowerShell/WPF toast banners rely on Windows APIs. `koffi` is a native module: building or loading it can fail on a particular machine, and actual native tray behavior still requires manual verification on a desktop. Without `allowBuilds`, the first `add` exits with an error and the bundle does not register; that is not a valid installed plugin configuration, and native tray support is not claimed for it. A prebuilt `koffi.node` (1,060,352 bytes in the tested environment) can already be present in that failed profile and can load even though the bundle is unregistered, so the file's presence or absence is not a success/failure diagnostic. The supported configuration is the normally registered installation obtained by following [Installation reference](#installation-reference): bootstrap the profile, save `allowBuilds: koffi@3.3.8: true` before the first `add`, then verify exit 0, bundle registration and a clean `ignored-builds` report. `allowBuilds` is mandatory for that installation; native tray flashing is in scope only on the registered configuration and is not promised for a failed install. The version is pinned exactly to `koffi` `3.3.8`.
- **Fragility to DSH updates; wide range is not a guarantee.** The custom sidebar and theme rely on internal DSH DOM attributes and slots; file-drag relies on Files-row selectors and composer internals and internal workspace files APIs; message-rewind and task-agents rely on internal client APIs and projections. A DSH update may break individual rules or actions without a loader rejection. Version 0.1.5 declares `>=0.3.0-rc.5 <1.0.0-0`; DSH 0.4.0-rc.1 was exercised by the automated suite plus the recorded isolated Web-host smoke. 0.3.0-rc.5 is the earlier verified baseline only. Future 0.4.x–0.9.x are admitted by the range but unverified and may require a fix; there is no automatic recovery from incompatible internal APIs. Back up the profile, run the regression in an isolated profile after updating DSH, and pin a known working DSH version if the UI breaks.
- **The custom sidebar replaces the stock workspace browser.** It occupies `sidebar.workspaces`; search, drag-sorting and multi-select of the stock browser are not reproduced. Balance and OpenCode Go chips contact external services and appear only when keys/account permit.
- **Vendor file-drag cleanup residue.** The vendor registers an anonymous global `dragend` handler that is not removed on dispose and leaves `globalThis.__dshFileDrag`. Active drag handlers and style are removed when the feature is turned off, but the residual listener remains until the page reloads. Re-test re-enable in the live interface when in doubt.
- **Destructive message rewind (messages-only).** Edit/rollback work only on the conversation. They create a truncated replacement branch, and in the normal UI flow, after the replacement opens, the client asynchronously asks the host to purge the source session log. That cleanup is best-effort: it tries to remove the source log but can fail, and the source may instead be archived as a fallback; deletion is not guaranteed. Workspace files are not restored or modified by rewind, and external effects (commands, network, databases, deployments, etc.) are not undone. `@deepseek-ai/dsh-workspace-changes` may keep its own records independently; `messageRewind` does not depend on, call or disable it. Rollback attempts to seed the replacement composer with the original text through DSH's draft API; if the session binding or draft API is unavailable, the text is not restored, and a thrown error is only logged while the rollback remains done. Edit sends corrected text. An active turn blocks rewind. Use test/disposable sessions only. A request already sent to the host before switching the toggle off may still complete; do not turn the feature off mid-operation. Built-in commands and messages with attachments can be rolled back but not edited.
- **Process-global `koffi` for tray-flash.** Win32 FFI types are registered by name in the process and reused. Repeated OFF→ON notification cycles were exercised in the original release's web-GUI checks, but physical tray/taskbar icon flashing, hot reload and recovery after failure on a real desktop need manual verification. If flashing fails, check the DSH log.
- **Tray focus/dot defaults.** With `stopWhenDotsClear`, `virtualMainDot` and `flashUntilMouseMoves` on, real or virtual dots can start or sustain a flash while DSH is focused. A focused main-session turn can flash until the pointer moves, the active session changes, foreground is lost or `maxFlashSeconds` expires. Real dots outrank the pointer wait and sustain flashing while their report is live, but every flash remains bounded by `maxFlashSeconds` when non-zero (default 1800 s; 0 disables it); stale or unknown dot reporting can trigger the focused-window fallback stop. `onlyWhenUnfocused` is only a fallback for unknown dot state or when `stopWhenDotsClear` is off.
- **Tray-dots cleanup and HMR.** With `notifications` on, an HMR/client-only teardown of the tray client cleans dots with a best-effort keepalive `DELETE /__tray-flash/dots`. If the whole package is removed at the same time (host and client), this `DELETE` can get `405` because the host route is already gone. It is harmless noise only during unload/update; it does not affect the normal OFF→ON notification cycle, where the OFF cleanup no longer sends that request.
- **Automated coverage is narrower than it may look; native notifications are unconfirmed.** The 76 tests exercise basic tray client dot reporting/cleanup, notify-bridge loopback fence/routes/queues/SSE delivery/heartbeat, renderer/transport mount selection, composition, and form/waiter contracts, plus the 0.1.5 range, rewind payload and file-drag adapter checks. Host `attention.mjs`, `dots.mjs` and `tray.mjs` are loaded transitively (the tests import `lib/index.js`), but their host scheduler/flash rules are not called or exercised; native rendering and end-to-end browser `dsh-notify` SSE/click transport are not exercised by this automated suite. Earlier web-GUI checks of the original release explored notification plumbing (routes responding, repeated OFF→ON cycles, clean console); the recorded 0.1.5 pre-release Web-host smoke saw the old UI and notify SSE connect with no console errors or page errors. Actual Windows toast appearance, sound, Action Center entries, physical tray/taskbar flashing and banner clicks depend on Windows/Electron/PowerShell and still need manual checking on a desktop. The alternative engine is a locally modified snapshot and may lag upstream. For 0.1.5 the recorded automated checks are the 76-test suite and deterministic build check on 2026-12-28; for history, 0.1.4 recorded 71 tests on 2026-12-26. No live-desktop manual verification of native notifications is recorded.
- **Task-card stale guard and click target (residual risk).** The ~2-second trust tolerance accepts a catalog entry created at or after `callStart - 2000` ms, or uses activation metadata when `createdAt` is unavailable. Entries older than ~2 s are rejected, but an earlier run's entry inside that tolerance can still be trusted, so an erroneous launch can still display `done`, `running` or `stopped` from the wrong child. The suite's stale cases use 60–120 s old entries and do not cover this boundary. Click trust is separate and not bounded by that tolerance: `canOpen` is computed from any matching non-external catalog entry regardless of age, not from the trusted child. Even an entry rejected for status outside the tolerance can remain clickable, so a failed or ambiguous card may show or open a previous child's session. Before a matching local entry resolves, or for external children, clicking only toggles details. Manual click behaviour was not verified on a live desktop in this docs pass.
- **Subagent waiting.** Local activation-shaped tools only; external providers and workflow/agent-team tools are not covered. `maxWaitMs: 0` can deadlock; waiting does not cancel the child; the child's result arrives as a separate notice. See [Subagent waiting in detail](#subagent-waiting-in-detail).
- **Duplicates are unsupported.** This bundle is not designed to coexist with the old `dsh-opencode-suite`/`dsh-opencode-task-agents`/`dsh-notify`/`dsh-tray-flash`/`dsh-file-drag`/`dsh-message-rewind`/`dsh-desktop-notifications` and similar pieces. There is no automatic migration; remove duplicates first, per the migration steps above.
- **Settings changes.** Live application applies to volatile form fields. Fully disabling or updating the package, or updating DSH, can require a restart. Old profile values are not migrated automatically; only certain defaults are baked in (`maxFlashSeconds: 1800`, `desktop.notifyComplete: false`, and the rest of the schema). The supported fine-settings contract is only the fields declared in `lib/config.js`: unknown nested keys may appear as generic controls, but `SettingsForms` drops them on save and their persistence is not promised. Some operations can finish after a toggle is switched off.
- **Localization gap.** The package's own settings form is currently Russian-labelled (masters heading, Save/Reset, field labels and descriptions), and the alternative desktop-notifications snapshot is already Russified; the default notification engine ships English and Russian dictionary files. There is no English localization of this package's form in 0.1.5; this reference translates its controls. Other UI and error text may be in English or other languages depending on the DSH host.
- **Historical artifacts and documentation packaging.** The released `v0.1.3` tarball was built **before** the English docs cleanup. It still carries the older packaged README and `package.json` description with overstated scope plus an older CHANGELOG snapshot, and it is not rewritten. The `0.1.4` patch was the next tarball, with corrected metadata/docs and `docs/REFERENCE.md` and `docs/RELEASING.md` in its `package.json` `files` allowlist; its historical pre-publication wording belongs to that release. npm records `0.1.4` as published on 2026-12-27, with its older `<0.4.0-0` manifest and docs; `0.1.4` is npm-only and no GitHub Release `v0.1.4` was created. The current `0.1.5` tarball was built from commit `395c4d83593b13c4ba3736e327a3762f5b4c5b7d`, carries refreshed metadata and docs in the same allowlist, and was published on 2026-12-28 to GitHub Release and npm (`latest`). Its bundled docs are the pack-time snapshot; the post-release docs on `main`, including this updated reference, are not in the published tarball. The published tarball's SHA-256 `2a8e3f73eb583414aaac29d85e132a24d1c2fc656fc750b4802ee96e8e7c9a1f` is unchanged, tag `v0.1.5` was not moved, and assets were not replaced. The frozen `v0.1.3` and historical `0.1.4` assets must not be replaced; npm does not automatically receive repository docs.

## Provenance and licenses

- **Own package:** `dsh-opencode-old-ui-experience-ak` 0.1.5 — MIT, Copyright (c) 2026 Anatoliy Kuznetsov. Full text: [LICENSE](../LICENSE). Author-owned original parts include `lib/index.js`, `lib/config.js`, `lib/host/waiter/index.js`, `lib/host/notify-bridge/index.js`, `src/client/root.js`, `src/client/settings-form.js` and `scripts/build-client.mjs`.
- **Author-owned bundled components:** `dsh-opencode-classic-sidebar` 0.3.0, `dsh-opencode-theme` 0.1.2, `dsh-opencode-task-agents` 0.2.3, `dsh-rightbar-pin` 0.1.0, `dsh-compact-button` 0.1.0, `dsh-notify` 0.2.0, `dsh-agent-delegate` 0.1.0. `dsh-wait-subagent` 0.1.0 is the author's earlier idea; its original code is not vendored — the waiter here is an original adapter.
- **External MIT components:** `dsh-file-drag` 0.4.1 by Jiayu REN (locally adapted for DSH 0.4 read API with a 0.3 fallback); `dsh-message-rewind` 1.7.5 by xCube007 (locally forked to messages-only; host also stops with `sessionIds` plus legacy `sessionId`); `dsh-tray-flash` 0.5.2 by its contributors; `dsh-desktop-notifications` 1.0.0 by FANLS05 (locally modified snapshot).
- **Independent community project; no OpenCode source or dependency pin:** this is an independent community project by Anatoliy Kuznetsov, not affiliated with, sponsored by, or endorsed by OpenCode, Anomaly, or DeepSeek, and not a GitHub fork of OpenCode. No upstream OpenCode files are vendored, and no OpenCode version or commit is pinned as a dependency or vendored provenance; the archive commit cited in the README is a dated documentation reference only. "OpenCode-like" in the code and "OpenCode-inspired" in these docs describe style only; internal package names such as `dsh-opencode-classic-sidebar` do not claim to restore upstream UI.
- **Full attribution:** component versions, copyright lines, list of changed host files, generated patches, locally modified snapshots and the complete MIT texts are in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). That document is authoritative.
- **Not included:** `koffi`, React, Cordis and `@deepseek-ai/*` runtime packages are not part of this package's source bundle; they come from npm or the installed DSH runtime as described in [Requirements](#requirements).
