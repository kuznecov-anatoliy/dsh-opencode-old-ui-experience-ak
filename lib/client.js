/*!
 * GENERATED FILE — DO NOT EDIT. Rebuild with: node scripts/build-client.mjs
 * dsh-opencode-old-ui-experience-ak — client bundle
 *
 * Vendored snapshots (raw sha256):
 *   dsh-opencode-classic-sidebar@0.3.0 sha256:4d1c59069d1c3809d49aa22ab68135d92e2c2ed9f64dd1eed534940eed8ebd99
 *   dsh-opencode-theme@0.1.2 sha256:4c975f7b8db72966139b38ecf63f993e4137b83a7bf7e6624d976f8ddd04c23d
 *   dsh-opencode-task-agents@0.2.3 sha256:6717521b27811f79a7599ba4feabe6aa719724f9d408a77f4c69eac06c92441b
 *   dsh-rightbar-pin@0.1.0 sha256:e03913c95c0aa2f8b85341dd3d333ae9eb3a87ce15fd275844ba280a8d922a69
 *   dsh-compact-button@0.1.0 sha256:a72787378207c4dd039ebda1c574fe5632e0966d1e8d6093ee9e620b9d8007cd
 *   dsh-notify@0.2.0 sha256:ac14a2bb7185077a3bf707646a4786c44eee368c5135b214c110074b07e9a649
 *   dsh-tray-flash@0.5.2 sha256:724d3cdbd58b904b19cbee8ce8db586a2722d3a18b2e4af54ba06f05d7111b7d
 *   dsh-file-drag@0.4.1 sha256:12caa791b5b9af05a2f2579bdc0113b07a9f6c91b69530c52070b02f16758a00
 *   dsh-message-rewind@1.7.5 sha256:61b38cb0395c41951256f7e8df0f2fe7f77bb97193698f8743d732483ff95ae8
 * Local vendor modifications (snapshot bytes differ from upstream):
 *   dsh-opencode-classic-sidebar@0.3.0 snapshot:classic-sidebar/client.js local-modifications:sanitize-comment-path-example
 *   dsh-file-drag@0.4.1 snapshot:file-drag/client.js local-modifications:workspace-location-and-compat-read
 *   dsh-message-rewind@1.7.5 snapshot:message-rewind/client.js local-modifications:messages-only-dialog-rewind
 * Generated behavior patches (raw snapshots unchanged):
 *   dsh-opencode-task-agents@0.2.3 patch:delegate-agent-card-and-live-status
 *   dsh-tray-flash@0.5.2 patch:tray-clear-on-pagehide-only
 * Authored modules (raw sha256):
 *   settings-form sha256:08a4b33e07cf6d400961296b290acbf58ec08083015269f615d2595314da442c
 *   root sha256:1c325efdc46c41e13c8b743e2c589c0404e8651e7c6b0df54f2015bf4c310356
 */
window.__ModuleLoader__.load({
  id: 'dsh-opencode-old-ui-experience-ak',
  factory(require) {
    const defs = new Map();
    const cache = new Map();

    // Внутренний реестр: сюда вендоренные скрипты пишут свои определения
    // вместо глобальной регистрации через window.__ModuleLoader__.load.
    const __dshRegister = (registration) => {
      if (registration === null || typeof registration !== 'object') {
        throw new TypeError('[dsh-opencode-old-ui] __dshRegister: registration must be an object');
      }
      const { id, factory } = registration;
      if (typeof id !== 'string' || id.trim() === '') {
        throw new TypeError('[dsh-opencode-old-ui] __dshRegister: registration.id must be a non-empty string');
      }
      if (typeof factory !== 'function') {
        throw new TypeError('[dsh-opencode-old-ui] __dshRegister: registration.factory for ' + id + ' must be a function');
      }
      if (defs.has(id)) {
        throw new Error('[dsh-opencode-old-ui] __dshRegister: duplicate client module id ' + id);
      }
      defs.set(id, registration);
    };

    // Ленивая материализация: factory вызывается при первом монтировании,
    // результат кэшируется; повторный toggle OFF→ON получает тот же плагин.
    const materialize = (id) => {
      if (cache.has(id)) return cache.get(id);
      const registration = defs.get(id);
      if (registration === undefined) {
        throw new Error('[dsh-opencode-old-ui] client module is not registered: ' + id);
      }
      const plugin = registration.factory(require);
      cache.set(id, plugin);
      return plugin;
    };

    // ── vendor snapshot (locally modified): classic-sidebar — dsh-opencode-classic-sidebar@0.3.0 sha256:4d1c59069d1c3809d49aa22ab68135d92e2c2ed9f64dd1eed534940eed8ebd99 local-modifications:sanitize-comment-path-example ──
/**
 * Client half: the DSH sidebar region, redrawn as two panes.
 *
 *   [ projects ] [ sessions of the selected project ]
 *
 * The shipped WorkspaceBrowser occupies the single `sidebar.workspaces` slot
 * with priority 0. SlotCore sorts a cell's entries by priority ascending and the
 * outlet renders the first one, so this entry registers with priority -1 and
 * becomes the active occupant. It therefore owns the whole region: the data
 * comes from the slot's own standard props (`useWorkspaces`, `useSessions`),
 * and navigation goes through the public Client service `uiWorkspace`.
 *
 * What the region carries:
 *   - project tiles with live markers and a stable per-project hue, the selected
 *     project's Sessions under a header naming the project and its `~` path, a
 *     new-chat button, an "add project" tile running the Host folder dialog
 *     through the same path the shipped browser uses, and the actions the
 *     shipped browser had: a Session row menu (pin, rename, fork, copy id,
 *     archive/restore), a project menu (rename, delete), and an archive view that
 *     keeps archived Sessions reachable. Search, drag order and multi-select are
 *     not implemented. Because owning the region hides the shipped search/list,
 *     the rail always offers an "All" cell: every non-archived Session stays
 *     reachable no matter which project is selected.
 *   - the global panel buttons (Plugins, Schedules), moved from the sidebar nav
 *     list into the Windows caption strip beside the application menu (the list
 *     is hidden under `html[data-windows-titlebar]` only, so other platforms
 *     keep it);
 *   - the account balance chip above the Settings/account row.
 */
__dshRegister({
  id: 'dsh-opencode-classic-sidebar',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const STORAGE_KEY = 'dsh-opencode-classic-sidebar:selected:v1'
    const MARKED_URL = '/api/dsh-opencode-classic-sidebar/marked'
    const ALL = '@all'

    const CSS = `
.dpr-root {
  position: relative;
  flex: none;
  display: flex;
  flex-direction: row;
  min-width: 0;
  min-height: 0;
  max-height: 100cqh;
  overflow: hidden;
  font-size: 13px;
  color: var(--dsw-alias-label-primary);
  /* The band between a 40px project tile and the Session titles next to it.
     Left alone it was 14px (4px of strip centering inside the 52px column plus
     the row's own 8px of padding), which read as the two columns touching. The
     pane grew it 5x (70px), then -25% (52.5px), -10% (47.25px) and -10% again
     (42.5px), so 28.5px of padding carries the difference. */
  --dpr-pane-inset: 28.5px;
}
.dpr-strip {
  flex: none;
  width: 52px;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* 16px between the 40px tiles: the strip read as a solid wall of squares at
     4px, and OpenCode-style columns keep a clear seam between projects. The
     seam is doubled from the first 8px because the tiles still blurred into a
     vertical bar at that spacing. */
  gap: 16px;
  padding: 4px 2px 8px;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
}
.dpr-strip::-webkit-scrollbar { display: none; }
.dpr-project {
  flex: none;
  position: relative;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.02em;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
}
.dpr-project[data-all] {
  font-size: 10px;
  letter-spacing: 0.04em;
}
/* Adding a project sits after the tiles, dressed as an empty slot: a dashed
   outline reads as "room for one more" rather than as another project. */
.dpr-project-add {
  /* A little more air than the tile gap above it: the dashed slot is not a
     project, and at the doubled 16px seam it needs 8px on top to stay apart. */
  margin-top: 8px;
  border: 1px dashed var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-tertiary);
}
.dpr-project-add:hover {
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
}
.dpr-project-add:disabled {
  opacity: 0.45;
  cursor: default;
}
.dpr-project:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dpr-project[aria-current='true'] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
}
.dpr-project[aria-current='true']::before {
  content: '';
  position: absolute;
  left: -3px;
  top: 10px;
  bottom: 10px;
  width: 2px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
}
.dpr-project:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  outline-offset: -2px;
}
/* The project holding the session shown in the main view: a permanent, quiet
   ring, so "where I am working" is visible without looking at the list. */
.dpr-project[data-live] {
  box-shadow: inset 0 0 0 1.5px var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  color: var(--dsw-alias-label-primary);
}
/* One hue per project, derived from its id and stable across sessions, so the
   column becomes a landmark map instead of a wall of identical tiles. Red is
   left out on purpose: it already means "waits for your answer". Light values
   sit on the body, dark ones on the theme attribute, exactly like the shipped
   token sheets. */
:root {
  --dpr-tone-0: #3b5bdb;
  --dpr-tone-1: #6d3fc4;
  --dpr-tone-2: #b3266b;
  --dpr-tone-3: #c2410c;
  --dpr-tone-4: #9a6700;
  --dpr-tone-5: #2b8a3e;
  --dpr-tone-6: #0b7285;
}
body[data-ds-dark-theme] {
  --dpr-tone-0: #7f9cff;
  --dpr-tone-1: #b197fc;
  --dpr-tone-2: #f783ac;
  --dpr-tone-3: #ffa066;
  --dpr-tone-4: #e8b93c;
  --dpr-tone-5: #69db7c;
  --dpr-tone-6: #46d3d8;
}
[data-dpr-tone='0'] { --dpr-tile-ink: var(--dpr-tone-0); }
[data-dpr-tone='1'] { --dpr-tile-ink: var(--dpr-tone-1); }
[data-dpr-tone='2'] { --dpr-tile-ink: var(--dpr-tone-2); }
[data-dpr-tone='3'] { --dpr-tile-ink: var(--dpr-tone-3); }
[data-dpr-tone='4'] { --dpr-tile-ink: var(--dpr-tone-4); }
[data-dpr-tone='5'] { --dpr-tile-ink: var(--dpr-tone-5); }
[data-dpr-tone='6'] { --dpr-tile-ink: var(--dpr-tone-6); }
.dpr-project[data-dpr-tone] {
  color: var(--dpr-tile-ink);
  background: color-mix(in srgb, var(--dpr-tile-ink) 12%, transparent);
}
.dpr-project[data-dpr-tone]:hover {
  color: var(--dpr-tile-ink);
  background: color-mix(in srgb, var(--dpr-tile-ink) 18%, transparent);
}
.dpr-project[data-dpr-tone][aria-current='true'] {
  color: var(--dpr-tile-ink);
  background: color-mix(in srgb, var(--dpr-tile-ink) 24%, transparent);
  border-color: color-mix(in srgb, var(--dpr-tile-ink) 50%, transparent);
}
.dpr-project[data-dpr-tone][aria-current='true']::before {
  background: var(--dpr-tile-ink);
}
.dpr-project[data-dpr-tone][data-live] {
  color: var(--dpr-tile-ink);
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--dpr-tile-ink) 65%, transparent);
}
.dpr-project[data-dpr-tone]:focus-visible {
  outline-color: var(--dpr-tile-ink);
}
/* The per-project tag in the "All sessions" list borrows the same hue, so a row
   can be traced back to its tile without reading the title. */
.dpr-tag[data-dpr-tone] {
  color: var(--dpr-tile-ink);
}
/* Status markers on a tile: a spinning ring (work in progress), a red dot
   (a Session in this project waits for an answer) and a green dot (a Session
   finished while another one was open). */
.dpr-marker {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  pointer-events: none;
}
.dpr-marker[data-kind='run'] {
  --dpr-run: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  right: 2px;
  bottom: 2px;
  width: 8px;
  height: 8px;
  box-sizing: border-box;
  background: transparent;
  border: 1.5px solid color-mix(in srgb, var(--dpr-run) 30%, transparent);
  border-top-color: var(--dpr-run);
  animation: dpr-spin 0.8s linear infinite;
}
.dpr-marker[data-kind='attention'] {
  right: 1px;
  top: 1px;
  width: 7px;
  height: 7px;
  background: var(--dsw-alias-state-error-primary, #c0392b);
  animation: dpr-pulse-attention 0.55s ease-in-out infinite;
}
.dpr-marker[data-kind='unread'] {
  right: 2px;
  top: 2px;
  background: var(--dsw-alias-state-success-primary, #3fb950);
}
/* Work in progress spins instead of blinking: a turning ring reads as "busy",
   while the red pulse stays reserved for "needs you". */
@keyframes dpr-spin {
  to { transform: rotate(360deg); }
}
/* A request for the user outranks ordinary progress: faster, harder pulse in
   red, so an approval or a question can be told apart from work at a glance. */
@keyframes dpr-pulse-attention {
  0%, 100% { opacity: 0.5; transform: scale(0.75); }
  50% { opacity: 1; transform: scale(1.2); }
}
@media (prefers-reduced-motion: reduce) {
  .dpr-marker[data-kind='run'],
  .dpr-marker[data-kind='attention'] {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
/* The row currently shown in the main view, and the row that waits for you. */
.dpr-row {
  position: relative;
}
/* The open Session wears the hover fill one step stronger (the theme's pressed
   tone is the same paint at a higher alpha), so "where I am" reads at a glance
   without hunting for the bolder title. Hover keeps that fill. */
.dpr-row[data-current] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dpr-dot[data-kind='attention'] {
  width: 8px;
  height: 8px;
  background: var(--dsw-alias-state-error-primary, #c0392b);
  animation: dpr-pulse-attention 0.55s ease-in-out infinite;
}
.dpr-dot[data-kind='run'] {
  --dpr-run: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  width: 8px;
  height: 8px;
  box-sizing: border-box;
  background: transparent;
  border: 1.5px solid color-mix(in srgb, var(--dpr-run) 30%, transparent);
  border-top-color: var(--dpr-run);
  animation: dpr-spin 0.8s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .dpr-dot[data-kind='run'],
  .dpr-dot[data-kind='attention'] {
    animation: none;
    opacity: 1;
  }
}
.dpr-pane {
  flex: 1 1 auto;
  min-width: 0;
  /* The band to the project tiles lives on the pane, so the project name above
     and every Session row shift together instead of the header drifting away
     from the list. */
  padding-left: var(--dpr-pane-inset);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.dpr-head {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 2px 6px 8px 4px;
}
.dpr-head-main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
/* Where the project actually lives, the way an editor labels a folder. */
.dpr-path {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 14px;
  color: var(--dsw-alias-label-tertiary);
  direction: ltr;
  unicode-bidi: plaintext;
}
/* A refused "add project" keeps its reason under the header instead of a dead click. */
.dpr-error {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 14px;
  color: var(--dsw-alias-state-error-primary);
}
.dpr-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  /* A step above the session rows: the header names the whole list, so it reads
     as a heading instead of matching the row text under it. */
  font-size: 14px;
  line-height: 18px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dpr-count {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dpr-action {
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.dpr-action:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
/* New session, moved from the shipped bar above the column into the gap under
   the project name: the shipped row is hidden while this pane is on screen, so
   starting a chat happens where the project it starts in is named. Contour only
   (the theme fill would outshout the list), 32px like a two-row control. Above
   it, the header's 8px of bottom padding plus 18.4px here is 26.4px off the
   project name (the first 8px, then x3, then +10%). Below it, 12.4px plus the
   list's own 2px is 14.4px down to the first Session row (+20% over the 12px the
   move left there). */
.dpr-new {
  flex: none;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  margin: 18.4px 4px 12.4px 0;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dpr-new:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dpr-new:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  outline-offset: -2px;
}
.dpr-new-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dpr-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  /* 6px between 30px rows: the list breathes like the original browser's
     session column instead of stacking as one solid block. Grown by half from
     the original 4px, so the rows read as separate sessions at a glance. */
  gap: 6px;
  /* The breath between the project header and its Sessions now belongs to the
     New-session bar above; what is left here keeps the first row off the bar's
     bottom edge. The gap sits on the list alone, so the project column keeps
     starting at the very top of the region. */
  padding: 2px 4px 8px 0;
  scrollbar-width: thin;
}
.dpr-row {
  flex: none;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  user-select: none;
}
.dpr-row:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dpr-row[data-current]:hover {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
}
.dpr-tag {
  flex: none;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-tertiary);
  min-width: 18px;
}
.dpr-row-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}
/* A marked Session is a personal bookmark: the title carries the weight, no
   extra chrome, so a long list still reads calmly. */
.dpr-row[data-marked] .dpr-row-title {
  font-weight: 700;
}
.dpr-row-time {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dpr-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dsw-alias-state-success-primary, #3fb950);
}
/* The row's trailing slot is a relative time until you touch the row, then the
   actions button — the same trade the shipped browser makes. */
.dpr-row-more {
  display: none;
  flex: none;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.dpr-row:hover .dpr-row-time,
.dpr-row:focus-within .dpr-row-time {
  display: none;
}
.dpr-row:hover .dpr-row-more,
.dpr-row:focus-within .dpr-row-more {
  display: inline-flex;
}
.dpr-row-more:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dpr-row:focus-visible {
  outline: 2px solid var(--dsw-alias-border-l2);
  outline-offset: -2px;
}
/* A subagent row nests under its parent: shallower and dimmer, with an
   L-shaped branch guide so the tree reads without extra chrome. */
.dpr-row[data-subagent] {
  height: 26px;
}
.dpr-row[data-subagent] .dpr-row-title {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
.dpr-row[data-subagent]:hover .dpr-row-title,
.dpr-row[data-subagent][data-current] .dpr-row-title {
  color: var(--dsw-alias-label-secondary);
}
.dpr-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: -2px 0 2px;
}
.dpr-branch {
  flex: none;
  align-self: stretch;
  width: 10px;
  position: relative;
  opacity: 0.7;
}
.dpr-branch::before {
  content: '';
  position: absolute;
  left: 3px;
  top: -7px;
  bottom: 50%;
  width: 7px;
  border-left: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.12));
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.12));
  border-bottom-left-radius: 4px;
}
.dpr-pin {
  flex: none;
  display: inline-flex;
  color: var(--dsw-alias-label-tertiary);
}
.dpr-notice {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 14px;
  color: var(--dsw-alias-state-success-primary, #3fb950);
}
.dpr-action[aria-pressed='true'] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-label-primary);
}
/* Actions popover, anchored to the press point and kept inside the viewport. */
.dpr-menu {
  box-sizing: border-box;
  position: fixed;
  z-index: 1000;
  min-width: 176px;
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 8px 24px rgb(0 0 0 / 22%);
}
.dpr-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.dpr-menu-item:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dpr-menu-item[data-danger='true'] {
  color: var(--dsw-alias-state-error-primary, #c0392b);
}
.dpr-menu-item[data-danger='true']:hover {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #c0392b) 12%, transparent);
}
.dpr-menu-sep {
  height: 1px;
  margin: 4px 2px;
  background: var(--dsw-alias-border-l1);
}
/* Rename / delete dialog: a small centered sheet above the whole GUI. */
.dpr-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1001;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 32%);
}
.dpr-dialog {
  box-sizing: border-box;
  width: min(320px, calc(100vw - 32px));
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 16px 40px rgb(0 0 0 / 30%);
  font-size: 13px;
}
.dpr-dialog-title {
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dpr-dialog-body {
  color: var(--dsw-alias-label-secondary);
  line-height: 1.45;
}
.dpr-dialog-subject {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dpr-input {
  box-sizing: border-box;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
}
.dpr-input:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  outline-offset: -1px;
}
.dpr-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
.dpr-btn {
  height: 28px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dpr-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dpr-btn[data-primary='true'] {
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  border-color: transparent;
  color: #fff;
}
.dpr-btn[data-danger='true'] {
  background: var(--dsw-alias-state-error-primary, #c0392b);
  border-color: transparent;
  color: #fff;
}
.dpr-btn[data-primary='true']:hover,
.dpr-btn[data-danger='true']:hover {
  filter: brightness(1.08);
}
.dpr-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.dpr-empty {
  padding: 6px 8px;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
/* Shipped sidebar chrome above our column is replaced by this bundle's own
   header: the brand band and the shipped New-session bar both go away. Their
   CSS-module class names are build hashes, so the overrides ride the seams the
   shell guarantees — the [data-slot="<key>"] anchors (display: contents divs),
   data-window-drag on the logo row and data-sidebar-toggle on the collapse
   control. */
/* The brand is gone. Its two slots stop painting, and off macOS the wrapper that
   held them is hidden as well: on Windows the brand doubles as a New Session
   button, and an empty one would leave an invisible click target in the row. The
   macOS rail reuses the mark slot inside the toggle, so the wrapper rule is
   scoped away from darwin; the anchor rule alone is enough there. */
[data-slot='sidebar.brand.mark'],
[data-slot='sidebar.brand.name'] {
  display: none;
}
html:not([data-platform='darwin']) [data-window-drag]:has([data-slot='sidebar.brand.mark']) > :has([data-slot='sidebar.brand.mark']) {
  display: none;
}
/* Windows: the toggle is position: fixed over the caption strip (the shipped
   collapsed state already relies on exactly that), so the logo band collapses to
   zero height and the column moves up by its 40px. On macOS the toggle stays in
   flow, so there the row keeps its height and only the brand disappears. */
html[data-windows-titlebar] [data-window-drag]:has([data-slot='sidebar.brand.mark']) {
  height: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
}
/* The shipped New-session bar moves into the project header. While the pane is on
   screen its row is emptied; in the collapsed rail the pane is not rendered, so
   the row survives and the rail keeps a way to start a chat. */
:has(.dpr-pane) > :has(> [data-slot='sidebar.session.action']) {
  display: none;
}
/* What is left of the New session slot (the rail) keeps only its contour: the
   fill drops to whatever sidebar surface sits behind it, so the control reads as
   an outline next to the list instead of the brightest one in the column. */
[data-slot='sidebar.session.action'] button {
  background: transparent;
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
}
[data-slot='sidebar.session.action'] button:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
`

    /* Footer balance chip: ported from the removed dsh-rail plugin, restyled with
       its own attribute names so the two could never collide mid-migration. */
    const BALANCE_CSS = `
[data-dpr-balance] {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  /* The list slot renders straight into the footer action bar (a flex row):
     take a whole row and sort before the other actions, so the chip sits just
     above the Settings/account row. */
  flex: 0 0 100%;
  order: -1;
  width: 100%;
  height: 28px;
  margin: 2px 0 4px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  text-align: left;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  flex-wrap: wrap;
  row-gap: 2px;
  transition: background-color 0.12s ease;
}
@media (hover: hover) {
  [data-dpr-balance]:hover {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  }
}
[data-dpr-balance]:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid
    var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));
  outline-offset: -2px;
}
[data-dpr-balance][data-loading='true'] {
  opacity: 0.6;
}
[data-dpr-balance-dot] {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dsw-alias-label-tertiary, #8a8f98);
  transition: background-color 0.12s ease;
}
[data-dpr-balance][data-tone='warn'] [data-dpr-balance-dot] {
  background: var(--dsw-alias-state-warn-primary, #d68a1f);
}
[data-dpr-balance][data-tone='low'] [data-dpr-balance-dot] {
  background: var(--dsw-alias-state-error-primary, #c0392b);
}
[data-dpr-balance][data-tone='muted'] [data-dpr-balance-dot] {
  background: var(--dsw-alias-state-idle-primary, #b6b6b6);
}
@media (prefers-reduced-motion: reduce) {
  [data-dpr-balance],
  [data-dpr-balance-dot] {
    transition: none;
  }
}
[data-dpr-balance-symbol] {
  flex: none;
  font-size: 11px;
  opacity: 0.75;
}
[data-dpr-balance-amount] {
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-primary);
}
[data-dpr-balance][data-tone='warn'] [data-dpr-balance-amount] {
  color: var(--dsw-alias-state-warn-primary);
}
[data-dpr-balance][data-tone='low'] [data-dpr-balance-amount] {
  color: var(--dsw-alias-state-error-primary);
}
[data-dpr-balance][data-tone='muted'] [data-dpr-balance-amount] {
  color: var(--dsw-alias-label-tertiary);
}
/* Three tiers: balance (main reading) | hairline | metrics (label + value, right aligned). */
[data-dpr-balance-sep] {
  flex: none;
  align-self: center;
  width: 1px;
  height: 10px;
  margin: 0 8px;
  background: var(--dsw-alias-border-l2, var(--dsw-alias-label-tertiary));
  opacity: 0.5;
}
[data-dpr-balance-metrics] {
  /* Fixed two-column grid shared with the Go chip: labels start at the same x,
     values end at the same x, so the two rows read as columns. */
  flex: 0 0 150px;
  width: 150px;
  min-width: 0;
  display: grid;
  grid-template-columns: 70px 70px;
  column-gap: 10px;
  align-items: baseline;
  margin-left: auto;
}
[data-dpr-balance-metric] {
  display: flex;
  align-items: baseline;
  /* The columns keep a shared grid, but each label hugs its value on the
     column's right edge instead of floating at the far left. */
  justify-content: flex-end;
  gap: 3px;
  min-width: 0;
  white-space: nowrap;
}
[data-dpr-balance-metric-label] {
  flex: none;
  font-size: 10px;
  line-height: 1;
  letter-spacing: 0;
  color: var(--dsw-alias-label-tertiary);
}
[data-dpr-balance-delta],
[data-dpr-balance-total] {
  flex: none;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
`

    /* OpenCode Go usage chip: same shape as the balance chip, one row below it. */
    const GO_CSS = `
/* The shipped footer action bar is a non-wrapping flex row. Two full-width
   chips need it to wrap onto a second line: target the bar by its slot child
   (a stable seam), never by its hashed class name. */
body div:has(> [data-slot='sidebar.footer.action']) {
  flex-wrap: wrap;
  height: auto;
}
[data-dpr-go] {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  flex: 0 0 100%;
  order: -1;
  width: 100%;
  height: 28px;
  margin: 0 0 4px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  text-align: left;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  flex-wrap: wrap;
  row-gap: 2px;
  transition: background-color 0.12s ease;
}
@media (hover: hover) {
  [data-dpr-go]:hover {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  }
}
[data-dpr-go]:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid
    var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));
  outline-offset: -2px;
}
[data-dpr-go][data-loading='true'] {
  opacity: 0.6;
}
[data-dpr-go-dot] {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dsw-alias-label-tertiary, #8a8f98);
  transition: background-color 0.12s ease;
}
[data-dpr-go][data-tone='warn'] [data-dpr-go-dot] {
  background: var(--dsw-alias-state-warn-primary, #d68a1f);
}
[data-dpr-go][data-tone='low'] [data-dpr-go-dot] {
  background: var(--dsw-alias-state-error-primary, #c0392b);
}
[data-dpr-go][data-tone='muted'] [data-dpr-go-dot] {
  background: var(--dsw-alias-state-idle-primary, #b6b6b6);
}
@media (prefers-reduced-motion: reduce) {
  [data-dpr-go],
  [data-dpr-go-dot] {
    transition: none;
  }
}
[data-dpr-go-name] {
  flex: none;
  font-size: 11px;
  opacity: 0.75;
}
[data-dpr-go-amount] {
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-primary);
}
[data-dpr-go][data-tone='warn'] [data-dpr-go-amount] {
  color: var(--dsw-alias-state-warn-primary);
}
[data-dpr-go][data-tone='low'] [data-dpr-go-amount] {
  color: var(--dsw-alias-state-error-primary);
}
[data-dpr-go][data-tone='muted'] [data-dpr-go-amount] {
  color: var(--dsw-alias-label-tertiary);
}
[data-dpr-go-sep] {
  flex: none;
  align-self: center;
  width: 1px;
  height: 10px;
  margin: 0 8px;
  background: var(--dsw-alias-border-l2, var(--dsw-alias-label-tertiary));
  opacity: 0.5;
}
[data-dpr-go-metrics] {
  flex: 0 0 150px;
  width: 150px;
  min-width: 0;
  display: grid;
  grid-template-columns: 70px 70px;
  column-gap: 10px;
  align-items: baseline;
  margin-left: auto;
}
[data-dpr-go-metric] {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 3px;
  min-width: 0;
  white-space: nowrap;
}
[data-dpr-go-metric-label] {
  flex: none;
  font-size: 10px;
  line-height: 1;
  letter-spacing: 0;
  color: var(--dsw-alias-label-tertiary);
}
[data-dpr-go-value] {
  flex: none;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
`

    const BALANCE_URL = '/api/dsh-opencode-classic-sidebar/balance'
    const BALANCE_REFRESH_URL = '/api/dsh-opencode-classic-sidebar/balance/refresh'
    const GO_USAGE_URL = '/api/dsh-opencode-classic-sidebar/opencode-go/usage'
    const GO_USAGE_REFRESH_URL = '/api/dsh-opencode-classic-sidebar/opencode-go/usage/refresh'
    const GO_CONSOLE_URL = 'https://opencode.ai/console/go'
    /**
     * Session rename has no Client service: the shipped dialog belongs to the
     * browser we replaced. The Host half exposes the tiny route behind it.
     */
    const SESSION_RENAME_URL = '/api/dsh-opencode-classic-sidebar/session-rename'
    /** Balance moves slowly; a minute between polls is plenty (focus also refreshes). */
    const BALANCE_POLL_MS = 60_000
    /** Below these values the chip turns amber, then red. */
    const BALANCE_WARN_AT = 50
    const BALANCE_LOW_AT = 10

    /** Client services resolved lazily: the section can render before they exist. */
    let pluginCtx = null

    function service(name) {
      if (pluginCtx === null) return undefined
      try {
        return pluginCtx.get(name)
      } catch (error) {
        return undefined
      }
    }

    function insertStyles() {
      const tag = document.createElement('style')
      tag.dataset.projectsRail = ''
      tag.textContent = CSS + BALANCE_CSS + GO_CSS + TOPBAR_CSS
      document.head.appendChild(tag)
      return tag
    }

    function isRu() {
      return (document.documentElement.lang || 'en').toLowerCase().startsWith('ru')
    }

    function strings() {
      return isRu()
        ? {
          newSession: 'Новая сессия',
          noSessions: 'Пока нет сессий',
          all: 'Все',
          allProjects: 'Все сессии',
          empty: 'Нет проектов',
          waiting: 'ждёт ответа',
          unread: 'есть непрочитанное',
          working: 'идёт работа',
          addProject: 'Добавить проект',
          addFailed: 'Не удалось добавить проект',
          alreadyAdded: 'Этот проект уже добавлен',
          menu: 'Действия',
          rename: 'Переименовать',
          pin: 'Закрепить',
          unpin: 'Открепить',
          mark: 'Отметить',
          unmark: 'Снять отметку',
          fork: 'Форк',
          copyId: 'Копировать ID',
          archive: 'В архив',
          restore: 'Восстановить',
          deleteProject: 'Удалить проект',
          archiveView: 'Архив',
          archiveViewHint: 'Показать архивные сессии',
          leaveArchive: 'Выйти из архива',
          archivedEmpty: 'В архиве пусто',
          sessionRenameTitle: 'Переименовать сессию',
          projectRenameTitle: 'Переименовать проект',
          deleteProjectTitle: 'Удалить проект?',
          deleteProjectBody: 'Проект исчезнет из списка вместе с сессиями. Папка на диске останется.',
          save: 'Сохранить',
          cancel: 'Отмена',
          delete: 'Удалить',
          renamed: 'Готово: переименовано',
          pinned: 'Закреплено',
          unpinned: 'Откреплено',
          marked: 'Отмечено',
          unmarked: 'Отметка снята',
          archived: 'Убрано в архив',
          restored: 'Восстановлено',
          idCopied: 'ID скопирован',
          projectDeleted: 'Проект удалён',
          actionFailed: 'Не удалось выполнить действие',
          archiveBusy: 'Нельзя архивировать: в сессии идёт работа',
        }
        : {
          newSession: 'New session',
          noSessions: 'No sessions yet',
          all: 'All',
          allProjects: 'All sessions',
          empty: 'No projects',
          waiting: 'waiting for you',
          unread: 'unread result',
          working: 'working',
          addProject: 'Add project',
          addFailed: 'Could not add the project',
          alreadyAdded: 'This project is already added',
          menu: 'Actions',
          rename: 'Rename',
          pin: 'Pin',
          unpin: 'Unpin',
          mark: 'Mark',
          unmark: 'Unmark',
          fork: 'Fork',
          copyId: 'Copy ID',
          archive: 'Archive',
          restore: 'Restore',
          deleteProject: 'Delete project',
          archiveView: 'Archive',
          archiveViewHint: 'Show archived sessions',
          leaveArchive: 'Leave the archive',
          archivedEmpty: 'The archive is empty',
          sessionRenameTitle: 'Rename session',
          projectRenameTitle: 'Rename project',
          deleteProjectTitle: 'Delete this project?',
          deleteProjectBody: 'The project and its sessions leave the list. The folder on disk stays.',
          save: 'Save',
          cancel: 'Cancel',
          delete: 'Delete',
          renamed: 'Renamed',
          pinned: 'Pinned',
          unpinned: 'Unpinned',
          marked: 'Marked',
          unmarked: 'Mark removed',
          archived: 'Archived',
          restored: 'Restored',
          idCopied: 'ID copied',
          projectDeleted: 'Project deleted',
          actionFailed: 'The action failed',
          archiveBusy: 'Cannot archive while the session is working',
        }
    }

    /** Footer chip strings: kept next to the project strings, same language rule. */
    function balanceStrings() {
      return isRu()
        ? {
          checking: 'Читаю баланс…',
          signedOut: 'Не выполнен вход',
          signedOutHint: 'Нет доступного аккаунта DeepSeek или API-ключа. Войдите или добавьте ключ в настройках.',
          unavailable: 'Баланс недоступен',
          updated: 'Обновлено',
          toppedUp: 'Пополнено',
          granted: 'Бонус',
          hint: 'Нажмите, чтобы обновить',
          hintTopUp: 'Нажмите, чтобы пополнить (Shift+клик — обновить)',
          today: 'Сегодня потрачено',
          toppedUpToday: 'Пополнено сегодня',
          grantedToday: 'Бонус сегодня',
          total: 'Всего',
          since: 'с',
          todayLabel: 'Сегодня',
          totalLabel: 'Всего',
        }
        : {
          checking: 'Reading balance…',
          signedOut: 'Not signed in',
          signedOutHint: 'No DeepSeek account or API key is available. Sign in or add a key in Settings.',
          unavailable: 'Balance unavailable',
          updated: 'Updated',
          toppedUp: 'Topped up',
          granted: 'Granted',
          hint: 'Click to refresh',
          hintTopUp: 'Click to top up (Shift+click to refresh)',
          today: 'Spent today',
          toppedUpToday: 'Topped up today',
          grantedToday: 'Granted today',
          total: 'Total',
          since: 'since',
          todayLabel: 'Today',
          totalLabel: 'Total',
        }
    }

    /** Footer chip strings for OpenCode Go usage limits. */
    function goStrings() {
      return isRu()
        ? {
          name: 'Go',
          unavailable: 'Лимиты OpenCode Go недоступны',
          updated: 'Обновлено',
          rolling: '5 часов',
          weekly: 'Неделя',
          monthly: 'Месяц',
          rollingShort: '5ч',
          weeklyShort: 'нед',
          reset: 'сброс',
          hint: 'Нажмите, чтобы открыть консоль OpenCode Go (Shift+клик — обновить)',
        }
        : {
          name: 'Go',
          unavailable: 'OpenCode Go usage unavailable',
          updated: 'Updated',
          rolling: '5 hours',
          weekly: 'Week',
          monthly: 'Month',
          rollingShort: '5h',
          weeklyShort: 'wk',
          reset: 'resets',
          hint: 'Click to open the OpenCode Go console (Shift+click to refresh)',
        }
    }

    function currencySymbol(currency) {
      return currency === 'USD' ? '$' : '¥'
    }

    function formatAmount(raw) {
      const value = Number.parseFloat(String(raw ?? ''))
      if (!Number.isFinite(value)) return '—'
      return value.toLocaleString(isRu() ? 'ru-RU' : 'zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    }

    function balanceTone(raw) {
      const value = Number.parseFloat(String(raw ?? ''))
      if (!Number.isFinite(value)) return 'ok'
      if (value < BALANCE_LOW_AT) return 'low'
      if (value < BALANCE_WARN_AT) return 'warn'
      return 'ok'
    }

    function clockOf(at) {
      const date = new Date(Number(at) || Date.now())
      const pad = (value) => String(value).padStart(2, '0')
      return pad(date.getHours()) + ':' + pad(date.getMinutes())
    }

    /** Local "HH:mm" when a limit resets later today, otherwise "DD.MM HH:mm". */
    function resetOf(iso) {
      if (typeof iso !== 'string' || iso === '') return ''
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return ''
      const now = new Date()
      const pad = (value) => String(value).padStart(2, '0')
      const time = pad(date.getHours()) + ':' + pad(date.getMinutes())
      const sameDay = date.getFullYear() === now.getFullYear()
        && date.getMonth() === now.getMonth()
        && date.getDate() === now.getDate()
      return sameDay ? time : pad(date.getDate()) + '.' + pad(date.getMonth() + 1) + ' ' + time
    }

    function percentOf(meter) {
      const value = Number(meter?.percent)
      if (!Number.isFinite(value)) return Number.NaN
      return Math.max(0, Math.min(100, Math.round(value)))
    }

    /** Usage reads like a fuel gauge: amber from 75%, red at 90% or once limited. */
    function goTone(value) {
      const meters = [value?.rolling, value?.weekly, value?.monthly]
      if (meters.some((meter) => meter?.status === 'rate-limited' || percentOf(meter) >= 90)) return 'low'
      if (meters.some((meter) => percentOf(meter) >= 75)) return 'warn'
      return 'ok'
    }

    /** Two letters from the project title, for the 40px tile. */
    function initialsOf(workspace) {
      const title = (workspace.title || workspace.path || '').trim()
      if (title.length === 0) return '??'
      const words = title.split(/[\s_\-./\\]+/).filter((word) => word.length > 0)
      if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
      return title.slice(0, 2).toUpperCase()
    }

    /** Path identity for "is this folder already a project?" on this platform. */
    function normalizePath(path) {
      if (typeof path !== 'string') return ''
      return path.trim().replace(/[\\/]+$/, '').toLowerCase()
    }

    /** How many hues the tile palette offers; the CSS defines --dpr-tone-<n>. */
    const TILE_TONES = 7

    /**
     * Stable hue index of one project. The id never changes, so a project keeps
     * its colour across restarts and reorders — the point of the palette.
     */
    function toneOf(workspace) {
      const seed = String(workspace.workspaceId ?? workspace.path ?? '')
      let hash = 0
      for (let index = 0; index < seed.length; index += 1) {
        hash = (hash * 31 + seed.charCodeAt(index)) % 1_000_003
      }
      return hash % TILE_TONES
    }

    /**
     * The Host folder dialog. The desktop shell exposes a bridge that the
     * shipped directory-picker package prefers too; the route is the fallback
     * for browser clients.
     */
    async function pickFolder(uiWorkspace) {
      const bridge = globalThis.__DSH_DIRECTORY_PICKER__
      if (bridge !== undefined && bridge !== null && typeof bridge.pick === 'function') {
        return bridge.pick()
      }
      return uiWorkspace.pickDirectory()
    }

    /**
     * A Workspace path as the eye reads it: the home prefix becomes `~`
     * (`C:\Users\example\Desktop\Project` -> `~\Desktop\Project`) and a path too long for the
     * narrow column keeps its deepest segments, dropping the middle ones. The
     * full path stays in the tooltip, so nothing is lost.
     */
    function prettyPath(path) {
      if (typeof path !== 'string') return ''
      let text = path.trim().replace(/[\\/]+$/, '')
      if (text.length === 0) return ''
      const home = [
        /^[A-Za-z]:[\\/](?:Users|users)[\\/][^\\/]+/,
        /^[A-Za-z]:[\\/]Documents and Settings[\\/][^\\/]+/i,
        /^\/(?:Users|home)\/[^/]+/,
      ]
      for (const pattern of home) {
        if (pattern.test(text)) {
          text = '~' + text.slice(text.match(pattern)[0].length)
          break
        }
      }
      const BUDGET = 38
      if (text.length <= BUDGET) return text
      const separator = text.includes('\\') ? '\\' : '/'
      const parts = text.split(/[\\/]/).filter((part) => part.length > 0)
      if (parts.length < 3) return text
      const prefix = parts[0] + separator + '…' + separator
      let room = BUDGET - prefix.length
      const tail = []
      for (let index = parts.length - 1; index >= 1; index -= 1) {
        const part = parts[index]
        const cost = part.length + (tail.length === 0 ? 0 : 1)
        if (cost > room) break
        tail.unshift(part)
        room -= cost
      }
      if (tail.length === 0) return text
      return prefix + tail.join(separator)
    }

    /** Relative age, coarse on purpose: the rail shows rhythm, not timestamps. */
    function ageOf(updatedAt) {
      if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt <= 0) return ''
      const delta = Date.now() - updatedAt
      if (delta < 60_000) return isRu() ? 'сейчас' : 'now'
      const minutes = Math.floor(delta / 60_000)
      if (minutes < 60) return minutes + (isRu() ? ' м' : 'm')
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return hours + (isRu() ? ' ч' : 'h')
      const days = Math.floor(hours / 24)
      if (days < 30) return days + (isRu() ? ' д' : 'd')
      return Math.floor(days / 30) + (isRu() ? ' мес' : 'mo')
    }

    function readStored() {
      try {
        return window.localStorage.getItem(STORAGE_KEY) ?? null
      } catch (error) {
        return null
      }
    }

    function writeStored(value) {
      try {
        if (value === null) window.localStorage.removeItem(STORAGE_KEY)
        else window.localStorage.setItem(STORAGE_KEY, value)
      } catch (error) {
        /* A blocked storage only costs the remembered selection. */
      }
    }

    /** Non-archived, non-subagent rows of one workspace, newest first. */
    function rowsOf(workspace, list, archivedSet) {
      const rows = []
      for (const sessionId of workspace.sessionIds ?? []) {
        if (archivedSet.has(sessionId)) continue
        const row = list.byId[sessionId]
        if (row === undefined || row === null) continue
        if (row.origin === 'subagent') continue
        rows.push(row)
      }
      rows.sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0))
      return rows
    }

    /**
     * Durable address of one subagent Session: the main view needs the parent
     * and the child, not a bare id. The catalog mode, when the parent's
     * projection still holds it, decides whether the child accepts follow-ups.
     */
    function subagentAddressOf(child, list) {
      const parentSessionId = child.parentId
      if (parentSessionId === undefined) return child.id
      const catalog = list.projectionsBySession?.[parentSessionId]?.values?.subagentCatalog
      const entry = Array.isArray(catalog) ? catalog.find((item) => item?.id === child.id) : undefined
      const mode = entry?.mode === 'one-shot' || entry?.mode === 'continuable' ? entry.mode : 'unknown'
      return { parentSessionId, childSessionId: child.id, mode }
    }

    /** Every reachable session, whichever workspace it belongs to. */
    function allRows(workspaces, list, archivedSet) {
      const seen = new Set()
      const rows = []
      for (const workspace of workspaces) {
        for (const row of rowsOf(workspace, list, archivedSet)) {
          if (seen.has(row.id)) continue
          seen.add(row.id)
          rows.push(row)
        }
      }
      rows.sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0))
      return rows
    }

    /** Archived, non-subagent rows of every workspace, newest first. */
    function archivedRows(workspaces, list, archivedSet) {
      const seen = new Set()
      const rows = []
      for (const workspace of workspaces) {
        for (const sessionId of workspace.sessionIds ?? []) {
          if (!archivedSet.has(sessionId) || seen.has(sessionId)) continue
          const row = list.byId[sessionId]
          if (row === undefined || row === null || row.origin === 'subagent') continue
          seen.add(sessionId)
          rows.push(row)
        }
      }
      rows.sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0))
      return rows
    }

    /** Pinned Sessions lead in the Host's pin order; the rest keep newest-first. */
    function orderRows(rows, pinnedIds) {
      if (!Array.isArray(pinnedIds) || pinnedIds.length === 0) return rows
      const rank = new Map()
      pinnedIds.forEach((sessionId, index) => { rank.set(sessionId, index) })
      const pinned = []
      const rest = []
      for (const row of rows) {
        if (rank.has(row.id)) pinned.push(row)
        else rest.push(row)
      }
      pinned.sort((left, right) => rank.get(left.id) - rank.get(right.id))
      return pinned.concat(rest)
    }

    /** Marks live on the Host: the Web GUI origin (and its localStorage) changes per run. */
    function postMarked(sessionId, marked) {
      fetch(MARKED_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId, marked }),
      }).catch(() => {
        // A failed write only costs persistence, not the mark in this session.
      })
    }

    /** The project holding the freshest session: the best guess at "where I am". */
    function freshestWorkspaceId(workspaces, list, archivedSet) {
      let best = null
      let bestAt = -1
      for (const workspace of workspaces) {
        for (const row of rowsOf(workspace, list, archivedSet)) {
          const at = row.updatedAt ?? 0
          if (at > bestAt) {
            bestAt = at
            best = workspace.workspaceId
          }
        }
      }
      return best
    }

    function plusGlyph() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true },
        h('path', {
          d: 'M8 3v10M3 8h10',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          fill: 'none',
        }))
    }

    /** 16px line glyphs for menus and row affordances; currentColor keeps them themed. */
    const GLYPHS = {
      more: 'M4 8h.01M8 8h.01M12 8h.01',
      pin: 'M6 3h4v3.5l2 2.5H4l2-2.5V3ZM8 9v4',
      mark: 'M5 3.5h6v9l-3-2-3 2v-9Z',
      rename: 'M3.5 12.5l1-3 6.5-6.5 2.5 2.5-6.5 6.5-3.5 1Z',
      fork: 'M5 3v6a2 2 0 0 0 2 2h4M11 3v9M9 12l2 2 2-2',
      copy: 'M6.5 6.5h6v6h-6v-6ZM9.5 6.5v-3h-6v6h3',
      archive: 'M3 4h10v3H3V4Zm1 3v6h8V7M6.5 9h3',
      restore: 'M3 7a5 5 0 1 1 1.6 4.4M3 3.5V7h3.5',
      trash: 'M3 5h10M6.5 5V3.5h3V5M5 5l.8 8h4.4L11 5',
    }

    function glyph(kind, size) {
      const path = GLYPHS[kind] ?? GLYPHS.more
      return h('svg', { width: size ?? 14, height: size ?? 14, viewBox: '0 0 16 16', 'aria-hidden': true },
        h('path', {
          d: path,
          stroke: 'currentColor',
          strokeWidth: kind === 'more' ? 2 : 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          fill: 'none',
        }))
    }

    /** Clipboard write; a blocked clipboard only costs the confirmation. */
    async function copyText(value) {
      try {
        await navigator.clipboard.writeText(value)
        return true
      } catch (error) {
        console.error('[opencode-classic] clipboard write failed', error)
        return false
      }
    }

    /**
     * One tile marker, by precedence: a request for the user (red, fast pulse)
     * beats work in progress (blue pulse) beats an unread completion (green).
     * Only a project tile wears one: it names a single project, so the dot has
     * one owner. The "All" tile deliberately stays bare (see its call site).
     */
    function tileMarkers(state) {
      if (state.attention) {
        return [h('span', { key: 'attention', className: 'dpr-marker', 'data-kind': 'attention', 'aria-hidden': true })]
      }
      if (state.running) {
        return [h('span', { key: 'run', className: 'dpr-marker', 'data-kind': 'run', 'aria-hidden': true })]
      }
      if (state.unread) {
        return [h('span', { key: 'unread', className: 'dpr-marker', 'data-kind': 'unread', 'aria-hidden': true })]
      }
      return []
    }

    function Pane(props) {
      const text = strings()
      const workspaces = props.useWorkspaces((state) => state.items)
      const archived = props.useWorkspaces((state) => state.archivedSessionIds)
      const list = props.useSessions((state) => state)
      /**
       * Per-Session UI facts: running, a pending interaction, an unread
       * completion. Falls back to a null source when the slot does not supply
       * the standard hook, keeping the hook call position stable.
       */
      const useStatus = typeof props.useSessionStatus === 'function'
        ? props.useSessionStatus
        : () => null
      const statusMap = useStatus((state) => state)

      const items = Array.isArray(workspaces) ? workspaces : []
      const archivedSet = React.useMemo(() => new Set(archived ?? []), [archived])
      const workspaceById = React.useMemo(() => {
        const map = new Map()
        for (const workspace of items) map.set(workspace.workspaceId, workspace)
        return map
      }, [items])

      /** Project tag per session id, for the "all sessions" list: text plus hue. */
      const tagBySession = React.useMemo(() => {
        const map = new Map()
        for (const workspace of items) {
          const entry = { tag: initialsOf(workspace), tone: String(toneOf(workspace)) }
          for (const sessionId of workspace.sessionIds ?? []) {
            if (!map.has(sessionId)) map.set(sessionId, entry)
          }
        }
        return map
      }, [items])

      // Scroll handoff with the sidebar viewport, when the slot supplies it.
      const scroller = (() => {
        try {
          const factory = props.hooks?.sectionScroller
          return typeof factory === 'function' ? factory() : null
        } catch (error) {
          return null
        }
      })()

      /** The Session shown in the main view: ui-session's main binding, mapped onto the list. */
      const liveSessionId = React.useMemo(() => {
        const byId = list.byId ?? {}
        for (const id of Object.keys(byId)) {
          const row = byId[id]
          if (row !== undefined && (row.retainedBy?.mainView ?? 0) > 0) return id
        }
        return null
      }, [list])

      const liveWorkspaceId = React.useMemo(() => {
        if (liveSessionId === null) return null
        for (const workspace of items) {
          if ((workspace.sessionIds ?? []).includes(liveSessionId)) return workspace.workspaceId
        }
        return null
      }, [liveSessionId, items])

      /**
       * Subagent path of the Session shown in the main view, as parent -> child.
       * Only this chain is drawn: a subagent appears in the sidebar while its
       * own session is open, never as a permanent list of every child a
       * session has ever spawned.
       */
      const lineageChild = React.useMemo(() => {
        const byParent = new Map()
        const seen = new Set()
        let current = liveSessionId
        while (current !== undefined && current !== null && !seen.has(current)) {
          seen.add(current)
          const row = list.byId?.[current]
          if (row === undefined || row === null || row.origin !== 'subagent') break
          if (row.parentId !== undefined) byParent.set(row.parentId, row)
          current = row.parentId
        }
        return byParent
      }, [list, liveSessionId])

      /**
       * Session ids that are active right now: a Session that runs itself, or
       * any ancestor of a running subagent. A parent that waits for its child
       * is still "working" from the user's point of view, even though the Host
       * reports the parent Agent as idle between turns. Subagent rows are
       * hidden from the sidebar, so this is the only place their activity can
       * reach a visible row or project tile.
       */
      const activeSessionIds = React.useMemo(() => {
        const byId = list.byId ?? {}
        const active = new Set()
        for (const id of Object.keys(byId)) {
          const row = byId[id]
          if (row === undefined || row === null || row.running !== true) continue
          active.add(id)
          let parent = row.parentId
          const seen = new Set([id])
          while (parent !== undefined && parent !== null && !seen.has(parent)) {
            seen.add(parent)
            active.add(parent)
            parent = byId[parent]?.parentId
          }
        }
        return active
      }, [list])

      /**
       * Status facts of one project: whether anything runs there, whether a
       * Session waits for the user, and whether a completion stayed unread.
       * Archived and subagent Sessions are invisible here too, so they cannot
       * decorate a tile.
       */
      const statusOfWorkspace = React.useCallback((workspace) => {
        const state = { running: false, attention: false, unread: false }
        if (statusMap == null) return state
        for (const sessionId of workspace.sessionIds ?? []) {
          if (archivedSet.has(sessionId)) continue
          const row = list.byId[sessionId]
          if (row === undefined || row === null || row.origin === 'subagent') continue
          const status = statusMap == null ? undefined : statusMap.get(sessionId)
          if (status === undefined) continue
          if (status.running === true || activeSessionIds.has(sessionId)) state.running = true
          // A permission request or a question always counts as attention, even
          // for the Session you are looking at: the task stops until you answer,
          // and that must not look like ordinary progress.
          if (status.pendingInteraction !== undefined) state.attention = true
          if (status.completionUnread === true) state.unread = true
        }
        return state
      }, [statusMap, archivedSet, list, activeSessionIds])

      const allStatus = React.useMemo(() => {
        const total = { running: false, attention: false, unread: false }
        for (const workspace of items) {
          const state = statusOfWorkspace(workspace)
          total.running = total.running || state.running
          total.attention = total.attention || state.attention
          total.unread = total.unread || state.unread
        }
        return total
      }, [items, statusOfWorkspace])

      /** Tooltip/accessible label with the status hints appended. */
      const decoratedLabel = (base, state) => {
        const hints = []
        if (state.attention) hints.push(text.waiting)
        else if (state.unread) hints.push(text.unread)
        if (state.running) hints.push(text.working)
        return hints.length === 0 ? base : base + ' — ' + hints.join(', ')
      }

      const [stored, setSelected] = React.useState(readStored)
      /** Add-project flow: the native picker is modal, so the tile waits for it. */
      const [adding, setAdding] = React.useState(false)
      const [addError, setAddError] = React.useState('')
      /** Row/project menu: a fixed popover anchored at the click point. */
      const [menu, setMenu] = React.useState(null)
      /** Modal dialog: session rename, project rename, or project delete. */
      const [dialog, setDialog] = React.useState(null)
      const [pending, setPending] = React.useState(false)
      /** Transient confirmation line under the header. */
      const [notice, setNotice] = React.useState('')
      /** The archive view lists archived Sessions instead of the selection. */
      const [archivedOnly, setArchivedOnly] = React.useState(false)
      const menuRef = React.useRef(null)
      const pinnedIds = props.useWorkspaces((state) => state.pinnedSessionIds)
      const pinnedSet = React.useMemo(
        () => new Set(Array.isArray(pinnedIds) ? pinnedIds : []),
        [pinnedIds],
      )
      /** Personal bookmarks, only for the bold title in the list. */
      const [markedIds, setMarkedIds] = React.useState([])
      const markedSet = React.useMemo(() => new Set(markedIds), [markedIds])
      React.useEffect(() => {
        let cancelled = false
        fetch(MARKED_URL)
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => {
            if (cancelled || !Array.isArray(payload?.ids)) return
            setMarkedIds(payload.ids.filter((id) => typeof id === 'string'))
          })
          .catch(() => {})
        return () => { cancelled = true }
      }, [])
      const toggleMarked = React.useCallback((sessionId) => {
        const marked = !markedSet.has(sessionId)
        setMarkedIds((previous) => marked
          ? previous.concat(sessionId)
          : previous.filter((id) => id !== sessionId))
        postMarked(sessionId, marked)
      }, [markedSet])

      // A remembered cell survives restarts, but never wins over deleted data.
      const selection = React.useMemo(() => {
        if (stored === ALL) return ALL
        if (stored !== null && workspaceById.has(stored)) return stored
        const freshest = freshestWorkspaceId(items, list, archivedSet)
        return freshest ?? items[0]?.workspaceId ?? null
      }, [stored, workspaceById, items, list, archivedSet])

      const active = selection === ALL || selection === null
        ? null
        : workspaceById.get(selection) ?? null

      const sessions = React.useMemo(() => {
        if (archivedOnly) return archivedRows(items, list, archivedSet)
        if (selection === ALL) return orderRows(allRows(items, list, archivedSet), pinnedIds)
        if (active === null) return []
        return orderRows(rowsOf(active, list, archivedSet), pinnedIds)
      }, [archivedOnly, selection, active, items, list, archivedSet, pinnedIds])

      const openSession = React.useCallback((sessionId) => {
        const uiWorkspace = service('uiWorkspace')
        if (uiWorkspace === undefined) return
        try {
          uiWorkspace.openSession(sessionId)
        } catch (error) {
          console.error('[opencode-classic] openSession failed', error)
        }
      }, [])

      /** Open a subagent Session in the main view through its durable address. */
      const openSubagent = React.useCallback((child) => {
        openSession(subagentAddressOf(child, list))
      }, [openSession, list])

      const choose = React.useCallback((value, workspace) => {
        setSelected(value)
        writeStored(value)
        // Picking a project or "All" always means "leave the archive view".
        setArchivedOnly(false)
        // Opening the freshest session of the chosen project is the agreed
        // behaviour; the "All" cell only filters.
        if (workspace === undefined) return
        const newest = rowsOf(workspace, list, archivedSet)[0]
        if (newest !== undefined) openSession(newest.id)
      }, [list, archivedSet, openSession])

      const startSession = React.useCallback(() => {
        const uiWorkspace = service('uiWorkspace')
        if (uiWorkspace === undefined) return
        const workspaceId = active?.workspaceId ?? freshestWorkspaceId(items, list, archivedSet) ?? undefined
        try {
          uiWorkspace.startSession(workspaceId)
        } catch (error) {
          console.error('[opencode-classic] startSession failed', error)
        }
      }, [active, items, list, archivedSet])

      /**
       * Add a project the way the shipped browser does it: the Host's native
       * folder dialog picks a directory, the Workspace registry adopts it, and
       * a fresh Session opens in it. An already-known folder is not an error —
       * it just selects the project that already points there.
       */
      const addProject = React.useCallback(async () => {
        setAddError('')
        const uiWorkspace = service('uiWorkspace')
        const workspaceService = service('workspaces')
        if (uiWorkspace === undefined || workspaceService === undefined) return
        setAdding(true)
        try {
          const picked = await pickFolder(uiWorkspace)
          if (typeof picked !== 'string' || picked.trim().length === 0) return
          const wanted = normalizePath(picked)
          const known = items.find((workspace) => normalizePath(workspace.path) === wanted)
          if (known !== undefined) {
            choose(known.workspaceId, known)
            return
          }
          const created = await workspaceService.create({ path: picked })
          if (created === undefined || created === null || created.workspaceId === undefined) {
            setAddError(text.addFailed)
            return
          }
          setSelected(created.workspaceId)
          writeStored(created.workspaceId)
          uiWorkspace.startSession(created.workspaceId, { clearPreviousDraft: false })
        } catch (error) {
          console.error('[opencode-classic] add project failed', error)
          setAddError(text.addFailed)
        } finally {
          setAdding(false)
        }
      }, [items, choose, text])

      // A confirmation line is a receipt, not a message: it clears itself.
      React.useEffect(() => {
        if (notice === '') return undefined
        const timer = window.setTimeout(() => { setNotice('') }, 2600)
        return () => { window.clearTimeout(timer) }
      }, [notice])

      // The popover closes on an outside press or Escape, like a native menu.
      React.useEffect(() => {
        if (menu === null) return undefined
        const onPress = (event) => {
          if (menuRef.current !== null && menuRef.current.contains(event.target)) return
          setMenu(null)
        }
        const onKey = (event) => { if (event.key === 'Escape') setMenu(null) }
        document.addEventListener('mousedown', onPress)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('mousedown', onPress)
          document.removeEventListener('keydown', onKey)
        }
      }, [menu])

      /** Open the actions popover at the click point, kept inside the viewport. */
      const openMenu = React.useCallback((event, descriptor) => {
        if (event !== null && typeof event.preventDefault === 'function') event.preventDefault()
        if (event !== null && typeof event.stopPropagation === 'function') event.stopPropagation()
        let x = 0
        let y = 0
        if (event !== null && typeof event.clientX === 'number' && event.clientX > 0) {
          x = event.clientX
          y = event.clientY
        } else {
          const rect = event?.currentTarget?.getBoundingClientRect?.()
          x = rect === undefined ? 12 : rect.left
          y = rect === undefined ? 12 : rect.bottom
        }
        const width = 210
        const height = descriptor.kind === 'projectMenu' ? 120 : 260
        const left = Math.max(8, Math.min(x, (window.innerWidth || 1280) - width))
        const top = Math.max(8, Math.min(y, (window.innerHeight || 800) - height))
        setMenu({ ...descriptor, left, top })
      }, [])

      /** Every menu action lands here: pick the service call by item kind. */
      const runAction = React.useCallback(async (action) => {
        setMenu(null)
        if (action.kind === 'mark' || action.kind === 'unmark') {
          toggleMarked(action.id)
          setNotice(action.kind === 'mark' ? text.marked : text.unmarked)
          return
        }
        const uiWorkspace = service('uiWorkspace')
        if (uiWorkspace === undefined) return
        try {
          if (action.kind === 'pin') {
            await uiWorkspace.pinSession(action.id)
            setNotice(text.pinned)
          } else if (action.kind === 'unpin') {
            await uiWorkspace.unpinSession(action.id)
            setNotice(text.unpinned)
          } else if (action.kind === 'archive') {
            await uiWorkspace.archiveSession(action.id, { stopActivity: false })
            setNotice(text.archived)
          } else if (action.kind === 'restore') {
            await uiWorkspace.unarchiveSession(action.id)
            setNotice(text.restored)
          } else if (action.kind === 'fork') {
            const child = await uiWorkspace.forkSession(action.id)
            if (typeof child === 'string' && child !== '') openSession(child)
          } else if (action.kind === 'copyId') {
            const copied = await copyText(String(action.id))
            setNotice(copied ? text.idCopied : text.actionFailed)
          } else if (action.kind === 'renameSession') {
            setDialog({ kind: 'session', id: action.id, value: action.title ?? '' })
          } else if (action.kind === 'renameProject') {
            setDialog({ kind: 'project', id: action.id, value: action.title ?? '' })
          } else if (action.kind === 'deleteProject') {
            setDialog({ kind: 'deleteProject', id: action.id, value: action.title ?? '' })
          }
        } catch (error) {
          console.error('[opencode-classic] action failed', error)
          setNotice(action.kind === 'archive' && action.running === true ? text.archiveBusy : text.actionFailed)
        }
      }, [openSession, text, toggleMarked])

      /** Rename/delete dialog submit. */
      const submitDialog = React.useCallback(async () => {
        if (dialog === null || pending) return
        const title = typeof dialog.value === 'string' ? dialog.value.trim() : ''
        if (dialog.kind !== 'deleteProject' && title === '') return
        setPending(true)
        try {
          if (dialog.kind === 'session') {
            const response = await fetch(SESSION_RENAME_URL, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({ sessionId: dialog.id, title }),
            })
            if (!response.ok) throw new Error('session rename returned ' + response.status)
            setNotice(text.renamed)
          } else {
            const workspaceService = service('workspaces')
            if (workspaceService === undefined) throw new Error('workspaces service is missing')
            if (dialog.kind === 'project') {
              await workspaceService.rename(dialog.id, title)
              setNotice(text.renamed)
            } else {
              await workspaceService.delete(dialog.id)
              if (stored === dialog.id) {
                setSelected(null)
                writeStored(null)
              }
              setNotice(text.projectDeleted)
            }
          }
          setDialog(null)
        } catch (error) {
          console.error('[opencode-classic] dialog action failed', error)
          setNotice(text.actionFailed)
        } finally {
          setPending(false)
        }
      }, [dialog, pending, stored, text])

      if (workspaces === undefined || workspaces === null) {
        return h('div', { className: 'dpr-empty' }, text.empty)
      }

      const strip = h('div', { className: 'dpr-strip' },
        // No status dot on purpose: "All" is a filter over every project, not a
        // project of its own, so a dot on it would point at nothing. The tooltip
        // still carries the summed hints for whoever wants them.
        h('button', {
          key: ALL,
          type: 'button',
          className: 'dpr-project',
          'data-all': '',
          title: decoratedLabel(text.allProjects, allStatus),
          'aria-label': decoratedLabel(text.allProjects, allStatus),
          'aria-current': selection === ALL ? 'true' : undefined,
          onClick: () => { choose(ALL, undefined) },
        }, text.all),
        items.map((workspace) => {
          const current = active !== null && workspace.workspaceId === active.workspaceId
          const state = statusOfWorkspace(workspace)
          const wherePath = prettyPath(workspace.path)
          const label = decoratedLabel(wherePath === '' ? workspace.title : workspace.title + ' — ' + wherePath, state)
          return h('button', {
            key: workspace.workspaceId,
            type: 'button',
            className: 'dpr-project',
            title: label,
            'data-dpr-tone': String(toneOf(workspace)),
            'data-live': workspace.workspaceId === liveWorkspaceId ? 'true' : undefined,
            'aria-label': label,
            'aria-current': current ? 'true' : undefined,
            onClick: () => { choose(workspace.workspaceId, workspace) },
            onContextMenu: (event) => {
              openMenu(event, { kind: 'projectMenu', id: workspace.workspaceId, title: workspace.title })
            },
          }, initialsOf(workspace), tileMarkers(state))
        }),
        h('button', {
          key: '@add',
          type: 'button',
          className: 'dpr-project dpr-project-add',
          title: text.addProject,
          'aria-label': text.addProject,
          'aria-busy': adding ? 'true' : undefined,
          disabled: adding,
          onClick: () => { void addProject() },
        }, plusGlyph()))

      const heading = archivedOnly
        ? text.archiveView
        : selection === ALL ? text.allProjects : (active === null ? text.empty : active.title)
      const fullPath = active === null || typeof active.path !== 'string' ? '' : active.path
      const where = archivedOnly || active === null ? '' : prettyPath(active.path)
      const head = h('div', { className: 'dpr-head' },
        h('div', { className: 'dpr-head-main' },
          h('span', { className: 'dpr-title', title: heading }, heading),
          h('span', { className: 'dpr-count' }, String(sessions.length)),
          active !== null && !archivedOnly
            ? h('button', {
              type: 'button',
              className: 'dpr-action',
              title: text.menu,
              'aria-label': text.menu,
              onClick: (event) => {
                openMenu(event, { kind: 'projectMenu', id: active.workspaceId, title: active.title })
              },
            }, glyph('more', 16))
            : null,
          h('button', {
            type: 'button',
            className: 'dpr-action',
            title: archivedOnly ? text.leaveArchive : text.archiveViewHint,
            'aria-label': archivedOnly ? text.leaveArchive : text.archiveView,
            'aria-pressed': archivedOnly ? 'true' : 'false',
            onClick: () => { setArchivedOnly((current) => !current) },
          }, glyph('archive', 16))),
        where === '' ? null : h('div', { className: 'dpr-path', title: fullPath }, where),
        notice === '' ? null : h('div', { className: 'dpr-notice', role: 'status' }, notice),
        addError === '' ? null : h('div', { className: 'dpr-error', role: 'alert', title: addError }, addError))

      /** One menu source for a Session row: its live status decides the wording. */
      const openSessionMenu = (event, row) => {
        const status = statusMap == null ? undefined : statusMap.get(row.id)
        openMenu(event, {
          kind: 'sessionMenu',
          id: row.id,
          title: row.displayTitle,
          running: row.running === true || activeSessionIds.has(row.id) || (status !== undefined && status.running === true),
          archived: archivedOnly,
        })
      }

      /**
       * One Session row followed by its subagent subtree. Depth 0 is a project
       * Session; deeper rows are subagent children, indented under their parent
       * and opened through their durable address instead of a bare id.
       */
      const renderRow = (row, depth) => {
        const status = statusMap == null ? undefined : statusMap.get(row.id)
        const attention = status !== undefined && status.pendingInteraction !== undefined
        const running = row.running === true || activeSessionIds.has(row.id) || (status !== undefined && status.running === true)
        const unread = status !== undefined && status.completionUnread === true
        const kind = attention ? 'attention' : running ? 'run' : unread ? 'unread' : null
        const hint = kind === 'attention' ? text.waiting : kind === 'run' ? text.working : kind === 'unread' ? text.unread : null
        // Only the open Session's lineage is drawn; siblings stay hidden.
        const child = archivedOnly || depth >= 4 ? undefined : lineageChild.get(row.id)
        const tag = depth === 0 && (selection === ALL || archivedOnly) ? tagBySession.get(row.id) : undefined
        const pinned = depth === 0 && pinnedSet.has(row.id) && !archivedOnly
        const open = () => { if (depth === 0) openSession(row.id); else openSubagent(row) }
        const node = h('div', {
          key: row.id,
          className: 'dpr-row',
          role: 'button',
          tabIndex: 0,
          title: hint === null ? row.displayTitle : row.displayTitle + ' — ' + hint,
          'data-current': row.id === liveSessionId ? 'true' : undefined,
          'data-marked': markedSet.has(row.id) ? 'true' : undefined,
          'data-archived': archivedOnly ? 'true' : undefined,
          'data-subagent': depth > 0 ? 'true' : undefined,
          style: depth > 0 ? { paddingLeft: 8 + depth * 14 } : undefined,
          onClick: open,
          onKeyDown: (event) => {
            if (event.target !== event.currentTarget) return
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            open()
          },
          onContextMenu: depth === 0 ? (event) => { openSessionMenu(event, row) } : undefined,
        },
        depth > 0 ? h('span', { key: 'branch', className: 'dpr-branch', 'aria-hidden': true }) : null,
        kind === null ? null : h('span', { className: 'dpr-dot', 'data-kind': kind, 'aria-hidden': true }),
        pinned ? h('span', { className: 'dpr-pin', 'aria-hidden': true }, glyph('pin', 11)) : null,
        tag === undefined ? null : h('span', { className: 'dpr-tag', 'data-dpr-tone': tag.tone }, tag.tag),
        h('span', { className: 'dpr-row-title' }, row.displayTitle),
        h('span', { className: 'dpr-row-time' }, ageOf(row.updatedAt)),
        depth === 0 ? h('button', {
          key: 'more',
          type: 'button',
          className: 'dpr-row-more',
          title: text.menu,
          'aria-label': text.menu,
          onClick: (event) => { openSessionMenu(event, row) },
        }, glyph('more', 14)) : null)
        if (child === undefined) return [node]
        return [
          node,
          h('div', { key: row.id + ':children', className: 'dpr-children' }, renderRow(child, depth + 1)),
        ]
      }

      const rows = sessions.length === 0
        ? [h('div', { key: 'empty', className: 'dpr-empty' }, archivedOnly ? text.archivedEmpty : text.noSessions)]
        : sessions.map((row) => renderRow(row, 0))

      /** The popover's items, by target: a Session row or a project tile/header. */
      const menuItemsFor = () => {
        if (menu === null) return []
        if (menu.kind === 'projectMenu') {
          return [
            { kind: 'renameProject', label: text.rename, icon: 'rename' },
            { separator: true },
            { kind: 'deleteProject', label: text.deleteProject, icon: 'trash', danger: true },
          ]
        }
        const items = []
        if (menu.archived !== true) {
          items.push(pinnedSet.has(menu.id)
            ? { kind: 'unpin', label: text.unpin, icon: 'pin' }
            : { kind: 'pin', label: text.pin, icon: 'pin' })
        }
        items.push(markedSet.has(menu.id)
          ? { kind: 'unmark', label: text.unmark, icon: 'mark' }
          : { kind: 'mark', label: text.mark, icon: 'mark' })
        items.push({ kind: 'renameSession', label: text.rename, icon: 'rename' })
        if (menu.archived !== true) items.push({ kind: 'fork', label: text.fork, icon: 'fork' })
        items.push({ kind: 'copyId', label: text.copyId, icon: 'copy' })
        items.push({ separator: true })
        items.push(menu.archived === true
          ? { kind: 'restore', label: text.restore, icon: 'restore' }
          : { kind: 'archive', label: text.archive, icon: 'archive' })
        return items
      }

      const menuNode = menu === null ? null : h('div', {
        className: 'dpr-menu',
        role: 'menu',
        ref: menuRef,
        style: { left: menu.left + 'px', top: menu.top + 'px' },
      },
      menuItemsFor().map((item, index) => item.separator === true
        ? h('div', { key: 'sep' + index, className: 'dpr-menu-sep', role: 'separator' })
        : h('button', {
          key: item.kind + index,
          type: 'button',
          role: 'menuitem',
          className: 'dpr-menu-item',
          'data-danger': item.danger === true ? 'true' : undefined,
          onClick: (event) => {
            event.stopPropagation()
            void runAction({
              kind: item.kind,
              id: menu.id,
              title: menu.title,
              running: menu.running,
              archived: menu.archived,
            })
          },
        }, glyph(item.icon, 14), h('span', {}, item.label))))

      const dialogNode = dialog === null ? null : h('div', {
        className: 'dpr-dialog-backdrop',
        onClick: () => { if (!pending) setDialog(null) },
      },
      h('div', {
        className: 'dpr-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        onClick: (event) => { event.stopPropagation() },
        onKeyDown: (event) => {
          if (event.key === 'Escape' && !pending) setDialog(null)
        },
      },
      h('div', { className: 'dpr-dialog-title' },
        dialog.kind === 'session'
          ? text.sessionRenameTitle
          : dialog.kind === 'project' ? text.projectRenameTitle : text.deleteProjectTitle),
      dialog.kind === 'deleteProject'
        ? h('div', { className: 'dpr-dialog-body' }, text.deleteProjectBody)
        : h('input', {
          className: 'dpr-input',
          type: 'text',
          value: dialog.value,
          autoFocus: true,
          onChange: (event) => {
            const value = event.target.value
            setDialog((current) => (current === null ? current : { ...current, value }))
          },
          onKeyDown: (event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            void submitDialog()
          },
        }),
      dialog.kind === 'deleteProject'
        ? h('div', { className: 'dpr-dialog-subject', title: dialog.value }, dialog.value)
        : null,
      h('div', { className: 'dpr-dialog-actions' },
        h('button', {
          type: 'button',
          className: 'dpr-btn',
          onClick: () => { if (!pending) setDialog(null) },
        }, text.cancel),
        h('button', {
          type: 'button',
          className: 'dpr-btn',
          'data-primary': dialog.kind === 'deleteProject' ? undefined : 'true',
          'data-danger': dialog.kind === 'deleteProject' ? 'true' : undefined,
          disabled: pending || (dialog.kind !== 'deleteProject' && dialog.value.trim() === ''),
          onClick: () => { void submitDialog() },
        }, dialog.kind === 'deleteProject' ? text.delete : text.save))))

      const bindScroller = React.useCallback((element) => {
        if (element === null || scroller === null) return
        try {
          scroller.bindScrollerRef?.(element)
        } catch (error) {
          /* Scroll handoff is a nicety; a failure must not blank the region. */
        }
      }, [scroller])

      // The shipped New-session bar is hidden while this pane renders (see the
      // [data-slot="sidebar.session.action"] rules): the button belongs here,
      // under the project name, above the Sessions it starts next to.
      const newSessionBar = h('button', {
        type: 'button',
        className: 'dpr-new',
        title: text.newSession,
        'aria-label': text.newSession,
        onClick: startSession,
      }, plusGlyph(), h('span', { className: 'dpr-new-label' }, text.newSession))

      const pane = h('div', { className: 'dpr-pane' },
        head,
        newSessionBar,
        h('div', { className: 'dpr-list', ref: bindScroller }, rows))

      // The collapsed rail is 56px by contract: only the strip fits there.
      const narrow = props.wide === false
      // Menus and dialogs are viewport-fixed, so they mount beside the panes.
      return h('div', { className: 'dpr-root' }, strip, narrow ? null : pane, menuNode, dialogNode)
    }

    /** The standard props are the slot contract; a missing pair is a contract change. */
    function ProjectsRail(props) {
      if (typeof props.useWorkspaces !== 'function' || typeof props.useSessions !== 'function') {
        console.error('[opencode-classic] props missing useWorkspaces/useSessions')
        return null
      }
      return h(Pane, props)
    }

    /**
     * Sidebar-footer account balance chip.
     *
     * The number comes from the Host route `/api/dsh-opencode-classic-sidebar/balance`
     * (credentials never reach the browser). A click opens the DeepSeek top-up
     * page when the host reported one, Shift+click forces a refresh, and the
     * chip also polls once a minute and on window focus.
     */
    function BalanceChip() {
      const t = balanceStrings()
      const [snapshot, setSnapshot] = React.useState(null)
      const [pending, setPending] = React.useState(true)
      const [failure, setFailure] = React.useState(null)

      const load = React.useCallback(async (force) => {
        setPending(true)
        try {
          const response = await fetch(force ? BALANCE_REFRESH_URL : BALANCE_URL, {
            method: force ? 'POST' : 'GET',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const next = await response.json()
          setSnapshot(next)
          setFailure(null)
        } catch (error) {
          setFailure(error instanceof Error ? error.message : String(error))
        } finally {
          setPending(false)
        }
      }, [])

      React.useEffect(() => {
        let alive = true
        const tick = () => {
          if (!alive) return
          if (typeof document !== 'undefined' && document.hidden) return
          void load(false)
        }
        void load(false)
        const timer = window.setInterval(tick, BALANCE_POLL_MS)
        const onFocus = () => tick()
        const onVisible = () => {
          if (typeof document !== 'undefined' && !document.hidden) tick()
        }
        window.addEventListener('focus', onFocus)
        document.addEventListener('visibilitychange', onVisible)
        return () => {
          alive = false
          window.clearInterval(timer)
          window.removeEventListener('focus', onFocus)
          document.removeEventListener('visibilitychange', onVisible)
        }
      }, [load])

      const ready = snapshot !== null && snapshot.state === 'ready'
      const symbol = ready ? currencySymbol(snapshot.currency) : '¥'
      let text = '—'
      let tone = 'muted'
      /* A top-up link from the host means a click tops up; otherwise it refreshes. */
      const topUpUrl = snapshot !== null && typeof snapshot.topUpUrl === 'string' && /^https:\/\//.test(snapshot.topUpUrl)
        ? snapshot.topUpUrl
        : null
      let label = t.checking

      if (ready) {
        text = formatAmount(snapshot.total)
        tone = balanceTone(snapshot.total)
        label = [
          t.updated + ' ' + clockOf(snapshot.at),
          t.toppedUp + ' ' + symbol + formatAmount(snapshot.toppedUp),
          t.granted + ' ' + symbol + formatAmount(snapshot.granted),
        ].join(' · ')
      } else if (snapshot !== null && snapshot.state === 'signed-out') {
        text = t.signedOut
        label = t.signedOutHint
      } else if (snapshot !== null && snapshot.state === 'error') {
        label = String(snapshot.message ?? failure ?? t.unavailable)
      } else if (failure !== null) {
        label = failure
      }
      if (ready) label = label + '\n' + (topUpUrl === null ? t.hint : t.hintTopUp)
      /* Screen readers need the numbers, not the "click to refresh" hint. */
      const accessible = label.split('\n')[0]

      /* The right-hand numbers are today's balance drop (top-ups never make it
         negative) and the running total; the spend column stays in place on a
         zero day so the two rows keep their columns aligned. */
      const spent = ready ? Number.parseFloat(String(snapshot.spentToday ?? '')) : Number.NaN
      const gained = ready ? Number.parseFloat(String(snapshot.toppedUpToday ?? '')) : Number.NaN
      const grantedToday = ready ? Number.parseFloat(String(snapshot.grantedToday ?? '')) : Number.NaN
      const totalSpent = ready ? Number.parseFloat(String(snapshot.totalSpent ?? '')) : Number.NaN
      const totalSince = ready && typeof snapshot.totalSince === 'string' ? snapshot.totalSince : ''
      const spentText = Number.isFinite(spent) ? Math.max(spent, 0).toFixed(2) : null
      const totalVisible = Number.isFinite(totalSpent) && totalSpent >= 0.005
      const totalText = totalVisible ? totalSpent.toFixed(2) : null
      const hasMetrics = spentText !== null || totalText !== null
      if (ready && Number.isFinite(spent)) {
        label = label + '\n' + t.today + ' ' + spent.toFixed(2)
        if (Number.isFinite(gained) && gained >= 0.005) label = label + '\n' + t.toppedUpToday + ' +' + gained.toFixed(2)
        if (Number.isFinite(grantedToday) && grantedToday >= 0.005) label = label + '\n' + t.grantedToday + ' +' + grantedToday.toFixed(2)
        if (Number.isFinite(totalSpent)) {
          const since = totalSince === '' ? '' : ' (' + t.since + ' ' + totalSince + ')'
          label = label + '\n' + t.total + ' ' + symbol + totalSpent.toFixed(2) + since
        }
      }

      return h('button', {
        type: 'button',
        'data-dpr-balance': '',
        'data-tone': tone,
        'data-loading': pending && snapshot === null ? 'true' : 'false',
        title: label,
        'aria-label': accessible,
        onClick: (event) => {
          // Shift+click forces a refresh; the plain click spends itself on the top-up page.
          if (event !== undefined && event.shiftKey === true) {
            void load(true)
            return
          }
          if (topUpUrl === null) {
            void load(true)
            return
          }
          try {
            window.open(topUpUrl, '_blank', 'noopener,noreferrer')
          } catch {
            void load(true)
          }
        },
      },
      h('span', { 'data-dpr-balance-dot': '' }),
      h('span', { 'data-dpr-balance-symbol': '' }, symbol),
      h('span', { 'data-dpr-balance-amount': '' }, text),
      hasMetrics ? h('span', { 'data-dpr-balance-sep': '', 'aria-hidden': 'true' }) : null,
      hasMetrics
        ? h('span', { 'data-dpr-balance-metrics': '' },
          spentText === null
            ? null
            : h('span', { 'data-dpr-balance-metric': '' },
              h('span', { 'data-dpr-balance-metric-label': '' }, t.todayLabel),
              h('span', { 'data-dpr-balance-delta': '' }, spentText)),
          totalText === null
            ? null
            : h('span', { 'data-dpr-balance-metric': '' },
              h('span', { 'data-dpr-balance-metric-label': '' }, t.totalLabel),
              h('span', { 'data-dpr-balance-total': '' }, totalText)))
        : null)
    }

    /**
     * OpenCode Go usage chip: the second footer row under the DeepSeek balance.
     *
     * Go is a subscription, so the official `/inference/go/v1/usage` endpoint
     * reports the used share of the 5-hour, weekly and monthly limits instead of
     * money. The host route keeps the API key out of the browser.
     */
    function GoUsageChip() {
      const t = goStrings()
      const [snapshot, setSnapshot] = React.useState(null)
      const [pending, setPending] = React.useState(true)
      const [failure, setFailure] = React.useState(null)

      const load = React.useCallback(async (force) => {
        setPending(true)
        try {
          const response = await fetch(force ? GO_USAGE_REFRESH_URL : GO_USAGE_URL, {
            method: force ? 'POST' : 'GET',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const next = await response.json()
          setSnapshot(next)
          setFailure(null)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          setFailure(message)
          setSnapshot((previous) => previous === null || previous.state === 'unconfigured'
            ? { state: 'error', message }
            : previous)
        } finally {
          setPending(false)
        }
      }, [])

      React.useEffect(() => {
        let alive = true
        const tick = () => {
          if (!alive) return
          if (typeof document !== 'undefined' && document.hidden) return
          void load(false)
        }
        void load(false)
        const timer = window.setInterval(tick, BALANCE_POLL_MS)
        const onFocus = () => tick()
        const onVisible = () => {
          if (typeof document !== 'undefined' && !document.hidden) tick()
        }
        window.addEventListener('focus', onFocus)
        document.addEventListener('visibilitychange', onVisible)
        return () => {
          alive = false
          window.clearInterval(timer)
          window.removeEventListener('focus', onFocus)
          document.removeEventListener('visibilitychange', onVisible)
        }
      }, [load])

      /* No key in the host store means no Go row at all. */
      if (snapshot === null || snapshot.state === 'unconfigured') return null

      const ready = snapshot.state === 'ready'
      let tone = 'muted'
      let amount = '—'
      let label = 'OpenCode Go · ' + t.unavailable
      let accessible = 'OpenCode Go'
      let rolling = Number.NaN
      let weekly = Number.NaN
      let monthly = Number.NaN

      if (ready) {
        rolling = percentOf(snapshot.rolling)
        weekly = percentOf(snapshot.weekly)
        monthly = percentOf(snapshot.monthly)
        tone = goTone(snapshot)
        amount = monthly + '%'
        accessible = 'OpenCode Go: ' + t.rolling + ' ' + rolling + '%, ' + t.weekly + ' ' + weekly + '%, ' + t.monthly + ' ' + monthly + '%'
        const resetSuffix = (meter) => {
          const at = resetOf(meter?.resetsAt)
          return at === '' ? '' : ' (' + t.reset + ' ' + at + ')'
        }
        label = [
          'OpenCode Go · ' + t.updated + ' ' + clockOf(snapshot.at),
          t.rolling + ': ' + rolling + '%' + resetSuffix(snapshot.rolling),
          t.weekly + ': ' + weekly + '%' + resetSuffix(snapshot.weekly),
          t.monthly + ': ' + monthly + '%' + resetSuffix(snapshot.monthly),
          t.hint,
        ].join('\n')
      } else {
        const detail = typeof snapshot.message === 'string' ? snapshot.message : failure
        if (detail !== null && detail !== undefined && detail !== '') label = label + '\n' + detail
        label = label + '\n' + t.hint
        accessible = label.split('\n')[0]
      }

      const metric = (shortLabel, meter) => h('span', { 'data-dpr-go-metric': '' },
        h('span', { 'data-dpr-go-metric-label': '' }, shortLabel),
        h('span', { 'data-dpr-go-value': '' }, percentOf(meter) + '%'))

      return h('button', {
        type: 'button',
        'data-dpr-go': '',
        'data-tone': tone,
        'data-loading': pending && !ready ? 'true' : 'false',
        title: label,
        'aria-label': accessible,
        onClick: (event) => {
          if (event !== undefined && event.shiftKey === true) {
            void load(true)
            return
          }
          try {
            window.open(GO_CONSOLE_URL, '_blank', 'noopener,noreferrer')
          } catch {
            void load(true)
          }
        },
      },
      h('span', { 'data-dpr-go-dot': '' }),
      h('span', { 'data-dpr-go-name': '' }, t.name),
      h('span', { 'data-dpr-go-amount': '' }, amount),
      ready ? h('span', { 'data-dpr-go-sep': '', 'aria-hidden': 'true' }) : null,
      ready
        ? h('span', { 'data-dpr-go-metrics': '' },
          metric(t.rollingShort, snapshot.rolling),
          metric(t.weeklyShort, snapshot.weekly))
        : null)
    }

    /* ------------------------------------------------ panel buttons in the strip */

    /*
     * The global panel buttons (Plugins, Schedules) belong to the shipped
     * sidebar nav list. The project column takes that region's vertical space, so
     * this half moves the buttons into the Windows caption strip, right beside
     * the application menu, and hides the shipped list: moved, never duplicated.
     *
     * The strip is a real DOM row: the desktop preload marks the document with
     * `data-windows-titlebar` and publishes `--dsh-windows-titlebar-height`, and
     * the app menu itself is a fixed-position element at `[data-windows-menu]`.
     * This row measures that menu and sits just to its right, so it follows the
     * menu when the language changes.
     */
    const TOPBAR_CSS = `
[data-dss-panels] {
  position: absolute;
  top: 0;
  height: var(--dsh-windows-titlebar-height, 40px);
  display: flex;
  align-items: center;
  gap: 2px;
  z-index: 5;
  -webkit-app-region: no-drag;
  pointer-events: auto;
}
[data-dss-panels] > button {
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 14px;
  line-height: 1;
  cursor: default;
  white-space: nowrap;
}
[data-dss-panels] > button:hover,
[data-dss-panels] > button[aria-current='page'] {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
[data-dss-panels] > button:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
  outline-offset: -2px;
}
/* The panel buttons live in the caption strip now: drop the sidebar's list.
   Scoped to the Windows strip, so other platforms keep the shipped list. */
html[data-windows-titlebar] [data-sidebar-scrollport] > nav {
  display: none !important;
}
`

    /** Panel id -> label, matching the shipped sidebar entries. */
    const PANELS = [
      { id: 'plugins', ru: 'Плагины', en: 'Plugins' },
      { id: 'schedules', ru: 'Расписания', en: 'Schedules' },
    ]
    const GAP_AFTER_MENU = 8
    const FALLBACK_ANCHOR = 56 + GAP_AFTER_MENU

    function panelLabel(panel) {
      return isRu() ? panel.ru : panel.en
    }

    /** Left edge of this row: right after the app menu, following its width. */
    function useMenuAnchor() {
      const [left, setLeft] = React.useState(FALLBACK_ANCHOR)

      React.useEffect(() => {
        let disposed = false
        let retry = 0
        let observer = null

        const measure = () => {
          const host = document.querySelector('[data-windows-menu]')
          if (host === null) return false
          const right = host.getBoundingClientRect().right
          if (right > 0) setLeft(Math.round(right + GAP_AFTER_MENU))
          return true
        }

        const bind = () => {
          const host = document.querySelector('[data-windows-menu]')
          if (host === null) return false
          measure()
          if (typeof ResizeObserver === 'function') {
            observer = new ResizeObserver(() => { measure() })
            observer.observe(host)
          }
          return true
        }

        if (!bind()) {
          retry = window.setInterval(() => {
            if (disposed) return
            if (bind()) {
              window.clearInterval(retry)
              retry = 0
            }
          }, 300)
        }

        // Menu labels follow the application language, and therefore its width.
        const langObserver = new MutationObserver(() => { measure() })
        langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
        window.addEventListener('resize', measure)
        const giveUp = window.setTimeout(() => {
          if (retry !== 0) {
            window.clearInterval(retry)
            retry = 0
          }
        }, 20_000)

        return () => {
          disposed = true
          if (retry !== 0) window.clearInterval(retry)
          window.clearTimeout(giveUp)
          if (observer !== null) observer.disconnect()
          langObserver.disconnect()
          window.removeEventListener('resize', measure)
        }
      }, [])

      return left
    }

    function PanelToolbar(props) {
      const usePanelInfo = props.usePanelInfo
      const active = typeof usePanelInfo === 'function'
        ? usePanelInfo((info) => info.activePanelId)
        : null
      const left = useMenuAnchor()

      const select = (id) => {
        const layout = service('layout')
        if (layout === undefined || layout === null) return
        try {
          // A second click on the open panel returns to the conversation.
          layout.selectPanel(active === id ? null : id)
        } catch (error) {
          console.error('[opencode-classic] panel selection failed', error)
        }
      }

      return h('div', {
        'data-dss-panels': '',
        role: 'toolbar',
        'aria-label': isRu() ? 'Инструменты' : 'Tools',
        style: { left: left + 'px' },
      }, PANELS.map((panel) => h('button', {
        key: panel.id,
        type: 'button',
        title: panelLabel(panel),
        'aria-current': active === panel.id ? 'page' : undefined,
        onClick: () => { select(panel.id) },
      }, panelLabel(panel))))
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        try {
          pluginCtx = ctx
          ctx.effect(() => {
            const tag = insertStyles()
            return () => { tag.remove() }
          }, 'opencode-classic: styles')
          // SlotCore sorts a cell's entries by priority ascending and the outlet
          // renders the first: lower than the shipped 0 wins the election.
          ctx.slots.inject('sidebar.workspaces', () => ctx.slots.register({
            name: 'sidebar.workspaces',
            priority: -1,
          }, ProjectsRail))
          // The same seat and order the removed dsh-rail chip used: a full row
          // above the Settings/account row.
          ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
            name: 'sidebar.footer.action',
            id: 'opencode-classic-balance',
            order: -10,
          }, BalanceChip))
          // The OpenCode Go usage row sits right under the DeepSeek balance chip.
          ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
            name: 'sidebar.footer.action',
            id: 'opencode-classic-go-usage',
            order: -9,
          }, GoUsageChip))
          // Windows only: elsewhere the caption strip does not exist and the
          // sidebar keeps its own panel list, which TOPBAR_CSS leaves alone.
          if (document.documentElement.hasAttribute('data-windows-titlebar')) {
            ctx.slots.inject('shell.overlay', () => ctx.slots.register({
              name: 'shell.overlay',
              id: 'opencode-classic-panels',
              order: 200,
            }, PanelToolbar))
          }
        } catch (error) {
          console.error('[opencode-classic] apply failed', error)
        }
      },
    }
  },
});

    // ── vendor snapshot: theme — dsh-opencode-theme@0.1.2 sha256:4c975f7b8db72966139b38ecf63f993e4137b83a7bf7e6624d976f8ddd04c23d ──
__dshRegister({
  id: 'dsh-opencode-theme',
  factory() {
    const CSS = `
/* dsh-opencode-theme: an OpenCode-like calm dark theme.
   Token overrides and two base rules only; no layout is changed. */

html body[data-ds-dark-theme] {
  color-scheme: dark;

  /* Type: one sans, one mono, both local on Windows. */
  --dsh-font-family-text-default: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  --dsh-font-family-code-default: "Cascadia Mono", "Cascadia Code", Consolas, "Courier New", monospace;
  --dsw-font-family: var(--dsh-font-family-text-default);

  /* Radii: 3/6/8/10/12 instead of 4/8/12/16/20/28. */
  --dsw-radius-xs: 3px;
  --dsw-radius-sm: 6px;
  --dsw-radius-md: 8px;
  --dsw-radius-lg: 10px;
  --dsw-radius-xl: 12px;
  --dsw-radius-panel: 14px;
  --dsh-windows-content-radius: 10px;

  /* Neutral ramp: the shipped one is blue-tinted, OpenCode is pure gray. */
  --dsw-static-neutral-bluish-1000: #0a0a0a;
  --dsw-static-neutral-bluish-950: #111111;
  --dsw-static-neutral-bluish-900: #181818;
  --dsw-static-neutral-bluish-875: #1d1d1d;
  --dsw-static-neutral-bluish-850: #232323;
  --dsw-static-neutral-bluish-800: #2e2e2e;
  --dsw-static-neutral-bluish-750: #3a3a3a;
  --dsw-static-neutral-bluish-700: #4a4a4a;
  --dsw-static-neutral-bluish-600: #5f5f5f;
  --dsw-static-neutral-bluish-500: #8a8a8a;
  --dsw-static-neutral-bluish-400: #acacac;
  --dsw-static-neutral-bluish-310: #d0d0d0;
  --dsw-static-neutral-bluish-300: #d4d4d4;
  --dsw-static-neutral-bluish-200: #e6e6e6;
  --dsw-static-neutral-bluish-150: #ededed;
  --dsw-static-neutral-bluish-100: #efefef;
  --dsw-static-neutral-bluish-90: #f0f0f0;
  --dsw-static-neutral-bluish-75: #f3f3f3;
  --dsw-static-neutral-bluish-60: #f6f6f6;
  --dsw-static-neutral-bluish-55: #f7f7f7;
  --dsw-static-neutral-bluish-50: #fcfcfc;

  /* Surfaces: OpenCode's near-black stack. */
  --dsw-alias-bg-base: #111111;
  --dsw-alias-bg-document-preview: #111111;
  --dsw-alias-bg-layer-1: #161616;
  --dsw-alias-bg-layer-2: #1b1b1b;
  --dsw-alias-bg-layer-3: #202020;
  --dsw-alias-bg-presentation-stage: #0a0a0a;
  --dsw-alias-bg-document-selection: rgba(255, 255, 255, 0.12);
  --dsw-alias-bg-multi-select: #202020;
  --dsw-alias-bg-module-platform: #1a1a1a;
  --dsw-alias-bg-overlay: #4a4a4a;
  --dsw-alias-bg-skeleton: rgba(255, 255, 255, 0.06);
  --dsw-specific-sidebar-fill: #0e0e0e;
  --dsw-specific-input-major: #141414;
  --dsw-specific-login-input: #141414;
  --dsw-specific-selector: #1f1f1f;
  --dsw-specific-tip: #1a1a1a;
  --dsw-specific-menu: rgba(22, 22, 22, 0.96);
  --dsw-menu-surface-fill: rgba(22, 22, 22, 0.96);
  --dsw-alias-menu-group-header-fill: rgba(22, 22, 22, 0.98);
  --dsw-alias-card-fill: #161616;
  --dsw-alias-card-fill-hover: #1c1c1c;
  --dsw-alias-card-tile-fill: rgba(255, 255, 255, 0.05);
  --dsw-alias-hovercard-bg: #1b1b1b;
  --dsw-alias-toast-bg: #1f1f1f;
  --dsw-alias-tooltip-bg: #1f1f1f;

  /* Text. */
  --dsw-alias-label-primary: #fcfcfc;
  --dsw-alias-label-primary-dimmed: #e0e0e0;
  --dsw-alias-label-secondary: #acacac;
  --dsw-alias-label-tertiary: #7a7a7a;
  --dsw-alias-label-caption: #5f5f5f;
  --dsw-alias-label-dimmed: #3a3a3a;
  --dsw-alias-label-document-preview: #acacac;

  /* Borders: thin and quiet. */
  --dsw-alias-border-l1: rgba(255, 255, 255, 0.06);
  --dsw-alias-border-l2: rgba(255, 255, 255, 0.12);
  --dsw-alias-border-l2-darkmode-thin: rgba(255, 255, 255, 0.08);
  --dsw-alias-border-l3: rgba(255, 255, 255, 0.18);
  --dsw-alias-border-l4: rgba(255, 255, 255, 0.24);
  --dsw-alias-border-selected: #7a7a7a;

  /* Interaction. */
  --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.06);
  --dsw-alias-interactive-bg-active: rgba(255, 255, 255, 0.1);
  --dsw-alias-interactive-bg-hover-solid: #1f1f1f;
  --dsw-alias-interactive-bg-hover-accent: rgba(255, 255, 255, 0.14);
  --dsw-alias-interactive-bg-hover-danger: rgba(224, 133, 133, 0.12);
  --dsw-specific-sidebar-nav-item-active: #232323;
  --dsw-specific-sidebar-nav-item-active-accent: #232323;
  --dsw-alias-button-ghost-active-fill: #232323;
  --dsw-alias-button-ghost-active-hover: #2a2a2a;
  --dsw-alias-button-ghost-active-border: #3a3a3a;
  --dsw-alias-button-elevated-fill: #2a2a2a;
  --dsw-alias-button-floating-fill: #1f1f1f;
  --dsw-alias-button-floating-hover: #262626;
  --dsw-alias-button-tool-bar-fill: rgba(255, 255, 255, 0.06);
  --dsw-alias-button-tool-bar-fill-invisible: rgba(255, 255, 255, 0.03);
  --dsw-alias-button-tool-bar-hover: rgba(255, 255, 255, 0.1);
  --dsw-alias-button-primary-fill: #fcfcfc;
  --dsw-alias-button-primary-hover: #e8e8e8;
  --dsw-alias-button-primary-dimmed: #2a2a2a;
  --dsw-alias-button-contrast-fill: #fcfcfc;
  --dsw-alias-button-info-fill: #2a2a2a;
  --dsw-alias-button-info-hover: #333333;
  --dsw-alias-appearance-selected-fill: #2a2a2a;
  --dsw-alias-appearance-selected-border: #7a7a7a;

  /* One quiet accent instead of the blue chrome. */
  --dsw-alias-link: #a9bfd8;
  --dsw-alias-state-business-primary: #c6cdd6;
  --dsw-alias-state-business-tertiary: #262a2f;
  --dsw-alias-trajectory-accent: #808080;
  --dsw-alias-toast-action: #cfcfcf;
  --dsw-alias-brand-primary-new-colorprimary-new-color: #c6cdd6;
  --dsw-specific-sidebar-right-flash: #8fa3ba;
  --dsw-alias-chart-messages: #8fa3ba;
  --dsw-alias-chart-system: #6f6f6f;
  --dsw-alias-chart-tools: #9a8f86;
  --dsw-alias-label-deep-diving: #8a8a8a;
  --dsw-alias-label-deep-diving-shimmer: rgba(255, 255, 255, 0.12);

  /* Semantic states stay recognizable but lose their neon. */
  --dsw-alias-state-done-primary: #b8b8b8;
  --dsw-alias-state-error-primary: #e08585;
  --dsw-alias-state-error-secondary: #d97a7a;
  --dsw-alias-state-success-primary: #7fb894;
  --dsw-alias-state-success-secondary: #6fa882;
  --dsw-alias-state-success-tertiary: #1e2a22;
  --dsw-alias-state-warn-primary: #d0a86a;
  --dsw-alias-state-warn-secondary: #b99660;
  --dsw-alias-state-warn-label: #d0a86a;
  --dsw-alias-state-warn-tertiary: #2c251a;
  --dsw-alias-state-idle-primary: #6a6a6a;

  /* Code and markdown surfaces. */
  --dsw-alias-markdown-code-block: #141414;
  --dsw-alias-markdown-code-block-banner: #1a1a1a;
  --dsw-alias-markdown-inline-code: #1d1d1d;
  --dsw-alias-markdown-code-segment-selected: #232323;
  --dsw-alias-markdown-code-segment-unselected: #161616;
  --dsw-alias-markdown-placeholder: #1c1c1c;
  --dsw-alias-markdown-tag: #1c1c1c;

  /* Misc. */
  --dsw-alias-switch-thumb: #fcfcfc;
  --dsw-alias-scrollbar-bg-l1: #2a2a2a;
  --dsw-alias-scrollbar-bg-l2: #333333;
  --dsw-alias-scrollbar-hover-l1: #3a3a3a;
  --dsw-alias-scrollbar-hover-l2: #444444;
  --dsw-specific-bubble: #1b1b1b;
  --dsw-specific-bubble-highlight: #262626;
  --dsw-alias-illustration-background: #1a1a1a;
  --dsw-alias-illustration-backing: #202020;
  --dsw-alias-illustration-detail: #4a4a4a;
  --dsw-alias-illustration-surface: #2a2a2a;
  --dsw-alias-hovercard-label-primary: #fcfcfc;
  --dsw-alias-hovercard-label-secondary: #acacac;
  --dsw-alias-hovercard-label-tertiary: #7a7a7a;
  --dsw-alias-hovercard-state-done: #b8b8b8;
  --dsw-alias-hovercard-state-error: #e08585;
}

/* Structural separators: OpenCode keeps its regions delineated. */
html body[data-ds-dark-theme] div[class*="sidebarCol"] {
  border-right: 1px solid rgba(255, 255, 255, 0.14);
}

html body[data-ds-dark-theme] header[data-window-drag] {
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
}

html body[data-ds-dark-theme] [data-sidebar-right-panel] {
  border-left: 1px solid rgba(255, 255, 255, 0.09);
}

html body[data-ds-dark-theme] [data-composer-card] {
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1);
}

html body[data-ds-dark-theme] [data-composer-card]:focus-within {
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2);
}

html body[data-ds-dark-theme] [data-turn-process] {
  border-bottom-color: rgba(255, 255, 255, 0.1);
}

/* The running total always keeps the second grid column, so it lines up with
   the Go chip's "нед" even if a metric before it is missing. */
html body[data-ds-dark-theme] [data-dpr-balance-metric]:has([data-dpr-balance-total]) {
  grid-column: 2;
}

/* The hero screen has no header content and no right-hand section: do not draw
   their separators there. */
html body[data-ds-dark-theme]:has([data-content-phase="hero"]) header[data-window-drag] {
  border-bottom-color: transparent;
}

html body[data-ds-dark-theme]:has([data-content-phase="hero"]) [data-sidebar-right-panel] {
  border-left-color: transparent;
}

/* Right-panel file icons stay quiet gray until the panel is hovered (or
   focused), the way OpenCode keeps its file tree from adding colour noise. */
html body[data-ds-dark-theme] [data-sidebar-right-panel] [data-files-entry] > div > :is(button, span) > svg {
  filter: grayscale(1);
  opacity: 0.55;
  transition: filter 120ms ease, opacity 120ms ease;
}

html body[data-ds-dark-theme] [data-sidebar-right-panel]:is(:hover, :focus-within) [data-files-entry] > div > :is(button, span) > svg {
  filter: none;
  opacity: 1;
}

/* The file names follow the same quiet-gray rule: subdued at rest, a step
   brighter when the panel is hovered, never pure white. */
html body[data-ds-dark-theme] [data-sidebar-right-panel] [data-files-entry] > div > :is(button, span) {
  color: #8a8a8a;
  transition: color 120ms ease;
}

html body[data-ds-dark-theme] [data-sidebar-right-panel]:is(:hover, :focus-within) [data-files-entry] > div > :is(button, span) {
  color: var(--dsw-alias-label-secondary);
}

/* The signed-in account row is chrome, not a headline: keep it as quiet ink. */
html body[data-ds-dark-theme] [data-slot="settings.launcher"] {
  color: var(--dsw-alias-label-tertiary);
}

html body[data-ds-dark-theme] [data-slot="settings.launcher"] :is(span, button) {
  color: inherit;
}

html body[data-ds-dark-theme] [data-slot="settings.launcher"]:hover :is(span, button) {
  color: var(--dsw-alias-label-secondary);
}

/* Subagent calls read as one quiet card instead of another 24px tool row. */
html body[data-ds-dark-theme] [data-chat-flow-kind="tool-call"]:has([data-tool^="subagent"], [data-tool="task"], [data-tool="agent_team"]) {
  margin: 3px 0;
  padding: 2px 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  background: #141414;
}

html body[data-ds-dark-theme] [data-chat-flow-kind="tool-call"]:has([data-tool^="subagent"], [data-tool="task"], [data-tool="agent_team"]):hover {
  border-color: rgba(255, 255, 255, 0.18);
}

html body[data-ds-dark-theme] [data-chat-flow-kind="tool-call"]:has([data-tool^="subagent"], [data-tool="task"], [data-tool="agent_team"]) [class*="_title"] {
  color: var(--dsw-alias-state-success-primary);
}

/* Subagent rows in the session panel read as cards, like OpenCode's task card. */
html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] li[data-activity-item] {
  margin: 4px 0;
  padding: 2px 6px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  background: #141414;
  transition: border-color 120ms ease, background-color 120ms ease;
}

html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] li[data-activity-item]:hover {
  border-color: rgba(255, 255, 255, 0.16);
  background: #171717;
}

html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] [data-activity-text] {
  color: var(--dsw-alias-label-secondary);
}

html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] [data-activity-time] {
  color: var(--dsw-alias-label-caption);
}

html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] [data-activity-status="done"] [data-activity-status-slot] {
  color: var(--dsw-alias-state-success-primary);
}

html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] [data-activity-status="running"] [data-activity-status-slot] {
  color: var(--dsw-alias-state-warn-primary);
}

html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] [data-subagent-open-aside] {
  color: var(--dsw-alias-label-tertiary);
}

html body[data-ds-dark-theme] [data-session-panel-activities="subagents"] [data-subagent-open-aside]:hover {
  color: var(--dsw-alias-label-primary);
}

html body[data-ds-dark-theme] ::selection {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
}
`

    return {
      apply(ctx) {
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.opencodeTheme = ''
          tag.textContent = CSS
          document.head.appendChild(tag)
          return () => { tag.remove() }
        }, 'opencode-theme: styles')
      },
    }
  },
});

    // ── vendor snapshot: task-agents — dsh-opencode-task-agents@0.2.3 sha256:6717521b27811f79a7599ba4feabe6aa719724f9d408a77f4c69eac06c92441b patches:delegate-agent-card-and-live-status ──
__dshRegister({
  id: 'dsh-opencode-task-agents',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'task-agents'

    // Light and dark variants: one mid tone cannot reach AA contrast on both a
    // white and a near-black surface, and DSH themes switch independently of
    // the OS, so the card picks the variant from the active color scheme.
    const PALETTE = {
      dark: ['#ff8a80', '#ffb86b', '#f2d16b', '#7ed49b', '#6fd8c8', '#8ab4ff', '#b39dff', '#f08fd0', '#c39bf0', '#c9a88f'],
      light: ['#b3261e', '#8a4b00', '#7a5b00', '#1d6b3a', '#00695c', '#1f5fbf', '#5b3fa8', '#a12d8f', '#6b3fa8', '#6d4c41'],
    }

    // OpenCode gives each agent its own theme token (agent-build-solid,
    // agent-explore-solid, ...) with separate light and dark values. DSH has no
    // per-agent token role, so the same hues live here, tuned per scheme.
    const AGENT_COLORS = {
      dark: { general: '#e8c15a', explore: '#e8c15a', build: '#8ab4ff', plan: '#e58fd6', review: '#7ed49b', writer: '#c39bf0' },
      light: { general: '#8a5a00', explore: '#8a5a00', build: '#1f5fbf', plan: '#a12d8f', review: '#1d6b3a', writer: '#6b3fa8' },
    }

    const FALLBACK = {
      ru: {
        delegating: 'делегирует…', running: 'работает', done: 'готово', failed: 'ошибка',
        stopped: 'остановлен', started: 'запущен', task: 'Задача', prompt: 'Промпт', message: 'Сообщение',
        result: 'Результат', error: 'Ошибка', model: 'Модель', session: 'Сессия субагента',
        open: 'Открыть', details: 'Подробности',
      },
      en: {
        delegating: 'delegating…', running: 'working', done: 'finished', failed: 'failed',
        stopped: 'stopped', started: 'started', task: 'Task', prompt: 'Prompt', message: 'Message',
        result: 'Result', error: 'Error', model: 'Model', session: 'Subagent session',
        open: 'Open', details: 'Details',
      },
    }

    const RU = FALLBACK.ru
    const EN = FALLBACK.en

    /**
     * Stable per-name color: the same agent name always gets the same hue.
     * @param {string} name - agent name.
     * @param {boolean} dark - whether the active theme is dark.
     * @returns {string} CSS color.
     */
    function colorFor(name, dark) {
      const key = String(name ?? '').toLowerCase()
      const scheme = dark ? 'dark' : 'light'
      const known = AGENT_COLORS[scheme][key]
      if (known !== undefined) return known
      let hash = 0
      for (let index = 0; index < key.length; index++) hash = (hash * 31 + key.charCodeAt(index)) | 0
      const palette = PALETTE[scheme]
      return palette[Math.abs(hash) % palette.length]
    }

    /**
     * Read one argument field from the lazy argument view.
     * @param {unknown} args - the ToolArgs view.
     * @param {string} key - argument name.
     * @returns {string | undefined} trimmed value.
     */
    function textArg(args, key) {
      if (!args || typeof args.text !== 'function') return undefined
      const value = args.text(key)
      return typeof value === 'string' && value.trim() ? value.trim() : undefined
    }

    /** @param {string} value @returns {string} first non-empty line. */
    function firstLine(value) {
      return (value ?? '').split(/\r?\n/u).map(line => line.trim()).find(Boolean) ?? ''
    }

    /**
     * The child name the Host recorded in the call result metadata.
     * @param {unknown} block - tool call block.
     * @returns {string | undefined} activation name.
     */
    function metaName(block) {
      const meta = block && block.meta
      return meta && typeof meta === 'object' && typeof meta.name === 'string' ? meta.name : undefined
    }

    /**
     * Read one string field from the call result metadata.
     * @param {unknown} block - tool call block.
     * @param {string} key - metadata field name.
     * @returns {string | undefined} recorded value.
     */
    function metaText(block, key) {
      const meta = block && block.meta
      const value = meta && typeof meta === 'object' ? meta[key] : undefined
      return typeof value === 'string' && value.trim() ? value.trim() : undefined
    }

    /**
     * Concatenate the text blocks of a recorded result.
     * @param {unknown} content - result content blocks.
     * @returns {string} joined text.
     */
    function contentText(content) {
      if (!Array.isArray(content)) return ''
      return content
        .map(part => part && typeof part === 'object' && part.type === 'text' && typeof part.text === 'string' ? part.text : '')
        .filter(Boolean)
        .join('\n')
    }

    /**
     * OpenCode-style elapsed time: "12s", "1m 05s", "1h 02m".
     * @param {number} ms - elapsed milliseconds.
     * @returns {string} compact duration.
     */
    function formatElapsed(ms) {
      const total = Math.floor(Math.max(0, ms) / 1000)
      if (total < 60) return `${total}s`
      const minutes = Math.floor(total / 60)
      if (minutes < 60) return `${minutes}m ${String(total % 60).padStart(2, '0')}s`
      return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
    }

    /**
     * Re-render once per second while a run is live.
     * @param {boolean} active - whether the timer must tick.
     * @returns {number} current epoch ms.
     */
    function useNow(active) {
      const [now, setNow] = React.useState(() => Date.now())
      React.useEffect(() => {
        if (!active) return undefined
        setNow(Date.now())
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
      }, [active])
      return now
    }

    /**
     * Subscribe to the Client session list, which carries the subagent catalog
     * and each child's timing projection.
     * @param {object} ctx - Client plugin context.
     * @returns {object | undefined} the current list snapshot.
     */
    function useSessionsList(ctx) {
      const store = ctx.sessions && ctx.sessions.list
      return React.useSyncExternalStore(
        store ? listener => store.subscribe(listener) : () => () => {},
        store ? () => store.getSnapshot() : () => undefined,
        store ? () => store.getSnapshot() : () => undefined,
      )
    }

    /** @param {string} name @returns {object} dotted agent glyph. */
    function agentGlyph(name) {
      const dots = []
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 3; x++) {
          dots.push(h('circle', { key: `${x}-${y}`, cx: 2 + x * 5, cy: 2 + y * 5, r: 1.4, fill: 'currentColor' }))
        }
      }
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 14 14', 'aria-hidden': true, focusable: false,
      }, dots)
    }

    /** @param {string} state @returns {object} status mark. */
    function statusMark(state) {
      if (state === 'running') return h('span', { className: 'dsc-spin', 'aria-hidden': true })
      if (state === 'failed') return h('span', { className: 'dsc-mark dsc-mark-failed', 'aria-hidden': true }, '\u2715')
      if (state === 'stopped') return h('span', { className: 'dsc-mark', 'aria-hidden': true }, '\u25a0')
      if (state === 'done') return h('span', { className: 'dsc-mark dsc-mark-done', 'aria-hidden': true }, '\u2713')
      return h('span', { className: 'dsc-mark', 'aria-hidden': true }, '\u2192')
    }

    const STYLE = `
.dsc-card {
  display: flex;
  flex-direction: column;
  width: fit-content;
  max-width: 100%;
  align-self: flex-start;
  margin: 4px 0;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
  font-size: 13px;
  line-height: 1.4;
}
.dsc-card.dsc-running { border-color: var(--dsw-alias-border-l2); }
.dsc-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 0 8px 0 12px;
  user-select: none;
}
.dsc-head:hover { background: var(--dsw-alias-bg-layer-2); }
.dsc-main {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 1 auto;
  min-width: 0;
  padding: 7px 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsc-main:focus-visible, .dsc-chevron:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
  border-radius: 4px;
}
.dsc-avatar { flex: none; display: inline-flex; align-items: center; }
.dsc-name { flex: none; font-weight: 600; font-size: 13px; letter-spacing: -0.01em; }
.dsc-task {
  flex: 0 1 auto;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsc-state {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.dsc-time { color: var(--dsw-alias-label-secondary); }
.dsc-mark { display: inline-flex; width: 11px; justify-content: center; font-size: 10px; }
.dsc-mark-done { color: var(--dsw-alias-state-success-primary); }
.dsc-mark-failed { color: var(--dsw-alias-state-error-primary); }
.dsc-spin {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.25px solid currentColor;
  border-top-color: transparent;
  animation: dsc-rotate 0.9s linear infinite;
}
.dsc-chevron { flex: none; padding: 4px 6px; border: 0; border-radius: 4px; background: none; color: var(--dsw-alias-label-secondary); opacity: 0; font: inherit; font-size: 14px; line-height: 1; cursor: pointer; transition: transform 120ms ease, opacity 120ms ease; }
.dsc-head:hover .dsc-chevron, .dsc-head:focus-within .dsc-chevron, .dsc-chevron.dsc-open { opacity: 0.8; }
.dsc-chevron:focus-visible { opacity: 1; }
.dsc-chevron:hover { opacity: 1; }
.dsc-chevron.dsc-open { transform: rotate(90deg); }
.dsc-body {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 10px 9px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  font-size: 12px;
}
.dsc-row { display: flex; gap: 8px; align-items: baseline; min-width: 0; }
.dsc-label { flex: none; width: 82px; color: var(--dsw-alias-label-secondary); }
.dsc-value { min-width: 0; overflow-wrap: anywhere; }
.dsc-pre {
  margin: 0;
  padding: 6px 8px;
  max-width: 100%;
  max-height: 220px;
  overflow: auto;
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Consolas, monospace);
  font-size: 11.5px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dsc-id { font-family: var(--dsw-font-family-mono, ui-monospace, Consolas, monospace); font-size: 11.5px; }
.dsc-open-btn {
  margin-left: 6px;
  padding: 1px 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font: inherit;
  cursor: pointer;
}
.dsc-open-btn:hover { background: var(--dsw-alias-bg-overlay); }
@keyframes dsc-rotate { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .dsc-spin { animation: none; border-top-color: currentColor; opacity: 0.6; }
  .dsc-chevron { transition: none; }
}
`

    /**
     * Build the card component against one plugin context and translator.
     * @param {object} ctx - Client plugin context.
     * @param {function} t - locale translator for the plugin namespace.
     * @returns {function} React component for the keyed tool view slot.
     */
    function makeCard(ctx, t) {
      const fallback = () => (String(document.documentElement.lang ?? '').toLowerCase().startsWith('ru') ? RU : EN)
      const tr = key => (typeof t === 'function' ? t(key) : (fallback()[key] ?? key))

      return function SubagentCard(props) {
        const { toolName, block, sessionId, useDisclosure, t: slotT, useTheme } = props
        const translate = typeof slotT === 'function' ? slotT : tr
        const disclosure = useDisclosure()
        // Hooks must run unconditionally; the fallback keeps a composition
        // without a theme service renderable.
        const useColorScheme = useTheme ?? (() => undefined)
        const colorScheme = useColorScheme(snapshot => snapshot?.active?.colorScheme)
        const list = useSessionsList(ctx)
        const args = block && block.args
        const argName = textArg(args, 'name')
        // A ping continues an existing agent instead of spawning a new one.
        const pinging = toolName === 'send_message' || toolName === 'session_send_message'
        const targetAgent = pinging ? textArg(args, 'agent') : undefined
        // delegate_agent passes the preset as `agent`; send_message uses `agent` as the target child name.
        // Isolate the args.agent fallback to delegate_agent so other toolviews do not gain new semantics.
        const preset = textArg(args, 'agent_preset') ?? textArg(args, 'subagent_type') ?? (!pinging && toolName === 'delegate_agent' ? textArg(args, 'agent') : undefined)
        const prompt = textArg(args, 'prompt') ?? textArg(args, 'message') ?? ''
        const description = textArg(args, 'description') ?? firstLine(prompt)
        // `task` resolves its route in the Host (the global Default Subagent
        // model setting or parent inheritance) and reports it in result meta;
        // built-in calls carry the requested route in their arguments.
        const provider = textArg(args, 'provider') ?? metaText(block, 'provider')
        const model = textArg(args, 'model') ?? metaText(block, 'model')
        const route = [provider, model].filter(Boolean).join(' / ')
        const catalog = list && sessionId && list.projectionsBySession
          ? (list.projectionsBySession[sessionId]?.values?.subagentCatalog ?? [])
          : []
        const resultName = metaName(block)
        // The Host names a child by its full path from the root, while the
        // parent catalog stores only the sibling-local segment. The result
        // metadata is authoritative: an argument name can be stale when a
        // name is reused or uniquified.
        const rawName = pinging ? targetAgent : resultName ?? argName
        const named = typeof rawName === 'string' ? rawName.split('/').pop() : rawName
        const callTime = block && typeof block.time === 'number' ? block.time : undefined
        // A name can be reused across runs, so several catalog entries may
        // share it: bind to the entry created nearest to this call, not the last.
        const nearestToCall = (items) => items.reduce((best, item) => {
          if (best === undefined) return item
          const distance = Math.abs((item.createdAt ?? 0) - (callTime ?? 0))
          const bestDistance = Math.abs((best.createdAt ?? 0) - (callTime ?? 0))
          return distance < bestDistance ? item : best
        }, undefined)
        // Name is the only stable join: child names are unique among siblings,
        // and the single-entry fallback could bind an unrelated child.
        const byName = named !== undefined ? catalog.filter(item => item.name === named) : []
        // Older catalog entries (v0-v2) carry no name; their creation label is
        // the task description, and only an unambiguous match is trusted.
        const byLabel = description !== undefined ? catalog.filter(item => item.label === description) : []
        const entry = byName.length > 0
          ? nearestToCall(byName)
          : byLabel.length === 1
            ? byLabel[0]
            : undefined
        // The agent type is the identity worth coloring and naming; a call that
        // names no type is a general-purpose agent, not the child instance name.
        const agentName = preset
          ?? (!pinging ? metaText(block, 'agent') : undefined)
          ?? targetAgent
          ?? (toolName === 'subagent_fork' ? 'Fork' : 'General')
        const color = colorFor(agentName, colorScheme !== 'light')
        // A stale catalog entry can share name/label with this call (name reuse, old label match).
        // Trust only an association provably tied to THIS call: a catalog entry created at/after
        // this call started, or (when createdAt is unavailable) authoritative activation meta
        // on this block. Never treat a bare same-name/label match as proof of a created child.
        const activationMeta = (typeof resultName === 'string' && resultName.trim().length > 0)
          || (!pinging && typeof metaText(block, 'agent') === 'string' && metaText(block, 'agent').trim().length > 0)
        const callStart = typeof block?.callTime === 'number' ? block.callTime : callTime
        const createdAt = entry && typeof entry.createdAt === 'number' ? entry.createdAt : undefined
        const freshForCall = createdAt !== undefined && typeof callStart === 'number'
          ? createdAt >= callStart - 2000
          : undefined
        const trusted = entry !== undefined && (freshForCall === true || (freshForCall === undefined && activationMeta))
        const child = trusted && list && list.byId ? list.byId[entry.id] : undefined
        const timing = child && child.projectionValues ? child.projectionValues.subagentTiming : undefined
        // The child's own liveness outlives the tool call, which returns as
        // soon as the subagent starts; the session row (or its live timing)
        // is what says whether it still works.
        const childRunning = trusted
          && ((child && child.running === true) || Boolean(timing && timing.active))
        const parentFailed = Boolean(block && block.kind === 'tool-result' && block.isError)
        // A parent wait/stop can abort the tool call while the child keeps running.
        // Prefer the child's observed lifecycle over the parent's abort so a live child
        // is not painted failed; a real launch error (no child observed for THIS call) stays failed.
        const failed = parentFailed && !childRunning && !trusted
        const callRunning = !block || block.kind !== 'tool-result'
        // A re-ping starts a new child turn after a spawn call settled: that
        // activity belongs to the ping's own card, so the spawn card stays done.
        const laterRun = !pinging && childRunning
          && block !== undefined && block.kind === 'tool-result'
          && timing !== undefined && timing.active !== undefined && timing.active.since > block.time
        // A call in flight is running whatever the catalog says: a stale join
        // must never make a pending call look finished.
        // A failed call wins over a stale active timing: the row must not spin forever.
        const running = !failed && (callRunning || (childRunning && !laterRun))
        const now = useNow(running)
        const elapsed = laterRun
          ? (block.callTime != null ? Math.max(0, block.time - block.callTime) : 0)
          : callRunning && !childRunning
            ? Math.max(0, now - (block ? block.time : now))
            : timing !== undefined
              ? childRunning && timing.active
                ? timing.settledMs + Math.max(0, now - timing.active.since)
                : timing.settledMs
              : entry !== undefined && childRunning
                ? Math.max(0, now - (entry.createdAt ?? now))
                : block && block.kind === 'tool-result'
                  ? (block.callTime != null ? Math.max(0, block.time - block.callTime) : 0)
                  : Math.max(0, now - (block ? block.time : now))
        const shownElapsed = Number.isFinite(elapsed) ? elapsed : 0
        const stopped = Boolean(timing && !childRunning && timing.lastTurnCompleted === false)
        // A child that is idle between turns is not running: it renders as
        // done instead of a frozen spinner, and only a live call may spin.
        const state = failed
          ? 'failed'
          : running
            ? 'running'
            : stopped
              ? 'stopped'
              : entry !== undefined || timing !== undefined
                ? 'done'
                : callRunning
                  ? 'running'
                  : 'started'
        const word = state === 'running'
          ? (block && block.kind === 'preparing' ? translate('delegating') : translate('running'))
          : translate(state)
        const showTime = shownElapsed >= 1000 || timing !== undefined
        const resultText = block && block.kind === 'tool-result' ? contentText(block.content) : ''
        const errorText = block && block.kind === 'tool-result' && block.error
          ? (block.error.reason || block.error.message || block.error.code || '')
          : ''
        const canOpen = Boolean(entry && entry.mode !== 'external' && ctx.uiWorkspace && typeof ctx.uiWorkspace.openSession === 'function')
        const openChild = () => {
          if (!canOpen) return
          ctx.uiWorkspace.openSession({
            parentSessionId: sessionId,
            childSessionId: entry.id,
            mode: entry.mode,
          })
        }
        // The card behaves like the panel row: a click opens the child session.
        // The chevron keeps the inline details reachable.
        const activate = () => {
          if (canOpen) openChild()
          else disclosure.toggle()
        }
        const details = []
        if (description) {
          details.push(h('div', { className: 'dsc-row', key: 'task' },
            h('span', { className: 'dsc-label' }, translate(pinging ? 'message' : 'task')),
            h('span', { className: 'dsc-value' }, description),
          ))
        }
        if (route) {
          details.push(h('div', { className: 'dsc-row', key: 'model' },
            h('span', { className: 'dsc-label' }, translate('model')),
            h('span', { className: 'dsc-value' }, route),
          ))
        }
        if (prompt) {
          details.push(h('div', { className: 'dsc-row', key: 'prompt' },
            h('span', { className: 'dsc-label' }, translate('prompt')),
            h('pre', { className: 'dsc-pre dsc-value' }, prompt),
          ))
        }
        if (errorText) {
          details.push(h('div', { className: 'dsc-row', key: 'error' },
            h('span', { className: 'dsc-label' }, translate('error')),
            h('pre', { className: 'dsc-pre dsc-value' }, errorText),
          ))
        }
        if (resultText) {
          details.push(h('div', { className: 'dsc-row', key: 'result' },
            h('span', { className: 'dsc-label' }, translate('result')),
            h('pre', { className: 'dsc-pre dsc-value' }, resultText),
          ))
        }
        if (entry) {
          details.push(h('div', { className: 'dsc-row', key: 'session' },
            h('span', { className: 'dsc-label' }, translate('session')),
            h('span', { className: 'dsc-value' },
              h('span', { className: 'dsc-id' }, entry.id),
              canOpen
                ? h('button', { type: 'button', className: 'dsc-open-btn', onClick: openChild }, translate('open'))
                : null,
            ),
          ))
        }
        return h('div', { className: `dsc-card dsc-${state}` },
          h('div', { className: 'dsc-head' },
            h('button', {
              type: 'button',
              className: 'dsc-main',
              'aria-expanded': canOpen ? undefined : disclosure.expanded,
              'aria-label': [agentName, description, word, showTime ? formatElapsed(shownElapsed) : ''].filter(Boolean).join(', '),
              onClick: activate,
            },
              h('span', { className: 'dsc-avatar', style: { color } }, agentGlyph(agentName)),
              h('span', { className: 'dsc-name', style: { color } }, agentName),
              description ? h('span', { className: 'dsc-task', title: description }, description) : null,
            ),
            h('span', { className: 'dsc-state', title: word },
              statusMark(state),
              showTime ? h('span', { className: 'dsc-time' }, formatElapsed(shownElapsed)) : null,
            ),
            h('button', {
              type: 'button',
              className: `dsc-chevron${disclosure.expanded ? ' dsc-open' : ''}`,
              'aria-label': translate('details'),
              'aria-expanded': disclosure.expanded,
              title: translate('details'),
              onClick: () => disclosure.toggle(),
            }, '\u203a'),
          ),
          disclosure.expanded ? h('div', { className: 'dsc-body' }, details) : null,
        )
      }
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace'],
      apply(ctx) {
        const disposeEn = ctx.locale.register(NS, 'en', EN)
        const disposeRu = ctx.locale.register(NS, 'ru', RU)
        ctx.effect(() => () => {
          disposeEn()
          disposeRu()
        })
        const style = document.createElement('style')
        style.dataset.dshPlugin = 'dsh-opencode-task-agents'
        style.textContent = STYLE
        document.head.append(style)
        ctx.effect(() => () => style.remove())
        const Card = makeCard(ctx, ctx.locale.bind(NS))
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview',
          key: 'subagent',
          // Lower rank shadows the shipped details row (it registers at 0).
          priority: -1,
          locale: NS,
        }, Card))
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview',
          key: 'subagent_fork',
          priority: -1,
          locale: NS,
        }, Card))
        // A ping to an existing agent gets its own card, so continued work is
        // visible at the bottom of the chat instead of only on the spawn card.
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview',
          key: 'send_message',
          priority: -1,
          locale: NS,
        }, Card))
        // This package's host half registers an OpenCode-style `task` delegation
        // tool; it carries the agent in `subagent_type` instead of a preset.
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview',
          key: 'task',
          priority: -1,
          locale: NS,
        }, Card))
        // The DSH agent-delegate host tool uses wire name `delegate_agent` and
        // carries the preset in args.agent / meta.agent.
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview',
          key: 'delegate_agent',
          priority: -1,
          locale: NS,
        }, Card))
      },
    }
  },
});

    // ── vendor snapshot: rightbar-pin — dsh-rightbar-pin@0.1.0 sha256:e03913c95c0aa2f8b85341dd3d333ae9eb3a87ce15fd275844ba280a8d922a69 ──
// Right-bar pin: opens the Files page in the right Sidebar on session entry.
__dshRegister({
  id: 'dsh-rightbar-pin',
  factory(require) {
    const FILES_KIND = 'files'
    const ENABLED_KEY = 'dsh-rightbar-pin:enabled'
    const NS = 'rightbarPin'
    const RETRY_LIMIT = 60
    const RETRY_DELAY_MS = 1000
    let React
    try {
      React = require('react')
    } catch {
      React = undefined
    }

    const en = {
      'settings.title': 'Right sidebar pin',
      'settings.description': 'Opens the right Sidebar with the Files page when you enter a session or project. Turn it off to keep the Sidebar as you left it.',
      'settings.on': 'On',
      'settings.off': 'Off',
    }
    const ru = {
      'settings.title': 'Фиксация правой панели',
      'settings.description': 'Открывает правую панель на вкладке «Файлы» при входе в сессию или проект. Выключите, чтобы панель оставалась как вы её оставили.',
      'settings.on': 'Вкл',
      'settings.off': 'Выкл',
    }

    let enabled = readEnabled()
    function readEnabled() {
      try {
        const stored = localStorage.getItem(ENABLED_KEY)
        return stored === null ? true : stored === '1'
      } catch {
        return true
      }
    }
    function writeEnabled(value) {
      enabled = value === true
      try {
        localStorage.setItem(ENABLED_KEY, enabled ? '1' : '0')
      } catch {}
    }

    const ROW = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '12px 0' }
    const TEXT = { display: 'flex', flexDirection: 'column', gap: '2px' }
    const TITLE = { fontSize: '14px', lineHeight: '22px', color: 'var(--dsw-alias-label-primary)' }
    const DESC = { fontSize: '12px', lineHeight: '18px', color: 'var(--dsw-alias-label-secondary)' }
    const GROUP = { display: 'inline-flex', flex: 'none', gap: '2px', padding: '2px', borderRadius: '8px', background: 'var(--dsw-alias-bg-module-platform)' }
    const BUTTON = { border: 'none', background: 'transparent', color: 'var(--dsw-alias-label-secondary)', font: 'inherit', fontSize: '13px', lineHeight: '20px', padding: '4px 12px', borderRadius: '6px', cursor: 'pointer' }
    const ACTIVE = { background: 'rgba(127,127,127,0.18)', color: 'var(--dsw-alias-label-primary)' }

    /** General Settings row: pin On/Off. */
    function PinRow(props) {
      const [on, setOn] = React.useState(() => props.getEnabled())
      const choose = (value) => {
        setOn(value)
        props.setEnabled(value)
      }
      const button = (value, key) => React.createElement('button', {
        key,
        type: 'button',
        onClick: () => choose(value),
        style: { ...BUTTON, ...(on === value ? ACTIVE : {}) },
      }, props.t(key))
      return React.createElement('div', { style: ROW },
        React.createElement('div', { style: TEXT },
          React.createElement('div', { style: TITLE }, props.t('settings.title')),
          React.createElement('div', { style: DESC }, props.t('settings.description'))),
        React.createElement('div', { style: GROUP },
          button(true, 'settings.on'),
          button(false, 'settings.off')))
    }

    return {
      inject: ['sidebarRight', 'slots', 'locale'],
      apply(ctx) {
        const right = ctx.get('sidebarRight')
        if (right === undefined) return
        let disposed = false
        let attempts = 0
        let retryTimer

        const schedule = () => {
          if (disposed || retryTimer !== undefined || attempts >= RETRY_LIMIT) return
          attempts += 1
          retryTimer = setTimeout(() => {
            retryTimer = undefined
            open()
          }, RETRY_DELAY_MS)
        }

        /**
         * Open the Files page once for the on-screen Session. The surface and
         * the Files tab type can arrive after this plugin, so a failed attempt
         * retries briefly; a successful one stops. Nothing ever closes the
         * column here, so the panel cannot be pulled out from under the user.
         */
        const open = () => {
          if (disposed || !enabled) return
          if (right.mounted.getSnapshot() === undefined) {
            schedule()
            return
          }
          try {
            right.openTab(FILES_KIND)
            attempts = 0
          } catch (error) {
            console.warn('[rightbar-pin] could not open the Files panel', error)
            schedule()
          }
        }

        ctx.effect(() => {
          const offMounted = right.mounted.subscribe(() => {
            attempts = 0
            open()
          })
          open()
          return () => {
            disposed = true
            offMounted()
            if (retryTimer !== undefined) clearTimeout(retryTimer)
          }
        }, 'rightbar-pin: open Files on session entry')

        if (React !== undefined) {
          ctx.effect(() => ctx.locale.register(NS, { en, ru }), 'rightbar-pin: dictionaries')
          ctx.slots.inject('settings.general.item', () => ctx.slots.register({
            name: 'settings.general.item',
            id: 'rightbar-pin-mode',
            order: 41,
            locale: NS,
            inject: () => ({
              getEnabled: () => enabled,
              setEnabled: (value) => {
                writeEnabled(value)
                attempts = 0
                open()
              },
            }),
          }, PinRow))
        }
      },
    }
  },
});

    // ── vendor snapshot: compact-button — dsh-compact-button@0.1.0 sha256:a72787378207c4dd039ebda1c574fe5632e0966d1e8d6093ee9e620b9d8007cd ──
// Compact button: a one-click /compact control beside the composer controls.
__dshRegister({
  id: 'dsh-compact-button',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'compactButton'
    const COMMAND = '/compact'
    const ERROR_VISIBLE_MS = 12000

    const en = {
      'button.label': 'Compact',
      'button.pending': 'Compacting…',
      'tooltip.label': 'Compact older conversation history (/compact)',
      'tooltip.pending': 'Compacting older history… This can take a while',
      'tooltip.running': 'Compaction is available once the agent finishes its response',
      'status.pending': 'Compacting older session history…',
      'status.done': 'Done: older session history was compacted.',
      'status.nothing': 'Nothing to compact yet: there is no eligible older history.',
      'error.busy': 'Compaction is unavailable right now: the agent has not finished, or another compaction is already running.',
      'error.cancelled': 'Compaction cancelled.',
      'error.changed': 'The history changed before it could be compacted. Nothing was replaced; try again.',
      'error.summary': 'Compaction could not produce a useful summary. Nothing was replaced; try again.',
      'error.commit': 'Compaction did not finish cleanly. The session state may have changed; check the session before retrying.',
      'error.persistence': 'Compaction finished, but the session could not be saved.',
      'error.usage': 'The /compact command does not accept arguments.',
      'error.network': 'Could not reach DSH. Check the connection and try again.',
      'error.unavailable': 'The /compact command is not available in this DSH profile.',
      'error.generic': 'Could not compact the session history. Try again.',
    }

    const ru = {
      'button.label': 'Сжать',
      'button.pending': 'Сжимаю…',
      'tooltip.label': 'Сжать старую историю сессии (/compact)',
      'tooltip.pending': 'Сжимаю старую историю… Это может занять некоторое время',
      'tooltip.running': 'Сжатие доступно, когда агент завершит ответ',
      'status.pending': 'Сжимаю старую историю сессии…',
      'status.done': 'Готово: старая история сессии сжата.',
      'status.nothing': 'Сжимать пока нечего: подходящей старой истории нет.',
      'error.busy': 'Сжатие сейчас недоступно: агент ещё не завершил работу или уже идёт другое сжатие.',
      'error.cancelled': 'Сжатие отменено.',
      'error.changed': 'История изменилась до завершения сжатия. Ничего не заменено; попробуйте ещё раз.',
      'error.summary': 'Не удалось получить пригодную сводку. Ничего не заменено; попробуйте ещё раз.',
      'error.commit': 'Сжатие завершилось не полностью. История сессии могла измениться; проверьте её перед повтором.',
      'error.persistence': 'Сжатие завершено, но сессию не удалось сохранить.',
      'error.usage': 'Команда /compact не принимает аргументы.',
      'error.network': 'Не удалось связаться с DSH. Проверьте соединение и попробуйте ещё раз.',
      'error.unavailable': 'Команда /compact недоступна в этом профиле DSH.',
      'error.generic': 'Не удалось сжать историю сессии. Попробуйте ещё раз.',
    }

    const CSS = [
      '.dsh-compact-btn-wrap { position: relative; display: inline-flex; align-items: center; flex: none; }',
      '.dsh-compact-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 28px; min-width: 28px; padding: 0 10px 0 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 13px; font-weight: 500; line-height: 20px; white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease; }',
      '.dsh-compact-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); }',
      '.dsh-compact-btn:active:not(:disabled) { background: var(--dsw-alias-bg-layer-1); }',
      '.dsh-compact-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dsh-compact-btn:disabled { opacity: 0.5; cursor: default; }',
      '.dsh-compact-btn[data-pending] { opacity: 0.8; cursor: progress; }',
      '.dsh-compact-btn svg { display: block; flex: none; }',
      '.dsh-compact-spinner { animation: dsh-compact-spin 800ms linear infinite; }',
      '@keyframes dsh-compact-spin { to { transform: rotate(360deg); } }',
      '@media (prefers-reduced-motion: reduce) { .dsh-compact-spinner { animation-duration: 2400ms; } }',
      '@media (pointer: coarse) { .dsh-compact-btn { height: 32px; min-width: 32px; } }',
      '@container (max-width: 560px) { .dsh-compact-btn { width: 28px; padding: 0; gap: 0; } .dsh-compact-label { display: none; } }',
      '.dsh-compact-error { position: absolute; right: 0; bottom: calc(100% + 8px); z-index: 20; box-sizing: border-box; width: max-content; max-width: min(320px, calc(100vw - 48px)); padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 400; line-height: 17px; white-space: normal; text-align: left; pointer-events: none; }',
      '.dsh-compact-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }',
    ].join('\n')

    function localizeCommandError(text, t) {
      const raw = typeof text === 'string' ? text : ''
      if (raw.startsWith('Compaction is unavailable')) return t('error.busy')
      if (raw.startsWith('Compaction cancelled')) return t('error.cancelled')
      if (raw.startsWith('The history selected for compaction changed')) return t('error.changed')
      if (raw.startsWith('Compaction could not produce')) return t('error.summary')
      if (raw.startsWith('Compaction did not finish cleanly')) return t('error.commit')
      if (raw.startsWith('Compaction finished, but')) return t('error.persistence')
      if (raw.startsWith('Usage: /compact')) return t('error.usage')
      return raw || t('error.generic')
    }

    function CompactIcon() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', { d: 'M4.5 2.5v5M2.75 5.75 4.5 7.5l1.75-1.75' }),
      h('path', { d: 'M4.5 13.5v-5M2.75 10.25 4.5 8.5l1.75 1.75' }),
      h('path', { d: 'M9 3.5h4M9 8h4M9 12.5h4' }))
    }

    function SpinnerIcon() {
      return h('svg', {
        className: 'dsh-compact-spinner',
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('circle', { cx: 8, cy: 8, r: 5.5, stroke: 'currentColor', strokeOpacity: 0.25, strokeWidth: 1.75 }),
      h('path', { d: 'M8 2.5a5.5 5.5 0 0 1 5.5 5.5', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' }))
    }

    function CompactButton(props) {
      const { sessionId, useSessionStatus, t, executeCompact } = props
      const running = useSessionStatus(snapshot => snapshot.get(sessionId)?.running === true)
      const [pending, setPending] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [status, setStatus] = React.useState('')
      const inflight = React.useRef(false)
      const mounted = React.useRef(false)
      const errorTimer = React.useRef(undefined)

      React.useEffect(() => {
        mounted.current = true
        return () => {
          mounted.current = false
          if (errorTimer.current !== undefined) {
            clearTimeout(errorTimer.current)
            errorTimer.current = undefined
          }
        }
      }, [])

      React.useEffect(() => {
        setError(null)
        setStatus('')
        if (errorTimer.current !== undefined) {
          clearTimeout(errorTimer.current)
          errorTimer.current = undefined
        }
      }, [sessionId])

      const clearError = () => {
        if (errorTimer.current !== undefined) {
          clearTimeout(errorTimer.current)
          errorTimer.current = undefined
        }
        setError(null)
      }

      const showError = (message) => {
        if (!mounted.current) return
        if (errorTimer.current !== undefined) clearTimeout(errorTimer.current)
        setError(message)
        setStatus('')
        errorTimer.current = setTimeout(() => {
          errorTimer.current = undefined
          if (mounted.current) setError(null)
        }, ERROR_VISIBLE_MS)
      }

      const handleClick = async () => {
        if (inflight.current || pending || running) return
        inflight.current = true
        clearError()
        setPending(true)
        setStatus(t('status.pending'))
        try {
          const result = await executeCompact(sessionId)
          if (!mounted.current) return
          if (result === null || typeof result !== 'object' || result.ok !== true) {
            console.warn('[compact-button] command.execute failed', result && result.error)
            showError(t('error.network'))
            return
          }
          const value = result.value
          if (value === undefined) {
            showError(t('error.unavailable'))
            return
          }
          const outcome = value.result
          if (outcome === null || typeof outcome !== 'object') {
            showError(t('error.generic'))
            return
          }
          if (outcome.kind === 'error') {
            showError(localizeCommandError(outcome.text, t))
            return
          }
          const raw = typeof outcome.text === 'string' ? outcome.text : ''
          setStatus(raw.startsWith('No compactable history yet.') ? t('status.nothing') : t('status.done'))
        } catch (cause) {
          console.warn('[compact-button] /compact request failed', cause)
          if (mounted.current) showError(t('error.network'))
        } finally {
          inflight.current = false
          if (mounted.current) setPending(false)
        }
      }

      const disabled = pending || running
      const label = pending ? t('button.pending') : t('button.label')
      const title = pending ? t('tooltip.pending') : running ? t('tooltip.running') : t('tooltip.label')

      return h('span', { className: 'dsh-compact-btn-wrap', title },
        h('button', {
          type: 'button',
          className: 'dsh-compact-btn',
          'aria-label': label,
          'aria-busy': pending ? 'true' : undefined,
          'data-dsh-compact-button': '',
          'data-pending': pending ? '' : undefined,
          disabled,
          onClick: handleClick,
          onMouseDown: (event) => { event.preventDefault() },
        },
        pending ? h(SpinnerIcon) : h(CompactIcon),
        h('span', { className: 'dsh-compact-label' }, label)),
        error !== null ? h('span', { className: 'dsh-compact-error', role: 'alert' }, error) : null,
        h('span', { className: 'dsh-compact-sr', role: 'status', 'aria-live': 'polite' }, status))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, ru }), 'compact-button: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.dshCompactButton = ''
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'compact-button: styles')
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right',
          id: 'compact-button',
          order: 0,
          locale: NS,
          inject: () => ({
            executeCompact: sessionId => ctx.remote.commands.execute(sessionId, COMMAND, []),
          }),
        }, CompactButton))
      },
    }
  },
});

    // ── vendor snapshot: notify — dsh-notify@0.2.0 sha256:ac14a2bb7185077a3bf707646a4786c44eee368c5135b214c110074b07e9a649 ──
/**
 * dsh-notify — Client half.
 *
 * (Touched 2026-12-17: HMR reload after the Host route-auth fix, so the UI
 * bridge runs again and re-publishes the active language and colour scheme.)
 *
 * Keeps one Server-Sent-Events connection to the Host and performs the
 * navigation for every session id it receives through the public
 * `uiWorkspace.openSession` service — the same call the shipped sidebar makes
 * when a session row is clicked.
 *
 * It also publishes the two interface facts the banner needs before it appears:
 * the active UI language (which words the banner uses) and the active colour
 * scheme (which palette it paints). Both are persisted by the Host in the marker
 * file, because the banner is painted by an external process that may start
 * before any page has connected.
 *
 * A stream is used instead of polling because Chromium throttles page timers
 * while the window is covered or minimized, which is exactly when a desktop
 * notification click arrives. A slow poll stays as a fallback for a browser
 * that cannot hold the stream.
 */

__dshRegister({
  id: 'dsh-notify',
  factory(require) {
    const CHANNEL = '/__dsh-notify'

    return {
      name: 'dsh-notify',
      inject: ['uiWorkspace', 'locale', 'theme'],

      apply(ctx) {
        let source = null

        /** Send a diagnostic line to the Host; failures are ignored. */
        const report = (event, detail) => {
          try {
            void fetch(`${CHANNEL}/beacon`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                href: String(location?.href ?? ''),
                event,
                detail: detail === undefined ? '' : String(detail).slice(0, 300),
              }),
              cache: 'no-store',
            })
          } catch {
            /* diagnostics only */
          }
        }

        /** The injected Client service; `.get` is the fallback shape. */
        const workspace = () => {
          try {
            return ctx.uiWorkspace ?? ctx.get('uiWorkspace')
          } catch {
            return undefined
          }
        }

        /** The locale registry; optional, so a missing one must not break us. */
        const localeRegistry = () => {
          try {
            return ctx.locale ?? ctx.get('locale')
          } catch {
            return undefined
          }
        }

        /** The theme registry; optional for the same reason. */
        const themeRegistry = () => {
          try {
            return ctx.theme ?? ctx.get('theme')
          } catch {
            return undefined
          }
        }

        /**
         * Publish the active UI language and colour scheme to the Host.
         *
         * The banner labels itself in that language and paints itself in that
         * scheme, and it may be painted before this page connects — which is why
         * the Host persists both values instead of holding them here.
         */
        const reportUi = () => {
          try {
            const locale = localeRegistry()
            if (locale === undefined || typeof locale.getLocale !== 'function') return
            const snapshot = locale.getLocale()
            const active = typeof snapshot?.active === 'string' ? snapshot.active : ''
            if (active === '') return
            const locales = Array.isArray(snapshot?.locales)
              ? snapshot.locales.map((item) => String(item?.id ?? ''))
              : []
            let theme = ''
            const registry = themeRegistry()
            if (registry !== undefined && typeof registry.getTheme === 'function') {
              const current = registry.getTheme()
              const scheme = current?.active?.colorScheme
              if (scheme === 'dark' || scheme === 'light') theme = scheme
            }
            void fetch(`${CHANNEL}/locale`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ active, locales, theme }),
              cache: 'no-store',
            })
          } catch {
            /* the banner falls back to the Windows language and theme */
          }
        }

        /** Open a session by id, swallowing a closed or unknown session. */
        const openSession = (sessionId) => {
          if (typeof sessionId !== 'string' || sessionId === '') return
          const ui = workspace()
          if (ui === undefined || typeof ui.openSession !== 'function') {
            report('no-workspace', sessionId)
            return
          }
          try {
            ui.openSession(sessionId)
            report('opened', sessionId)
          } catch (error) {
            report('open-failed', `${error}`)
          }
        }

        ctx.effect(() => {
          reportUi()
          const cleanups = []
          const locale = localeRegistry()
          if (locale !== undefined && typeof locale.subscribe === 'function') {
            cleanups.push(locale.subscribe(reportUi))
          }
          // A theme switch must repaint the next banner, so the Host is told at
          // once instead of waiting for the next page load.
          try {
            const dispose = ctx.on('theme/change', () => reportUi())
            if (typeof dispose === 'function') cleanups.push(dispose)
          } catch {
            /* older client: the next load still reports the scheme */
          }
          return () => {
            for (const dispose of cleanups) {
              try {
                dispose()
              } catch {
                /* ignore */
              }
            }
          }
        }, 'dsh-notify: ui bridge')

        ctx.effect(() => {
          report('loaded')
          try {
            source = new EventSource(`${CHANNEL}/events?v=6`)
          } catch (error) {
            console.error('[dsh-notify] EventSource unavailable', error)
            source = null
          }
          source?.addEventListener('message', (event) => {
            let data
            try {
              data = JSON.parse(event.data)
            } catch {
              return
            }
            if (typeof data?.sessionId === 'string' && data.sessionId !== '') report('received', data.sessionId)
            openSession(data?.sessionId)
          })
          return () => {
            try {
              source?.close()
            } catch {
              /* ignore */
            }
            source = null
          }
        }, 'dsh-notify: session stream')

        // Fallback path: works whenever the page is visible; the stream works
        // even while it is not.
        ctx.effect(() => {
          const timer = setInterval(async () => {
            try {
              const response = await fetch(`${CHANNEL}/pending`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: '{}',
                cache: 'no-store',
              })
              if (!response.ok) return
              const data = await response.json()
              openSession(data?.sessionId)
            } catch {
              /* Host not reachable right now */
            }
          }, 5000)
          return () => clearInterval(timer)
        }, 'dsh-notify: fallback poll')
      },
    }
  },
});

    // ── vendor snapshot: tray-flash — dsh-tray-flash@0.5.2 sha256:724d3cdbd58b904b19cbee8ce8db586a2722d3a18b2e4af54ba06f05d7111b7d patches:tray-clear-on-pagehide-only ──
/**
 * Client half of `dsh-tray-flash`: report the attention dots to the Host.
 *
 * The dots in the session list are computed here, in the browser, not in the Host
 * process. `uiSession.sessionStatus` already derives them for the sidebar, so this
 * half only has to count them and tell the Host, which owns the tray icon and the
 * taskbar flash.
 *
 * ```
 * pendingInteraction → yellow dot (an approval, a plan review or a question)
 * completionUnread   → green dot  (a background session finished, unread)
 * ```
 *
 * The flash ends when both counts reach zero, so the report is the plugin's whole
 * contract with the Host: a handful of integers, on every change.
 *
 * ## Why a hand-written bundle
 *
 * This package ships no bundler step, and DSH loads a client half by evaluating
 * `lib/client.js` in the page, where it must call `window.__ModuleLoader__.load`
 * and register itself under the package name. That is the same shape the shipped
 * and third-party client plugins use, so it is written out literally here instead
 * of being generated.
 *
 * ## Failure behaviour
 *
 * Every request is best-effort: a failed POST leaves the Host on its focus
 * fallback rather than throwing into the page. The Host treats a silent Client as
 * *unknown*, never as *all clear*, so losing this half cannot produce a flash that
 * never ends.
 *
 * @module dsh-tray-flash/client
 */

__dshRegister({
  id: 'dsh-tray-flash',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    /** Route the Host listens on for dot reports. */
    const DOTS_PATH = '/__tray-flash/dots'

    /** Minimum gap between two reports, so a busy session list cannot flood the Host. */
    const THROTTLE_MS = 250

    /**
     * Count the dots the sidebar is currently showing.
     *
     * `pendingInteraction` covers the yellow dot; `completionUnread` covers the
     * green one. Anything else the Client may add later is ignored rather than
     * guessed at.
     *
     * @param statuses - the `uiSession.sessionStatus` snapshot, a Map of id to status.
     * @returns the counts plus their total.
     */
    function countDots(statuses) {
      const counts = { approval: 0, question: 0, unread: 0 }
      if (statuses === undefined || statuses === null) return { ...counts, total: 0 }
      const rows = typeof statuses.values === 'function' ? [...statuses.values()] : Object.values(statuses)
      for (const status of rows) {
        if (status === undefined || status === null) continue
        if (status.completionUnread === true) counts.unread += 1
        const kind = status.pendingInteraction?.kind
        if (kind === 'approval') counts.approval += 1
        else if (kind === 'question' || kind === 'plan-review') counts.question += 1
      }
      return { ...counts, total: counts.approval + counts.question + counts.unread }
    }

    /**
     * Post one report to the Host.
     *
     * @param payload - `{ counts }` to send.
     * @returns a promise that never rejects.
     */
    async function report(payload) {
      try {
        await fetch(DOTS_PATH, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          // Same-origin relative path: the Host's fence requires loopback and a
          // loopback Host header, which a relative request satisfies by default.
          credentials: 'same-origin',
          body: JSON.stringify(payload),
        })
      } catch {
        // The Host may be restarting, or this page may be closing. The Host's
        // staleness window covers the gap; there is nothing useful to do here.
      }
    }

    /**
     * Tell the Host the dots are gone, sent when this half unloads.
     *
     * A `keepalive` request survives the page being torn down, which is the only
     * moment this matters.
     *
     * @returns nothing.
     */
    function clearOnUnload() {
      try {
        fetch(DOTS_PATH, { method: 'DELETE', credentials: 'same-origin', keepalive: true })
      } catch {
        // Nothing to do: the Host's staleness window also covers this case.
      }
    }

    /**
     * Find the session the main view is showing.
     *
     * `uiSession.current` carries the binding the main pane renders; its key is
     * the session id. When it is absent the Host falls back to treating finished
     * turns as background ones, which is the safe direction: a background session
     * always earns a real dot, so the flash can still end.
     *
     * @param uiSession - the client `uiSession` service.
     * @returns the session id, or undefined when the main pane is empty.
     */
    function currentSessionId(uiSession) {
      try {
        const current = uiSession?.current?.getSnapshot?.()
        const key = current?.key ?? current?.sessionId
        return typeof key === 'string' && key.length > 0 ? key : undefined
      } catch {
        return undefined
      }
    }

    /**
     * How often a report is sent even when nothing changed, in milliseconds.
     *
     * The Host treats silence as "the Client is gone" after `dotsStaleSeconds`
     * (60s by default) and falls back to its focus rule. A dot that stays up
     * without changing — the common case, since a person may not look for a
     * while — would otherwise age into that stale state and stop the flash. This
     * beat is what keeps "no change" from being read as "no Client".
     */
    const HEARTBEAT_MS = 30_000

    const inject = ['uiSession']

    /**
     * Subscribe to the dot status and forward every change.
     *
     * @param ctx - client root context.
     */
    function apply(ctx) {
      ctx.effect(() => {
        const source = ctx.uiSession?.sessionStatus
        if (source === undefined || typeof source.subscribe !== 'function') {
          console.warn('[tray-flash] uiSession.sessionStatus is unavailable; the Host keeps its focus fallback')
          return () => {}
        }

        /** The last total that was sent, so an unchanged report is skipped. */
        let lastTotal
        /** The last main session id sent, so a switch is reported too. */
        let lastMain
        /** Timer handle for a throttled trailing report. */
        let pending
        /** Timer handle for the keep-alive beat. */
        let heartbeat

        /**
         * Send the current counts.
         *
         * Two facts matter to the Host: how many dots are showing (it keeps the
         * flash alive while they are non-zero) and which session is main (it uses
         * that to decide whether a finished turn raises a virtual dot).
         *
         * @param force - send even when nothing changed, for the heartbeat.
         */
        const flush = (force = false) => {
          pending = undefined
          const counted = countDots(source.getSnapshot())
          const main = currentSessionId(ctx.uiSession)
          if (!force && counted.total === lastTotal && main === lastMain) return
          lastTotal = counted.total
          lastMain = main
          report({
            counts: { approval: counted.approval, question: counted.question, unread: counted.unread },
            mainSessionId: main ?? null,
          })
        }

        /** Coalesce a burst of changes into at most one report per window. */
        const schedule = () => {
          if (pending !== undefined) return
          pending = setTimeout(flush, THROTTLE_MS)
        }

        const unsubscribe = source.subscribe(schedule)
        // The main pane switching sessions changes which turn counts as "main".
        const disposers = [unsubscribe]
        const currentSource = ctx.uiSession?.current
        if (currentSource !== undefined && typeof currentSource.subscribe === 'function') {
          disposers.push(currentSource.subscribe(schedule))
        }

        // Report once on mount: the page may have reloaded with dots already up.
        flush()

        // Keep the Host's staleness window from expiring while a dot simply sits
        // there unchanged.
        heartbeat = setInterval(() => flush(true), HEARTBEAT_MS)
        if (typeof heartbeat?.unref === 'function') heartbeat.unref()

        return () => {
          if (pending !== undefined) clearTimeout(pending)
          pending = undefined
          if (heartbeat !== undefined) clearInterval(heartbeat)
          heartbeat = undefined
          for (const dispose of disposers) {
            try {
              dispose()
            } catch {
              // A disposed store is not an error worth surfacing.
            }
          }
        }
      }, 'tray-flash: dot reports')

      // PATCH (opencode-old-ui): не шлём DELETE при снятии плагина, когда Host
      // уже убрал маршрут (/__tray-flash/dots → 405). Чистим точки только при
      // реальном уходе страницы; на notifications OFF хост снимает tray сам.
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        ctx.effect(() => {
          const clearOnPageHide = () => clearOnUnload()
          window.addEventListener('pagehide', clearOnPageHide)
          return () => window.removeEventListener('pagehide', clearOnPageHide)
        }, 'tray-flash: clear dots on pagehide')
      }
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
});

    // ── vendor snapshot (locally modified): file-drag — dsh-file-drag@0.4.1 sha256:12caa791b5b9af05a2f2579bdc0113b07a9f6c91b69530c52070b02f16758a00 local-modifications:workspace-location-and-compat-read ──
__dshRegister({
	id: "dsh-file-drag",
	factory: (require) => {
		var exports = {};

		/** React seed module; the settings row is skipped when it is unavailable. */
		let React;
		try {
			React = require("react");
		} catch {
			React = void 0;
		}

		/** Private MIME type carrying one Sidebar files entry across the drag. */
		const MIME = "application/x-dsh-file-path";
		/** Any Sidebar files row: the `<li>` carries both the relative path and the entry kind. */
		const ENTRY = "[data-files-entry][data-files-path]";
		const STYLE_ID = "dsh-file-drag-style";
		const DRAG_ATTR = "data-dsh-file-drag";
		const MODE_KEY = "dsh-file-drag:mode";
		/**
		 * Locale namespace for this plugin's own settings row. It must not be
		 * "fileDrag": the official @deepseek-ai/dsh-client-ui-file-drag plugin
		 * registers that namespace for its drag-failure toast, and registering the
		 * same locale twice throws, which leaves its required fileDrag service
		 * unprovided and blocks the whole web boot.
		 */
		const NS = "dsh-file-drag";

		/** Drop behaviours, in settings-row order. */
		const MODES = Object.freeze(["chip", "attachment", "mention"]);
		const DEFAULT_MODE = "chip";

		/** Media types worth preserving on an uploaded attachment card. */
		const MIME_BY_EXT = Object.freeze({
			png: "image/png",
			jpg: "image/jpeg",
			jpeg: "image/jpeg",
			gif: "image/gif",
			webp: "image/webp",
			avif: "image/avif",
			svg: "image/svg+xml",
			bmp: "image/bmp",
			ico: "image/x-icon",
			pdf: "application/pdf",
			txt: "text/plain",
			md: "text/markdown",
			json: "application/json",
			csv: "text/csv",
			html: "text/html",
			ts: "text/typescript",
			tsx: "text/typescript",
			js: "text/javascript",
			jsx: "text/javascript",
			py: "text/x-python",
			yml: "text/yaml",
			yaml: "text/yaml"
		});

		const zh = {
			"settings.title": "文件拖拽",
			"settings.description": "从右侧文件区拖入文件时，在句子里插入内嵌卡片、上传为附件，还是写 @ 路径。按住 ⌥ 拖入可临时切换为 @ 路径",
			"settings.chip": "内嵌卡片",
			"settings.attachment": "附件",
			"settings.mention": "@ 路径"
		};

		const en = {
			"settings.title": "File drag",
			"settings.description": "Drop a sidebar file as an inline chip inside the sentence, an uploaded attachment, or an @ path. Hold Alt while dropping for an @ path",
			"settings.chip": "Inline chip",
			"settings.attachment": "Attachment",
			"settings.mention": "@ path"
		};

		/** Client context captured by apply; chip and card modes both need its services. */
		let ctxRef;

		/** Drop behaviour; one of {@link MODES}. */
		let mode = readMode();

		/** @returns the persisted preference, defaulting to inline chips. */
		function readMode() {
			try {
				const stored = localStorage.getItem(MODE_KEY);
				// 0.2.0 shipped `card` for the uploaded attachment.
				if (stored === "card") return "attachment";
				return MODES.includes(stored) ? stored : DEFAULT_MODE;
			} catch {
				return DEFAULT_MODE;
			}
		}

		/** @param value - one of {@link MODES}; anything else falls back to the default. */
		function writeMode(value) {
			mode = MODES.includes(value) ? value : DEFAULT_MODE;
			try {
				localStorage.setItem(MODE_KEY, mode);
			} catch {}
		}

		/** @param path - workspace path. @returns its last segment, the chip label. */
		function baseNameOf(path) {
			const trimmed = String(path).replace(/[/\\]+$/u, "");
			return trimmed.slice(Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\")) + 1);
		}

		/** @returns the Files tab root, the workspace path its rows are listed under. */
		function filesRoot() {
			const holder = document.querySelector("[data-files-root]");
			if (holder === null) return void 0;
			const root = holder.getAttribute("data-files-root");
			return root === null || root === "" ? void 0 : root;
		}

		/**
		 * Rewrite one absolute row path as the workspace-relative path the
		 * composer's mention grammar expects.
		 * @param root - Files tab root.
		 * @param path - absolute `data-files-path` from the row.
		 * @returns the relative path, or the input when it sits outside the root.
		 */
		function relativeTo(root, path) {
			if (root === void 0) return path;
			const prefix = root.endsWith("/") ? root : `${root}/`;
			return path.startsWith(prefix) ? path.slice(prefix.length) : path;
		}

		/**
		 * An absolute path for DSH 0.4's WorkspaceLocation contract.
		 * @param path - workspace-relative path used by the composer and old DSH.
		 * @param explicit - absolute row path captured at drag start, when present.
		 * @returns an absolute path when one can be derived, otherwise the input.
		 */
		function absolutePathFor(path, explicit) {
			if (typeof explicit === "string" && explicit !== "") return explicit;
			if (typeof path !== "string") return path;
			if (path.startsWith("/") || /^[A-Za-z]:[\\/]/u.test(path) || path.startsWith("\\\\")) return path;
			const root = filesRoot();
			if (root === void 0) return path;
			return `${root.replace(/[\\/]+$/u, "")}/${path.replace(/^[\\/]+/u, "")}`;
		}

		/**
		 * Read file bytes through DSH 0.4's `(sessionId, location, options)` API,
		 * falling back to the 0.3 `(sessionId, path, options)` shape. A new host
		 * answers a malformed legacy call with a structured error; an old host
		 * rejects the WorkspaceLocation object, so trying both stays compatible.
		 * @param files - Remote workspaceFiles face.
		 * @param sessionId - owning Session id.
		 * @param absolutePath - absolute path for the new API.
		 * @param relativePath - path for the legacy API.
		 * @returns the Remote result, preferring a successful new-protocol read.
		 */
		async function readBytesCompat(files, sessionId, absolutePath, relativePath) {
			let first;
			let firstThrew = false;
			try {
				first = await files.readBytes(sessionId, { path: absolutePath }, {});
				if (first !== null && first !== void 0 && first.ok === true) return first;
			} catch {
				firstThrew = true;
			}
			try {
				const legacy = await files.readBytes(sessionId, relativePath, {});
				if (legacy !== null && legacy !== void 0) return legacy;
			} catch {}
			if (!firstThrew) return first;
			return null;
		}

		/**
		 * Build the @ mention for one Sidebar entry, matching the composer's own
		 * `formatFileMention` grammar: directories keep a trailing slash, and paths
		 * containing whitespace are quoted.
		 * @param path - relative workspace path from `data-files-path`.
		 * @param type - `data-files-entry`: file, directory, or other.
		 * @returns the mention text, or undefined when the editor grammar cannot represent it.
		 */
		function mentionFor(path, type) {
			if (typeof path !== "string" || path === "") return void 0;
			let text = String(path);
			if (type === "directory" && !text.endsWith("/")) text += "/";
			if (/[\u0000-\u001f\u007f-\u009f"]/u.test(text)) return void 0;
			return /\s/u.test(text) ? `@"${text}"` : `@${text}`;
		}

		/** Install the drag affordance and the drop-target highlight once. */
		function installStyle() {
			if (document.getElementById(STYLE_ID) !== null) return;
			const style = document.createElement("style");
			style.id = STYLE_ID;
			style.textContent = [
				ENTRY + "{cursor:grab}",
				ENTRY + ":active{cursor:grabbing}",
				"html[" + DRAG_ATTR + "] [contenteditable='true']{outline:1.5px dashed var(--dsw-alias-border-l2-darkmode-thin,#7c8cff);outline-offset:3px;border-radius:12px}",
				"html[" + DRAG_ATTR + "] " + ENTRY + "{opacity:.8}"
			].join("");
			document.head.appendChild(style);
		}

		/** @param node - event target. @returns the closest Sidebar files row, if any. */
		function entryOf(node) {
			return node && typeof node.closest === "function" ? node.closest(ENTRY) : null;
		}

		/** Arm the row under the pointer so a press can become a drag. */
		function onPointerDown(event) {
			try {
				const row = entryOf(event.target);
				if (row !== null && row.getAttribute("draggable") !== "true") row.setAttribute("draggable", "true");
			} catch {}
		}

		/** True when this drag carries our private entry payload. */
		function isOurs(dataTransfer) {
			if (dataTransfer === null || dataTransfer === void 0) return false;
			try {
				return Array.from(dataTransfer.types || []).includes(MIME);
			} catch {
				return false;
			}
		}

		/** Publish the drag so the composer can highlight itself. */
		function markDragging(active) {
			if (active) document.documentElement.setAttribute(DRAG_ATTR, "1");
			else document.documentElement.removeAttribute(DRAG_ATTR);
		}

		function onDragStart(event) {
			try {
				const row = entryOf(event.target);
				if (row === null) return;
				const absolute = row.getAttribute("data-files-path");
				const path = absolute === null ? "" : relativeTo(filesRoot(), absolute);
				const type = row.getAttribute("data-files-entry");
				const mention = mentionFor(path, type);
				if (mention === void 0) return;
				const dataTransfer = event.dataTransfer;
				if (dataTransfer === null || dataTransfer === void 0) return;
				dataTransfer.effectAllowed = "copy";
				dataTransfer.setData(MIME, JSON.stringify({ path, absolutePath: absolute, type }));
				dataTransfer.setData("text/plain", mention);
				markDragging(true);
			} catch {}
		}

		function onDragOver(event) {
			if (!isOurs(event.dataTransfer)) {
				markDragging(false);
				return;
			}
			// The composer only claims OS file drags, so our own drag has to keep
			// the drop alive itself or the browser cancels it.
			event.preventDefault();
			try {
				event.dataTransfer.dropEffect = "copy";
			} catch {}
			markDragging(true);
		}

		function onDrop(event) {
			if (!isOurs(event.dataTransfer)) return;
			event.preventDefault();
			event.stopPropagation();
			markDragging(false);
			let payload;
			try {
				payload = JSON.parse(event.dataTransfer.getData(MIME));
			} catch {
				return;
			}
			if (payload === null || typeof payload !== "object" || typeof payload.path !== "string") return;
			const path = payload.path;
			const absolutePath = typeof payload.absolutePath === "string" ? payload.absolutePath : void 0;
			const type = payload.type;
			const directory = type === "directory";
			// Alt forces the one-off text form without touching the preference.
			const effective = event.altKey === true ? "mention" : mode;
			if (effective === "mention") {
				insertMention(path, type);
				return;
			}
			if (effective === "chip" || directory) {
				if (!insertChip(path, type)) insertMention(path, type);
				return;
			}
			void dropAsCard(path, absolutePath).then((attached) => {
				if (!attached) insertChip(path, type) || insertMention(path, type);
			});
		}

		/**
		 * Insert text at the composer's caret. The draft editor is Lexical, which
		 * ignores DOM writes, so this replays a paste event with `text/plain`,
		 * exactly what a real paste of the mention text would do.
		 * @param text - mention text ending in a space.
		 * @returns whether a composer was found and the paste was dispatched.
		 */
		function insertText(text) {
			const editor = document.querySelector("[contenteditable='true']");
			if (editor === null) return false;
			try {
				editor.focus();
				const selection = window.getSelection();
				if (selection === null || selection.rangeCount === 0 || !editor.contains(selection.anchorNode)) {
					selection.selectAllChildren(editor);
					selection.collapseToEnd();
				}
				const dataTransfer = new DataTransfer();
				dataTransfer.setData("text/plain", text);
				editor.dispatchEvent(new ClipboardEvent("paste", {
					bubbles: true,
					cancelable: true,
					clipboardData: dataTransfer
				}));
				return true;
			} catch (error) {
				console.warn("[dsh-file-drag] could not insert mention", error);
				return false;
			}
		}

		/**
		 * Insert one row's @ mention into the composer as plain text.
		 * @param path - relative workspace path.
		 * @param type - entry kind.
		 * @returns whether the mention was inserted.
		 */
		function insertMention(path, type) {
			const mention = mentionFor(path, type);
			if (mention === void 0) return false;
			return insertText(mention + " ");
		}

		/**
		 * The composer's session id, read from the React fiber of the composer
		 * card. The client exposes no "current session" accessor, and both the
		 * chip and the attachment need a concrete session, so this is the handle.
		 * @returns the session id, or undefined when the composer is sessionless.
		 */
		function sessionIdOfComposer() {
			const card = document.querySelector("[data-composer-card='true']") ?? document.querySelector("[contenteditable='true']");
			if (card === null) return void 0;
			const key = Object.keys(card).find((name) => name.startsWith("__reactFiber$"));
			if (key === void 0) return void 0;
			let fiber = card[key];
			for (let depth = 0; fiber !== null && fiber !== void 0 && depth < 60; depth += 1) {
				const props = fiber.memoizedProps;
				// Stop at the composer's own component: an outer layout node also
				// carries a `sessionId`, and picking that one would address the
				// wrong session. `inputActions` identifies the composer component.
				if (props !== null && typeof props === "object" && "sessionId" in props && "inputActions" in props) {
					return typeof props.sessionId === "string" ? props.sessionId : void 0;
				}
				fiber = fiber.return;
			}
			return void 0;
		}

		/**
		 * The resident composer shell for one session. The shell owns the draft
		 * editor and is the only supported way to put a reference chip into it.
		 * @param sessionId - target session.
		 * @returns the shell, or undefined when it cannot be reached.
		 */
		function shellOf(sessionId) {
			const context = ctxRef;
			if (context === void 0) return void 0;
			const sessions = context.sessions;
			if (sessions === void 0 || typeof sessions.binding !== "function") return void 0;
			try {
				const binding = sessions.binding(sessionId);
				const actx = binding === void 0 ? void 0 : binding.ctx;
				if (actx === void 0) return void 0;
				// `ctx.get` bypasses the cordis inject guard, which is what makes the
				// session-scoped conversation service reachable from a root plugin.
				const conversation = typeof actx.get === "function" ? actx.get("conversation") : void 0;
				const hub = conversation?.input;
				if (hub === void 0) return void 0;
				if (typeof hub.for === "function") return hub.for(actx);
				if (typeof hub.shell === "function") return hub.shell(sessionId);
			} catch (error) {
				console.warn("[dsh-file-drag] could not resolve the composer shell", error);
			}
			return void 0;
		}

		/**
		 * Insert one row as an inline reference chip — the composer's own small
		 * rounded token, the same node its `@` picker produces.
		 * @param path - relative workspace path.
		 * @param type - entry kind; folders get the folder glyph.
		 * @returns whether the shell accepted the reference.
		 */
		function insertChip(path, type) {
			const mention = mentionFor(path, type);
			if (mention === void 0) return false;
			const sessionId = sessionIdOfComposer();
			if (sessionId === void 0) return false;
			const shell = shellOf(sessionId);
			if (shell === void 0 || typeof shell.addFiles !== "function") return false;
			const directory = type === "directory";
			const name = baseNameOf(path) || path;
			try {
				const accepted = shell.addFiles([{
					source: "reference",
					ref: mention,
					label: directory ? `${name}/` : name,
					appearance: directory ? "folder" : "file",
					clipboardText: mention
				}], []);
				return accepted !== false;
			} catch (error) {
				console.warn("[dsh-file-drag] could not insert the inline chip", error);
				return false;
			}
		}

		/** @param name - file name. @returns its media type, or the empty type. */
		function mimeOf(name) {
			const dot = name.lastIndexOf(".");
			if (dot < 0) return "";
			return MIME_BY_EXT[name.slice(dot + 1).toLowerCase()] ?? "";
		}

		/**
		 * Upload one workspace file into the composer as an attachment card by
		 * replaying the built-in `Files` drop with its real bytes. The composer
		 * then takes its own upload path, so the card behaves exactly like one
		 * dragged in from the operating system.
		 * @param path - relative workspace path of the dragged row.
		 * @param absolutePath - absolute row path captured at drag start.
		 * @returns whether the upload was handed to the composer.
		 */
		async function dropAsCard(path, absolutePath) {
			const context = ctxRef;
			if (context === void 0) return false;
			const sessionId = sessionIdOfComposer();
			if (sessionId === void 0) return false;
			const files = context.remote?.workspaceFiles;
			if (files === void 0) return false;
			try {
				const result = await readBytesCompat(files, sessionId, absolutePathFor(path, absolutePath), path);
				if (result === null || result === void 0 || result.ok !== true) return false;
				const data = result.value?.data;
				if (!(data instanceof Uint8Array)) return false;
				const name = path.slice(path.lastIndexOf("/") + 1) || "file";
				const file = new File([data], name, { type: mimeOf(name) });
				const dataTransfer = new DataTransfer();
				dataTransfer.items.add(file);
				const target = document.querySelector("[data-composer-card='true']") ?? document.body;
				target.dispatchEvent(new DragEvent("drop", {
					bubbles: true,
					cancelable: true,
					dataTransfer
				}));
				return true;
			} catch (error) {
				console.warn("[dsh-file-drag] could not attach file", error);
				return false;
			}
		}

		const ROW_STYLE = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "16px",
			padding: "12px 0"
		};
		const TEXT_STYLE = { display: "flex", flexDirection: "column", gap: "2px" };
		const TITLE_STYLE = { fontSize: "14px", lineHeight: "22px", color: "var(--dsw-alias-label-primary)" };
		const DESC_STYLE = { fontSize: "12px", lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" };
		const GROUP_STYLE = {
			display: "inline-flex",
			flex: "none",
			gap: "2px",
			padding: "2px",
			borderRadius: "8px",
			background: "var(--dsw-alias-bg-module-platform)"
		};
		const BUTTON_STYLE = {
			border: "none",
			background: "transparent",
			color: "var(--dsw-alias-label-secondary)",
			font: "inherit",
			fontSize: "13px",
			lineHeight: "20px",
			padding: "4px 12px",
			borderRadius: "6px",
			cursor: "pointer"
		};
		const ACTIVE_STYLE = {
			background: "rgba(127,127,127,0.18)",
			color: "var(--dsw-alias-label-primary)"
		};

		/**
		 * General Settings row for the drop behaviour preference.
		 * @param props - composed settings slot props (`getMode`, `setMode`, `t`).
		 * @returns the preference row.
		 */
		function ModeRow(props) {
			const [current, setCurrent] = React.useState(() => props.getMode());
			const choose = (value) => {
				setCurrent(value);
				props.setMode(value);
			};
			const t = props.t;
			const button = (value) => React.createElement("button", {
				key: value,
				type: "button",
				onClick: () => choose(value),
				style: { ...BUTTON_STYLE, ...(current === value ? ACTIVE_STYLE : {}) }
			}, t(`settings.${value}`));
			return React.createElement("div", { style: ROW_STYLE },
				React.createElement("div", { style: TEXT_STYLE },
					React.createElement("div", { style: TITLE_STYLE }, t("settings.title")),
					React.createElement("div", { style: DESC_STYLE }, t("settings.description"))),
				React.createElement("div", { style: GROUP_STYLE }, MODES.map(button)));
		}

		/** Register the General Settings row; skipped without React or the slot. */
		function installSettings(ctx) {
			if (React === void 0) return;
			try {
				ctx.effect(() => ctx.locale.register(NS, { zh, en }), "file-drag: dictionaries");
				ctx.slots.inject("settings.general.item", () => ctx.slots.register({
					name: "settings.general.item",
					id: "file-drag-mode",
					order: 40,
					locale: NS,
					inject: () => ({
						getMode: () => mode,
						setMode: writeMode
					})
				}, ModeRow));
			} catch (error) {
				console.warn("[dsh-file-drag] could not register the settings row", error);
			}
		}

		/** @param ctx - client cordis context. */
		function apply(ctx) {
			ctxRef = ctx;
			try {
				installStyle();
				document.addEventListener("pointerdown", onPointerDown, true);
				document.addEventListener("mousedown", onPointerDown, true);
				document.addEventListener("dragstart", onDragStart, true);
				document.addEventListener("dragover", onDragOver, true);
				document.addEventListener("dragend", () => markDragging(false), true);
				document.addEventListener("drop", onDrop, true);
				const cleanup = () => {
					document.removeEventListener("pointerdown", onPointerDown, true);
					document.removeEventListener("mousedown", onPointerDown, true);
					document.removeEventListener("dragstart", onDragStart, true);
					document.removeEventListener("dragover", onDragOver, true);
					document.removeEventListener("drop", onDrop, true);
					markDragging(false);
					const style = document.getElementById(STYLE_ID);
					if (style !== null) style.remove();
				};
				if (typeof ctx.effect === "function") ctx.effect(() => cleanup);
			} catch (error) {
				console.warn("[dsh-file-drag] failed to install", error);
			}
			installSettings(ctx);
			globalThis.__dshFileDrag = {
				version: "0.3.0",
				getMode: () => mode,
				setMode: writeMode,
				sessionIdOfComposer,
				insertChip,
				dropAsCard,
				insertMention,
				diagnose: async (path) => {
					const context = ctxRef;
					const sessionId = sessionIdOfComposer();
					const files = context?.remote?.workspaceFiles;
					if (sessionId === void 0) return { error: "no-session" };
					if (files === void 0) return { error: "no-remote-face" };
					try {
						const result = await readBytesCompat(files, sessionId, absolutePathFor(path), path);
						return {
							sessionId,
							ok: result?.ok,
							code: result?.ok === false ? result.error?.code : void 0,
							byteLength: result?.value?.data?.byteLength ?? null
						};
					} catch (error) {
						return { error: "threw", message: String(error && error.message ? error.message : error) };
					}
				}
			};
		}

		exports.apply = apply;
		exports.inject = ["slots", "locale", "remote", "remote.workspaceFiles", "sessions"];
		return exports;
	}
});;

    // ── vendor snapshot (locally modified): message-rewind — dsh-message-rewind@1.7.5 sha256:61b38cb0395c41951256f7e8df0f2fe7f77bb97193698f8743d732483ff95ae8 local-modifications:messages-only-dialog-rewind ──
__dshRegister({
  id: 'dsh-message-rewind',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'message-rewind';
    const ROUTE_PREFIX = '/api/message-rewind/';

    // LOCAL FORK (opencode-old-ui): dialog-only copy. Workspace files and
    // external effects are never restored, so there is no file UI or file-error
    // vocabulary here. Upstream: dsh-message-rewind@1.7.5, MIT, xCube007.
    const zh = {
      edit: '编辑并重发', remove: '回滚这条消息及其后的对话', copy: '复制', copied: '已复制',
      'clock.md': '{m}月{d}日', 'clock.ymd': '{y}年{m}月{d}日',
      cancel: '取消', loading: '正在检查消息状态…', save: '保存并重发', deleteConfirm: '回滚', body: '消息内容',
      editTitle: '编辑消息', deleteTitle: '回滚这条消息？',
      editNote: '截断之后的对话，再按新内容重发；不会改动磁盘文件或撤销外部效果。',
      deleteNote: '这条消息及其后的对话会从会话中移除，无法恢复；不会改动磁盘文件或撤销外部效果。',
      running: '当前有未结束的轮次，请先停止运行',
      queued: '排队中的消息会一并作废。',
      attachments: '含附件的消息暂时只能回滚，不能编辑',
      failed: '操作失败，请重试。',
      'error.invalid-message': '消息位置无效。',
      'error.stale-message': '这条消息已不在当前对话记录里，请刷新后重试。',
      'error.not-user-message': '只能编辑或回滚你发送的消息。',
      'error.bad-action': '操作类型无效。',
      'error.open-turn': '请先停止当前运行，再编辑或回滚消息。',
      'error.attachments': '含附件的消息暂时只能回滚，不能编辑。',
      'error.empty-message': '消息不能为空。',
      'error.invalid-session': '会话标识无效。',
      'error.missing-session': '找不到这个会话，它可能已被删除。',
      'error.unknown-endpoint': '未知接口。',
      'error.request-too-large': '请求体过大。',
      'error.bad-request': '请求格式无效。',
      'error.command-not-editable': '内置指令消息只能回滚，不能编辑重发。',
      'error.queue-clear-failed': '无法清除分支继承的排队消息，操作已取消。',
      'error.unknown': '操作失败，请重试。',
      commandInput: '指令输入',
    };
    const en = {
      edit: 'Edit and resend', remove: 'Roll back this message and every following turn', copy: 'Copy', copied: 'Copied',
      'clock.md': '{m}/{d}', 'clock.ymd': '{y}-{m}-{d}',
      cancel: 'Cancel', loading: 'Checking message status…', save: 'Save and resend', deleteConfirm: 'Roll back', body: 'Message text',
      editTitle: 'Edit message', deleteTitle: 'Roll back this message?',
      editNote: 'Cuts off later turns, then resends. Files on disk and external effects are left as they are.',
      deleteNote: 'Removes this message and following turns from the conversation, for good. Files on disk and external effects are left as they are.',
      running: 'A turn is still running — stop it first',
      queued: 'Queued prompts are discarded too.',
      attachments: 'Messages with attachments can only be rolled back, not edited',
      failed: 'Operation failed. Please try again.',
      'error.invalid-message': 'Invalid message position.',
      'error.stale-message': 'This message is no longer in the conversation. Refresh and try again.',
      'error.not-user-message': 'Only messages you sent can be edited or rolled back.',
      'error.bad-action': 'Invalid operation.',
      'error.open-turn': 'Stop the running turn before editing or rolling back messages.',
      'error.attachments': 'Messages with attachments can only be rolled back.',
      'error.empty-message': 'The message cannot be empty.',
      'error.invalid-session': 'Invalid session id.',
      'error.missing-session': 'This conversation no longer exists.',
      'error.unknown-endpoint': 'Unknown endpoint.',
      'error.request-too-large': 'The request body is too large.',
      'error.bad-request': 'Invalid request.',
      'error.command-not-editable': 'A built-in command message can only be rolled back, never edited and resent.',
      'error.queue-clear-failed': 'The branch inherited queued messages that could not be cleared, so the operation was cancelled.',
      'error.unknown': 'Operation failed. Please try again.',
      commandInput: 'Command input',
    };

    const css = `
      .dmr-row{flex-direction:column;align-items:flex-end;gap:6px;display:flex}
      .dmr-actions{height:calc(28px + var(--dsh-content-font-delta,0px));align-items:center;gap:8px;display:flex}
      .dmr-time{font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-tertiary);white-space:nowrap;padding-right:12px}
      .dmr-action{width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px));border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;justify-content:center;align-items:center;padding:6px;display:inline-flex}
      .dmr-action svg{width:calc(15px + var(--dsh-content-font-delta,0px));height:calc(15px + var(--dsh-content-font-delta,0px))}
      .dmr-action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
      .dmr-action:disabled,.dmr-action[data-unavailable]{cursor:default;opacity:.4}
      .dmr-action:disabled:hover,.dmr-action[data-unavailable]:hover{background:0 0;color:var(--dsw-alias-label-tertiary)}
      .dmr-action:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
      .dmr-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
      .dmr-layer{position:fixed;inset:0;z-index:1000;pointer-events:none}
      .dmr-pop{position:fixed;z-index:1;box-sizing:border-box;visibility:hidden;pointer-events:auto;padding:14px 14px 12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);box-shadow:var(--dsw-elevation-prominent);font-size:13px;line-height:20px}
      .dmr-pop-edit{width:min(520px,calc(100vw - 16px))}
      .dmr-pop-delete{width:min(320px,calc(100vw - 16px))}
      .dmr-pop[data-ready]{visibility:visible}
      .dmr-pop[data-ready][data-side=bottom]{animation:dmr-drop .15s cubic-bezier(.2,.9,.3,1) both}
      .dmr-pop[data-ready][data-side=top]{animation:dmr-rise .15s cubic-bezier(.2,.9,.3,1) both}
      .dmr-pop:focus{outline:none}
      .dmr-arrow{position:absolute;top:-6px;left:0;box-sizing:border-box;width:11px;height:11px;background:inherit;border:1px solid var(--dsw-alias-border-l2);transform:rotate(45deg);pointer-events:none}
      .dmr-pop[data-side=bottom] .dmr-arrow{border-right-color:transparent;border-bottom-color:transparent}
      .dmr-pop[data-side=top] .dmr-arrow{top:auto;bottom:-6px;border-left-color:transparent;border-top-color:transparent}
      @keyframes dmr-drop{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
      @keyframes dmr-rise{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
      .dmr-head{margin:0 0 8px}
      .dmr-title{font-size:13px;font-weight:600;line-height:19px;margin:0;color:var(--dsw-alias-label-primary)}
      .dmr-note{font-size:12px;line-height:17px;margin:3px 0 0;color:var(--dsw-alias-label-tertiary)}
      .dmr-body{max-height:min(72vh,calc(100vh - 150px),560px);overflow:auto;overscroll-behavior:contain}
      .dmr-body>:first-child{margin-top:0}
      .dmr-text{display:block;box-sizing:border-box;width:100%;min-height:min(180px,32vh);max-height:min(52vh,480px);resize:vertical;margin:0;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;padding:8px 10px;transition:border-color .12s}
      .dmr-text:hover{border-color:var(--dsw-alias-border-l3)}
      .dmr-text:focus{outline:none;border-color:var(--dsw-alias-state-business-primary)}
      .dmr-warning{margin:8px 0 0;font-size:12px;line-height:17px;color:var(--dsw-alias-state-warn-primary)}
      .dmr-error{margin:8px 0 0;font-size:12px;line-height:17px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
      .dmr-hint{display:flex;align-items:center;gap:6px;margin:8px 0 0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-tertiary)}
      .dmr-spinner{width:11px;height:11px;flex:0 0 auto;border:1.5px solid var(--dsw-alias-border-l4);border-top-color:var(--dsw-alias-label-tertiary);border-radius:50%;animation:dmr-spin .8s linear infinite}
      @keyframes dmr-spin{to{transform:rotate(360deg)}}
      .dmr-footer{display:flex;justify-content:flex-end;gap:6px;margin-top:12px}
      .dmr-button{border:0;border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:18px;padding:5px 10px;white-space:nowrap;cursor:pointer;transition:background .12s,color .12s}
      .dmr-button:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .dmr-button:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
      .dmr-button:disabled{opacity:.45;cursor:not-allowed}
      .dmr-primary{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-weight:500;padding:5px 12px}
      .dmr-primary:not(:disabled):hover{background:var(--dsw-alias-button-primary-hover);color:var(--dsw-alias-label-primary-foreground)}
      @media (prefers-reduced-motion:reduce){.dmr-pop[data-ready]{animation:none}.dmr-spinner{animation-duration:2.4s}}
      @media (max-width:480px){.dmr-pop{padding:12px 12px 10px}.dmr-pop-edit,.dmr-pop-delete{width:calc(100vw - 16px)}}
    `;

    const pad2 = (value) => String(value).padStart(2, '0');
    /** Match the shipped `formatMessageClock`: 24h clock plus a localized date prefix. */
    function formatMessageClock(time, t, now = Date.now()) {
      const date = new Date(time);
      const current = new Date(now);
      const clock = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
      if (date.getFullYear() === current.getFullYear() && date.getMonth() === current.getMonth() && date.getDate() === current.getDate()) return clock;
      const params = { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
      return `${date.getFullYear() === current.getFullYear() ? t('clock.md', params) : t('clock.ymd', params)} ${clock}`;
    }

    // Own controls instead of requiring a Harness Client package: primitives are
    // not a plugin contract, and a missing export would blank the Chat row.
    const iconProps = { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' };
    function IconEdit() { return h('svg', iconProps, h('path', { d: 'M10.4 2.8l2.8 2.8L5 13.8H2.2v-2.8l8.2-8.2z' }), h('path', { d: 'M9 4.2l2.8 2.8' })); }
    function IconRollback() { return h('svg', iconProps, h('path', { d: 'M5.7 3 3 5.7l2.7 2.7' }), h('path', { d: 'M3 5.7h5.8a3.6 3.6 0 0 1 0 7.2H5.5' })); }
    function IconCopy() { return h('svg', iconProps, h('rect', { x: '5.4', y: '5.4', width: '7.8', height: '7.8', rx: '1.4' }), h('path', { d: 'M3.4 10.6V4.2a1.4 1.4 0 0 1 1.4-1.4h6.4' })); }
    function IconCheck() { return h('svg', iconProps, h('path', { d: 'M2.8 8.6l3.4 3.2 7-7.4' })); }

    /** Copy text with the same clipboard fallback the host uses; never throws. */
    async function writeClipboard(text) {
      try {
        if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
      } catch { /* fall through to execCommand */ }
      const exec = typeof document.execCommand === 'function' ? document.execCommand.bind(document) : undefined;
      if (exec === undefined) return false;
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(area);
      area.select();
      try { return exec('copy'); } catch { return false; } finally { area.remove(); }
    }

    function contentParts(content) {
      const texts = [];
      const attachments = [];
      const rest = [];
      for (const block of content) {
        if (block.type === 'text' && typeof block.text === 'string') texts.push(block.text);
        else if (block.type === 'image' && block.attachment !== undefined) attachments.push({ type: 'image', image: { attachment: block.attachment } });
        else if (block.type === 'file' && block.attachment !== undefined) attachments.push({ type: 'file', file: block.attachment });
        else rest.push(block);
      }
      return { text: texts.join(''), attachments, rest };
    }

    // Popover geometry stays pure so client.test.js can exercise the flip/clamp
    // math without a browser; the markers below delimit the extractable region.
    // #region popover-geometry
    const POP_GAP = 8;
    const POP_MARGIN = 8;
    const ARROW_SIZE = 11;
    const ARROW_INSET = 14;
    const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
    /** Below the trigger when it fits, otherwise above; clamp both axes and the arrow. */
    function placePopover(anchor, pop, view) {
      const roomBelow = view.height - anchor.bottom - POP_GAP - POP_MARGIN;
      const roomAbove = anchor.top - POP_GAP - POP_MARGIN;
      const below = roomBelow >= pop.height || roomBelow >= roomAbove;
      const center = anchor.left + anchor.width / 2;
      const left = clamp(center - pop.width / 2, POP_MARGIN, view.width - pop.width - POP_MARGIN);
      const rawTop = below ? anchor.bottom + POP_GAP : anchor.top - POP_GAP - pop.height;
      const top = clamp(rawTop, POP_MARGIN, view.height - pop.height - POP_MARGIN);
      const arrow = clamp(center - left - ARROW_SIZE / 2, ARROW_INSET, pop.width - ARROW_INSET - ARROW_SIZE);
      return { left: Math.round(left), top: Math.round(top), arrow: Math.round(arrow), below };
    }
    // #endregion

    // #region escape-key
    /** Escape dismisses only when it is ours, not an IME candidate cancellation. */
    function dismissesOnEscape(event, locked) {
      return event?.key === 'Escape' && event.isComposing !== true && event.keyCode !== 229 && !locked;
    }
    // #endregion

    function Popover({ anchor, kind, title, note, locked, onClose, children, footer }) {
      const ref = React.useRef(null);
      const [layout, setLayout] = React.useState(null);
      const lockedRef = React.useRef(locked);
      lockedRef.current = locked;
      // Measure before paint when the host React supports it, so the popover is
      // never shown at a stale position for a frame. The headless test harness
      // only provides useEffect, hence the fallback.
      const useEffect = typeof React.useLayoutEffect === 'function' ? React.useLayoutEffect : React.useEffect;
      // Mount-only: the popover is unmounted whenever the dialog closes, and a
      // fresh instance id remounts it per open, so the captured anchor is live.
      useEffect(() => {
        const node = ref.current;
        const trigger = anchor;
        const previous = document.activeElement;
        const first = node?.querySelector?.('textarea, button');
        if (first && typeof first.focus === 'function') {
          first.focus();
          if (first.tagName === 'TEXTAREA' && typeof first.setSelectionRange === 'function') first.setSelectionRange(first.value.length, first.value.length);
        }
        let frame = 0;
        const measure = () => {
          if (!node || typeof node.getBoundingClientRect !== 'function') return;
          // Client sizes exclude the scrollbar, so the popover never tucks under it.
          const view = {
            width: document.documentElement?.clientWidth || window.innerWidth || 0,
            height: document.documentElement?.clientHeight || window.innerHeight || 0,
          };
          // A missing or detached trigger (keyboard shortcut, collapsed row)
          // still gets a sensible spot: centred, above the middle of the view.
          const box = typeof trigger?.getBoundingClientRect === 'function' && trigger.isConnected !== false
            ? trigger.getBoundingClientRect()
            : { top: Math.round(view.height * 0.3), bottom: Math.round(view.height * 0.3), left: view.width / 2, width: 0 };
          const next = placePopover(box, node.getBoundingClientRect(), view);
          setLayout((last) => (last !== null && last.left === next.left && last.top === next.top && last.arrow === next.arrow && last.below === next.below ? last : next));
        };
        const raf = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame.bind(window) : null;
        const caf = typeof window.cancelAnimationFrame === 'function' ? window.cancelAnimationFrame.bind(window) : null;
        const schedule = raf === null ? measure : () => { if (frame !== 0) return; frame = raf(() => { frame = 0; measure(); }); };
        const onKey = (event) => {
          if (dismissesOnEscape(event, lockedRef.current)) { event.preventDefault(); onClose(); return; }
          if (event.key !== 'Tab' || !node) return;
          const items = [...(node.querySelectorAll?.('textarea:not(:disabled), input:not(:disabled), button:not(:disabled)') ?? [])];
          if (items.length === 0) { event.preventDefault(); return; }
          const firstItem = items[0];
          const lastItem = items[items.length - 1];
          if (event.shiftKey && document.activeElement === firstItem) { event.preventDefault(); lastItem.focus(); }
          else if (!event.shiftKey && document.activeElement === lastItem) { event.preventDefault(); firstItem.focus(); }
        };
        // Click-away dismisses; the trigger is excluded because its own click
        // toggles the popover, and a busy write is never abandoned.
        const onAway = (event) => {
          if (lockedRef.current) return;
          const target = event.target;
          if (!target || node?.contains?.(target) || trigger?.contains?.(target)) return;
          onClose();
        };
        const follow = () => schedule();
        document.addEventListener?.('keydown', onKey);
        document.addEventListener?.('mousedown', onAway, true);
        window.addEventListener?.('scroll', follow, true);
        window.addEventListener?.('resize', follow);
        let observer = null;
        if (typeof ResizeObserver === 'function' && node) { observer = new ResizeObserver(() => schedule()); observer.observe(node); }
        measure();
        return () => {
          document.removeEventListener?.('keydown', onKey);
          document.removeEventListener?.('mousedown', onAway, true);
          window.removeEventListener?.('scroll', follow, true);
          window.removeEventListener?.('resize', follow);
          observer?.disconnect?.();
          if (caf !== null && frame !== 0) caf(frame);
          if (previous?.isConnected !== false) previous?.focus?.();
        };
      }, []);
      const side = layout === null || layout.below ? 'bottom' : 'top';
      return h('div', { className: 'dmr-layer' },
        h('div', {
          className: `dmr-pop dmr-pop-${kind}`,
          role: 'dialog',
          'aria-modal': 'false',
          'aria-label': title,
          tabIndex: -1,
          ref,
          'data-side': side,
          'data-ready': layout === null ? undefined : '',
          style: layout === null ? undefined : { top: `${layout.top}px`, left: `${layout.left}px` },
        },
        h('span', { className: 'dmr-arrow', 'aria-hidden': 'true', style: layout === null ? undefined : { left: `${layout.arrow}px` } }),
        h('div', { className: 'dmr-head' },
          h('h2', { className: 'dmr-title' }, title),
          note ? h('p', { className: 'dmr-note' }, note) : null),
        h('div', { className: 'dmr-body' }, children),
        footer));
    }

    return {
      name: 'dsh-message-rewind',
      inject: ['slots', 'uiWorkspace', 'locale', 'connection', 'sessions'],
      apply(ctx) {
        try {
          install(ctx);
        } catch (error) {
          console.error('[message-rewind] client half failed to install', error);
        }
      },
    };

    function install(ctx) {
      {
        ctx.effect(() => {
          const style = document.createElement('style');
          style.dataset.plugin = 'dsh-message-rewind';
          style.dataset.pluginCss = `${NS}.module.css`;
          style.textContent = css;
          document.head.appendChild(style);
          return () => style.remove();
        }, `${NS}: styles`);
        ctx.effect(() => {
          const disposeZh = ctx.locale.register(NS, 'zh', zh);
          const disposeEn = ctx.locale.register(NS, 'en', en);
          return () => { disposeZh(); disposeEn(); };
        }, `${NS}: dictionaries`);
        const t = (key, params) => ctx.locale.bind(NS)(key, params);

        // Host failures carry a stable code; translate it and fall back to the
        // Host's own message only when the dictionary has no entry.
        const errorText = (error) => {
          const code = error?.rewindCode;
          if (typeof code === 'string') {
            const key = `error.${code}`;
            const translated = t(key);
            if (translated !== key) return translated;
          }
          return error instanceof Error ? error.message : String(error);
        };

        const REQUEST_TIMEOUT = 30_000;
        // The Host registers these as exact `/api` Fetch routes, which the
        // `/api` carrier buffers and authenticates; a plain same-origin POST
        // therefore needs no RPC envelope and no custom body handling.
        const remote = async (endpoint, payload, signal) => {
          const url = `${ROUTE_PREFIX}${endpoint}`;
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
            credentials: 'same-origin',
            ...(signal === undefined ? {} : { signal }),
          });
          if (!response.ok) throw new Error(`transport failure for ${url}: HTTP ${response.status}`);
          const result = await response.json();
          if (!result || result.ok !== true) {
            const error = new Error(result?.error?.message ?? t('failed'));
            if (typeof result?.error?.details?.rewindCode === 'string') error.rewindCode = result.error.details.rewindCode;
            throw error;
          }
          return result.value;
        };

        // A dialog's own AbortController cancels its read; the timeout bounds a
        // hung Host. Both are passed to the fetch.
        const signalFor = (request) => {
          const timeout = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(REQUEST_TIMEOUT) : undefined;
          const abort = request?.abort?.signal;
          if (abort === undefined) return timeout;
          if (timeout === undefined) return abort;
          return typeof AbortSignal.any === 'function' ? AbortSignal.any([abort, timeout]) : timeout;
        };

        let current = null;
        // Each open mints an instance id: it keys the popover (a fresh button
        // anchor and a fresh measurement per open) and discards a stale draft.
        let opens = 0;
        const listeners = new Set();
        const publish = (next) => { current = next; for (const listener of listeners) listener(); };
        const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
        const getSnapshot = () => current;
        // Loading is the only cancellable busy phase: an execute that already
        // reached the Host cannot be safely abandoned from the Client.
        const writing = () => current !== null && current.busy && current.phase !== 'loading';
        const close = () => {
          if (!current || writing()) return;
          current.abort?.abort();
          publish(null);
        };
        // Every open mints a token; a late response patches only the dialog it
        // belongs to, so a closed or replaced dialog is never resurrected.
        const patchIf = (token, fields) => { if (current !== null && current.token === token) publish({ ...current, ...fields }); };

        // 0.2.2 only opens a Session its Client catalog knows. A child the Host
        // creates over RPC enters that catalog through a forwarded
        // Session-added frame that races this reply, so pull the Session list
        // (a refresh) until the row lands before navigating; otherwise
        // `openSession` throws and strands the user on the source conversation.
        async function openCreated(sessionId, draftText) {
          const catalogued = () => {
            try {
              return ctx.sessions.list.getSnapshot().byId[sessionId] !== undefined;
            } catch {
              return false;
            }
          };
          for (let attempt = 0; attempt < 10 && !catalogued(); attempt += 1) {
            if (attempt > 0) await new Promise((resolveDelay) => window.setTimeout(resolveDelay, 100));
            await ctx.sessions.refresh().catch(() => {});
          }
          ctx.uiWorkspace.openSession(sessionId);
          restoreDraft(sessionId, draftText);
        }

        /**
         * A rollback removes the message itself, so put its text back into the
         * replacement conversation's composer: the user can then edit and resend
         * without retyping. The Conversation input hub exposes this draft seed
         * (ui-workspace starts new sessions through it too); a failure must never
         * undo the rollback that already happened.
         */
        function restoreDraft(sessionId, text) {
          if (typeof text !== 'string' || text.trim() === '') return;
          try {
            const binding = ctx.sessions.binding?.(sessionId);
            const conversation = ctx.get?.('conversation');
            if (binding === undefined || conversation === undefined) return;
            conversation.input?.requestDraftInitialization?.(binding, { prompt: text, whenDraftExists: 'replace' });
          } catch (error) {
            console.warn('[message-rewind] could not put the rolled-back message back into the composer:', error instanceof Error ? error.message : String(error));
          }
        }

        async function execute() {
          const request = current;
          if (!request || request.busy) return;
          const token = request.token;
          patchIf(token, { busy: true, error: null });
          try {
            // A write that reached the Host must never be abandoned: the Host
            // keeps forking the replacement conversation and retiring the
            // source regardless, so a client timeout would report failure for
            // work that already happened. `inspect` is a read and keeps its
            // bound; the dialog cannot be closed while this promise is pending
            // (`writing()` guards close). The request is dialog-only: no file
            // flags are sent, and the Host ignores legacy extras anyway.
            const result = await remote('execute', {
              sessionId: request.sessionId,
              seq: request.seq,
              commandId: request.commandId,
              action: request.kind,
              text: request.kind === 'edit' ? request.text : '',
              clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            });
            if (current?.token !== token) return;
            if (!result || typeof result.sessionId !== 'string') throw new Error(t('failed'));
            publish(null);
            // Navigate first so the source's client reference is released, then let
            // the host retire its log: the sidebar keeps exactly one conversation.
            try {
              await openCreated(result.sessionId, request.kind === 'delete' ? request.text : undefined);
            } catch (error) {
              // The rollback happened; never retire the source the UI still shows.
              console.warn('[message-rewind] the new conversation could not be opened:', error instanceof Error ? error.message : String(error));
              return;
            }
            const source = result.sourceSessionId;
            if (typeof source === 'string' && source !== result.sessionId) {
              Promise.resolve()
                .then(() => new Promise((resolveDelay) => window.setTimeout(resolveDelay, 200)))
                .then(() => remote('purge', { sessionId: source }, typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(REQUEST_TIMEOUT) : undefined))
                .then((outcome) => {
                  if (!outcome || outcome.removed !== true) console.warn('[message-rewind] source session not fully removed:', outcome?.message ?? 'log not deleted');
                })
                .catch((error) => { console.warn('[message-rewind] purge failed:', error instanceof Error ? error.message : String(error)); });
            }
          } catch (error) {
            patchIf(token, { busy: false, error: errorText(error) });
          }
        }

        async function check() {
          const request = current;
          if (!request) return;
          const token = request.token;
          patchIf(token, { phase: 'loading', busy: true, error: null });
          try {
            const details = await remote('inspect', requestTarget(request), signalFor(request));
            if (current?.token !== token) return;
            patchIf(token, { busy: false, details, phase: 'confirm' });
          } catch (error) {
            if (current?.token !== token) return;
            patchIf(token, { busy: false, phase: 'confirm', error: errorText(error) });
          }
        }

        // The edit dialog checks whether the target can be rolled back while the
        // user types. `checking` gates the actions without hiding the textarea
        // or locking the dialog.
        async function inspectEdit(request) {
          const token = request.token;
          patchIf(token, { checking: true, error: null });
          try {
            const details = await remote('inspect', requestTarget(request), signalFor(request));
            if (current?.token !== token) return;
            patchIf(token, { checking: false, details });
          } catch (error) {
            if (current?.token !== token) return;
            patchIf(token, { checking: false, error: errorText(error) });
          }
        }

        // A message identifies itself by `seq`; a built-in command bubble only
        // carries the command id its durable `command/run` recorded.
        const targetKey = (target) => (target?.commandId === undefined ? target?.seq : target.commandId);
        const requestTarget = (request) => ({
          sessionId: request.sessionId,
          seq: request.seq,
          commandId: request.commandId,
        });

        const isOpenFor = (kind, sessionId, target) => current !== null && current.kind === kind
          && current.sessionId === sessionId && targetKey(current) === targetKey(target);

        // Unavailable actions stay focusable (`aria-disabled`, not native
        // `disabled`) so keyboard and screen-reader users can hear the reason.
        const button = (Icon, label, onClick, options = {}) => h('button', {
          type: 'button',
          className: 'dmr-action',
          'aria-label': label,
          'aria-disabled': options.disabled ? true : undefined,
          'aria-describedby': options.describedBy,
          'data-unavailable': options.disabled ? true : undefined,
          title: options.title ?? label,
          onClick: options.disabled ? undefined : onClick,
        }, h(Icon, {}));

        function openEdit(sessionId, target, text, anchor) {
          // A write in flight keeps its dialog: replacing it would strand the
          // reply that still owns navigation and source cleanup.
          if (writing()) return;
          const dialog = { token: {}, instance: ++opens, kind: 'edit', sessionId, seq: target.seq, commandId: target.commandId, text, anchor: anchor ?? null, phase: 'edit', busy: false, checking: true, error: null, details: null, abort: new AbortController() };
          publish(dialog);
          void inspectEdit(dialog);
        }

        function openDelete(sessionId, target, text, anchor) {
          if (writing()) return;
          publish({ token: {}, instance: ++opens, kind: 'delete', sessionId, seq: target.seq, commandId: target.commandId, text, anchor: anchor ?? null, phase: 'loading', busy: true, error: null, details: null, abort: new AbortController() });
          void check();
        }

        function RewindDialog() {
          const dialog = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
          // Typing is local until save; the draft belongs to one opening, so a
          // popover reopened for the same message starts from the message text.
          const [draft, setDraft] = React.useState(null);
          if (!dialog) return null;
          const text = draft !== null && draft.instance === dialog.instance ? draft.text : dialog.text;
          const editing = dialog.kind === 'edit';
          const phase = dialog.phase;
          const details = dialog.details;
          const blocked = details?.unfinished === true;
          const spinnerLine = h('p', { className: 'dmr-hint' }, h('span', { className: 'dmr-spinner', 'aria-hidden': 'true' }), t('loading'));
          // Dialog-only: there is no file list, checkbox or restore warning.
          // The note above states that workspace files stay untouched.
          const content = phase === 'edit'
            ? h(React.Fragment, null,
              h('textarea', {
                className: 'dmr-text',
                value: text,
                disabled: dialog.busy,
                'aria-label': t('body'),
                onChange: (event) => setDraft({ instance: dialog.instance, text: event.target.value }),
              }),
              dialog.checking ? spinnerLine : null)
            : phase === 'loading' ? spinnerLine : null;
          const primary = phase === 'edit'
            ? h('button', {
              className: 'dmr-button dmr-primary',
              type: 'button',
              disabled: dialog.busy || dialog.checking || text.trim() === '' || blocked,
              onClick: () => {
                patchIf(dialog.token, { text });
                if (details === null) { void inspectEdit(current); return; }
                void execute();
              },
            }, t('save'))
            : h('button', {
              className: 'dmr-button dmr-primary',
              type: 'button',
              disabled: dialog.busy || blocked,
              onClick: () => void execute(),
            }, t('deleteConfirm'));
          return h(Popover, {
            // Remount per open so the anchor/measurement effect always belongs
            // to the button that is currently being pointed at.
            key: dialog.instance,
            anchor: dialog.anchor ?? null,
            kind: dialog.kind,
            title: editing ? t('editTitle') : t('deleteTitle'),
            note: editing ? t('editNote') : t('deleteNote'),
            locked: dialog.busy && phase !== 'loading',
            onClose: close,
            footer: h('div', { className: 'dmr-footer' },
              h('button', { className: 'dmr-button', type: 'button', onClick: close, disabled: dialog.busy && phase !== 'loading' }, t('cancel')),
              primary),
          },
          h(React.Fragment, null,
            content,
            blocked && h('p', { className: 'dmr-warning', role: 'status' }, t('running')),
            (details?.queued ?? 0) > 0 && h('p', { className: 'dmr-warning', role: 'status' }, t('queued')),
            dialog.error && h('p', { className: 'dmr-error', role: 'alert' }, dialog.error)));
        }

        function UserActions({ node, sessionId, renderFactorySlot, loadImage, useSession }) {
          const data = node.data;
          const running = typeof useSession === 'function' ? useSession((snapshot) => snapshot.running === true) : false;
          const reasonBase = React.useId();
          const [copied, setCopied] = React.useState(false);
          const copyPending = React.useRef(false);
          React.useEffect(() => {
            if (!copied) return undefined;
            const timer = window.setTimeout(() => setCopied(false), 1000);
            return () => window.clearTimeout(timer);
          }, [copied]);
          const parts = React.useMemo(() => contentParts(data?.content ?? []), [data?.content]);
          const content = React.useMemo(() => ({
            text: parts.text,
            attachments: parts.attachments,
            extraBlocks: parts.rest,
            ...(data?.referenceLabels === undefined ? {} : { referenceLabels: data.referenceLabels }),
          }), [parts, data?.referenceLabels]);
          const facts = React.useMemo(() => ({
            ...(data?.referenceLabels === undefined ? {} : { sessionLabels: data.referenceLabels }),
            ...(data?.skillNames === undefined ? {} : { skillNames: data.skillNames }),
          }), [data?.referenceLabels, data?.skillNames]);
          if (typeof data?.seq !== 'number') return null;
          if (typeof renderFactorySlot !== 'function') return h('div', { className: 'dmr-row' }, h('span', null, parts.text));
          const attachmentBlocked = parts.attachments.length > 0 || parts.rest.length > 0;
          const editReason = running ? t('running') : attachmentBlocked ? t('attachments') : null;
          const rollbackReason = running ? t('running') : null;
          const editReasonId = `${reasonBase}-edit-reason`;
          const rollbackReasonId = `${reasonBase}-rollback-reason`;
          const copyText = () => {
            if (copied || copyPending.current) return;
            copyPending.current = true;
            void writeClipboard(parts.text).then((ok) => {
              copyPending.current = false;
              if (ok) setCopied(true);
            });
          };
          // The freshly clicked button is the anchor the popover points at;
          // clicking the same action again toggles it closed.
          const openFrom = (kind, event) => {
            const anchor = event?.currentTarget ?? null;
            const target = { seq: data.seq };
            if (isOpenFor(kind, sessionId, target)) { close(); return; }
            if (kind === 'edit') openEdit(sessionId, target, parts.text, anchor);
            else openDelete(sessionId, target, parts.text, anchor);
          };
          return h('div', { className: 'dmr-row' },
            renderFactorySlot('conversation.chat.user.content', { content, loadImage, facts, interactive: true }),
            h('div', { className: 'dmr-actions' },
              data.time === undefined ? null : h('span', { className: 'dmr-time' }, formatMessageClock(data.time, t)),
              button(IconEdit,
                t('edit'),
                (event) => openFrom('edit', event),
                {
                  disabled: editReason !== null,
                  describedBy: editReason === null ? undefined : editReasonId,
                  title: editReason ?? t('edit'),
                }),
              button(IconRollback,
                t('remove'),
                (event) => openFrom('delete', event),
                {
                  disabled: rollbackReason !== null,
                  describedBy: rollbackReason === null ? undefined : rollbackReasonId,
                  title: rollbackReason ?? t('remove'),
                }),
              button(copied ? IconCheck : IconCopy,
                copied ? t('copied') : t('copy'),
                () => copyText()),
              editReason === null ? null : h('span', { id: editReasonId, className: 'dmr-sr' }, editReason),
              rollbackReason === null ? null : h('span', { id: rollbackReasonId, className: 'dmr-sr' }, rollbackReason)));
        }

        /**
         * The durable `/goal` (and any future built-in command) input bubble is a
         * `command-input` chat node projecting a `command/run`; it carries the
         * command id but no `seq`, so the Host resolves the run from that id. It
         * has no edit action: a command cannot be resent as a model prompt.
         */
        function CommandInputActions({ node, sessionId, renderFactorySlot, loadImage, useSession }) {
          const data = node.data;
          const running = typeof useSession === 'function' ? useSession((snapshot) => snapshot.running === true) : false;
          const reasonBase = React.useId();
          if (typeof data?.commandId !== 'string') return null;
          const text = typeof data.text === 'string' ? data.text : '';
          const name = text.startsWith('/') ? text.split(/\s/u)[0].slice(1) : '';
          const content = { text, attachments: [], extraBlocks: [] };
          // Decorate only the leading `/name` token, as the shipped goal bubble does.
          const facts = name === '' ? {} : { commands: [{ start: 0, end: name.length + 1, name }] };
          if (typeof renderFactorySlot !== 'function') return h('div', { className: 'dmr-row' }, h('span', null, text));
          const target = { commandId: data.commandId };
          const rollbackReason = running ? t('running') : null;
          const rollbackReasonId = `${reasonBase}-rollback-reason`;
          const openFrom = (event) => {
            const anchor = event?.currentTarget ?? null;
            if (isOpenFor('delete', sessionId, target)) { close(); return; }
            openDelete(sessionId, target, text, anchor);
          };
          return h('div', { className: 'dmr-row', role: 'group', 'aria-label': t('commandInput'), 'data-command-input': '' },
            renderFactorySlot('conversation.chat.user.content', { content, loadImage, facts, interactive: false }),
            h('div', { className: 'dmr-actions' },
              typeof data.time === 'number' ? h('span', { className: 'dmr-time' }, formatMessageClock(data.time, t)) : null,
              button(IconRollback,
                t('remove'),
                openFrom,
                {
                  disabled: rollbackReason !== null,
                  describedBy: rollbackReason === null ? undefined : rollbackReasonId,
                  title: rollbackReason ?? t('remove'),
                }),
              rollbackReason === null ? null : h('span', { id: rollbackReasonId, className: 'dmr-sr' }, rollbackReason)));
        }

        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({ name: 'conversation.chat.node', key: 'user', priority: -1, locale: NS }, UserActions));
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({ name: 'conversation.chat.node', key: 'command-input', priority: -1, locale: NS }, CommandInputActions));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'message-rewind.dialog', locale: NS }, RewindDialog));
      }
    };
  },
});;

    // ── authored settings form: src/client/settings-form.js ──
/**
 * OpenCode Old UI — собственная компактная форма настроек единого плагина.
 *
 * Файл не является ESM/CJS-модулем: генератор scripts/build-client.mjs
 * встраивает его как классический JS внутрь общей фабрики клиентского
 * бандла. Единственное top-level объявление — функция-фабрика ниже.
 *
 * Контракт DSH 0.3.0-rc.5:
 *   - Cordis-плагин { name, inject: ['slots', 'configForms'], apply };
 *   - страница ряда в Plugin Manager: слот plugins.row.config, key = package#row.id;
 *   - восемь мастер-тумблеров применяются сразу (top-level volatile booleans);
 *   - тонкие настройки живут в top-level volatile options и сохраняются
 *     одним атомарным mutate по явной кнопке, с черновиком и валидацией.
 *
 * Никаких сетевых запросов, уведомлений, трея или PowerShell форма не делает:
 * единственный побочный канал записи — configForms.mutate.
 */
function createOldUiSettingsFormPlugin(require) {
  'use strict'

  const React = require('react')
  if (React === null || (typeof React !== 'object' && typeof React !== 'function')) {
    throw new TypeError('opencode-old-ui-settings-form: React runtime is unavailable')
  }
  const h = React.createElement
  const useCallback = React.useCallback
  const useEffect = React.useEffect
  const useRef = React.useRef
  const useState = React.useState
  const useSyncExternalStore = React.useSyncExternalStore

  const PLUGIN_NAME = 'opencode-old-ui-settings-form'
  const ENTRY_ID = 'opencode-old-ui'
  const ROW_KEY = 'dsh-opencode-old-ui-experience-ak#opencode-old-ui'
  const SLOT_NAME = 'plugins.row.config'
  const STYLE_ATTR = 'data-dsh-old-ui-settings-style'
  const VIEW_ATTR = 'data-dsh-old-ui-settings'

  /* ───────────────────────── Мастер-тумблеры ───────────────────────── */

  const MASTERS = [
    {
      key: 'taskAgents',
      glyph: '✦',
      label: 'Task-агенты',
      description: 'Инструмент task и inline-карточки opencode-агентов из ~/.config/opencode/agents.',
    },
    {
      key: 'rightbarPin',
      glyph: '▥',
      label: 'Правая панель: Files',
      description: 'При входе в сессию или проект справа автоматически открывается панель Files.',
    },
    {
      key: 'compactButton',
      glyph: '/',
      label: 'Кнопка /compact',
      description: 'Кнопка быстрого сжатия контекста в поле ввода сообщения (composer).',
    },
    {
      key: 'notifications',
      glyph: '◉',
      label: 'Уведомления',
      description: 'Мигание трея и панели задач первично, тосты вторичны. Трей работает и при выключенных тостах.',
    },
    {
      key: 'waitForSubagent',
      glyph: '◷',
      label: 'Ожидание субагента',
      description: 'Родитель ждёт завершения ребёнка для task, subagent, subagent_fork и delegate_agent. Выключено — вызовы асинхронны.',
    },
    {
      key: 'agentDelegate',
      glyph: '⇄',
      label: 'Агент-делегат delegate_agent',
      description: 'Инструмент delegate_agent: запуск субагента по пресету DSH через spawn и каталог пресетов в system prompt.',
    },
    {
      key: 'fileDrag',
      glyph: '⇩',
      label: 'Перетаскивание файлов',
      description: 'Drag-and-drop файлов из панели Files прямо в поле ввода сообщения.',
    },
    {
      key: 'messageRewind',
      glyph: '↺',
      label: 'Перемотка сообщений',
      description: 'Редактирование и откат сообщений в переписке: файлы на диске и внешние эффекты не восстанавливаются. Осторожно: операция деструктивна для исходной ветки диалога.',
    },
  ]
  const MASTER_BY_KEY = new Map(MASTERS.map((item) => [item.key, item]))

  /* ───────────────────────── Метаданные тонких настроек ─────────────────────────
   * Единственный источник истины по составу, типам и границам — lib/config.js.
   * Здесь только человеческие подписи, пояснения и параметры контролов.
   * defaultValue используется как безопасный запасной вариант при неполном
   * снимке; штатный Host всегда присылает полный options с дефолтами схемы.
   */

  function defineField(path, kind, label, hint, extra) {
    const field = {
      path: path,
      key: JSON.stringify(path),
      domId: 'olu-fine-' + path.map((segment) => String(segment).replace(/[^A-Za-z0-9_-]/g, '_')).join('-'),
      kind: kind,
      label: label,
      hint: hint,
    }
    if (extra !== undefined) {
      const keys = Object.keys(extra)
      for (let index = 0; index < keys.length; index += 1) field[keys[index]] = extra[keys[index]]
    }
    return field
  }

  const BOOL = (path, label, hint, extra) => defineField(path, 'boolean', label, hint, extra)
  const INT = (path, label, hint, extra) => defineField(path, 'integer', label, hint, extra)
  const NUM = (path, label, hint, extra) => defineField(path, 'number', label, hint, extra)
  const STR = (path, label, hint, extra) => defineField(path, 'string', label, hint, extra)
  const ENUM = (path, label, hint, options, extra) => defineField(path, 'enum', label, hint, Object.assign({ options: options }, extra))
  const LINES = (path, label, hint, extra) => defineField(path, 'string-list', label, hint, Object.assign({ format: 'lines' }, extra))
  const NAMES = (path, label, hint, extra) => defineField(path, 'string-list', label, hint, Object.assign({ format: 'names' }, extra))

  /* Task-агенты */
  const TASK_FIELDS = [
    LINES(['taskAgents', 'agentsDirs'], 'Каталоги определений агентов',
      'Каталоги markdown-определений агентов, по одному пути в строке. Пусто — родные каталоги ~/.config/opencode/agents и ~/.config/opencode/agent.',
      { defaultValue: [], rows: 3, placeholder: 'C:\\Users\\имя\\.config\\opencode\\agents' }),
    STR(['taskAgents', 'toolName'], 'Имя инструмента task',
      'Фиксировано: task — inline-карточки привязаны к имени инструмента; выбор имени недоступен.',
      {
        defaultValue: 'task',
        fixed: true,
        fixedValue: 'task',
        fixedBadge: 'Фиксировано',
        fixedTitle: 'Значение зафиксировано: inline-карточки task-agents привязаны к имени инструмента task',
      }),
    INT(['taskAgents', 'descriptionLimit'], 'Предел длины описания агента',
      'Максимальная длина описания агента в схеме инструмента, символы. От 3 до 4000.',
      { defaultValue: 240, min: 3, max: 4000, unit: 'симв.' }),
    BOOL(['taskAgents', 'wait'], 'Внутреннее ожидание task-агентов',
      'Не изменяется вручную: ожиданием управляет мастер-тумблер «Ожидание субагента». Task-агенты всегда работают асинхронно и не дублируют ожидание; единый адаптер ждёт выполнения для task, subagent, subagent_fork и delegate_agent.',
      { code: 'wait', fixed: true, defaultValue: false }),
    BOOL(['taskAgents', 'waitSubagent'], 'Внутренняя обёртка plain subagent',
      'Не изменяется вручную: всегда выключена. Ожиданием plain subagent управляет мастер-тумблер «Ожидание субагента» через единый адаптер, поэтому task-агенты не оборачивают subagent повторно.',
      { code: 'waitSubagent', fixed: true, defaultValue: false }),
  ]

  /* Уведомления · Общие */
  const NOTIFICATIONS_GENERAL_FIELDS = [
    BOOL(['notifications', 'showToasts'], 'Показывать тосты',
      'Вторичные уведомления — всплывающие тосты. Мигание трея и панели задач первично и продолжает работать, даже когда тосты выключены.',
      { defaultValue: true }),
    ENUM(['notifications', 'toastEngine'], 'Движок тостов',
      'Работает ровно один движок: dsh-notify (основной) или dsh-desktop-notifications (альтернатива). Тонкие настройки обоих движков доступны ниже.',
      [
        { value: 'dsh-notify', label: 'dsh-notify — основной (тёмный баннер DSH)' },
        { value: 'dsh-desktop-notifications', label: 'dsh-desktop-notifications — альтернатива (Electron / WPF)' },
      ],
      { defaultValue: 'dsh-notify' }),
  ]

  /* Уведомления · Мигание трея (dsh-tray-flash) */
  const TRAY_FIELDS = [
    BOOL(['notifications', 'tray', 'flashCaption'], 'Мигать также заголовком окна',
      'Мигать заголовком окна, а не только кнопкой панели задач.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'onlyWhenUnfocused'], 'Только когда окно не в фокусе',
      'Не мигать, когда окно DSH уже активно.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'flashUntilMouseMoves'], 'Мигать до движения указателя',
      'Не прекращать мигание до движения указателя, если окно уже было в фокусе.', { defaultValue: true }),
    INT(['notifications', 'tray', 'maxFlashSeconds'], 'Предохранитель от вечного мигания',
      'Максимальная длительность мигания, секунды. 0 — без ограничения.',
      { defaultValue: 1800, min: 0, max: 86400, unit: 'с' }),
    BOOL(['notifications', 'tray', 'ignoreInterrupted'], 'Пропускать прерванные ходы',
      'Не мигать на прерванных, отменённых и остановленных ходах.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'ignoreSubagent'], 'Пропускать субагентов и форки',
      'Не мигать на сессиях субагентов и форков.', { defaultValue: true }),
    INT(['notifications', 'tray', 'flashTimeout'], 'Таймаут FlashWindowEx',
      'Таймаут FlashWindowEx (dwTimeout), миллисекунды.',
      { defaultValue: 0, min: 0, max: 60000, unit: 'мс' }),
    INT(['notifications', 'tray', 'flashCount'], 'Число вспышек FlashWindowEx',
      'Число вспышек FlashWindowEx (uCount). 0 — мигать до перевода окна в фокус.',
      { defaultValue: 0, min: 0, max: 100000 }),
    INT(['notifications', 'tray', 'pollIntervalMs'], 'Интервал опроса окна',
      'Интервал опроса фокуса и живости окна, миллисекунды. От 200 до 5000.',
      { defaultValue: 1000, min: 200, max: 5000, unit: 'мс' }),
    BOOL(['notifications', 'tray', 'allowTestFlash'], 'Loopback-маршруты самопроверки',
      'Регистрировать loopback-маршруты самопроверки мигания.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'trayBlink'], 'Мигать иконкой в области уведомлений',
      'Мигать иконкой трея, как QQ.', { defaultValue: true }),
    INT(['notifications', 'tray', 'trayBlinkIntervalMs'], 'Полупериод мигания иконки трея',
      'Полупериод мигания иконки трея, миллисекунды. От 100 до 5000.',
      { defaultValue: 600, min: 100, max: 5000, unit: 'мс' }),
    BOOL(['notifications', 'tray', 'stopWhenDotsClear'], 'Ждать исчезновения всех точек внимания',
      'Мигать, пока горят точки внимания; снимать их может только исчезновение всех точек.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'virtualMainDot'], 'Виртуальная точка главной сессии',
      'Давать главной сессии виртуальную точку непрочитанного.', { defaultValue: true }),
    INT(['notifications', 'tray', 'dotsStaleSeconds'], 'Доверять отчёту о точках',
      'Сколько секунд доверять отчёту клиента о точках, секунды. От 5 до 3600.',
      { defaultValue: 60, min: 5, max: 3600, unit: 'с' }),
  ]

  /* Общие для dsh-notify и desktop-notifications поля уведомлений о событиях. */
  function eventFields(prefix, singleLineDefault, bodyLineDefault) {
    return [
      BOOL(prefix.concat('notifyApproval'), 'Запрос подтверждения',
        'Уведомлять о запросе подтверждения.', { defaultValue: true }),
      BOOL(prefix.concat('notifyQuestion'), 'Вопрос, ожидающий ответа',
        'Уведомлять о вопросе, ожидающем ответа.', { defaultValue: true }),
      BOOL(prefix.concat('notifyComplete'), 'Завершение задачи',
        'Уведомлять о завершении задачи.', { defaultValue: false }),
      BOOL(prefix.concat('notifyError'), 'Ошибка выполнения',
        'Уведомлять об ошибке выполнения.', { defaultValue: true }),
      BOOL(prefix.concat('notifyAccount'), 'Требуется вход',
        'Уведомлять о необходимости входа.', { defaultValue: true }),
      BOOL(prefix.concat('notifySubagent'), 'Завершение субагентов',
        'Уведомлять о завершении субагентов.', { defaultValue: false }),
      BOOL(prefix.concat('notifyWorkflow'), 'Завершение workflow',
        'Уведомлять о завершении workflow.', { defaultValue: false }),
      BOOL(prefix.concat('notifyOnMount'), 'Проверочное уведомление при загрузке',
        'Проверочное уведомление при каждой загрузке плагина.', { defaultValue: false, dangerous: true }),
      BOOL(prefix.concat('onlyRootSessions'), 'Только корневые сессии',
        'Уведомления о завершении — только для корневых сессий.', { defaultValue: true }),
      BOOL(prefix.concat('useSessionTitle'), 'Имя сессии первой строкой',
        'Показывать имя сессии первой строкой.', { defaultValue: true }),
      BOOL(prefix.concat('stripMarkdown'), 'Убирать markdown-разметку',
        'Убирать markdown-разметку из текста.', { defaultValue: true }),
      INT(prefix.concat('titleMaxChars'), 'Максимум первой строки',
        'Максимальная длина первой строки, символы. От 1 до 500.',
        { defaultValue: singleLineDefault, min: 1, max: 500, unit: 'симв.' }),
      INT(prefix.concat('bodyMaxChars'), 'Максимум второй строки',
        'Максимальная длина второй строки, символы. От 1 до 2000.',
        { defaultValue: bodyLineDefault, min: 1, max: 2000, unit: 'симв.' }),
      NUM(prefix.concat('titleCacheTtlMs'), 'Кеш имени сессии',
        'Кеш имени сессии, миллисекунды.',
        { defaultValue: 30000, min: 0, unit: 'мс' }),
      NUM(prefix.concat('approvalDelayMs'), 'Задержка уведомления о подтверждении',
        'Задержка уведомления о подтверждении, миллисекунды. 0 — сразу.',
        { defaultValue: 0, min: 0, unit: 'мс' }),
      NUM(prefix.concat('questionDelayMs'), 'Задержка уведомления о вопросе',
        'Задержка уведомления о вопросе, миллисекунды. 0 — сразу.',
        { defaultValue: 0, min: 0, unit: 'мс' }),
      NUM(prefix.concat('idleGraceMs'), 'Простой до завершения хода',
        'Простой, после которого считать ход завершённым, миллисекунды.',
        { defaultValue: 4000, min: 0, unit: 'мс' }),
      NUM(prefix.concat('dedupeWindowMs'), 'Окно подавления одинаковых уведомлений',
        'Окно подавления одинаковых уведомлений, миллисекунды.',
        { defaultValue: 1500, min: 0, unit: 'мс' }),
      BOOL(prefix.concat('logEnabled'), 'Вести журнал уведомлений',
        'Записывать события движка в журнал.', { defaultValue: true }),
    ]
  }

  /* Уведомления · Тосты dsh-notify (основной движок) */
  const NOTIFY_FIELDS = [
    STR(['notifications', 'notify', 'appId'], 'AppUserModelID уведомления',
      'AppUserModelID (AUMID) для Центра уведомлений Windows; по умолчанию собственный AUMID DSH.',
      { defaultValue: 'com.deepseek.dsh', placeholder: 'com.deepseek.dsh' }),
    BOOL(['notifications', 'notify', 'sound'], 'Звук уведомления',
      'Проигрывать звук уведомления.', { defaultValue: true }),
    STR(['notifications', 'notify', 'powershellPath'], 'Путь к PowerShell',
      'Путь к PowerShell. Пусто — автопоиск powershell.exe, затем pwsh.exe.',
      { defaultValue: '', placeholder: 'Автопоиск: powershell.exe → pwsh.exe' }),
    BOOL(['notifications', 'notify', 'popup'], 'Собственный тёмный баннер DSH',
      'Показывать собственный тёмный баннер DSH вместо системного уведомления.', { defaultValue: true }),
    ENUM(['notifications', 'notify', 'theme'], 'Тема баннера',
      'Оформление собственного баннера: как в DSH (auto) либо принудительно тёмная или светлая.',
      [
        { value: 'auto', label: 'Авто — как в DSH' },
        { value: 'dark', label: 'Тёмная' },
        { value: 'light', label: 'Светлая' },
      ],
      { defaultValue: 'auto' }),
  ].concat(eventFields(['notifications', 'notify'], 54, 110), [
    STR(['notifications', 'notify', 'logPath'], 'Путь к журналу',
      'Путь журнала. Пусто — журнал dsh-notify в каталоге DSH_HOME.',
      { defaultValue: '', placeholder: 'По умолчанию — журнал dsh-notify в DSH_HOME' }),
    NUM(['notifications', 'notify', 'logMaxBytes'], 'Размер ротации журнала',
      'Размер журнала, после которого выполняется ротация, байты.',
      { defaultValue: 262144, min: 0, unit: 'байт' }),
  ])

  /* Уведомления · Тосты dsh-desktop-notifications (альтернативный движок) */
  const DESKTOP_FIELDS = [
    STR(['notifications', 'desktop', 'appId'], 'AppUserModelID уведомления',
      'AppUserModelID (AUMID) для Центра уведомлений Windows; по умолчанию собственный AUMID DSH.',
      { defaultValue: 'com.deepseek.dsh', placeholder: 'com.deepseek.dsh' }),
    BOOL(['notifications', 'desktop', 'sound'], 'Звук уведомления',
      'Проигрывать звук уведомления.', { defaultValue: true }),
    BOOL(['notifications', 'desktop', 'useElectron'], 'Пробовать встроенное уведомление Electron',
      'Использовать встроенное уведомление Electron, если хост работает в главном процессе Electron.', { defaultValue: true }),
    STR(['notifications', 'desktop', 'powershellPath'], 'Путь к PowerShell',
      'Путь к PowerShell. Пусто — автопоиск powershell.exe, затем pwsh.exe.',
      { defaultValue: '', placeholder: 'Автопоиск: powershell.exe → pwsh.exe' }),
  ].concat(eventFields(['notifications', 'desktop'], 60, 180), [
    STR(['notifications', 'desktop', 'logPath'], 'Путь к журналу',
      'Путь журнала. Пусто — журнал desktop-notifications в каталоге DSH_HOME.',
      { defaultValue: '', placeholder: 'По умолчанию — журнал desktop-notifications в DSH_HOME' }),
    NUM(['notifications', 'desktop', 'logMaxBytes'], 'Размер ротации журнала',
      'Размер журнала, после которого выполняется ротация, байты.',
      { defaultValue: 262144, min: 0, unit: 'байт' }),
  ])

  /* Ожидание субагента (единый waiter-адаптер) */
  const WAIT_FIELDS = [
    INT(['waitForSubagent', 'maxWaitMs'], 'Максимальное время ожидания',
      'Сколько миллисекунд родитель ждёт ребёнка. 0 — без ограничения.',
      { defaultValue: 0, min: 0, unit: 'мс' }),
    BOOL(['waitForSubagent', 'waitForDescendants'], 'Ждать также потомков',
      'Ждать завершения не только ребёнка, но и запущенных им потомков.', { defaultValue: true }),
    NAMES(['waitForSubagent', 'tools'], 'Инструменты, ожидание которых перехватывает адаптер',
      'Имена инструментов — по одному в строке или через запятую. * — все инструменты. Базовые task, subagent, subagent_fork, delegate_agent и настроенные имена task/delegate_agent добавляются автоматически; список можно дополнить своими именами.',
      { defaultValue: ['task', 'subagent', 'subagent_fork', 'delegate_agent'], rows: 4, placeholder: 'task\nsubagent\nsubagent_fork\ndelegate_agent\n*' }),
    INT(['waitForSubagent', 'pollIntervalMs'], 'Интервал проверки занятости потомков',
      'Как часто перепроверять занятость потомков, миллисекунды. От 10 до 60000.',
      { defaultValue: 1000, min: 10, max: 60000, unit: 'мс' }),
  ]

  /* Агент-делегат (delegate_agent) */
  const DELEGATE_FIELDS = [
    STR(['agentDelegate', 'toolName'], 'Имя инструмента делегирования',
      'Под этим именем регистрируется delegate_agent. Провайдер фиксирован: spawn. Имя не может быть пустым или содержать пробелы.',
      { defaultValue: 'delegate_agent', placeholder: 'delegate_agent', normalize: 'tool-name' }),
  ]

  /* ───────────────────────── Группы формы ───────────────────────── */

  const FINE_GROUPS = [
    {
      id: 'taskAgents',
      master: 'taskAgents',
      glyph: '✦',
      title: 'Task-агенты',
      fields: TASK_FIELDS,
    },
    {
      id: 'notifications',
      master: 'notifications',
      glyph: '◉',
      title: 'Уведомления',
      fields: [],
      subgroups: [
        { id: 'notifications.general', engine: null, glyph: '≡', title: 'Общие', fields: NOTIFICATIONS_GENERAL_FIELDS },
        { id: 'notifications.tray', engine: null, glyph: '◉', title: 'Мигание трея', fields: TRAY_FIELDS },
        { id: 'notifications.notify', engine: 'dsh-notify', glyph: '▣', title: 'Тосты dsh-notify', fields: NOTIFY_FIELDS },
        { id: 'notifications.desktop', engine: 'dsh-desktop-notifications', glyph: '▢', title: 'Тосты desktop-notifications', fields: DESKTOP_FIELDS },
      ],
    },
    {
      id: 'waitForSubagent',
      master: 'waitForSubagent',
      glyph: '◷',
      title: 'Ожидание субагента',
      fields: WAIT_FIELDS,
    },
    {
      id: 'agentDelegate',
      master: 'agentDelegate',
      glyph: '⇄',
      title: 'Агент-делегат',
      fields: DELEGATE_FIELDS,
    },
  ]

  const KNOWN_TOP_KEYS = new Set(['taskAgents', 'notifications', 'waitForSubagent', 'agentDelegate'])
  const KNOWN_NOTIFICATION_KEYS = new Set(['showToasts', 'toastEngine', 'tray', 'notify', 'desktop'])

  const CSS = [
    '.olu-settings{',
    '  --olu-text:var(--dsw-alias-label-primary,#0f1115);',
    '  --olu-text-2:var(--dsw-alias-label-secondary,#4b5563);',
    '  --olu-surface:var(--dsw-alias-bg-layer-1,#ffffff);',
    '  --olu-surface-2:var(--dsw-alias-bg-layer-2,#ffffff);',
    '  --olu-border:var(--dsw-alias-border-l3,rgba(15,23,42,.12));',
    '  --olu-border-soft:var(--dsw-alias-border-l2,rgba(15,23,42,.08));',
    '  --olu-fill:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06));',
    '  --olu-fill-strong:var(--dsw-alias-interactive-bg-active,rgba(38,49,72,.1));',
    '  --olu-skeleton:var(--dsw-alias-bg-skeleton,rgba(38,49,72,.08));',
    '  --olu-control-border:#8791a0;',
    '  --olu-track-off:#8e98a8;',
    '  --olu-thumb:#ffffff;',
    '  --olu-accent:var(--dsw-static-blue-800,#1d4ed8);',
    '  --olu-accent-solid:var(--dsw-static-blue-600,#2563eb);',
    '  --olu-accent-solid-hover:var(--dsw-static-blue-800,#1d4ed8);',
    '  --olu-focus:var(--dsw-static-blue-600,#2563eb);',
    '  --olu-on-accent:#ffffff;',
    '  --olu-accent-soft:rgba(37,99,235,.085);',
    '  --olu-accent-softer:rgba(37,99,235,.045);',
    '  --olu-accent-border:rgba(37,99,235,.28);',
    '  --olu-ok:#15803d;',
    '  --olu-ok-soft:rgba(21,128,61,.09);',
    '  --olu-err:#b42318;',
    '  --olu-err-soft:rgba(180,35,24,.07);',
    '  --olu-err-border:rgba(180,35,24,.28);',
    '  --olu-warn:#92400e;',
    '  --olu-warn-soft:rgba(245,158,11,.11);',
    '  --olu-warn-border:rgba(217,119,6,.26);',
    '  --olu-shadow:0 1px 2px rgba(15,23,42,.04);',
    '  --olu-mono:ui-monospace,"Cascadia Mono",Consolas,"Liberation Mono",monospace;',
    '  display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;',
    '  color:var(--olu-text);font-size:13px;line-height:1.45;text-align:left;',
    '  container-type:inline-size;container-name:olu-settings;',
    '}',
    'body[data-ds-dark-theme] .olu-settings{',
    '  --olu-control-border:rgba(255,255,255,.3);',
    '  --olu-track-off:rgba(148,163,184,.5);',
    '  --olu-accent:var(--dsw-static-deepseek-400,#7aaaff);',
    '  --olu-accent-solid:var(--dsw-static-deepseek-400,#7aaaff);',
    '  --olu-accent-solid-hover:var(--dsw-static-deepseek-300,#a0c4ff);',
    '  --olu-focus:var(--dsw-static-deepseek-400,#7aaaff);',
    '  --olu-on-accent:#0b1220;',
    '  --olu-thumb-on:#0b1220;',
    '  --olu-accent-soft:rgba(122,170,255,.15);',
    '  --olu-accent-softer:rgba(122,170,255,.075);',
    '  --olu-accent-border:rgba(122,170,255,.36);',
    '  --olu-ok:#4ade80;',
    '  --olu-ok-soft:rgba(74,222,128,.11);',
    '  --olu-err:#fca5a5;',
    '  --olu-err-soft:rgba(252,165,165,.1);',
    '  --olu-err-border:rgba(252,165,165,.32);',
    '  --olu-warn:#fcd34d;',
    '  --olu-warn-soft:rgba(252,211,77,.1);',
    '  --olu-warn-border:rgba(252,211,77,.28);',
    '  --olu-shadow:none;',
    '}',
    '.olu-settings *,.olu-settings *::before,.olu-settings *::after{box-sizing:border-box;}',
    '.olu-settings button,.olu-settings input,.olu-settings select,.olu-settings textarea{font-family:inherit;}',
    '.olu-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;}',
    '.olu-stack{display:flex;flex-direction:column;gap:14px;min-width:0;}',
    /* Заголовок страницы */
    '.olu-intro{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px 18px;padding:2px 2px 0;}',
    '.olu-intro-copy{flex:1 1 300px;min-width:0;}',
    '.olu-title{margin:0;font-size:17px;line-height:1.3;font-weight:650;letter-spacing:-.015em;color:var(--olu-text);}',
    '.olu-lead{margin:5px 0 0;max-width:68ch;font-size:13px;line-height:1.5;color:var(--olu-text-2);}',
    '.olu-core{display:inline-flex;align-items:center;gap:7px;flex:none;margin-top:1px;padding:5px 10px;border-radius:999px;background:var(--olu-fill);border:1px solid var(--olu-border-soft);color:var(--olu-text-2);font-size:12px;line-height:1.35;white-space:nowrap;}',
    '.olu-core-glyph{color:var(--olu-accent);font-size:12px;line-height:1;}',
    '.olu-core strong{font-weight:600;color:var(--olu-text);}',
    /* Уведомления (banner) */
    '.olu-notice{display:flex;align-items:flex-start;gap:8px;margin:2px 0 2px;padding:8px 10px;border-radius:10px;border:1px solid var(--olu-border);background:var(--olu-fill);color:var(--olu-text-2);font-size:12.5px;line-height:1.45;}',
    '.olu-notice[data-kind="warning"]{border-color:var(--olu-warn-border);background:var(--olu-warn-soft);color:var(--olu-text);}',
    '.olu-notice[data-kind="info"]{border-color:var(--olu-accent-border);background:var(--olu-accent-softer);}',
    '.olu-notice-glyph{flex:none;margin-top:1px;font-size:12px;line-height:1.4;color:var(--olu-accent);}',
    '.olu-notice[data-kind="warning"] .olu-notice-glyph{color:var(--olu-warn);font-weight:700;}',
    '.olu-alert{display:flex;align-items:flex-start;gap:8px;padding:9px 11px;border-radius:10px;border:1px solid var(--olu-err-border);background:var(--olu-err-soft);color:var(--olu-err);font-size:12.5px;line-height:1.45;}',
    '.olu-alert-glyph{flex:none;display:inline-grid;place-items:center;width:16px;height:16px;margin-top:1px;border-radius:50%;background:currentColor;font-size:11px;font-weight:700;line-height:1;}',
    '.olu-alert-glyph>span{color:var(--olu-surface);}',
    'body[data-ds-dark-theme] .olu-alert-glyph>span{color:#1b1b1d;}',
    '.olu-alert-body{min-width:0;flex:1;}',
    '.olu-alert-title{font-weight:600;}',
    '.olu-alert ul{margin:3px 0 0;padding-left:16px;}',
    '.olu-alert li+li{margin-top:2px;}',
    /* Мастер-секция */
    '.olu-masters{padding:15px 15px 15px;border:1px solid var(--olu-border);border-radius:16px;background:var(--olu-surface);box-shadow:var(--olu-shadow);min-width:0;}',
    '.olu-masters-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin-bottom:11px;}',
    '.olu-masters-heading{min-width:0;flex:1 1 220px;}',
    '.olu-section-title{margin:0;font-size:13.5px;line-height:1.35;font-weight:650;letter-spacing:.002em;color:var(--olu-text);}',
    '.olu-section-sub{margin:2px 0 0;font-size:12px;line-height:1.45;color:var(--olu-text-2);}',
    '.olu-status{display:inline-flex;align-items:center;gap:6px;flex:none;padding:3px 9px;border-radius:999px;border:1px solid transparent;font-size:12px;font-weight:550;line-height:1.4;white-space:nowrap;}',
    '.olu-status[data-kind="saving"]{color:var(--olu-accent);background:var(--olu-accent-soft);border-color:var(--olu-accent-border);}',
    '.olu-status[data-kind="saved"]{color:var(--olu-ok);background:var(--olu-ok-soft);}',
    '.olu-status[data-kind="error"]{color:var(--olu-err);background:var(--olu-err-soft);border-color:var(--olu-err-border);}',
    '.olu-check-glyph{font-size:11px;line-height:1;font-weight:700;}',
    '.olu-spinner{display:inline-block;flex:none;width:10px;height:10px;border-radius:50%;border:1.6px solid currentColor;border-right-color:transparent;animation:olu-spin .7s linear infinite;}',
    '@keyframes olu-spin{to{transform:rotate(360deg);}}',
    '.olu-masters-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;}',
    '.olu-master{position:relative;display:flex;align-items:center;gap:10px;min-width:0;padding:11px 12px;border-radius:12px;border:1px solid var(--olu-border);background:var(--olu-surface);cursor:pointer;transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease;-webkit-tap-highlight-color:transparent;}',
    '.olu-master:hover{background:var(--olu-fill);}',
    '.olu-master[data-checked="true"]{border-color:var(--olu-accent-border);background:var(--olu-accent-softer);}',
    '.olu-master[data-checked="true"]:hover{background:var(--olu-accent-soft);}',
    '.olu-master[data-error="true"]{border-color:var(--olu-err-border);background:var(--olu-err-soft);}',
    '.olu-master[data-disabled="true"]{cursor:not-allowed;}',
    '.olu-master[data-disabled="true"]:hover{background:var(--olu-surface);}',
    '.olu-master[data-disabled="true"][data-checked="true"]{background:var(--olu-accent-softer);}',
    '.olu-master-icon{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:var(--olu-fill-strong);color:var(--olu-text-2);font-size:15px;font-weight:650;line-height:1;transition:background-color .16s ease,color .16s ease;}',
    '.olu-master[data-checked="true"] .olu-master-icon{background:var(--olu-accent-solid);color:var(--olu-on-accent);}',
    '.olu-master[data-disabled="true"] .olu-master-icon{opacity:.62;}',
    '.olu-master-copy{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-width:0;}',
    '.olu-master-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px;font-weight:600;line-height:1.35;color:var(--olu-text);letter-spacing:.002em;}',
    '.olu-master-desc{font-size:12px;line-height:1.42;color:var(--olu-text-2);}',
    '.olu-master-pending{flex:none;width:6px;height:6px;border-radius:50%;background:var(--olu-accent);animation:olu-pulse 1s ease-in-out infinite;}',
    '.olu-master-warn{flex:none;display:inline-grid;place-items:center;width:14px;height:14px;border-radius:50%;background:var(--olu-err);color:var(--olu-surface);font-size:10px;font-weight:700;line-height:1;}',
    '@keyframes olu-pulse{0%,100%{opacity:1;}50%{opacity:.3;}}',
    '.olu-switch{position:relative;flex:none;display:inline-block;width:38px;height:22px;vertical-align:middle;}',
    '.olu-switch-input{position:absolute;inset:0;z-index:2;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;}',
    '.olu-switch-input:disabled{cursor:not-allowed;}',
    '.olu-track{position:absolute;inset:0;display:block;border-radius:999px;background:var(--olu-track-off);transition:background-color .16s ease;pointer-events:none;}',
    '.olu-thumb{position:absolute;top:2px;left:2px;display:block;width:18px;height:18px;border-radius:50%;background:var(--olu-thumb);box-shadow:0 1px 2px rgba(0,0,0,.28);transition:transform .16s ease,background-color .16s ease;}',
    '.olu-switch-input:checked+.olu-track{background:var(--olu-accent-solid);}',
    '.olu-switch-input:checked+.olu-track .olu-thumb{transform:translateX(16px);background:var(--olu-thumb-on,#ffffff);}',
    '.olu-switch-input:focus-visible+.olu-track{outline:2px solid var(--olu-focus);outline-offset:2px;}',
    '.olu-switch-input:disabled+.olu-track{opacity:.5;}',
    '.olu-masters-error{margin-top:10px;display:flex;flex-direction:column;gap:6px;}',
    /* Аккордеоны тонких настроек */
    '.olu-groups{display:flex;flex-direction:column;gap:9px;min-width:0;}',
    '.olu-group{min-width:0;border:1px solid var(--olu-border);border-radius:14px;background:var(--olu-surface);box-shadow:var(--olu-shadow);overflow:hidden;}',
    '.olu-group>summary,.olu-subgroup>summary{list-style:none;display:flex;align-items:center;gap:10px;cursor:pointer;user-select:none;-webkit-user-select:none;border-radius:inherit;-webkit-tap-highlight-color:transparent;}',
    '.olu-group>summary::-webkit-details-marker,.olu-subgroup>summary::-webkit-details-marker{display:none;}',
    '.olu-group>summary{padding:10px 12px;min-height:52px;border-radius:13px;}',
    '.olu-group>summary:hover{background:var(--olu-fill);}',
    '.olu-group>summary:focus-visible,.olu-subgroup>summary:focus-visible{outline:2px solid var(--olu-focus);outline-offset:-2px;}',
    '.olu-group[open]>summary{border-bottom:1px solid var(--olu-border-soft);border-radius:13px 13px 0 0;}',
    '.olu-group[open]>summary:hover{background:transparent;}',
    '.olu-group-icon{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--olu-accent-soft);color:var(--olu-accent);font-size:15px;font-weight:600;line-height:1;}',
    '.olu-group[data-master-on="false"]>summary .olu-group-icon,.olu-subgroup[data-engine-state="inactive"]>summary .olu-group-icon,.olu-subgroup[data-engine-state="off"]>summary .olu-group-icon{background:var(--olu-fill);color:var(--olu-text-2);}',
    '.olu-group-copy{display:flex;flex-direction:column;gap:1px;flex:1 1 140px;min-width:0;}',
    '.olu-group-title{display:block;font-size:13px;font-weight:600;line-height:1.35;color:var(--olu-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.olu-group-sub{display:block;font-size:12px;line-height:1.4;color:var(--olu-text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}',
    '.olu-count{flex:none;padding:1px 8px;border-radius:999px;background:var(--olu-fill);color:var(--olu-text-2);font-size:11.5px;line-height:1.6;font-weight:500;white-space:nowrap;font-variant-numeric:tabular-nums;}',
    '.olu-dirty-mark{flex:none;display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;background:var(--olu-accent-soft);color:var(--olu-accent);font-size:11.5px;line-height:1.6;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums;}',
    '.olu-dirty-dot{display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;}',
    '.olu-chevron{flex:none;display:inline-grid;place-items:center;width:18px;height:18px;color:var(--olu-text-2);font-size:11px;line-height:1;transition:transform .16s ease;}',
    '.olu-group[open]>summary .olu-chevron,.olu-subgroup[open]>summary .olu-chevron{transform:rotate(180deg);}',
    '.olu-group-body{padding:2px 14px 6px;min-width:0;}',
    '.olu-notify-body{display:flex;flex-direction:column;gap:8px;padding:10px 12px 12px;min-width:0;}',
    '.olu-subgroup{min-width:0;border:1px solid var(--olu-border-soft);border-radius:12px;background:var(--olu-surface-2);}',
    '.olu-subgroup>summary{gap:9px;padding:8px 10px;min-height:46px;border-radius:11px;}',
    '.olu-subgroup>summary:hover{background:var(--olu-fill);}',
    '.olu-subgroup[open]>summary{border-bottom:1px solid var(--olu-border-soft);border-radius:11px 11px 0 0;}',
    '.olu-subgroup[open]>summary:hover{background:transparent;}',
    '.olu-subgroup .olu-group-icon{width:28px;height:28px;border-radius:8px;font-size:14px;}',
    '.olu-subgroup-body{padding:2px 12px 6px;min-width:0;}',
    '.olu-group-body>.olu-notice{margin:8px 0 8px;}',
    '.olu-subgroup-body>.olu-notice{margin:8px 0 6px;}',
    /* Поля */
    '.olu-fields{display:block;min-width:0;}',
    '.olu-field{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,236px);align-items:start;gap:5px 24px;padding:10px 0;min-width:0;}',
    '.olu-field+.olu-field{border-top:1px solid var(--olu-border-soft);}',
    '.olu-field:last-child{padding-bottom:9px;}',
    '.olu-field-text{min-width:0;}',
    '.olu-field-heading{display:flex;align-items:center;flex-wrap:wrap;gap:4px 7px;min-width:0;}',
    '.olu-field-label{font-size:13px;font-weight:550;line-height:1.4;color:var(--olu-text);cursor:pointer;}',
    '.olu-field[data-disabled="true"] .olu-field-label{cursor:default;}',
    '.olu-field-hint{margin:2px 0 0;font-size:12px;line-height:1.48;color:var(--olu-text-2);}',
    '.olu-code{display:inline-block;margin-left:5px;padding:0 5px;border-radius:5px;background:var(--olu-fill);color:var(--olu-text-2);font-family:var(--olu-mono);font-size:11.5px;font-weight:500;line-height:1.55;vertical-align:baseline;}',
    '.olu-fixed-badge{display:inline-flex;align-items:center;padding:0 6px;border-radius:999px;border:1px solid var(--olu-border);background:var(--olu-fill);color:var(--olu-text-2);font-size:11px;line-height:1.6;font-weight:500;white-space:nowrap;}',
    '.olu-changed-badge{display:inline-flex;align-items:center;padding:0 6px;border-radius:999px;background:var(--olu-accent-soft);color:var(--olu-accent);font-size:11px;line-height:1.6;font-weight:550;white-space:nowrap;}',
    '.olu-field-error{margin:4px 0 0;font-size:12px;line-height:1.45;font-weight:500;color:var(--olu-err);}',
    '.olu-field-control{min-width:0;display:flex;align-items:center;min-height:32px;}',
    '.olu-field[data-kind="boolean"] .olu-field-control{justify-content:flex-start;}',
    '.olu-check{display:inline-flex;align-items:center;gap:8px;min-height:24px;}',
    '.olu-check-text{font-size:12px;line-height:1.4;color:var(--olu-text-2);white-space:nowrap;}',
    '.olu-input,.olu-select,.olu-textarea{display:block;width:100%;min-width:0;margin:0;color:var(--olu-text);background:var(--olu-surface-2);border:1px solid var(--olu-control-border);border-radius:8px;font-size:13px;line-height:1.4;transition:border-color .15s ease,box-shadow .15s ease,background-color .15s ease;}',
    '.olu-input,.olu-select{height:32px;padding:5px 9px;}',
    '.olu-textarea{min-height:72px;padding:7px 9px;font-family:var(--olu-mono);font-size:12.5px;line-height:1.55;resize:vertical;}',
    '.olu-input::placeholder,.olu-textarea::placeholder{color:var(--olu-text-2);opacity:.72;}',
    '.olu-input:hover:not(:disabled),.olu-select:hover:not(:disabled),.olu-textarea:hover:not(:disabled){border-color:var(--olu-accent);}',
    '.olu-input:focus-visible,.olu-select:focus-visible,.olu-textarea:focus-visible{outline:2px solid var(--olu-focus);outline-offset:1px;border-color:var(--olu-focus);}',
    '.olu-input[aria-invalid="true"],.olu-select[aria-invalid="true"],.olu-textarea[aria-invalid="true"]{border-color:var(--olu-err);}',
    '.olu-input:disabled,.olu-select:disabled,.olu-textarea:disabled{opacity:.62;cursor:not-allowed;background:var(--olu-fill);color:var(--olu-text-2);}',
    '.olu-select-wrap{position:relative;display:block;width:100%;min-width:0;}',
    '.olu-select{appearance:none;-webkit-appearance:none;padding-right:28px;cursor:pointer;}',
    '.olu-select option{color:var(--olu-text);background:var(--olu-surface);}',
    '.olu-select-arrow{position:absolute;top:50%;right:10px;transform:translateY(-52%);pointer-events:none;color:var(--olu-text-2);font-size:10px;line-height:1;}',
    '.olu-number-wrap{display:flex;align-items:center;gap:6px;width:100%;min-width:0;}',
    '.olu-number-wrap .olu-input{flex:1 1 auto;max-width:156px;min-width:72px;font-variant-numeric:tabular-nums;}',
    '.olu-unit{flex:none;font-size:12px;line-height:1.4;color:var(--olu-text-2);white-space:nowrap;}',
    '.olu-readonly-value{display:block;width:100%;margin:0;padding:6px 8px;border-radius:8px;background:var(--olu-fill);color:var(--olu-text-2);font-family:var(--olu-mono);font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;}',
    /* Подвал тонких настроек */
    '.olu-footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;padding:12px 14px;border:1px solid var(--olu-border);border-radius:14px;background:var(--olu-surface);box-shadow:var(--olu-shadow);min-width:0;}',
    '.olu-footer-info{flex:1 1 230px;min-width:0;display:flex;flex-direction:column;gap:7px;}',
    '.olu-footer-status{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12.5px;line-height:1.45;color:var(--olu-text-2);min-width:0;}',
    '.olu-footer-status[data-kind="dirty"]{color:var(--olu-accent);font-weight:550;}',
    '.olu-footer-status[data-kind="invalid"]{color:var(--olu-err);font-weight:550;}',
    '.olu-footer-status[data-kind="saving"]{color:var(--olu-accent);}',
    '.olu-footer-status[data-kind="ok"]{color:var(--olu-ok);font-weight:550;}',
    '.olu-status-dot{flex:none;display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;}',
    '.olu-footer-actions{display:flex;align-items:center;gap:8px;flex:none;margin-left:auto;}',
    '.olu-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:6px 14px;border:1px solid var(--olu-control-border);border-radius:8px;background:var(--olu-surface);color:var(--olu-text);font-size:13px;font-weight:550;line-height:1.4;white-space:nowrap;cursor:pointer;transition:background-color .15s ease,border-color .15s ease,color .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}',
    '.olu-btn:hover:not(:disabled){background:var(--olu-fill);}',
    '.olu-btn:focus-visible{outline:2px solid var(--olu-focus);outline-offset:2px;}',
    '.olu-btn:disabled{cursor:not-allowed;opacity:.5;}',
    '.olu-btn-primary{border-color:var(--olu-accent-solid);background:var(--olu-accent-solid);color:var(--olu-on-accent);}',
    '.olu-btn-primary:hover:not(:disabled){border-color:var(--olu-accent-solid-hover);background:var(--olu-accent-solid-hover);}',
    /* Загрузка и недоступность */
    '.olu-state{padding:16px;border:1px solid var(--olu-border);border-radius:16px;background:var(--olu-surface);box-shadow:var(--olu-shadow);}',
    '.olu-state-unavailable{display:flex;align-items:flex-start;gap:12px;}',
    '.olu-state-icon{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--olu-warn-soft);color:var(--olu-warn);font-size:15px;font-weight:700;line-height:1;}',
    '.olu-state-title{margin:0;font-size:13.5px;font-weight:600;line-height:1.4;color:var(--olu-text);}',
    '.olu-state-text{margin:3px 0 0;font-size:12.5px;line-height:1.5;color:var(--olu-text-2);max-width:62ch;}',
    '.olu-skeleton{display:block;border-radius:8px;background:var(--olu-skeleton);animation:olu-shimmer 1.4s ease-in-out infinite;}',
    '.olu-skeleton-title{width:190px;max-width:55%;height:18px;margin-bottom:10px;}',
    '.olu-skeleton-line{width:100%;max-width:560px;height:11px;margin-bottom:7px;}',
    '.olu-skeleton-line.olu-skeleton-short{max-width:380px;margin-bottom:16px;}',
    '.olu-skeleton-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-bottom:14px;}',
    '.olu-skeleton-card{height:54px;border-radius:12px;}',
    '.olu-skeleton-bar{width:100%;max-width:340px;height:36px;border-radius:10px;}',
    '@keyframes olu-shimmer{0%,100%{opacity:1;}50%{opacity:.48;}}',
    '.olu-summary{font:inherit;color:inherit;}',
    /* Адаптивность по ширине панели Plugin Manager */
    '@container olu-settings (max-width:660px){',
    '  .olu-masters{padding:13px;}',
    '  .olu-masters-grid{grid-template-columns:minmax(0,1fr);gap:8px;}',
    '  .olu-field{grid-template-columns:minmax(0,1fr);gap:6px;padding:11px 0;}',
    '  .olu-field-control{min-height:0;}',
    '  .olu-number-wrap .olu-input{max-width:190px;}',
    '  .olu-group-body{padding:2px 12px 6px;}',
    '  .olu-group-sub{font-size:11.5px;}',
    '  .olu-core{white-space:normal;}',
    '}',
    '@container olu-settings (max-width:430px){',
    '  .olu-settings{font-size:13px;}',
    '  .olu-masters{padding:12px 11px;}',
    '  .olu-master{padding:10px;gap:9px;}',
    '  .olu-master-icon{width:30px;height:30px;border-radius:8px;}',
    '  .olu-group>summary{padding:9px 10px;gap:8px;min-height:48px;}',
    '  .olu-group-sub{display:none;}',
    '  .olu-notify-body{padding:8px 7px 9px;}',
    '  .olu-subgroup-body{padding:2px 10px 5px;}',
    '  .olu-subgroup>summary{padding:8px 9px;gap:7px;}',
    '  .olu-count{padding:1px 7px;font-size:11px;}',
    '  .olu-footer{padding:11px 12px;}',
    '  .olu-footer-actions{width:100%;margin-left:0;}',
    '  .olu-footer-actions .olu-btn{flex:1 1 0;}',
    '  .olu-intro{padding-top:0;}',
    '  .olu-skeleton-grid{grid-template-columns:minmax(0,1fr);}',
    '}',
    '@media (prefers-reduced-motion:reduce){',
    '  .olu-settings *,.olu-settings *::before,.olu-settings *::after{transition-duration:.001ms !important;animation-duration:.001ms !important;animation-iteration-count:1 !important;}',
    '  .olu-spinner{animation:none !important;}',
    '}',
  ].join('\n')

  /* ───────────────────────── Чистые помощники значений ───────────────────────── */

  const UNAVAILABLE_SNAPSHOT = Object.freeze({
    status: 'unavailable',
    value: undefined,
    base: undefined,
    user: undefined,
    revision: undefined,
    writable: false,
  })

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  }

  function hasOwn(target, key) {
    return Object.prototype.hasOwnProperty.call(target, key)
  }

  function getAtPath(root, path) {
    let current = root
    for (let index = 0; index < path.length; index += 1) {
      if (current === null || current === undefined || typeof current !== 'object') return undefined
      current = current[path[index]]
    }
    return current
  }

  function sameValue(left, right) {
    if (left === right) return true
    if (Array.isArray(left) && Array.isArray(right)) {
      if (left.length !== right.length) return false
      for (let index = 0; index < left.length; index += 1) {
        if (!sameValue(left[index], right[index])) return false
      }
      return true
    }
    return false
  }

  /** Значение из снимка → строка/boolean, которую показывает контрол. */
  function rawFromValue(field, value) {
    // Фиксированные поля всегда показывают каноническое значение, даже если в
    // сохранённом снимке осталось иное (хост его игнорирует).
    if (field.fixed === true && field.fixedValue !== undefined) return field.fixedValue
    let actual = value
    if (actual === undefined) actual = field.defaultValue
    switch (field.kind) {
      case 'boolean':
        return actual === true
      case 'enum':
      case 'string':
        if (typeof actual === 'string') return actual
        return typeof field.defaultValue === 'string' ? field.defaultValue : ''
      case 'integer':
      case 'number':
        if (typeof actual === 'number' && Number.isFinite(actual)) return String(actual)
        if (typeof actual === 'string') return actual
        return typeof field.defaultValue === 'number' ? String(field.defaultValue) : ''
      case 'string-list': {
        const list = Array.isArray(actual) ? actual : (Array.isArray(field.defaultValue) ? field.defaultValue : [])
        const strings = []
        for (let index = 0; index < list.length; index += 1) {
          if (typeof list[index] === 'string') strings.push(list[index])
        }
        return strings.join('\n')
      }
      case 'unsupported':
        try {
          return JSON.stringify(actual === undefined ? null : actual, null, 2)
        } catch (error) {
          return String(actual)
        }
      default:
        return actual === undefined || actual === null ? '' : String(actual)
    }
  }

  /**
   * Проверка сырого ввода. Возвращает либо { ok: true, value } с нормализованным
   * значением для отправки в Host, либо { ok: false, error } с понятной причиной.
   * Никакие ограничения не применяются молча: невалидный ввод остаётся в поле.
   */
  function validateField(field, raw) {
    switch (field.kind) {
      case 'boolean':
        if (typeof raw !== 'boolean') return { ok: false, error: 'Ожидается переключатель.' }
        return { ok: true, value: raw }

      case 'enum':
        if (typeof raw !== 'string' || !field.options.some((option) => option.value === raw)) {
          return { ok: false, error: 'Выберите значение из списка.' }
        }
        return { ok: true, value: raw }

      case 'string': {
        if (typeof raw !== 'string') return { ok: false, error: 'Ожидается строка.' }
        if (field.normalize === 'tool-name') {
          const trimmed = raw.trim()
          if (trimmed === '') return { ok: false, error: 'Имя не может быть пустым.' }
          if (/\s/.test(trimmed)) return { ok: false, error: 'Имя инструмента не должно содержать пробелов.' }
          return { ok: true, value: trimmed }
        }
        return { ok: true, value: raw }
      }

      case 'integer':
      case 'number': {
        if (typeof raw !== 'string' && typeof raw !== 'number') return { ok: false, error: 'Введите число.' }
        const text = String(raw).trim()
        if (text === '') return { ok: false, error: 'Укажите число.' }
        let value
        if (field.kind === 'integer') {
          if (!/^[+-]?\d+$/.test(text)) return { ok: false, error: 'Введите целое число.' }
          value = Number(text)
          if (!Number.isSafeInteger(value)) return { ok: false, error: 'Слишком большое число.' }
        } else {
          if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return { ok: false, error: 'Введите число.' }
          value = Number(text)
          if (!Number.isFinite(value)) return { ok: false, error: 'Слишком большое число.' }
        }
        if (field.min !== undefined && value < field.min) {
          return { ok: false, error: 'Минимум — ' + field.min + '.' }
        }
        if (field.max !== undefined && value > field.max) {
          return { ok: false, error: 'Максимум — ' + field.max + '.' }
        }
        return { ok: true, value: value }
      }

      case 'string-list': {
        if (typeof raw !== 'string') return { ok: false, error: 'Ожидается список строк.' }
        if (field.format === 'names') {
          const parts = raw.split(/[\r\n,]+/)
          const names = []
          const seen = new Set()
          for (let index = 0; index < parts.length; index += 1) {
            const name = parts[index].trim()
            if (name === '') continue
            if (/\s/.test(name)) {
              return { ok: false, error: 'Имя «' + name + '» содержит пробел: имена инструментов пишутся без пробелов.' }
            }
            if (seen.has(name)) continue
            seen.add(name)
            names.push(name)
          }
          return { ok: true, value: names }
        }
        const lines = raw.split(/\r?\n/)
        const directories = []
        for (let index = 0; index < lines.length; index += 1) {
          const line = lines[index].trim()
          if (line !== '') directories.push(line)
        }
        return { ok: true, value: directories }
      }

      case 'unsupported':
        return { ok: false, error: 'Это значение нельзя изменить в форме.' }

      default:
        return { ok: false, error: 'Неизвестный тип настройки.' }
    }
  }

  /* ───────────────────────── Страховка для неизвестных полей ───────────────────────── */

  function humanizeKey(key) {
    const words = String(key)
      .replace(/[_-]+/g, ' ')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .trim()
    if (words === '') return String(key)
    return words.charAt(0).toUpperCase() + words.slice(1)
  }

  function inferGenericField(path, value) {
    const label = humanizeKey(path[path.length - 1])
    const hint = 'Новая настройка плагина: в этой версии формы для неё ещё нет описания. Значение можно изменить и сохранить.'
    if (typeof value === 'boolean') {
      return defineField(path, 'boolean', label, hint, { defaultValue: value, generic: true })
    }
    if (typeof value === 'number') {
      return defineField(path, Number.isInteger(value) ? 'integer' : 'number', label, hint, { defaultValue: value, generic: true })
    }
    if (typeof value === 'string') {
      return defineField(path, 'string', label, hint, { defaultValue: value, generic: true })
    }
    if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
      return defineField(path, 'string-list', label, hint, {
        format: 'lines',
        defaultValue: value,
        rows: Math.min(4, Math.max(2, value.length || 2)),
        placeholder: '',
        generic: true,
      })
    }
    return defineField(path, 'unsupported', label,
      'Новая настройка плагина. Этот тип значения форма не умеет редактировать; показано текущее значение.',
      { defaultValue: value === undefined ? null : value, generic: true })
  }

  function genericFieldsFor(prefix, value) {
    if (isPlainObject(value)) {
      const fields = []
      const keys = Object.keys(value)
      for (let index = 0; index < keys.length; index += 1) {
        const nested = genericFieldsFor(prefix.concat(keys[index]), value[keys[index]])
        for (let inner = 0; inner < nested.length; inner += 1) fields.push(nested[inner])
      }
      return fields
    }
    return [inferGenericField(prefix, value)]
  }

  /**
   * Копия статической модели групп плюс найденные в снимке неизвестные поля.
   * Статические метаданные никогда не мутируются.
   */
  function buildFineModel(options) {
    const model = FINE_GROUPS.map((group) => {
      if (group.subgroups !== undefined) {
        return {
          id: group.id,
          master: group.master,
          glyph: group.glyph,
          title: group.title,
          fields: [],
          subgroups: group.subgroups.map((subgroup) => ({
            id: subgroup.id,
            engine: subgroup.engine,
            glyph: subgroup.glyph,
            title: subgroup.title,
            fields: subgroup.fields.slice(),
          })),
        }
      }
      return { id: group.id, master: group.master, glyph: group.glyph, title: group.title, fields: group.fields.slice() }
    })
    if (!isPlainObject(options)) return model

    const byId = new Map(model.map((group) => [group.id, group]))
    const keys = Object.keys(options)
    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index]
      const value = options[key]
      if (key === 'notifications') {
        if (!isPlainObject(value)) continue
        const group = byId.get('notifications')
        const general = group.subgroups.find((subgroup) => subgroup.id === 'notifications.general')
        const notificationKeys = Object.keys(value)
        for (let inner = 0; inner < notificationKeys.length; inner += 1) {
          const child = notificationKeys[inner]
          if (KNOWN_NOTIFICATION_KEYS.has(child)) continue
          const extra = genericFieldsFor(['notifications', child], value[child])
          for (let item = 0; item < extra.length; item += 1) general.fields.push(extra[item])
        }
        const engines = ['tray', 'notify', 'desktop']
        for (let engineIndex = 0; engineIndex < engines.length; engineIndex += 1) {
          const engineKey = engines[engineIndex]
          const engineValue = value[engineKey]
          if (!isPlainObject(engineValue)) continue
          const subgroup = group.subgroups.find((candidate) => candidate.id === 'notifications.' + engineKey)
          const knownChildren = new Set(subgroup.fields.map((field) => field.path[field.path.length - 1]))
          const engineChildren = Object.keys(engineValue)
          for (let childIndex = 0; childIndex < engineChildren.length; childIndex += 1) {
            const child = engineChildren[childIndex]
            if (knownChildren.has(child)) continue
            const extra = genericFieldsFor(['notifications', engineKey, child], engineValue[child])
            for (let item = 0; item < extra.length; item += 1) subgroup.fields.push(extra[item])
          }
        }
        continue
      }
      if (KNOWN_TOP_KEYS.has(key)) {
        if (!isPlainObject(value)) continue
        const group = byId.get(key)
        if (group === undefined) continue
        const knownChildren = new Set(group.fields.map((field) => field.path[field.path.length - 1]))
        const children = Object.keys(value)
        for (let childIndex = 0; childIndex < children.length; childIndex += 1) {
          const child = children[childIndex]
          if (knownChildren.has(child)) continue
          const extra = genericFieldsFor([key, child], value[child])
          for (let item = 0; item < extra.length; item += 1) group.fields.push(extra[item])
        }
        continue
      }
      model.push({
        id: 'extra:' + key,
        master: null,
        extra: true,
        glyph: '＋',
        title: 'Дополнительно: ' + humanizeKey(key),
        fields: genericFieldsFor([key], value),
      })
    }
    return model
  }

  function collectFields(groups) {
    const fields = []
    for (let index = 0; index < groups.length; index += 1) {
      const group = groups[index]
      for (let inner = 0; inner < group.fields.length; inner += 1) fields.push(group.fields[inner])
      if (group.subgroups !== undefined) {
        for (let sub = 0; sub < group.subgroups.length; sub += 1) {
          const subgroup = group.subgroups[sub]
          for (let inner = 0; inner < subgroup.fields.length; inner += 1) fields.push(subgroup.fields[inner])
        }
      }
    }
    return fields
  }

  function plural(number, one, few, many) {
    const mod10 = number % 10
    const mod100 = number % 100
    if (mod10 === 1 && mod100 !== 11) return one
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
    return many
  }

  function paramsLabel(count) {
    return count + ' ' + plural(count, 'параметр', 'параметра', 'параметров')
  }

  function changesLabel(count) {
    return count + ' ' + plural(count, 'изменение', 'изменения', 'изменений')
  }

  function formatNumber(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return String(value)
    try {
      return value.toLocaleString('ru-RU')
    } catch (error) {
      return String(value)
    }
  }

  function errorMessage(error) {
    try {
      if (error && typeof error.message === 'string' && error.message !== '') return error.message
      return String(error)
    } catch (nested) {
      return 'неизвестная ошибка'
    }
  }

  function readSnapshot(handle, formProp) {
    if (handle !== null && handle !== undefined && typeof handle.getSnapshot === 'function') {
      try {
        const snapshot = handle.getSnapshot()
        if (snapshot !== null && typeof snapshot === 'object') return snapshot
      } catch (error) {
        /* Падение зеркала не должно ронять страницу: пробуем props.form.state. */
      }
    }
    if (formProp !== null && formProp !== undefined && formProp.state !== null && typeof formProp.state === 'object') {
      return formProp.state
    }
    return UNAVAILABLE_SNAPSHOT
  }

  function masterValue(root, key) {
    if (root === null || root === undefined || typeof root !== 'object') return true
    return typeof root[key] === 'boolean' ? root[key] : true
  }

  /* ───────────────────────── Малые презентационные компоненты ───────────────────────── */

  function LoadingView() {
    return h('div', { className: 'olu-settings', [VIEW_ATTR]: 'loading' },
      h('div', { className: 'olu-state', role: 'status', 'aria-live': 'polite' },
        h('div', { 'aria-hidden': true },
          h('span', { className: 'olu-skeleton olu-skeleton-title' }),
          h('span', { className: 'olu-skeleton olu-skeleton-line' }),
          h('span', { className: 'olu-skeleton olu-skeleton-line olu-skeleton-short' }),
          h('div', { className: 'olu-skeleton-grid' },
            h('span', { className: 'olu-skeleton olu-skeleton-card' }),
            h('span', { className: 'olu-skeleton olu-skeleton-card' }),
            h('span', { className: 'olu-skeleton olu-skeleton-card' }),
            h('span', { className: 'olu-skeleton olu-skeleton-card' })
          ),
          h('span', { className: 'olu-skeleton olu-skeleton-bar' })
        ),
        h('span', { className: 'olu-sr' }, 'Загружаем настройки OpenCode Old UI…')
      )
    )
  }

  function UnavailableView(props) {
    const message = props && typeof props.message === 'string'
      ? props.message
      : 'Раздел настроек opencode-old-ui сейчас недоступен. Если плагин только что установлен или включён, дождитесь синхронизации и обновите страницу.'
    return h('div', { className: 'olu-settings', [VIEW_ATTR]: 'unavailable' },
      h('div', { className: 'olu-state olu-state-unavailable', role: 'status' },
        h('span', { className: 'olu-state-icon', 'aria-hidden': true }, '!'),
        h('div', { className: 'olu-state-copy' },
          h('p', { className: 'olu-state-title' }, 'Настройки недоступны'),
          h('p', { className: 'olu-state-text' }, message)
        )
      )
    )
  }

  function Notice(props) {
    const kind = props.kind === 'warning' ? 'warning' : (props.kind === 'info' ? 'info' : 'muted')
    const glyph = kind === 'warning' ? '!' : (kind === 'info' ? 'i' : '◦')
    return h('div', { className: 'olu-notice', 'data-kind': kind, role: kind === 'warning' ? 'note' : undefined },
      h('span', { className: 'olu-notice-glyph', 'aria-hidden': true }, glyph),
      h('span', { className: 'olu-notice-text' }, props.children)
    )
  }

  function MasterStatus(props) {
    const kind = props.kind
    if (kind === 'saving') {
      return h('span', { className: 'olu-status', 'data-kind': 'saving', role: 'status', 'aria-live': 'polite' },
        h('span', { className: 'olu-spinner', 'aria-hidden': true }),
        'Сохраняем…'
      )
    }
    if (kind === 'saved') {
      return h('span', { className: 'olu-status', 'data-kind': 'saved', role: 'status', 'aria-live': 'polite' },
        h('span', { className: 'olu-check-glyph', 'aria-hidden': true }, '✓'),
        'Сохранено'
      )
    }
    if (kind === 'error') {
      return h('span', { className: 'olu-status', 'data-kind': 'error', role: 'status', 'aria-live': 'polite' },
        'Ошибка сохранения'
      )
    }
    return null
  }

  /* ───────────────────────── Строка тонкой настройки ───────────────────────── */

  function FineFieldRow(props) {
    const field = props.field
    const raw = props.raw
    const status = props.status !== undefined && props.status !== null ? props.status : { state: 'clean' }
    const isFixed = field.fixed === true
    const fixedBadge = field.fixedBadge !== undefined ? field.fixedBadge : 'Автоматически'
    const fixedTitle = field.fixedTitle !== undefined
      ? field.fixedTitle
      : 'Значение фиксировано схемой плагина и управляется автоматически'
    const isUnsupported = field.kind === 'unsupported'
    const isDisabled = props.disabled === true || isFixed || isUnsupported
    const invalid = status.state === 'invalid'
    const changed = status.state === 'changed' || invalid
    const id = field.domId
    const hintId = id + '-hint'
    const errorId = id + '-error'
    const describedBy = invalid ? hintId + ' ' + errorId : hintId

    const emit = (next) => {
      if (isDisabled) return
      if (typeof props.onEdit === 'function') props.onEdit(field, next)
    }

    const labelNode = isUnsupported
      ? h('span', { className: 'olu-field-label', id: id + '-label' }, field.label)
      : h('label', { className: 'olu-field-label', htmlFor: id },
          field.label,
          field.code !== undefined ? h('code', { className: 'olu-code' }, field.code) : null
        )

    let control = null
    if (field.kind === 'boolean') {
      const checked = isFixed ? false : raw === true
      const text = isFixed ? 'Всегда выкл.' : (checked ? 'Вкл' : 'Выкл')
      control = h('label', { className: 'olu-check', htmlFor: id },
        h('span', { className: 'olu-switch' },
          h('input', {
            id: id,
            type: 'checkbox',
            role: 'switch',
            className: 'olu-switch-input',
            checked: checked,
            disabled: isDisabled,
            'aria-checked': checked ? 'true' : 'false',
            'aria-describedby': describedBy,
            onChange: (event) => { emit(event.target.checked === true) },
          }),
          h('span', { className: 'olu-track', 'aria-hidden': true }, h('span', { className: 'olu-thumb' }))
        ),
        h('span', { className: 'olu-check-text', 'aria-hidden': true }, text)
      )
    } else if (field.kind === 'enum') {
      control = h('span', { className: 'olu-select-wrap' },
        h('select', {
          id: id,
          className: 'olu-select',
          value: typeof raw === 'string' ? raw : '',
          disabled: isDisabled,
          'aria-invalid': invalid ? 'true' : undefined,
          'aria-describedby': describedBy,
          onChange: (event) => { emit(event.target.value) },
        }, field.options.map((option) => h('option', { key: option.value, value: option.value }, option.label))),
        h('span', { className: 'olu-select-arrow', 'aria-hidden': true }, '▾')
      )
    } else if (field.kind === 'string') {
      control = h('input', {
        id: id,
        type: 'text',
        className: 'olu-input',
        value: typeof raw === 'string' ? raw : '',
        placeholder: field.placeholder !== undefined && field.placeholder !== '' ? field.placeholder : undefined,
        disabled: isDisabled,
        readOnly: isFixed ? true : undefined,
        spellCheck: false,
        autoComplete: 'off',
        autoCapitalize: 'off',
        autoCorrect: 'off',
        'aria-invalid': invalid ? 'true' : undefined,
        'aria-describedby': describedBy,
        onChange: (event) => { emit(event.target.value) },
      })
    } else if (field.kind === 'integer' || field.kind === 'number') {
      control = h('span', { className: 'olu-number-wrap' },
        h('input', {
          id: id,
          type: 'number',
          className: 'olu-input',
          value: typeof raw === 'string' ? raw : String(raw === undefined ? '' : raw),
          min: field.min !== undefined ? field.min : undefined,
          max: field.max !== undefined ? field.max : undefined,
          step: field.kind === 'integer' ? 1 : (field.step !== undefined ? field.step : 'any'),
          inputMode: field.kind === 'integer' ? 'numeric' : 'decimal',
          disabled: isDisabled,
          'aria-invalid': invalid ? 'true' : undefined,
          'aria-describedby': describedBy,
          onChange: (event) => { emit(event.target.value) },
        }),
        field.unit !== undefined ? h('span', { className: 'olu-unit', 'aria-hidden': true }, field.unit) : null
      )
    } else if (field.kind === 'string-list') {
      control = h('textarea', {
        id: id,
        className: 'olu-textarea',
        rows: field.rows !== undefined ? field.rows : 3,
        value: typeof raw === 'string' ? raw : '',
        placeholder: field.placeholder !== undefined && field.placeholder !== '' ? field.placeholder : undefined,
        disabled: isDisabled,
        spellCheck: false,
        autoComplete: 'off',
        autoCapitalize: 'off',
        autoCorrect: 'off',
        'aria-invalid': invalid ? 'true' : undefined,
        'aria-describedby': describedBy,
        onChange: (event) => { emit(event.target.value) },
      })
    } else {
      control = h('code', { className: 'olu-readonly-value', id: id, 'aria-describedby': hintId }, typeof raw === 'string' ? raw : String(raw))
    }

    return h('div', {
      className: 'olu-field',
      'data-kind': field.kind,
      'data-disabled': isDisabled ? 'true' : 'false',
      'data-fixed': isFixed ? 'true' : undefined,
      'data-generic': field.generic === true ? 'true' : undefined,
      'data-state': invalid ? 'invalid' : (changed ? 'changed' : 'clean'),
    },
      h('div', { className: 'olu-field-text' },
        h('div', { className: 'olu-field-heading' },
          labelNode,
          isFixed ? h('span', { className: 'olu-fixed-badge', title: fixedTitle }, fixedBadge) : null,
          changed ? h('span', { className: 'olu-changed-badge' }, 'изменено') : null
        ),
        h('p', { className: 'olu-field-hint', id: hintId }, field.hint),
        invalid ? h('p', { className: 'olu-field-error', id: errorId, role: 'alert' }, status.error) : null
      ),
      h('div', { className: 'olu-field-control' }, control)
    )
  }

  /* ───────────────────────── Черновик и его валидация ───────────────────────── */

  const CLEAN_FIELD_STATUS = Object.freeze({ state: 'clean' })

  function analyzeEdits(edits, options, fields) {
    const byKey = new Map()
    const changes = []
    const invalid = []
    for (let index = 0; index < fields.length; index += 1) {
      const field = fields[index]
      // Фиксированные поля (wait, waitSubagent, taskAgents.toolName) не являются
      // пользовательскими настройками: даже случайно оставшаяся правка не должна
      // попасть ни в changes, ни в invalid, ни в mutate.
      if (field.fixed === true) continue
      if (!hasOwn(edits, field.key)) continue
      const result = validateField(field, edits[field.key])
      if (!result.ok) {
        byKey.set(field.key, { state: 'invalid', error: result.error })
        invalid.push({ field: field, error: result.error })
        continue
      }
      const baseline = getAtPath(options, field.path)
      if (!sameValue(result.value, baseline)) {
        byKey.set(field.key, { state: 'changed', value: result.value })
        changes.push({ field: field, value: result.value })
      } else {
        byKey.set(field.key, { state: 'clean' })
      }
    }
    return { byKey: byKey, changes: changes, invalid: invalid }
  }

  /* ───────────────────────── Страница настроек ───────────────────────── */

  function SettingsPage(props) {
    const snapshot = props.snapshot
    const handle = props.handle !== undefined ? props.handle : null
    const formProp = props.formProp !== undefined ? props.formProp : null
    const rootValue = isPlainObject(snapshot.value) ? snapshot.value : {}
    const options = isPlainObject(rootValue.options) ? rootValue.options : null
    const readOnly = snapshot.writable === false
    const mutateAvailable = (handle !== null && typeof handle.mutate === 'function')
      || (formProp !== null && typeof formProp.mutate === 'function')
    const canWrite = !readOnly && mutateAvailable
    const validationDisabled = !canWrite

    const [edits, setEdits] = useState({})
    const [pendingMaster, setPendingMaster] = useState({})
    const [masterErrors, setMasterErrors] = useState({})
    const [masterSaved, setMasterSaved] = useState(false)
    const [fineSaving, setFineSaving] = useState(false)
    const [fineSaved, setFineSaved] = useState(false)
    const [fineError, setFineError] = useState(null)

    const editsRef = useRef(edits)
    editsRef.current = edits
    const pendingMasterRef = useRef(pendingMaster)
    pendingMasterRef.current = pendingMaster
    const fineSavingRef = useRef(false)
    /** key → ticket последнего запроса пользователя; старые ответы не снимают новый оптимистичный слой. */
    const masterTicketsRef = useRef({})
    const masterTicketSeqRef = useRef(0)
    const mountedRef = useRef(true)
    const queueRef = useRef({ tail: Promise.resolve() })
    const snapshotRef = useRef(snapshot)
    snapshotRef.current = snapshot
    const handleRef = useRef(handle)
    handleRef.current = handle
    const formPropRef = useRef(formProp)
    formPropRef.current = formProp
    const optionsRef = useRef(options)
    optionsRef.current = options

    useEffect(() => {
      mountedRef.current = true
      return () => {
        mountedRef.current = false
      }
    }, [])

    const model = buildFineModel(options)
    const allFields = collectFields(model)
    const validation = analyzeEdits(edits, options, allFields)
    const dirtyCount = validation.changes.length + validation.invalid.length
    const hasEdits = Object.keys(edits).length > 0

    /* ── Чтение актуального снимка и запись через единую очередь ── */

    const getLatest = () => readSnapshot(handleRef.current, formPropRef.current)

    const getMutate = () => {
      const currentHandle = handleRef.current
      if (currentHandle !== null && typeof currentHandle.mutate === 'function') {
        return (ops, expectedRevision) => currentHandle.mutate(ops, expectedRevision)
      }
      const currentForm = formPropRef.current
      if (currentForm !== null && typeof currentForm.mutate === 'function') {
        return (ops, expectedRevision) => currentForm.mutate(ops, expectedRevision)
      }
      return null
    }

    /**
     * После принятой записи ждём, пока зеркало отдаст снимок с новой ревизией,
     * чтобы следующая запись из очереди взяла свежий revision, а не устаревший.
     * Штатно mirror обновляется синхронно до разрешения mutate; таймер — лишь
     * страховка от зависания, если подписка не придёт.
     */
    const waitForRevisionChange = (previousRevision) => {
      const before = getLatest()
      if (previousRevision === undefined || (before !== null && before.revision !== previousRevision)) {
        return Promise.resolve(before)
      }
      const currentHandle = handleRef.current
      if (currentHandle === null || typeof currentHandle.subscribe !== 'function' || typeof currentHandle.getSnapshot !== 'function') {
        // Запасной режим props.form: владелец перерисует состояние после записи.
        // Ждём появления новой ревизии в props.form.state, но не дольше 300 мс.
        return new Promise((resolve) => {
          const deadline = Date.now() + 300
          const poll = () => {
            const now = getLatest()
            if ((now !== null && now.revision !== previousRevision) || Date.now() >= deadline) {
              resolve(now)
              return
            }
            setTimeout(poll, 5)
          }
          setTimeout(poll, 0)
        })
      }
      return new Promise((resolve) => {
        let settled = false
        let timer = null
        let off = null
        const finish = () => {
          if (settled) return
          settled = true
          if (timer !== null) clearTimeout(timer)
          try {
            if (typeof off === 'function') off()
            else if (off !== null && off !== undefined && typeof off.unsubscribe === 'function') off.unsubscribe()
          } catch (error) {
            /* отписка после смены снимка не должна влиять на результат записи */
          }
          resolve(getLatest())
        }
        try {
          off = currentHandle.subscribe(() => {
            const current = getLatest()
            if (current !== null && current.revision !== previousRevision) finish()
          })
        } catch (error) {
          finish()
          return
        }
        timer = setTimeout(finish, 300)
        const now = getLatest()
        if (now !== null && now.revision !== previousRevision) finish()
      })
    }

    /**
     * Снимает оптимистичный слой, только если этот job — последний запрос по ключу.
     * Иначе более поздний клик (возможно, с тем же значением) остаётся видимым
     * до своего собственного ответа. Возвращает true, когда pending-слой пуст.
     */
    const clearPendingIfSame = (key, value, ticket) => {
      const tickets = masterTicketsRef.current
      if (tickets[key] === ticket) {
        delete tickets[key]
        const current = pendingMasterRef.current
        if (hasOwn(current, key)) {
          const next = Object.assign({}, current)
          if (next[key] === value) delete next[key]
          pendingMasterRef.current = next
          if (mountedRef.current) setPendingMaster(next)
        }
      }
      return Object.keys(pendingMasterRef.current).length === 0
    }

    const clearMasterError = (key) => {
      if (!mountedRef.current) return
      setMasterErrors((current) => {
        if (!hasOwn(current, key)) return current
        const next = Object.assign({}, current)
        delete next[key]
        return next
      })
    }

    const processMasterJob = async (job) => {
      try {
        const latest = getLatest()
        if (latest === null || latest.status !== 'ready' || latest.writable === false) {
          throw new Error('запись настроек сейчас недоступна')
        }
        const mutate = getMutate()
        if (mutate === null) throw new Error('форма не подключена к сервису настроек')
        const accepted = await mutate([{ op: 'set', path: [job.key], value: job.value }], latest.revision)
        if (accepted === true) {
          if (latest.revision !== undefined) await waitForRevisionChange(latest.revision)
          const wasLatest = masterTicketsRef.current[job.key] === job.ticket
          const noPending = clearPendingIfSame(job.key, job.value, job.ticket)
          if (mountedRef.current && wasLatest) {
            clearMasterError(job.key)
            if (noPending) setMasterSaved(true)
          }
        } else {
          // Отказ/конфликт: ConfigForm уже перечитал Host; ещё раз берём актуальный снимок.
          const fresh = getLatest()
          void fresh
          const wasLatest = masterTicketsRef.current[job.key] === job.ticket
          clearPendingIfSame(job.key, job.value, job.ticket)
          if (mountedRef.current && wasLatest) {
            setMasterSaved(false)
            setMasterErrors((current) => Object.assign({}, current, {
              [job.key]: 'Хост не принял изменение «' + job.label + '». Возможно, настройки уже изменились в другом месте; показано актуальное значение.',
            }))
          }
        }
      } catch (error) {
        const fresh = getLatest()
        void fresh
        const wasLatest = masterTicketsRef.current[job.key] === job.ticket
        clearPendingIfSame(job.key, job.value, job.ticket)
        if (mountedRef.current && wasLatest) {
          setMasterSaved(false)
          setMasterErrors((current) => Object.assign({}, current, {
            [job.key]: 'Не удалось сохранить «' + job.label + '»: ' + errorMessage(error) + '. Показано актуальное значение.',
          }))
        }
      }
    }

    const releaseFineSaving = () => {
      fineSavingRef.current = false
      if (mountedRef.current) setFineSaving(false)
    }

    const processFineJob = async (job) => {
      try {
        const latest = getLatest()
        if (latest === null || latest.status !== 'ready' || latest.writable === false) {
          throw new Error('запись настроек сейчас недоступна')
        }
        const mutate = getMutate()
        if (mutate === null) throw new Error('форма не подключена к сервису настроек')
        const accepted = await mutate(job.ops, latest.revision)
        if (accepted === true) {
          if (latest.revision !== undefined) await waitForRevisionChange(latest.revision)
          const current = editsRef.current
          const next = Object.assign({}, current)
          let removed = false
          const submittedKeys = Object.keys(job.submitted)
          for (let index = 0; index < submittedKeys.length; index += 1) {
            const key = submittedKeys[index]
            if (hasOwn(next, key) && next[key] === job.submitted[key]) {
              delete next[key]
              removed = true
            }
          }
          if (removed) {
            editsRef.current = next
            if (mountedRef.current) setEdits(next)
          }
          releaseFineSaving()
          if (mountedRef.current) {
            setFineError(null)
            setFineSaved(true)
          }
        } else {
          const fresh = getLatest()
          void fresh
          releaseFineSaving()
          if (mountedRef.current) {
            setFineSaved(false)
            setFineError('Хост не принял изменения: настройки уже изменились в другом месте или значения отклонены проверкой. Черновик сохранён — сверьтесь с актуальными значениями и попробуйте снова.')
          }
        }
      } catch (error) {
        const fresh = getLatest()
        void fresh
        releaseFineSaving()
        if (mountedRef.current) {
          setFineSaved(false)
          setFineError('Не удалось сохранить тонкие настройки: ' + errorMessage(error) + '. Черновик сохранён — попробуйте ещё раз.')
        }
      }
    }

    const processJob = (job) => (job.type === 'master' ? processMasterJob(job) : processFineJob(job))
    const processJobRef = useRef(processJob)
    processJobRef.current = processJob

    const enqueueJob = (job) => {
      const queue = queueRef.current
      const run = queue.tail.then(() => processJobRef.current(job))
      queue.tail = run.then(() => undefined, () => undefined)
      return run
    }

    /* ── Действия пользователя ── */

    const isMasterOn = (key) => {
      if (hasOwn(pendingMaster, key)) return pendingMaster[key] === true
      return masterValue(rootValue, key)
    }

    const toggleMaster = (key, next) => {
      if (!canWrite) return
      const meta = MASTER_BY_KEY.get(key)
      const label = meta !== undefined ? meta.label : key
      const value = next === true
      masterTicketSeqRef.current += 1
      const ticket = masterTicketSeqRef.current
      masterTicketsRef.current[key] = ticket
      const nextPending = Object.assign({}, pendingMasterRef.current)
      nextPending[key] = value
      pendingMasterRef.current = nextPending
      setPendingMaster(nextPending)
      setMasterSaved(false)
      setMasterErrors((current) => {
        if (!hasOwn(current, key)) return current
        const updated = Object.assign({}, current)
        delete updated[key]
        return updated
      })
      enqueueJob({ type: 'master', key: key, value: value, label: label, ticket: ticket })
    }

    const editField = (field, raw) => {
      if (!canWrite || fineSavingRef.current || field.fixed === true) return
      const current = editsRef.current
      const baseline = getAtPath(optionsRef.current, field.path)
      const next = Object.assign({}, current)
      if (raw === rawFromValue(field, baseline)) delete next[field.key]
      else next[field.key] = raw
      editsRef.current = next
      setEdits(next)
      setFineSaved(false)
      setFineError(null)
    }

    const saveFine = () => {
      if (!canWrite || fineSavingRef.current || optionsRef.current === null) return
      const analysis = analyzeEdits(editsRef.current, optionsRef.current, allFields)
      if (analysis.invalid.length > 0 || analysis.changes.length === 0) return
      const ops = []
      for (let index = 0; index < analysis.changes.length; index += 1) {
        const change = analysis.changes[index]
        ops.push({ op: 'set', path: ['options'].concat(change.field.path), value: change.value })
      }
      const submitted = {}
      const keys = Object.keys(editsRef.current)
      for (let index = 0; index < keys.length; index += 1) submitted[keys[index]] = editsRef.current[keys[index]]
      fineSavingRef.current = true
      setFineSaving(true)
      setFineSaved(false)
      setFineError(null)
      enqueueJob({ type: 'fine', ops: ops, submitted: submitted })
    }

    const resetFine = () => {
      if (fineSavingRef.current) return
      editsRef.current = {}
      setEdits({})
      setFineError(null)
      setFineSaved(false)
    }

    /* ── Производные данные для сводок и отрисовки ── */

    const fieldByKey = new Map()
    for (let index = 0; index < allFields.length; index += 1) fieldByKey.set(allFields[index].key, allFields[index])

    /** Значение для сводки: валидная правка черновика поверх сохранённого снимка. */
    const dv = (path, fallback) => {
      const key = JSON.stringify(path)
      const field = fieldByKey.get(key)
      if (field !== undefined && field.fixed === true && field.fixedValue !== undefined) return field.fixedValue
      if (field !== undefined && hasOwn(edits, key)) {
        const parsed = validateField(field, edits[key])
        if (parsed.ok) return parsed.value
      }
      const actual = getAtPath(options, path)
      return actual === undefined ? fallback : actual
    }

    const dirtyIn = (fields) => {
      let count = 0
      for (let index = 0; index < fields.length; index += 1) {
        const status = validation.byKey.get(fields[index].key)
        if (status !== undefined && status.state !== 'clean') count += 1
      }
      return count
    }

    const countInGroup = (group) => {
      let count = group.fields.length
      if (group.subgroups !== undefined) {
        for (let index = 0; index < group.subgroups.length; index += 1) count += group.subgroups[index].fields.length
      }
      return count
    }

    const dirtyInGroup = (group) => {
      let count = dirtyIn(group.fields)
      if (group.subgroups !== undefined) {
        for (let index = 0; index < group.subgroups.length; index += 1) count += dirtyIn(group.subgroups[index].fields)
      }
      return count
    }

    const subtitleFor = (group) => {
      switch (group.id) {
        case 'taskAgents': {
          const tool = dv(['taskAgents', 'toolName'], 'task')
          const directories = dv(['taskAgents', 'agentsDirs'], [])
          const directoryText = Array.isArray(directories) && directories.length > 0
            ? directories.length + ' ' + plural(directories.length, 'каталог', 'каталога', 'каталогов')
            : 'родные каталоги'
          const limit = dv(['taskAgents', 'descriptionLimit'], 240)
          return 'инструмент ' + (typeof tool === 'string' && tool !== '' ? tool : '—') + ' · ' + directoryText + ' · лимит ' + formatNumber(limit) + ' симв.'
        }
        case 'notifications': {
          const show = dv(['notifications', 'showToasts'], true) === true
          const engine = dv(['notifications', 'toastEngine'], 'dsh-notify')
          return show ? 'тосты: ' + String(engine) + ' · трей активно' : 'тосты выключены · трей активно'
        }
        case 'notifications.general': {
          const show = dv(['notifications', 'showToasts'], true) === true
          const engine = dv(['notifications', 'toastEngine'], 'dsh-notify')
          return show ? 'тосты показываются · ' + String(engine) : 'тосты скрыты · движок ' + String(engine)
        }
        case 'notifications.tray': {
          const max = dv(['notifications', 'tray', 'maxFlashSeconds'], 1800)
          const limit = max === 0 ? 'без ограничения по времени' : 'предохранитель ' + formatNumber(max) + ' с'
          return 'панель задач и трей · ' + limit
        }
        case 'notifications.notify':
        case 'notifications.desktop': {
          const show = dv(['notifications', 'showToasts'], true) === true
          if (!show) return 'тосты выключены'
          const selected = dv(['notifications', 'toastEngine'], 'dsh-notify')
          return selected === group.engine ? 'выбран и активен' : 'не выбран'
        }
        case 'waitForSubagent': {
          const max = dv(['waitForSubagent', 'maxWaitMs'], 0)
          const descendants = dv(['waitForSubagent', 'waitForDescendants'], true) === true
          const limit = max === 0 ? 'без лимита времени' : 'лимит ' + formatNumber(max) + ' мс'
          return limit + ' · ' + (descendants ? 'ждём потомков' : 'только ребёнок')
        }
        case 'agentDelegate': {
          const tool = dv(['agentDelegate', 'toolName'], 'delegate_agent')
          return (typeof tool === 'string' && tool !== '' ? tool : '—') + ' · провайдер spawn'
        }
        default:
          return group.extra === true ? 'новая настройка из обновления плагина' : ''
      }
    }

    const renderField = (field) => {
      const baseline = getAtPath(options, field.path)
      const raw = hasOwn(edits, field.key) ? edits[field.key] : rawFromValue(field, baseline)
      const status = validation.byKey.get(field.key)
      return h(FineFieldRow, {
        key: field.key,
        field: field,
        raw: raw,
        status: status !== undefined ? status : CLEAN_FIELD_STATUS,
        disabled: validationDisabled || fineSaving,
        onEdit: editField,
      })
    }

    const renderSubgroup = (subgroup, masterOn) => {
      let engineState = null
      let notice = null
      if (subgroup.engine !== null && subgroup.engine !== undefined) {
        const show = dv(['notifications', 'showToasts'], true) === true
        const selected = dv(['notifications', 'toastEngine'], 'dsh-notify')
        const other = selected === 'dsh-desktop-notifications' ? 'dsh-desktop-notifications' : String(selected)
        if (!show) {
          engineState = 'off'
          notice = 'Показ тостов выключен в подгруппе «Общие» — этот движок сейчас не используется. Настройки можно менять: они вступят в силу, когда тосты будут включены.'
        } else if (!masterOn) {
          engineState = 'inactive'
          notice = selected === subgroup.engine
            ? 'Движок выбран, но мастер-функция «Уведомления» выключена. Настройки можно менять — они вступят в силу после включения уведомлений.'
            : 'Этот движок не выбран. Настройки можно менять — они пригодятся при переключении движка в «Общих».'
        } else if (selected !== subgroup.engine) {
          engineState = 'inactive'
          notice = 'Этот движок не выбран. Сейчас используется ' + other + '. Настройки можно менять — они пригодятся при переключении движка в «Общих».'
        } else {
          engineState = 'active'
        }
      }
      const dirty = dirtyIn(subgroup.fields)
      return h('details', {
        key: subgroup.id,
        className: 'olu-subgroup',
        'data-group': subgroup.id,
        'data-engine': subgroup.engine !== null && subgroup.engine !== undefined ? subgroup.engine : undefined,
        'data-engine-state': engineState !== null ? engineState : undefined,
      },
        h('summary', null,
          h('span', { className: 'olu-group-icon', 'aria-hidden': true }, subgroup.glyph),
          h('span', { className: 'olu-group-copy' },
            h('span', { className: 'olu-group-title' }, subgroup.title),
            h('span', { className: 'olu-group-sub' }, subtitleFor(subgroup))
          ),
          dirty > 0 ? h('span', {
            className: 'olu-dirty-mark',
            title: 'Есть несохранённые изменения',
            'aria-label': 'Несохранённых изменений в подгруппе: ' + dirty,
          }, h('span', { className: 'olu-dirty-dot', 'aria-hidden': true }), dirty) : null,
          h('span', { className: 'olu-count' }, paramsLabel(subgroup.fields.length)),
          h('span', { className: 'olu-chevron', 'aria-hidden': true }, '▾')
        ),
        h('div', { className: 'olu-subgroup-body' },
          notice !== null ? h(Notice, { kind: 'info' }, notice) : null,
          h('div', { className: 'olu-fields' }, subgroup.fields.map(renderField))
        )
      )
    }

    const renderGroup = (group) => {
      const hasMaster = group.master !== null && group.master !== undefined
      const masterOn = hasMaster ? isMasterOn(group.master) : true
      const base = subtitleFor(group)
      const prefix = hasMaster && !masterOn ? 'мастер выключен' : ''
      const sub = prefix !== '' ? (base !== '' ? prefix + ' · ' + base : prefix) : base
      const dirty = dirtyInGroup(group)
      const count = countInGroup(group)
      const masterMeta = hasMaster ? MASTER_BY_KEY.get(group.master) : null
      const bodyChildren = []
      if (hasMaster && !masterOn && masterMeta !== null && masterMeta !== undefined) {
        bodyChildren.push(h(Notice, { key: 'master-off', kind: 'muted' },
          'Мастер-функция «' + masterMeta.label + '» выключена. Тонкие настройки можно менять — они вступят в силу после включения мастера.'
        ))
      }
      if (group.id === 'agentDelegate') {
        bodyChildren.push(h(Notice, { key: 'provider', kind: 'muted' },
          'Провайдер фиксирован: spawn. Он не настраивается; изменить можно только имя инструмента.'
        ))
      }
      if (group.subgroups !== undefined) {
        bodyChildren.push(h('div', { key: 'subgroups', className: 'olu-subgroups' }, group.subgroups.map((subgroup) => renderSubgroup(subgroup, masterOn))))
      } else {
        bodyChildren.push(h('div', { key: 'fields', className: 'olu-fields' }, group.fields.map(renderField)))
      }
      return h('details', {
        key: group.id,
        className: 'olu-group',
        'data-group': group.id,
        'data-master': hasMaster ? group.master : undefined,
        'data-master-on': hasMaster ? (masterOn ? 'true' : 'false') : undefined,
      },
        h('summary', null,
          h('span', { className: 'olu-group-icon', 'aria-hidden': true }, group.glyph),
          h('span', { className: 'olu-group-copy' },
            h('span', { className: 'olu-group-title' }, group.title),
            sub !== '' ? h('span', { className: 'olu-group-sub' }, sub) : null
          ),
          dirty > 0 ? h('span', {
            className: 'olu-dirty-mark',
            title: 'Есть несохранённые изменения',
            'aria-label': 'Несохранённых изменений в группе: ' + dirty,
          }, h('span', { className: 'olu-dirty-dot', 'aria-hidden': true }), dirty) : null,
          h('span', { className: 'olu-count' }, paramsLabel(count)),
          h('span', { className: 'olu-chevron', 'aria-hidden': true }, '▾')
        ),
        h('div', { className: group.subgroups !== undefined ? 'olu-notify-body' : 'olu-group-body' }, bodyChildren)
      )
    }

    const masterErrorEntries = Object.keys(masterErrors).map((key) => {
      const meta = MASTER_BY_KEY.get(key)
      return { key: key, label: meta !== undefined ? meta.label : key, message: masterErrors[key] }
    })
    const anyPendingMaster = Object.keys(pendingMaster).length > 0
    const masterVisual = anyPendingMaster ? 'saving' : (masterErrorEntries.length > 0 ? 'error' : (masterSaved ? 'saved' : 'idle'))

    const renderFooter = () => {
      let statusKind = 'clean'
      let statusText = 'Нет несохранённых изменений'
      let statusIcon = null
      if (fineSaving) {
        statusKind = 'saving'
        statusText = 'Сохраняем изменения…'
        statusIcon = h('span', { className: 'olu-spinner', 'aria-hidden': true })
      } else if (validation.invalid.length > 0) {
        statusKind = 'invalid'
        statusText = 'Есть несохранённые изменения · ' + changesLabel(dirtyCount) + '. Исправьте ошибки — сохранение недоступно.'
        statusIcon = h('span', { className: 'olu-status-dot', 'aria-hidden': true })
      } else if (validation.changes.length > 0) {
        statusKind = 'dirty'
        statusText = 'Есть несохранённые изменения · ' + changesLabel(dirtyCount)
        statusIcon = h('span', { className: 'olu-status-dot', 'aria-hidden': true })
      } else if (fineSaved) {
        statusKind = 'ok'
        statusText = 'Сохранено'
        statusIcon = h('span', { className: 'olu-check-glyph', 'aria-hidden': true }, '✓')
      } else if (hasEdits) {
        statusText = 'Введённые значения совпадают с сохранёнными'
      }
      const saveDisabled = !canWrite || fineSaving || validation.invalid.length > 0 || validation.changes.length === 0
      const resetDisabled = fineSaving || !hasEdits
      return h('div', { className: 'olu-footer', 'data-dirty': dirtyCount > 0 ? 'true' : 'false' },
        h('div', { className: 'olu-footer-info' },
          fineError !== null ? h('div', { className: 'olu-alert', role: 'alert' },
            h('span', { className: 'olu-alert-glyph', 'aria-hidden': true }, h('span', null, '!')),
            h('div', { className: 'olu-alert-body' }, fineError)
          ) : null,
          h('span', { className: 'olu-footer-status', 'data-kind': statusKind, role: 'status', 'aria-live': 'polite' },
            statusIcon,
            statusText
          )
        ),
        h('div', { className: 'olu-footer-actions' },
          h('button', {
            type: 'button',
            className: 'olu-btn',
            disabled: resetDisabled,
            onClick: resetFine,
          }, 'Сбросить'),
          h('button', {
            type: 'button',
            className: 'olu-btn olu-btn-primary',
            disabled: saveDisabled,
            'aria-busy': fineSaving ? 'true' : undefined,
            onClick: saveFine,
          },
            fineSaving ? h('span', { className: 'olu-spinner', 'aria-hidden': true }) : null,
            fineSaving ? 'Сохраняем…' : 'Сохранить'
          )
        )
      )
    }

    /* ── Разметка страницы ── */

    return h('div', { className: 'olu-settings', [VIEW_ATTR]: 'page' },
      h('div', { className: 'olu-stack' },
        h('header', { className: 'olu-intro' },
          h('div', { className: 'olu-intro-copy' },
            h('h4', { className: 'olu-title' }, 'OpenCode Old UI'),
            h('p', { className: 'olu-lead' }, 'Восемь основных функций применяются сразу. Тонкие настройки собраны ниже в свёрнутых группах: раскройте нужную, измените значения и сохраните их одной кнопкой.')
          ),
          h('span', { className: 'olu-core' },
            h('span', { className: 'olu-core-glyph', 'aria-hidden': true }, '◆'),
            'Ядро всегда включено: ',
            h('strong', null, 'классический сайдбар и тема')
          )
        ),
        readOnly ? h(Notice, { kind: 'warning' }, 'Только чтение: хост сейчас не принимает изменения настроек. Значения показаны как есть.') : null,
        !readOnly && !mutateAvailable ? h(Notice, { kind: 'warning' }, 'Запись недоступна: форма не подключена к сервису настроек.') : null,
        h('section', { className: 'olu-masters', 'aria-labelledby': 'olu-masters-title', 'aria-busy': anyPendingMaster ? 'true' : undefined },
          h('div', { className: 'olu-masters-head' },
            h('div', { className: 'olu-masters-heading' },
              h('h5', { className: 'olu-section-title', id: 'olu-masters-title' }, 'Основные функции'),
              h('p', { className: 'olu-section-sub' }, 'Переключатели независимы, по умолчанию все включены и применяются сразу.')
            ),
            h(MasterStatus, { kind: masterVisual })
          ),
          h('div', { className: 'olu-masters-grid' }, MASTERS.map((master) => {
            const on = isMasterOn(master.key)
            const pending = hasOwn(pendingMaster, master.key)
            const failed = hasOwn(masterErrors, master.key)
            const inputId = 'olu-master-' + master.key
            return h('label', {
              key: master.key,
              className: 'olu-master',
              htmlFor: inputId,
              'data-master': master.key,
              'data-checked': on ? 'true' : 'false',
              'data-pending': pending ? 'true' : undefined,
              'data-error': failed ? 'true' : undefined,
              'data-disabled': !canWrite ? 'true' : 'false',
              'aria-busy': pending ? 'true' : undefined,
            },
              h('span', { className: 'olu-master-icon', 'aria-hidden': true }, master.glyph),
              h('span', { className: 'olu-master-copy' },
                h('span', { className: 'olu-master-title' },
                  master.label,
                  pending ? h('span', { className: 'olu-master-pending', 'aria-hidden': true }) : null,
                  failed ? h('span', { className: 'olu-master-warn', 'aria-hidden': true }, '!') : null
                ),
                h('span', { className: 'olu-master-desc' }, master.description)
              ),
              h('span', { className: 'olu-switch' },
                h('input', {
                  id: inputId,
                  type: 'checkbox',
                  role: 'switch',
                  className: 'olu-switch-input',
                  checked: on,
                  disabled: !canWrite,
                  'aria-checked': on ? 'true' : 'false',
                  onChange: (event) => { toggleMaster(master.key, event.target.checked === true) },
                }),
                h('span', { className: 'olu-track', 'aria-hidden': true }, h('span', { className: 'olu-thumb' }))
              )
            )
          })),
          masterErrorEntries.length > 0 ? h('div', { className: 'olu-masters-error' }, masterErrorEntries.map((entry) => h('div', { key: entry.key, className: 'olu-alert', role: 'alert' },
            h('span', { className: 'olu-alert-glyph', 'aria-hidden': true }, h('span', null, '!')),
            h('div', { className: 'olu-alert-body' }, entry.message)
          ))) : null
        ),
        options === null
          ? h(Notice, { kind: 'warning' }, 'Тонкие настройки отсутствуют в снимке конфигурации: хост не передал объект options. Мастер-тумблеры выше доступны; если ситуация повторяется, проверьте версию плагина и обновите страницу.')
          : h(React.Fragment, null,
              h('div', { className: 'olu-groups' }, model.map(renderGroup)),
              renderFooter()
            )
      )
    )
  }

  /* ───────────────────────── Вход слота plugins.row.config ───────────────────────── */

  /**
   * Компонент получает view ('page' | 'summary') и form ({state, mutate}) от
   * владельца страницы Plugin Manager. Актуальный снимок читается из живого
   * ConfigForm (ctx.configForms.get('opencode-old-ui')), а props.form служит
   * запасным каналом, если сервис ещё не отдал handle.
   */
  function RowConfigEntry(props) {
    const view = props !== null && props !== undefined ? props.view : undefined
    const formProp = props !== null && props !== undefined && props.form !== undefined && props.form !== null ? props.form : null
    const bridge = props !== null && props !== undefined ? props.formBridge : undefined
    let handle = null
    if (bridge !== undefined && bridge !== null && typeof bridge.getHandle === 'function') {
      try {
        handle = bridge.getHandle()
      } catch (error) {
        handle = null
      }
    }

    const subscribe = useCallback((onChange) => {
      if (handle === null || typeof handle.subscribe !== 'function') return () => {}
      let off
      try {
        off = handle.subscribe(onChange)
      } catch (error) {
        return () => {}
      }
      if (typeof off === 'function') return off
      if (off !== null && off !== undefined && typeof off.unsubscribe === 'function') return () => { off.unsubscribe() }
      return () => {}
    }, [handle])

    const getSnapshot = useCallback(() => readSnapshot(handle, formProp), [handle, formProp])
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

    if (view === 'summary') {
      if (snapshot !== null && snapshot.status === 'ready' && isPlainObject(snapshot.value)) {
        let enabled = 0
        for (let index = 0; index < MASTERS.length; index += 1) {
          if (masterValue(snapshot.value, MASTERS[index].key)) enabled += 1
        }
        return h('span', { className: 'olu-summary', [VIEW_ATTR]: 'summary' },
          'OpenCode Old UI · включено ' + enabled + ' из ' + MASTERS.length + ' функций'
        )
      }
      return h('span', { className: 'olu-summary', [VIEW_ATTR]: 'summary' }, 'OpenCode Old UI · настройки плагина')
    }

    const status = snapshot !== null && typeof snapshot.status === 'string' ? snapshot.status : 'unavailable'
    if (status === 'loading') return h(LoadingView, null)
    if (status === 'ready') {
      if (!isPlainObject(snapshot.value)) return h(LoadingView, null)
      return h(SettingsPage, { snapshot: snapshot, handle: handle, formProp: formProp })
    }
    return h(UnavailableView, null)
  }

  /* ───────────────────────── Cordis-плагин ───────────────────────── */

  function installStyles() {
    if (typeof document === 'undefined' || document === null || document.head === null || document.head === undefined) return null
    const element = document.createElement('style')
    element.setAttribute(STYLE_ATTR, '')
    element.textContent = CSS
    document.head.appendChild(element)
    return element
  }

  function removeStyles(element) {
    if (element === null || element === undefined) return
    try {
      if (element.parentNode !== null && element.parentNode !== undefined) element.parentNode.removeChild(element)
    } catch (error) {
      /* документ мог быть выгружен вместе с плагином */
    }
  }

  function apply(ctx) {
    let formHandle = null
    let disposed = false

    try {
      const configForms = typeof ctx.get === 'function' ? ctx.get('configForms') : ctx.configForms
      if (configForms !== null && configForms !== undefined && typeof configForms.get === 'function') {
        formHandle = configForms.get(ENTRY_ID)
        if (formHandle === undefined) formHandle = null
      }
    } catch (error) {
      console.warn('[opencode-old-ui-settings-form] configForms is unavailable; props.form fallback will be used', error)
    }

    const formBridge = Object.freeze({
      getHandle: () => (disposed ? null : formHandle),
    })

    // Стили с уникальным префиксом .olu- и data-атрибутом живут ровно столько,
    // сколько живёт fiber плагина: ctx.effect снимает элемент при dispose.
    ctx.effect(() => {
      let styleElement = null
      try {
        styleElement = installStyles()
      } catch (error) {
        console.warn('[opencode-old-ui-settings-form] failed to install styles', error)
      }
      return () => {
        removeStyles(styleElement)
        styleElement = null
      }
    }, 'opencode-old-ui-settings-form: scoped styles')

    // plugins.row.config — keyed-слот: ключ = имя npm-пакета # row.id из patch.
    // slots.inject сам привязывает регистрацию к fiber; внешний ctx.effect
    // дополнительно идемпотентно освобождает её и обнуляет handle.
    ctx.effect(() => {
      let disposeInjection = null
      try {
        const slots = ctx.slots !== undefined && ctx.slots !== null
          ? ctx.slots
          : (typeof ctx.get === 'function' ? ctx.get('slots') : undefined)
        if (slots === undefined || slots === null || typeof slots.inject !== 'function' || typeof slots.register !== 'function') {
          console.warn('[opencode-old-ui-settings-form] slots service is unavailable')
          return () => {}
        }
        disposeInjection = slots.inject(SLOT_NAME, () => slots.register({
          name: SLOT_NAME,
          key: ROW_KEY,
          inject: () => ({ formBridge: formBridge }),
        }, RowConfigEntry))
      } catch (error) {
        console.warn('[opencode-old-ui-settings-form] failed to register row config entry', error)
      }
      return () => {
        disposed = true
        formHandle = null
        const dispose = disposeInjection
        disposeInjection = null
        if (typeof dispose === 'function') {
          try {
            dispose()
          } catch (error) {
            /* повторное снятие после остановки fiber безопасно игнорируем */
          }
        }
      }
    }, 'opencode-old-ui-settings-form: plugins.row.config')
  }

  return {
    name: PLUGIN_NAME,
    inject: ['slots', 'configForms'],
    apply: apply,
  }
}

    // ── authored root composer: src/client/root.js ──
/**
 * Авторский клиентский композитор «OpenCode Old UI».
 *
 * Файл встраивается генератором scripts/build-client.mjs внутрь factory
 * внешнего модуля loader'а и использует замыкание этой factory:
 * materialize(id) и createOldUiSettingsFormPlugin(require).
 *
 * Плагин не экспортирует Config. Он только монтирует вендоренные клиентские
 * половины через ctx.plugin(..., {}) и снимает их через fiber.dispose().
 */
function createOldUiRoot(require) {
  const PLUGIN_NAME = 'dsh-opencode-old-ui-experience-ak'
  const LOG_PREFIX = '[dsh-opencode-old-ui]'
  const MASTER_KEYS = Object.freeze([
    'taskAgents',
    'rightbarPin',
    'compactButton',
    'notifications',
    'waitForSubagent',
    'agentDelegate',
    'fileDrag',
    'messageRewind',
  ])
  const NOTIFICATION_DEFAULTS = Object.freeze({
    showToasts: true,
    toastEngine: 'dsh-notify',
  })

  // Cordis rc.5 разрешает доступ к вложенному сервису `ctx.uiSession.sessionStatus`
  // только при явном inject "uiSession.sessionStatus". Вендоренный tray-flash
  // объявляет лишь ["uiSession"]: на первом раннем mount вложенного сервиса ещё
  // нет (warning + fallback), а после dispose и повторного ON он уже есть, и
  // apply падает с "cannot get property ... without inject". Расширяем inject
  // адаптером; raw vendor snapshot не меняем.
  const TRAY_FLASH_INJECT = Object.freeze(['uiSession', 'uiSession.sessionStatus'])
  const TRAY_FLASH_DOTS_PATH = '/__tray-flash/dots'

  /** Best-effort DELETE точек tray на Host при client-only dispose (HMR/замена root). */
  function clearTrayDotsOnHost() {
    try {
      if (typeof fetch !== 'function') return
      const pending = fetch(TRAY_FLASH_DOTS_PATH, {
        method: 'DELETE',
        credentials: 'same-origin',
        keepalive: true,
      })
      if (pending !== null && pending !== undefined && typeof pending.catch === 'function') {
        pending.catch(() => {})
      }
    } catch {
      // Host мог уже завершиться — очистка диагностическая и не должна ронять dispose.
    }
  }

  function adaptTrayFlashPlugin(vendorPlugin, shouldClearOnDispose) {
    return {
      name: 'dsh-tray-flash',
      inject: [...TRAY_FLASH_INJECT],
      apply(ctx, config) {
        let pageHidden = false

        // Регистрируем state-listener ДО vendor apply: при pagehide он выполнится
        // раньше встроенного очистителя вендора и пометит страницу ушедшей, чтобы
        // последующий Cordis cleanup не отправил второй DELETE.
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          ctx.effect(() => {
            const onPageHide = () => { pageHidden = true }
            const onPageShow = () => { pageHidden = false }
            window.addEventListener('pagehide', onPageHide)
            window.addEventListener('pageshow', onPageShow)
            return () => {
              window.removeEventListener('pagehide', onPageHide)
              window.removeEventListener('pageshow', onPageShow)
            }
          }, 'tray-flash: track pagehide for host dots')
        }

        const result = vendorPlugin.apply(ctx, config)

        // Патч генератора убрал DELETE из cleanup вендора. При notifications OFF
        // master-ref уже false, host-маршрут снят — DELETE не отправляем (иначе 405).
        // При client-only dispose/HMR master ещё true, host tray жив: очищаем dots,
        // иначе старые counts остаются live до dotsStaleSeconds. После pagehide
        // вендор уже отправил DELETE — дубль не нужен.
        ctx.effect(() => () => {
          if (pageHidden) return
          let shouldClear = false
          try {
            shouldClear = typeof shouldClearOnDispose === 'function' && shouldClearOnDispose() === true
          } catch {
            shouldClear = false
          }
          if (shouldClear) clearTrayDotsOnHost()
        }, 'tray-flash: clear dots on client-only dispose')

        return result
      },
    }
  }

  /**
   * Читает значение SyncedConfigRef (getSnapshot/get), обычного объекта или
   * примитива. Ошибка чтения трактуется как отсутствие значения.
   */
  function readConfigValue(source, fallback) {
    if (source === undefined || source === null) return fallback
    let reader
    if (typeof source === 'object' || typeof source === 'function') {
      if (typeof source.getSnapshot === 'function') reader = () => source.getSnapshot()
      else if (typeof source.get === 'function') reader = () => source.get()
    }
    if (reader === undefined) return source
    try {
      const value = reader()
      return value === undefined ? fallback : value
    } catch {
      return fallback
    }
  }

  function readBoolean(source, fallback) {
    const value = readConfigValue(source, fallback)
    return typeof value === 'boolean' ? value : fallback
  }

  function apply(ctx, config) {
    const source = config !== null && typeof config === 'object' ? config : {}
    let disposed = false
    let teardownPromise = null
    let warnedMissingOptions = false

    /** key -> { id, fiber }; key — стабильный ключ активного ребёнка. */
    const active = new Map()
    const subscriptions = []
    let queue = Promise.resolve()
    let trayFlashAdapter = null

    const reportError = (message, error) => {
      console.error(LOG_PREFIX + ' ' + message, error)
    }

    function readSnapshot() {
      const toggles = {}
      for (const key of MASTER_KEYS) {
        // Отсутствующий мастер-ключ означает включённую фичу (дефолт D11).
        toggles[key] = readBoolean(source[key], true)
      }

      const rawOptions = source.options
      const options = rawOptions === undefined || rawOptions === null
        ? undefined
        : readConfigValue(rawOptions, undefined)
      const optionsUsable = options !== null && typeof options === 'object' && !Array.isArray(options)

      if (!optionsUsable && !warnedMissingOptions) {
        warnedMissingOptions = true
        console.warn(
          LOG_PREFIX + ' config.options is unavailable; using notification defaults '
          + '(showToasts=true, toastEngine="dsh-notify")',
        )
      }

      let showToasts = NOTIFICATION_DEFAULTS.showToasts
      let toastEngine = NOTIFICATION_DEFAULTS.toastEngine
      if (optionsUsable) {
        const notifications = options.notifications
        if (notifications !== null && typeof notifications === 'object' && !Array.isArray(notifications)) {
          if (typeof notifications.showToasts === 'boolean') showToasts = notifications.showToasts
          if (notifications.toastEngine === 'dsh-notify' || notifications.toastEngine === 'dsh-desktop-notifications') {
            toastEngine = notifications.toastEngine
          }
        }
      }

      return { toggles, showToasts, toastEngine }
    }

    function desiredChildren(snapshot) {
      const entries = [
        // Ядро всегда включено и не управляется мастер-тумблерами.
        { key: 'core:classic-sidebar', id: 'dsh-opencode-classic-sidebar' },
        { key: 'core:theme', id: 'dsh-opencode-theme' },
        { key: 'core:settings-form', id: '@authored/settings-form' },
      ]
      const toggles = snapshot.toggles

      if (toggles.taskAgents) {
        entries.push({ key: 'taskAgents', id: 'dsh-opencode-task-agents' })
      }
      if (toggles.rightbarPin) {
        entries.push({ key: 'rightbarPin', id: 'dsh-rightbar-pin' })
      }
      if (toggles.compactButton) {
        entries.push({ key: 'compactButton', id: 'dsh-compact-button' })
      }
      if (toggles.fileDrag) {
        entries.push({ key: 'fileDrag', id: 'dsh-file-drag' })
      }
      if (toggles.messageRewind) {
        entries.push({ key: 'messageRewind', id: 'dsh-message-rewind' })
      }
      if (toggles.notifications) {
        // Мигание трея — ядро уведомлений, не зависит от тостов и их движка.
        entries.push({ key: 'notifications', id: 'dsh-tray-flash' })
        // Клиент dsh-notify — SSE/клик-транспорт тостов, а не их рендер.
        // Он нужен для ОБОИХ движков при showToasts=true: у dsh-notify маршруты
        // даёт vendored notify host, у desktop-notifications — loopback notify-bridge
        // (клик по WPF-баннеру открывает сессию через этот же транспорт).
        if (snapshot.showToasts) {
          entries.push({ key: 'notifications:toasts', id: 'dsh-notify' })
        }
      }
      // waitForSubagent и agentDelegate — host-only: клиентских частей нет.
      return entries
    }

    function resolvePlugin(entry) {
      if (entry.key === 'core:settings-form') {
        if (typeof createOldUiSettingsFormPlugin !== 'function') {
          throw new Error('authored settings form factory createOldUiSettingsFormPlugin is unavailable')
        }
        return createOldUiSettingsFormPlugin(require)
      }
      const plugin = materialize(entry.id)
      if (entry.id === 'dsh-tray-flash') {
        // Один адаптер на root apply: повторный OFF→ON переиспользует кэш
        // materialize и тот же объект плагина с расширенным inject.
        if (trayFlashAdapter === null) {
          trayFlashAdapter = adaptTrayFlashPlugin(plugin, () => readBoolean(source.notifications, true))
        }
        return trayFlashAdapter
      }
      return plugin
    }

    function mountChild(entry) {
      let fiber
      try {
        const plugin = resolvePlugin(entry)
        if (plugin === null
          || (typeof plugin !== 'object' && typeof plugin !== 'function')
          || typeof plugin.apply !== 'function') {
          throw new TypeError('client module "' + entry.id + '" did not return a Cordis plugin with apply()')
        }
        fiber = ctx.plugin(plugin, {})
      } catch (error) {
        reportError('failed to mount ' + entry.key + ' (' + entry.id + ')', error)
        return
      }

      const record = { id: entry.id, fiber }
      active.set(entry.key, record)

      // Не блокируем очередь ожиданием activate: если сервис-зависимость ещё не
      // готова, fiber останется pending, а остальные фичи и ядро смонтируются.
      // Отказ apply ловим отдельно, чтобы одна фича не роняла композитор.
      try {
        if (fiber !== null && (typeof fiber === 'object' || typeof fiber === 'function')
          && typeof fiber.then === 'function') {
          Promise.resolve(fiber).catch((error) => {
            reportError('failed to apply ' + entry.key + ' (' + entry.id + ')', error)
            if (active.get(entry.key) === record) active.delete(entry.key)
            // Отвергнутый apply оставляет fiber зарегистрированным, но инертным.
            // Освобождаем его; ошибки cleanup не должны ломать обработчик/retry.
            let cleanup
            try {
              if (fiber !== null
                && (typeof fiber === 'object' || typeof fiber === 'function')
                && typeof fiber.dispose === 'function') {
                cleanup = fiber.dispose()
              }
            } catch (disposeError) {
              reportError('failed to dispose rejected ' + entry.key + ' (' + entry.id + ')', disposeError)
              return
            }
            if (cleanup !== null && cleanup !== undefined && typeof cleanup.then === 'function') {
              Promise.resolve(cleanup).catch((disposeError) => {
                reportError('failed to dispose rejected ' + entry.key + ' (' + entry.id + ')', disposeError)
              })
            }
          })
        }
      } catch (error) {
        reportError('failed to observe mounting of ' + entry.key + ' (' + entry.id + ')', error)
      }
    }

    async function disposeChild(key) {
      const record = active.get(key)
      if (record === undefined) return
      active.delete(key)
      const fiber = record.fiber
      if (fiber === null || fiber === undefined || typeof fiber.dispose !== 'function') return
      try {
        await fiber.dispose()
      } catch (error) {
        reportError('failed to dispose ' + key + ' (' + record.id + ')', error)
      }
    }

    async function disposeAllActive() {
      for (const key of Array.from(active.keys())) {
        await disposeChild(key)
      }
    }

    async function reconcile() {
      if (disposed) return
      const desired = desiredChildren(readSnapshot())
      const desiredByKey = new Map(desired.map((entry) => [entry.key, entry]))

      // Сначала снимаем выключенные и изменившие движок/идентификатор.
      for (const [key, record] of Array.from(active.entries())) {
        const wanted = desiredByKey.get(key)
        if (wanted !== undefined && wanted.id === record.id) continue
        await disposeChild(key)
        if (disposed) return
      }

      // Неизменившиеся уже в active и не перемонтируются; новые ставим в очередь.
      for (const entry of desired) {
        if (disposed) return
        if (active.has(entry.key)) continue
        mountChild(entry)
      }
    }

    function requestReconcile() {
      if (disposed) return
      // Сериализованная очередь: reconcile никогда не выполняется параллельно
      // сам с собой; ошибка одного шага не отравляет цепочку.
      queue = queue.then(reconcile).catch((error) => {
        reportError('reconcile failed', error)
      })
    }

    function unsubscribeAll() {
      for (const off of subscriptions.splice(0)) {
        try {
          off()
        } catch (error) {
          reportError('failed to unsubscribe from config', error)
        }
      }
    }

    function teardown() {
      if (teardownPromise !== null) return teardownPromise
      disposed = true
      unsubscribeAll()
      teardownPromise = (async () => {
        try {
          await queue
        } catch (error) {
          reportError('reconcile queue failed during dispose', error)
        }
        await disposeAllActive()
      })()
      return teardownPromise
    }

    // Корневой fiber при выгрузке дожидается этого disposer'а: сначала
    // останавливаются подписки и текущий reconcile, затем снимаются все дети.
    ctx.effect(() => () => teardown(), 'opencode-old-ui: root lifecycle')

    // Master-ключи и options — SyncedConfigRef; plain-значения просто не имеют
    // subscribe и читаются на каждом reconcile.
    for (const key of [...MASTER_KEYS, 'options']) {
      const ref = source[key]
      if (ref === null || ref === undefined || typeof ref.subscribe !== 'function') continue
      try {
        const off = ref.subscribe(() => {
          requestReconcile()
        })
        if (typeof off === 'function') {
          subscriptions.push(off)
        } else if (off !== null && typeof off === 'object' && typeof off.unsubscribe === 'function') {
          subscriptions.push(() => off.unsubscribe())
        }
      } catch (error) {
        reportError('failed to subscribe to config.' + key, error)
      }
    }

    requestReconcile()
  }

  return {
    name: PLUGIN_NAME,
    inject: ['slots'],
    apply,
  }
}

    return createOldUiRoot(require);
  },
});
