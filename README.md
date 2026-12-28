# OpenCode-Inspired Old UI for DSH: Custom Two-Pane Sidebar & Dark Theme

An unofficial, independent community plugin for **DeepSeek Harness (DSH) Desktop** on Windows x64. It brings an OpenCode-inspired old-style look: a dark theme and a custom two-pane project/session sidebar inside DSH's own collapsible sidebar. It is not OpenCode or an upstream V1/V2 restoration, and is not affiliated with or endorsed by OpenCode, Anomaly or DeepSeek.

**Version 0.1.5** · Compatibility patch for DSH 0.4.0-rc.1 (2026-12-28) · tested on Windows x64 with DSH Desktop 0.4.0-rc.1; DSH Desktop 0.3.0-rc.5 is the earlier verified baseline · declared `engines.dsh`: `>=0.3.0-rc.5 <1.0.0-0`.

> **0.1.5 compatibility note (2026-12-28).** `engines.dsh` is now `>=0.3.0-rc.5 <1.0.0-0`; `messageRewind` sends `workspace/session-stop` with `sessionIds` (and keeps legacy `sessionId`); `fileDrag` reads workspace files through DSH 0.4's `WorkspaceLocation` API with a 0.3 relative-path fallback. See [CHANGELOG.md](CHANGELOG.md#015---2026-12-28). The wide range is **loader admission, not a compatibility guarantee**: only DSH 0.4.0-rc.1 was exercised for this release, with 0.3.0-rc.5 as the earlier tested baseline. Unverified future 0.4.x–0.9.x builds may break internal APIs and require a fix; if a newer DSH causes problems, pin a known working DSH version instead of expecting an automatic recovery.

> **Rewind is destructive and on by default.** `messageRewind` is messages-only: it truncates the conversation, then in the normal UI flow asynchronously attempts to purge the original session log (it may archive the source if that fails). It never restores files or external effects. Use disposable sessions or turn it off.

> **Release status (post-release update, 2026-12-28).** `v0.1.5` is published on both routes: the [GitHub Release v0.1.5](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases/tag/v0.1.5) was published at 2026-12-28 13:00:36 UTC (16:00:36 MSK), and npm `dsh-opencode-old-ui-experience-ak@0.1.5` — the `latest` dist-tag — was published at 13:36:55 UTC (16:36:55 MSK). The published tarball is unchanged: 282,334 bytes, SHA-256 `2a8e3f73eb583414aaac29d85e132a24d1c2fc656fc750b4802ee96e8e7c9a1f`. This post-release documentation lives only on `main` and is **not** part of that tarball; the bundled docs are a pack-time snapshot and may still say publication is separate. See the [dated post-release note](CHANGELOG.md#post-release-documentation-note-2026-12-28).

## Install version 0.1.5

Install `0.1.5` from the **npm registry** or from its **published GitHub Release assets**. Both routes are live (npm `latest` is `0.1.5`; the `v0.1.5` GitHub Release is published); the [npm registry](https://www.npmjs.com/package/dsh-opencode-old-ui-experience-ak) and [v0.1.5 release](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases/tag/v0.1.5) remain authoritative for availability when you install. The verification recorded in this document was performed on the locally built `0.1.5` release tarball, not on a post-publication download. The published tarball is an immutable pack-time snapshot; post-release docs on `main` are not inside it.

**Choose one distribution route for 0.1.5:**

- **npm registry.** After the profile has been bootstrapped and allowed as described below, ask DSH's Plugin Manager CLI to add the exact version:

  ```powershell
  dsh plugin --profile old-ui-test add dsh-opencode-old-ui-experience-ak@0.1.5
  ```

- **GitHub Release.** Open the published [`v0.1.5` release](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases/tag/v0.1.5) and download `dsh-opencode-old-ui-experience-ak-0.1.5.tgz` together with its `.sha256` and `.sha512` sidecars. Verify both digests against the recorded values, then pass the downloaded tarball path to the same CLI as shown in the fresh-profile sequence below. The npm registry record also provides that package tarball's registry integrity.

**Earlier releases are historical snapshots.** npm records `0.1.4` as published on 2026-12-27; it is **npm-only** — no GitHub Release `v0.1.4` was created — and its npm tarball is the earlier package with the old `<0.4.0-0` manifest and is not this `0.1.5` build. The earlier `v0.1.3` GitHub Release is **frozen**: it predates the English documentation cleanup and still packages the older README, `package.json` description and CHANGELOG snapshot, including wording that overstated the project's scope. Do not rebuild, overwrite or substitute those older assets.

### Fresh isolated profile: tested order

These steps follow the verified fresh-profile sequence on Windows x64 with DSH Desktop 0.4.0-rc.1 and its bundled CLI/pnpm, in an isolated profile; the earlier 0.3.0-rc.5 runtime used the same broad sequence. Use a **new, empty directory** as `DSH_HOME` so your normal DSH profiles are untouched, and set it in the same PowerShell session before the first CLI command:

```powershell
$env:DSH_HOME = 'C:\temp\dsh-old-ui-test-home'
```

Substitute a path you control. The examples use the profile name `old-ui-test`; if you choose another name, substitute it consistently. A global `dsh` command is not guaranteed to be on `PATH`; if yours is not, call the CLI of your installed DSH directly. If `DSH_HOME` is unset, DSH uses its usual `%USERPROFILE%\.dsh` location.

1. **Choose npm or GitHub Release.** For npm, use the exact-version command shown above; npm itself verifies registry integrity. For GitHub Release, obtain the `0.1.5` tarball and check both separately recorded SHA-256 and SHA-512 sidecars as follows. A README packed inside an immutable archive cannot carry that archive's own digest without changing it; the published `0.1.5` sidecars and the [post-release note](CHANGELOG.md#post-release-documentation-note-2026-12-28) record the published digests. If either digest does not match, do not install the file.

   ```powershell
   Get-FileHash -Algorithm SHA256 .\dsh-opencode-old-ui-experience-ak-0.1.5.tgz
   ```

2. **Initialize the new profile first (both routes).** Run the install bootstrap with no package argument:

   ```powershell
   dsh plugin --profile old-ui-test install
   ```

   On a fresh `DSH_HOME` this creates `$env:DSH_HOME\profiles\old-ui-test` with the profile template, including `package.json`, `cordis.patch.yml`, `pnpm-lock.yaml` and `pnpm-workspace.yaml`, and exits 0 (`Already up to date` was observed in the documented smoke). This bootstrap is required before editing `allowBuilds`: the CLI creates `pnpm-workspace.yaml` only while initializing the profile.

3. **Allow `koffi`'s build script before the first `add` (both routes).** Open the generated `$env:DSH_HOME\profiles\old-ui-test\pnpm-workspace.yaml`, keep its existing keys, and add or update:

   ```yaml
   allowBuilds:
     koffi@3.3.8: true
   ```

   `koffi` is the native Windows module used by tray flashing. The `allowBuilds` syntax depends on your pnpm version; follow the installer's message. Do not run `add` until this permission is saved. Full detail and observed failure modes: [Installation reference](docs/REFERENCE.md#installation-reference).

4. **Install 0.1.5 for the first time with the CLI of your installed DSH.** `--profile` goes before the `add` arguments. DSH Desktop normally manages plugins through Plugin Manager or that CLI. Use the one command for your chosen route: the npm spec above, or the GitHub Release tarball path below.

   ```powershell
   dsh plugin --profile old-ui-test add .\dsh-opencode-old-ui-experience-ak-0.1.5.tgz
   ```

5. **Check success with discriminating signals, not just a native file.** Treat the install as successful only when all of the following hold:
   - `add` exits with code **0** and prints normal completion/dependency output, without `ERR_PNPM_IGNORED_BUILDS`;
   - `dsh-opencode-old-ui-experience-ak` is listed in `dsh.profile.bundles` in `$env:DSH_HOME\profiles\old-ui-test\package.json`;
   - this reports `None` rather than `koffi`:

     ```powershell
     dsh plugin --profile old-ui-test ignored-builds
     ```

   Presence of native `koffi.node` is only an optional extra check, **not proof of success**: after an add that exited 1 because the build script was ignored, the prebuilt `@koromix/koffi-win32-x64/win32_x64/koffi.node` was already present in the tested DSH 0.3.0-rc.5 profile even though the bundle was not registered. Instead, rely on the exit status, output, bundle membership and ignored-builds state above.

   A successful add may still print a non-blocking peer warning; see [Observed peer warning and retry limits](docs/REFERENCE.md#observed-peer-warning-and-retry-limits). Only after these checks should you start DSH on that isolated test profile and inspect the sidebar, theme and package settings in Plugin Manager. Live GUI and native-notification QA are separate from this install smoke.

**If the first `add` fails without `allowBuilds`:** the dependency can be recorded even though the bundle is not registered. Adding the permission later and retrying in the same profile can exit 0 and run koffi's install, yet still leave the bundle unregistered. Discard that test profile and `DSH_HOME`, create a fresh one, and repeat from the initialization bootstrap above; do not reuse the failed profile.

**Switching your desktop profile is a separate step.** Close DSH, back up the profile, remove plugins that duplicate this bundle, then install and test. There is no automatic migration or settings transfer; rollback means restoring the saved profile. Start with [Desktop profile migration and backup](docs/REFERENCE.md#desktop-profile-migration-and-backup).

Jump to: [What it adds](#what-this-bundle-adds) · [Features](#features-in-detail) · [Compatibility](#compatibility) · [Settings](#settings-and-customization) · [Limitations](#known-limitations) · [FAQ](#faq) · [License](#license-and-contributing)

## What this bundle adds

Everything ships as **one DSH plugin bundle**: one `opencode-old-ui` patch row, one host root and one client bundle. Two core pieces mount without individual toggles; eight optional features each have a master toggle, all `true` by default.

**Core — always mounted while the bundle is active**

- **OpenCode-inspired dark theme.** A calm dark palette for DSH's dark theme: near-black grey surfaces, one muted accent, tighter radii and local Windows fonts. It is CSS only: token overrides plus dark-scoped rules that restyle colours and some controls. DSH keeps its own layout and components; the light theme is untouched.
- **Custom two-pane project/session sidebar.** A narrow rail of project tiles (`All`, your projects, `+`) beside the sessions of the selected project. It renders inside DSH's existing collapsible sidebar and replaces DSH's stock workspace browser. It keeps a new-session button, pin, mark, rename, fork, copy id, archive/restore and archive view, project rename/delete-from-registry, subagent genealogy while a child session is open, attention markers, Plugins/Schedules buttons in the Windows caption strip, and optional balance / OpenCode Go quota chips.

**Not carried over:** workspace search, drag-sorting and multi-select are not implemented. Collapsing DSH's sidebar still leaves its narrow rail. This is not a persistent, always-visible or pinned-open sidebar.

**Eight optional master toggles — all on by default**

| Toggle | What it enables |
|---|---|
| `taskAgents` | The `task` tool for OpenCode-style markdown agents, and inline cards for agent calls. |
| `rightbarPin` | Auto-opens DSH's right sidebar on the Files page when you enter a session or project. |
| `compactButton` | A Compact button in the composer that runs DSH's `/compact`. |
| `notifications` | Windows tray/taskbar attention plus optional toasts from one selected renderer. |
| `waitForSubagent` | Holds several local delegation calls until their child finishes. |
| `agentDelegate` | The host-only `delegate_agent` tool for DSH Agent Presets. |
| `fileDrag` | Drag files and folders from DSH's right Files panel into the composer. |
| `messageRewind` | Edit or roll back your own messages; destructive and messages-only. |

**Not included or not claimed**

- Not an OpenCode distribution, fork, plugin, theme port or emulator. No upstream OpenCode code is included or pinned as a dependency, and no upstream UI is restored or reproduced.
- No tab-based navigation of its own: no top tabs, side or vertical document tabs, or tab groups.
- Not a whole-app layout: both custom panes live inside DSH's own collapsible sidebar region.
- Not general OS drag-and-drop; only DSH Files-panel rows dragged into the composer. Rewind never restores files.
- Not separately installable in 0.1.5: one bundle, one documented install. The pieces are toggled, not installed individually.
- No verified support for Linux, macOS or a DSH Web product. The documented and tested target is Windows x64 DSH Desktop.

## Why an old-style interface?

The layout keeps the selected project and its sessions side by side in DSH's left sidebar: a narrow project rail with attention markers for working, waiting and unread sessions, and the active project's session list next to it. Inline agent cards keep the delegated task, live status and timer in the conversation; a card can open its child when a local target is resolved (with the caveats below). Dragging from the Files panel lets you drop a Files-panel item directly into the composer. For someone who prefers this compact, dark, classic-style project and session browsing inside DSH, that is the point. No speed or productivity gain has been measured or is promised.

## Features in detail

Each optional feature has one master toggle; fine settings live in the package's form. Defaults come from `lib/config.js`; every field and range is in [Settings reference](docs/REFERENCE.md#settings-reference).

### Core: dark theme and two-pane sidebar

Always mounted while the bundle is active.

- **Theme (`dsh-opencode-theme` 0.1.2).** CSS only, scoped to DSH's dark theme (`html body[data-ds-dark-theme]`). It is more than colour tokens: 29 rule blocks — one token block plus 28 dark-scoped rules — set surfaces, borders, composer focus rings, file-row text and icon treatment, hover/focus states, settings-launcher colour, tool/subagent call-card spacing and borders, a grid-column alignment and selection colours. DSH keeps its own layout and components, but its dark-theme colours and several controls are restyled. The light theme is untouched.
- **Sidebar (`dsh-opencode-classic-sidebar` 0.3.0).** A custom redraw of the DSH sidebar region as two panes: a narrow project rail and the selected project's sessions. It occupies the `sidebar.workspaces` slot and replaces DSH's stock workspace browser. Session actions: pin, mark, rename, fork, copy id, archive; restore from the archive view. Project actions: rename, delete-from-registry (the folder is kept); plus an archive view, subagent genealogy while a child session is open, and attention markers. Plugins and Schedules move into the Windows caption strip. The name is historical; this is the bundle's own UI, not upstream OpenCode's sidebar. Full inventory: [Sidebar and theme](docs/REFERENCE.md#sidebar-and-theme).
- **Boundaries:** no workspace search, drag-sorting or multi-select. Collapsing DSH leaves DSH's narrow rail, not an always-open overlay. Balance and OpenCode Go chips query external services and appear only when the account or API key is available.

### taskAgents: task tool and agent-call cards

Enabled by default. Adds the OpenCode-style **`task`** tool (its name is fixed) and inline cards for calls to `task`, `subagent`, `subagent_fork`, `send_message` and `delegate_agent` under its default wire name. Cards show a colour-coded agent/type, the task, live status and timer, and expandable details. Agent definitions are markdown files read from `~/.config/opencode/agents` and then `~/.config/opencode/agent`, or from `taskAgents.agentsDirs` when set. `descriptionLimit` defaults to 240.

**Stale-entry and click limits (unchanged through 0.1.5):**

- The status guard **reduces** false `done`, `running` and `stopped` results. A catalog entry counts as trusted only when its `createdAt` is at or after the call start minus 2000 ms, or, when `createdAt` is unavailable, when activation metadata is present. A previous run's entry created within that roughly 2-second tolerance can still be accepted, so a launch error can still show `done`, `running` or `stopped` from the wrong child. The suite's stale-entry tests use entries 60–120 seconds old and do not exercise this boundary.
- Clicking a resolved local card opens its child session when available; otherwise the click expands details. The ~2-second tolerance bounds only status trust, not the click target: `canOpen` uses any matching non-external catalog entry regardless of age, so even a stale entry outside the tolerance can remain clickable — a failed or ambiguous card may still show or open a previous child's session. Before a matching local entry resolves, or for external children, clicking only toggles details. Manual click behaviour was not tested on a live desktop in this pass.

Changing `agentDelegate.toolName` from `delegate_agent` leaves the host tool working under the new name, but the static rich-card registration does not follow it. `taskAgents.toolName` is always `task`; `wait` and `waitSubagent` are forced off because waiting belongs to `waitForSubagent`. More: [Agent cards and delegation](docs/REFERENCE.md#agent-cards-and-delegation-in-detail).

### rightbarPin: open the right Files panel automatically

Enabled by default. On entering a session or project, the bundled component opens DSH's right sidebar on the Files page. Its own **Right sidebar pin** option in DSH General Settings (stored in `localStorage` under `dsh-rightbar-pin:enabled`, default on) must also be enabled. It does not close the panel for you. Details: [Right-bar pin](docs/REFERENCE.md#right-bar-pin-in-detail).

### compactButton: a Compact button in the composer

Enabled by default. Adds a **Compact** button to the composer toolbar that invokes DSH's built-in `/compact` command. It is client-only: disabled during an active turn, with a spinner and localized progress/error messages while working. No fine settings. Details: [Compact button](docs/REFERENCE.md#compact-button-in-detail).

### notifications: Windows attention and toasts

Enabled by default.

- **Tray/taskbar attention** (`dsh-tray-flash` 0.5.2) uses Windows APIs and the native `koffi` module. **Flashing is not limited to an unfocused window.** With the defaults (`stopWhenDotsClear: true`, `virtualMainDot: true`, `flashUntilMouseMoves: true`), real or virtual attention dots can start or sustain a flash even while DSH is focused: a focused main-session turn can flash until the pointer moves, the active session changes, the window loses foreground, or `maxFlashSeconds` expires. Real dots outrank the pointer wait and sustain flashing while their report is live, but every flash still ends at the `maxFlashSeconds` deadline (1800 s by default; `0` removes it); when dot reporting is stale or unknown, the focused-window fallback may stop the flash. `onlyWhenUnfocused` is the fallback when dot state is unknown or `stopWhenDotsClear` is off.
- **Toasts** are controlled by `notifications.showToasts` (default `true`). Only one toast **renderer/engine** is active at a time: **`dsh-notify`** (default) or the locally modified **`dsh-desktop-notifications`** alternative. `dsh-notify` shows its own WPF banner at the bottom right; `theme: 'auto'` follows the DSH palette, so a light DSH theme can produce a light banner. With `popup: false` it uses a native Windows toast instead, and it adds Windows Action Center entries via PowerShell. The alternative tries an Electron notification when hosted in Electron's main process (`useElectron: true`) and otherwise uses a PowerShell-WPF banner. Whenever toasts are enabled, the `dsh-notify` **client transport** (SSE and click routing) is mounted for either renderer; our `notify-bridge` supplies the routes for the alternative. Events, sound, theme, limits and logging are configurable.
- **Verification gap:** the suite exercises basic tray client dot reporting/cleanup, notify-bridge loopback fence/routes/queues/SSE delivery/heartbeat, and renderer/transport mount selection. Host scheduler/flash rules, native rendering and the real browser `dsh-notify` SSE/click transport are not exercised. Actual Windows toast appearance, sound, click handling, Action Center entries and physical tray/taskbar flashing remain unverified on a live desktop. Full details: [Notifications in detail](docs/REFERENCE.md#notifications-in-detail).

### waitForSubagent: wait for local children

Enabled by default. One always-mounted host adapter holds an activation-shaped tool result until the locally spawned child is idle for `task`, `subagent`, `subagent_fork` and `delegate_agent`. With `waitForDescendants: true` (default), it also waits for working descendants. `maxWaitMs` defaults to `0` (no time limit); `pollIntervalMs` defaults to `1000`.

**Boundaries:** only local children returned as activation-shaped results are covered. External providers, `workflow`, `workflow_ptc`, agent-team tools, `send_message`, `wait_agent` and `list_agents` are not. `maxWaitMs: 0` can deadlock if a child waits for an answer only the blocked parent can give; set a finite limit or cancel the turn. Waiting never cancels the child; turning the toggle off, timing out or cancelling the parent only stops the wait. The child's final answer arrives as the normal completion notice. More: [Subagent waiting in detail](docs/REFERENCE.md#subagent-waiting-in-detail).

### agentDelegate: delegate to DSH Agent Presets

Enabled by default. Adds the host-only **`delegate_agent`** tool, which delegates to a DSH Agent Preset by preset ID or unique display name. The live preset catalogue is added to the system prompt, and the child is started through the fixed `spawn` provider. Its only fine setting is `agentDelegate.toolName` (default `delegate_agent`, editable); the waiter follows the configured name, but the rich card is tied to the default wire name. The tool itself has no client half. Details: [Agent cards and delegation](docs/REFERENCE.md#agent-cards-and-delegation-in-detail).

### fileDrag: drag from the Files panel to the composer

Enabled by default. Drag a file or folder row from DSH's right **Files** panel into the composer. This is not general OS drag-and-drop into DSH. Modes are stored in `localStorage` under `dsh-file-drag:mode`: **`chip`** (default; an inline file card/reference), **`attachment`** (upload as an attachment), and **`mention`** (insert an `@path` mention). Hold **Alt** while dropping for a one-off mention. Folders cannot be attachments; they fall back to a chip or mention. The mode switch is in the vendor's General Settings row, not in this package's form. Turning `fileDrag` off removes active handlers and styles, but the vendor's global `dragend` listener and `globalThis.__dshFileDrag` remain until the page reloads. More: [File drag in detail](docs/REFERENCE.md#file-drag-in-detail).

In 0.1.5 the bundled `dsh-file-drag` snapshot is adapted for DSH 0.4: dropping an attachment or calling `window.__dshFileDrag.diagnose(...)` first calls `workspaceFiles.readBytes(sessionId, { path: absolutePath }, {})`, using the row's absolute `data-files-path` (carried in the drag payload as `absolutePath`). If that new call fails or throws, it retries the original DSH 0.3 relative-path call `readBytes(sessionId, relativePath, {})`. Thus the drag path supports both client contracts. The new absolute-path read was exercised on DSH 0.4.0-rc.1; the legacy branch is covered by unit tests with both thrown and structured-error rejection, not by a fresh end-to-end run on a 0.3.0-rc.5 installation. This does not make future DSH file APIs compatible automatically.

### messageRewind: destructive and messages-only

Enabled by default. Adds **Edit** and **Roll back** actions to your own messages. **Destructive, messages-only.**

- A rewind or edit first creates a truncated replacement branch; queued prompts inherited from the cut prefix are cleared from the new branch. Once the replacement opens, the normal UI flow asynchronously asks the host to purge the original session log (about 200 ms later). That purge is best-effort: it can remove the log, archive the source as a fallback, or log a failure; deletion is not guaranteed.
- Rollback **attempts** to put the original text into the replacement composer through DSH's draft API. If the binding or draft API is unavailable, or the call throws, the rollback remains done and the text is not restored; the failure is logged where available.
- An active turn blocks both actions. Built-in command messages and messages with attachments can be rolled back but not edited. A request already sent to the host can finish after the toggle is switched off, so do not disable mid-operation.
- **It never restores files on disk or undo external effects** (commands, network calls, databases, deployments). DSH's independent `@deepseek-ai/dsh-workspace-changes` service may keep its own records; `messageRewind` does not depend on it, call it or disable it. Use only on test or disposable sessions. Turn the toggle off if you do not want this behaviour.

Details: [Message rewind in detail](docs/REFERENCE.md#message-rewind-in-detail).

## Old-style UI vs upstream OpenCode V1 and V2

Only narrow facts are compared here; they were checked on **2026-12-26**. V1 quotes were verified in the archived MDX at commit [`e78283a`](https://github.com/anomalyco/opencode/tree/e78283a2217c8c7501c5b45a4687ab1781f8e8c2/services/site/src/docs/v1/content) (the v2.6.7 release commit). The live [V1 archive landing page](https://opencode.ai/v1/docs/) exists, but nested live V1 URLs may redirect to current V2 docs. These are not descriptions of every upstream surface, and this bundle implements none of these upstream interfaces.

| | Upstream OpenCode V1 (archived sources) | Upstream OpenCode V2 line | This bundle (`dsh-opencode-old-ui-experience-ak`) |
|---|---|---|---|
| What the sources say (checked 2026-12-26) | Archived `index.mdx` describes OpenCode as a terminal-based interface, desktop app or IDE extension. The archive includes `web.mdx`; `keybinds.mdx` lists `sidebar_toggle`. | The current line spans TUI, Web and Desktop. The latest v2 release listed on 2026-12-26 was `v2.6.7`. | Independent community bundle for DSH Desktop, version `0.1.5`, tested on Windows x64; its versions never refer to OpenCode versions. |
| Specific dated detail | `tui.mdx` describes a terminal TUI; its `/undo` reverts file changes and says Git is used to manage them. | The `v2.6.0` notes mention top tabs remaining the default and a reworked Navigation/Sidebar layout: Tabs (Top or Side) or the new Sidebar list under Settings → Preferences. | OpenCode-inspired dark theme and custom two-pane project/session sidebar inside DSH's collapsible sidebar. No OpenCode code and no tab interface of its own. |
| Relationship | None: not bundled, restored or reproduced. | None: not emulated, replaced, or offered as an alternative or downgrade. | Independent project by Anatoliy Kuznetsov, MIT. |

In short, neither upstream line is the template for this bundle. "Old UI" names the OpenCode-inspired dark workspace and compact project/session navigation built here for DSH. The internal package name `dsh-opencode-classic-sidebar` is historical and does not claim to be upstream OpenCode's sidebar. If you want upstream OpenCode itself, use the upstream project. If you want an OpenCode-inspired style inside DSH without downgrading DSH, this bundle is for you.

**Sources.** Archived V1 MDX at `e78283a`: [index.mdx](https://raw.githubusercontent.com/anomalyco/opencode/e78283a2217c8c7501c5b45a4687ab1781f8e8c2/services/site/src/docs/v1/content/index.mdx) · [tui.mdx](https://raw.githubusercontent.com/anomalyco/opencode/e78283a2217c8c7501c5b45a4687ab1781f8e8c2/services/site/src/docs/v1/content/tui.mdx) · [keybinds.mdx](https://raw.githubusercontent.com/anomalyco/opencode/e78283a2217c8c7501c5b45a4687ab1781f8e8c2/services/site/src/docs/v1/content/keybinds.mdx) · [web.mdx](https://raw.githubusercontent.com/anomalyco/opencode/e78283a2217c8c7501c5b45a4687ab1781f8e8c2/services/site/src/docs/v1/content/web.mdx) · [ide.mdx](https://raw.githubusercontent.com/anomalyco/opencode/e78283a2217c8c7501c5b45a4687ab1781f8e8c2/services/site/src/docs/v1/content/ide.mdx). V2: [anomalyco/opencode](https://github.com/anomalyco/opencode), [v2.6.0 release notes](https://github.com/anomalyco/opencode/releases/tag/v2.6.0), [v2.6.7 release](https://github.com/anomalyco/opencode/releases/tag/v2.6.7). Upstream moves quickly; this dated snapshot is context, not a compatibility statement.

## Compatibility

| | Declared or scoped | Observed for the 0.1.5 release (2026-12-28) |
|---|---|---|
| DSH engine range | `engines.dsh: >=0.3.0-rc.5 <1.0.0-0` — manifest admission only | DSH's own `evaluatePluginCompatibility` in the installed **0.4.0-rc.1** runtime accepts it. The same check accepts fixtures `0.3.0-rc.5`, `0.4.0-rc.1`, `0.5.0-rc.1`, `0.5.0` and `0.9.9`; rejects `1.0.0-0`, `1.0.0-alpha.1`, `1.0.0`, `1.0.1`, `0.3.0-rc.4` and `0.2.9`. Acceptance is not a test of those versions. |
| DSH versions actually exercised | Not inferred from the range | **0.4.0-rc.1**: automated runtime suite on Windows x64, plus a recorded isolated Web-host smoke of the candidate with byte-identical `lib/client.js` and the same host code (two vendored host files only had their line endings normalized LF for the final commit). **0.3.0-rc.5** is the earlier verified baseline (0.1.4 runtime; 0.1.5 legacy file-drag branch covered only by unit tests). Future 0.4.x–0.9.x are untested. |
| OS / architecture | Documented and tested target only: Windows x64 | Windows x64 |
| CLI Node | `engines.node: >=22` | **v24.16.0** — ran `node scripts/build-client.mjs --check`: OK |
| Full test suite | — | Installed DSH Desktop 0.4.0-rc.1 Electron executable in Node mode (`--test --test-concurrency=1`): embedded **Node v24.22.3**, **Electron 44.11.5**; **76/76 passed**, 0 failed, 0 skipped. This includes the actual DSH compatibility evaluator and three new contract tests for file-drag's two read contracts. |
| Bundle hash | — | `lib/client.js`: 385,914 bytes, SHA-256 `88d96b090b63117cea9b551dd3d5a740277049e01767d53fc93f4d7be75413a4` |

- **Two runtimes.** Stock CLI Node v24.16.0 can run the build check but cannot resolve the DSH runtime peers inside `app.asar`; a plain `npm test` with that Node fails in the runtime resolver. The 0.1.5 suite ran through the installed DSH 0.4.0-rc.1 Electron executable in Node mode, whose embedded Node is v24.22.3 with Electron 44.11.5 — not on stock CLI Node v24.16.0. Version 0.1.5 changes runtime/client code; the 71-test result in the historical references is the 0.1.4 measurement.
- **Wide range is admission, not support.** DSH checks `engines.dsh` with prereleases included in the semver range; plain `semver.satisfies(..., { includePrerelease: false })` is stricter for candidates such as `0.4.0-rc.1` and is not what this loader uses. The range `>=0.3.0-rc.5 <1.0.0-0` lets the loader consider future `0.4.x–0.9.x`, but none of those versions was tested here. Sidebar, theme, drag, cards and rewind rely on DSH internals (DOM attributes, slots, client APIs and projections) and can break without warning. There is no automatic recovery or compatibility shim for incompatible internal APIs. Back up your profile, retest in an isolated profile, and if an update breaks the bundle, pin a known working DSH version until a compatible plugin release exists.
- **Other platforms are unsupported and unverified.** Linux, macOS and a DSH Web product have no evidence of working support. Tray/taskbar flashing and PowerShell/WPF toasts use Windows APIs in any case. `platform: "web"` in the manifest describes the DSH client runtime, not a web edition of DSH.
- **One bundle only.** Do not keep duplicates of the separate plugins it replaces; see [Desktop profile migration and backup](docs/REFERENCE.md#desktop-profile-migration-and-backup).

## Settings and customization

Open the bundle's configuration control in the Plugin Manager row for `dsh-opencode-old-ui-experience-ak`. It appears once the client registers the `plugins.row.config` slot. The bundle has its own form because DSH 0.3.0-rc.5's stock Plugin Manager does not generate a settings page from the `Config` schema. **The bundle's own form is currently labelled in Russian** (for example «Основные функции», «Сохранить», «Сбросить»); this guide gives English translations.

- **Master toggles** sit at the top under «Основные функции» (Main features). Each of the eight booleans applies immediately when clicked, outside the fine-settings draft. All default to `true`.
- **Fine settings** sit below in collapsible groups: **78 leaf settings — 75 editable and 3 fixed**. Edits collect in a validated draft; «Сохранить» (Save) applies valid changes atomically, and «Сбросить» (Reset) discards unsaved edits back to the last saved values, not factory defaults. If the host rejects a save, the form shows an error and keeps the draft.
- **Storage:** changes are written as an override for the `opencode-old-ui` row in the profile's `cordis.patch.yml`, not into package files, and survive restarts. Defaults come from [`lib/config.js`](lib/config.js). Unknown nested keys are outside the supported contract; DSH's settings runtime drops them on save.
- **Fixed fields:** `taskAgents.toolName` is read-only `task` (manual YAML values are ignored by the host). `taskAgents.wait` and `taskAgents.waitSubagent` are always off and shown inactive; waiting is governed by `waitForSubagent`. `agentDelegate.toolName` stays editable.
- **Live application:** master toggles mount or unmount their parts without a DSH restart, and saved fine settings propagate by subscription. Updating or fully disabling the bundle, or updating DSH itself, may still require an app restart. Settings from old separate plugins are not transferred automatically.

Selected defaults: `notifications.showToasts: true`, `notifications.toastEngine: 'dsh-notify'`, `notifications.tray.maxFlashSeconds: 1800`, `notifications.notify.notifyComplete: false`, `notifications.desktop.notifyComplete: false`, `waitForSubagent.maxWaitMs: 0`, `waitForSubagent.waitForDescendants: true`, `waitForSubagent.pollIntervalMs: 1000`, `waitForSubagent.tools: ['task', 'subagent', 'subagent_fork', 'delegate_agent']`, `taskAgents.descriptionLimit: 240`, and `agentDelegate.toolName: 'delegate_agent'`. Every field, range and default is in [Settings reference](docs/REFERENCE.md#settings-reference); sources of truth are [`lib/config.js`](lib/config.js) (shipped) and `src/client/settings-form.js` (repository only, not shipped in the tarball).

## Known limitations

- **Rewind is destructive and on by default.** It replaces the conversation with a truncated branch; in the normal UI flow, after the replacement opens, the client starts asynchronous best-effort cleanup of the original session log. Removal can fail; the host may archive the source instead, or log a warning if neither succeeds. Workspace files and external effects are not restored or undone. Rollback only *attempts* to put the original text back into the composer via DSH's draft API; if the API or binding is unavailable, it is not restored and the rollback still happened. Use only test/disposable sessions; active turns block rewind; commands and attachments can be rolled back but not edited; do not disable mid-operation.
- **Task-card stale guard and click target are limited.** The ~2-second `createdAt` tolerance bounds only status trust: within it, a previous run's entry can be treated as this call's child and a launch error can show `done`, `running` or `stopped` from the wrong child. The stale tests use entries 60–120 s old and do not cover the boundary. Clicking uses the unfiltered catalog entry regardless of age: a stale entry outside the tolerance can remain clickable even when its card shows failed, so a failed or ambiguous card may still show or open a previous child's session. Before a matching local entry resolves, or for external children, clicking only toggles details. Manual click behaviour was not verified here.
- **Native notifications are unverified, and automated coverage is narrow.** Tests exercise basic tray client dot reporting/cleanup, notify-bridge loopback fence/routes/queues/SSE delivery/heartbeat, and renderer/transport mount selection. Host `attention.mjs`, `dots.mjs` and `tray.mjs` load transitively via `lib/index.js`, but their scheduler/flash rules, native rendering and end-to-end browser `dsh-notify` SSE/click transport are not exercised by the automated suite; the recorded isolated Web-host smoke observed the notify SSE connection. Actual Windows toast appearance, sound, clicks, Action Center entries and physical tray/taskbar flashing remain unverified on a live desktop. `koffi` is native, pinned to `3.3.8`, and needs its build script allowed before the first add.
- **Focus does not simply silence tray flashing.** With the default `stopWhenDotsClear`, `virtualMainDot` and `flashUntilMouseMoves`, real or virtual dots can flash while DSH is focused. A focused main-session turn can keep flashing until the pointer moves, the active session changes, the window loses foreground, or `maxFlashSeconds` expires. Real dots outrank the pointer wait but remain subject to that deadline; stale or unknown reporting can trigger the focused-window fallback stop. `onlyWhenUnfocused` is a fallback for unknown dot state or when `stopWhenDotsClear` is off.
- **DSH updates can break the UI.** The sidebar and theme rely on internal DOM attributes and selectors; file-drag relies on Files-row selectors and composer internals; cards and rewind rely on client APIs and projections. For 0.1.5 only Windows x64 DSH 0.4.0-rc.1 was exercised; 0.3.0-rc.5 is the earlier verified baseline. Unknown future 0.4.x–0.9.x versions may need code changes even though the loader admits them. Back up the profile, retest in isolation, and pin a known working DSH version if needed.
- **Sidebar omissions.** The custom sidebar replaces DSH's workspace browser and lacks its search, drag-sorting and multi-select. Balance and OpenCode Go chips query external services and appear only when the matching account or API key is available. Collapsing DSH leaves its narrow rail; the sidebar is not persistent or pinned open.
- **Wait adapter scope.** Only local activation-shaped children are awaited; `maxWaitMs: 0` can deadlock; waiting never cancels the child; external providers, workflow and agent-team tools are not covered. Leave `task-agents` waiting and old `dsh-wait-subagent` wrappers off or removed.
- **Duplicates and migration.** Old separate bundles (`dsh-opencode-suite`, `dsh-opencode-task-agents`, `dsh-rightbar-pin`, `dsh-compact-button`, `dsh-notify`, `dsh-file-drag`, `dsh-message-rewind`, `dsh-tray-flash`, `dsh-desktop-notifications`, standalone `dsh-opencode-theme`/`dsh-opencode-classic-sidebar`, `dsh-wait-subagent`, old `dsh-agent-delegate`) conflict or duplicate. There is no automatic migration or settings transfer. Do not touch stock `@deepseek-ai/*` or unrelated plugins.
- **Vendor rough edges.** `dsh-file-drag` leaves an anonymous global `dragend` listener and `globalThis.__dshFileDrag` after it is turned off, until the page reloads; active handlers and style are removed. A full bundle unload or HMR while tray notifications are on can produce a harmless `405` on `DELETE /__tray-flash/dots` in the network/console log; normal OFF→ON toggling is not affected.
- **Settings and localization.** Only declared schema fields are supported; some actions (updating or fully disabling the package, updating DSH) may need a restart, and a request already sent can finish after its toggle is switched off. The package's own settings form and some strings are Russian-only; there is no English localization of the form in 0.1.5.
- **Distribution and historical assets.** `0.1.5` is published through both the npm registry (`latest`) and the [v0.1.5 GitHub Release](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases/tag/v0.1.5) with checksum sidecars; use the exact version or the `v0.1.5` assets, not an older release. `0.1.4` is npm-only (published 2026-12-27; no GitHub Release `v0.1.4` was created); its package is the older release with the old manifest and docs. The frozen `v0.1.3` GitHub Release asset still contains outdated wording and is not rewritten or replaced. The published `0.1.5` tarball is unchanged by the post-release documentation commit (SHA-256 `2a8e3f73eb583414aaac29d85e132a24d1c2fc656fc750b4802ee96e8e7c9a1f`); this README is the current repository copy, not the pack-time copy inside that tarball. No native Linux, macOS or Windows-desktop on DSH Web support is claimed beyond automated checks and the recorded isolated DSH 0.4.0-rc.1 Web-host smoke.

The full catalogue is in [Full limitations and known risks](docs/REFERENCE.md#full-limitations-and-known-risks).

## FAQ

### Can I restore the old OpenCode UI?

No. This is a separate DSH customization, not an OpenCode rollback or installer. It offers an OpenCode-inspired style — a dark theme and a custom project/session sidebar — for DSH; use the upstream project if you want OpenCode itself.

### How do I get the legacy OpenCode layout back?

There is no single "legacy OpenCode layout" that this restores. Archived V1 docs cover several surfaces (terminal interface, desktop app, IDE extension and Web docs), and this bundle reuses none of their UI or code. In DSH, the old-style look is this bundle's own two-pane project/session sidebar plus dark theme; it will not make the whole window look like an OpenCode desktop app.

### What is the difference between the old OpenCode interface and the new V2 UI?

They are versions of a different product. V1's archive lists several surfaces including a terminal interface, desktop app and IDE extension; its TUI page uses Git for `/undo` file changes. V2 is the current line across TUI, Web and Desktop; v2.6.0 notes mention top tabs as the default and a Navigation/Sidebar list. This `0.1.5` package implements none of those upstream interfaces, and its version numbers never refer to OpenCode.

### Does this restore the classic left sidebar?

No upstream sidebar is being restored. It adds a custom two-pane project/session sidebar inside DSH's existing collapsible left sidebar region: a narrow project rail and the selected project's sessions. It is this bundle's own UI and replaces DSH's workspace browser, so stock search, drag-sorting and multi-select are absent.

### Does it give me a persistent or always-visible pinned-open left sidebar?

No. DSH's native collapsible sidebar still owns the region. The custom two panes mount inside it while the bundle is enabled; collapsing DSH leaves its narrow rail, not a fixed overlay. There is no separate always-visible or pinned-open mode.

### Is this an official OpenCode or DeepSeek project?

No. It is an unofficial, independent community project by Anatoliy Kuznetsov, not affiliated with, sponsored by, or endorsed by OpenCode, Anomaly or DeepSeek. The package is MIT-licensed; bundled third-party parts are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

### Does this work with the latest DSH version?

DSH Desktop 0.4.0-rc.1 was exercised on Windows x64 for 0.1.5; 0.3.0-rc.5 is the earlier verified baseline. The manifest declares `>=0.3.0-rc.5 <1.0.0-0` so DSH's prerelease-aware loader can admit newer candidates, but this is not a guarantee: unverified future 0.4.x–0.9.x builds depend on fragile internals and may require a plugin fix. No automatic recovery is promised. Try an isolated profile first, and pin a known working DSH version if an update breaks the UI.

### Does this modify DSH itself?

It installs as a plugin bundle in a DSH profile and runs through DSH's plugin host and client slots; it does not patch installed DSH program files. It hooks DSH UI internals, adds the native `koffi` dependency through pnpm, and writes overrides to the profile's `cordis.patch.yml`. Back up the profile and expect DSH updates to affect compatibility.

### Is this a theme or a complete interface customization bundle?

More than a theme, less than a full interface replacement. The always-on core is a dark theme plus a custom two-pane project/session sidebar; eight optional toggles add the features above. DSH keeps its own layout and components, while the theme restyles its dark colours and some controls.

### Can I use old OpenCode workflows without downgrading DSH?

You keep your DSH version, but this is not an OpenCode compatibility layer. It offers OpenCode-inspired affordances inside DSH — project tiles and sessions, inline agent cards, a Compact button, message edit/rollback — not OpenCode's app, commands, configuration, the V1 TUI's Git-backed `/undo`, or V2's navigation.

### Does rewind undo files?

No. `messageRewind` is messages-only: it creates a truncated replacement branch and then normally starts asynchronous, best-effort cleanup of the source session log (it may archive the source or log a failure instead; deletion is not guaranteed), and it never restores workspace files or external effects. It also only attempts to restore the draft text via DSH's draft API — not guaranteed; see [Message rewind](docs/REFERENCE.md#message-rewind-in-detail).

### Which agents get rich cards?

With `taskAgents` on, calls to `task` (the bundle's OpenCode-style task tool), `subagent`, `subagent_fork`, `send_message` and `delegate_agent` under its default wire name get inline cards. A custom `agentDelegate.toolName` still works for the host tool but loses the card; `taskAgents.toolName` is fixed to `task`. Status and click-target limits apply as described under [Known limitations](#known-limitations).

### Is it on npm?

Yes. `0.1.5` is published on npm as `dsh-opencode-old-ui-experience-ak@0.1.5` (`latest`; published 2026-12-28) and in the [v0.1.5 GitHub Release](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases/tag/v0.1.5) with checksum sidecars. The [npm registry](https://www.npmjs.com/package/dsh-opencode-old-ui-experience-ak) and [GitHub Releases](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/releases) remain authoritative for availability. `0.1.4` is npm-only (published 2026-12-27; no GitHub Release `v0.1.4`); the frozen GitHub `v0.1.3` is not this release.

### Can I install pieces separately?

No documented separate installation exists for 0.1.5. It ships as one bundle; eight master toggles switch optional parts on or off. Core theme and sidebar have no separate toggle — disable the whole bundle to remove them.

### Is there a light theme?

No. The bundled theme applies only under DSH's dark theme and leaves DSH's light theme unstyled; it has no light variant. The `dsh-notify` banner theme is a separate setting that follows DSH by default.

### Are top or vertical tabs included?

No. The bundle adds no tab-based UI of its own: no top tabs, side or vertical document tabs, or tab groups. Its core navigation is the two-pane project/session sidebar inside DSH's collapsible sidebar; upstream tab and navigation work is unrelated.

## Upstream, provenance, and attribution

- **Independent community project; no OpenCode code or affiliation.** Not a GitHub fork or redistribution of OpenCode, and not affiliated with, sponsored by or endorsed by OpenCode, Anomaly or DeepSeek. It contains no upstream OpenCode files and pins no OpenCode version or commit as vendored source; the archive commit cited above is only a dated documentation reference. "OpenCode-like" in code and "OpenCode-inspired" in these docs describe style only; internal names such as `dsh-opencode-classic-sidebar` are historical and do not claim upstream restoration.
- **Own code.** The original parts — host root, configuration schema, unified wait adapter, notification bridge, client composer, settings form, build generator and documentation — are © 2026 Anatoliy Kuznetsov under MIT. The package licence text is [LICENSE](LICENSE).
- **Bundled DSH components.** Author-owned: `dsh-opencode-classic-sidebar` 0.3.0, `dsh-opencode-theme` 0.1.2, `dsh-opencode-task-agents` 0.2.3, `dsh-rightbar-pin` 0.1.0, `dsh-compact-button` 0.1.0, `dsh-notify` 0.2.0, `dsh-agent-delegate` 0.1.0, and the unified waiter (the author's own adapter developed from the idea of `dsh-wait-subagent`; that original code is not vendored). External MIT components: `dsh-tray-flash` 0.5.2, `dsh-file-drag` 0.4.1, `dsh-message-rewind` 1.7.5 and `dsh-desktop-notifications` 1.0.0.
- **Disclosed local changes.** `dsh-message-rewind` is a local messages-only fork of its snapshot, and its host sends `sessionIds` alongside legacy `sessionId` to `workspace/session-stop`. `dsh-file-drag` is locally adapted to DSH 0.4's `WorkspaceLocation` read with a DSH 0.3 relative-path fallback and carries the absolute row path in its drag payload. `dsh-opencode-classic-sidebar` differs only by comment-path sanitisation. Generated patches apply to the embedded copies for `dsh-tray-flash` (tray cleanup) and `dsh-opencode-task-agents` (delegate card/status); those raw snapshots stay unchanged. Several vendored host files were modified. The manifest records nine DSH client snapshots — six unchanged raw and three locally modified — with SHA-256 and modification records. None is OpenCode code.
- **Full record.** Component versions, copyright lines, changed files and MIT texts: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), which is authoritative over any summary here.

## License and contributing

This package is released under the [MIT License](LICENSE), © 2026 Anatoliy Kuznetsov. Bundled components remain under their own MIT licences and copyrights; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Reproducible bug reports and focused pull requests are welcome through [GitHub Issues](https://github.com/kuznecov-anatoliy/dsh-opencode-old-ui-experience-ak/issues) and pull requests. A useful report includes the bundle version, DSH Desktop version, Windows version and architecture, Node version when relevant, steps with expected versus actual behaviour, whether it reproduces in an isolated profile without other old-UI plugins, and relevant console or DSH log lines with tokens, API keys and personal paths removed. Please do not paste credentials or private data into public issues. If you change a bundled component, record its upstream source and version and keep [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and `vendor/client/manifest.json` in sync. Maintainer release rules are in [docs/RELEASING.md](docs/RELEASING.md).
