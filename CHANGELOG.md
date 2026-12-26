# Changelog

Все заметные изменения Пакета `dsh-opencode-old-ui-experience-ak` документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/); версионирование следует [Semantic Versioning](https://semver.org/lang/ru/).

Entries for `0.1.3` and earlier are historical records preserved as originally written. Some older wording was stronger than the behavior actually shipped; for the current package, the `0.1.4` entry below, the [README](README.md) and [docs/REFERENCE.md](docs/REFERENCE.md) are authoritative.

## [Unreleased]

_No unreleased changes._

## [0.1.4] - 2026-12-26

Patch release: corrected package metadata and packaged documentation, prepared as the first npm publication candidate. This is a packaging/documentation correctness patch, not a feature release. No runtime or browser behavior, API, configuration schema, dependency, vendor snapshot or generated client logic changed. The package version is synchronized in `package.json`, its test assertion and `THIRD_PARTY_NOTICES.md`.

### Changed

- **Package positioning corrected in published metadata.** The `package.json` description no longer claims to return an old OpenCode V1 interface. It now presents an unofficial, independent OpenCode-inspired UI bundle for DSH Desktop on Windows x64: a dark theme and a custom two-pane project/session sidebar inside DSH's collapsible sidebar, plus optional agent cards, notifications, subagent waiting, file drag and message rewind. It states that the project is not affiliated with or endorsed by OpenCode, Anomaly or DeepSeek. The package is not an OpenCode fork, plugin, port or upstream V1/V2 restoration.
- **Corrected documentation is now actually packaged.** The tarball carries the corrected English `README.md`, this refreshed `CHANGELOG.md`, and for the first time `docs/REFERENCE.md` and `docs/RELEASING.md`, both added to `package.json` `files`. Relative links from the packaged README into those two docs resolve inside the installed package. `src/`, `vendor/`, `scripts/` and `tests/` remain source-repository-only.
- **Current behavior boundaries restated, not fixed.** The `delegate_agent` task-card status guard remains partial: entries created within the roughly two-second tolerance can still be mistaken for this call's child, and the stale tests use entries 60–120 seconds old. Clicking still derives `canOpen` from the unfiltered catalog entry, not from the trust-checked child. Tray/dot defaults can flash while DSH is focused. Rollback only attempts to restore draft text through DSH's draft API. `messageRewind` is destructive and messages-only: the normal UI flow creates a truncated replacement and initiates asynchronous, best-effort cleanup of the original session log, with a possible archive fallback; deletion is not guaranteed, and workspace files and external effects are never restored or undone. Automated coverage still does not exercise the host tray scheduler/flash rules, native Windows rendering, or the real browser `dsh-notify` SSE/click transport. Only Windows x64 DSH Desktop 0.3.0-rc.5 is verified.
- **Frozen `v0.1.3` asset untouched.** The earlier GitHub Release tarball predates the docs cleanup and still contains the older README, `package.json` description and CHANGELOG snapshot with overstated wording. Those prior bytes are intentionally not rebuilt, replaced or reused for `0.1.4`. Earlier sections below are historical records, not descriptions of the current package.
- **Publication status.** On 2026-12-26 the npm registry had no published package and this release candidate had not been published, tagged or pushed. No npm installation is claimed or promised by this entry; publication is a separate gated action after final verification.

### Verification

- Build check with stock CLI Node v24.16.0: `node scripts/build-client.mjs --check` — `OK`; `lib/client.js` is byte-for-byte unchanged at 383,596 bytes, SHA-256 `fa49d690c7aa3c942152daa78cce3a23f98e69c1ee37d1d44c092fa5c84ce347`.
- Full suite on the 0.1.4 candidate through the installed DSH Desktop 0.3.0-rc.5 Electron executable in Node mode (embedded Node v24.22.3, Electron 44.11.5), `--test --test-concurrency=1`: 71 tests, 71 passed, 0 failed. The only test-source edit is the expected package-version assertion (`0.1.3` → `0.1.4`) in `tests/host-config.test.mjs`; no test was weakened or removed.
- Isolated install smoke: the newly packed `0.1.4` tarball was added with the installed DSH 0.3.0-rc.5 CLI into a fresh temporary `DSH_HOME` and profile whose `pnpm-workspace.yaml` already allowed `koffi@3.3.8` before the first add. pnpm 11.28.5 completed with exit 0; `dsh-opencode-old-ui-experience-ak` `0.1.4` was registered in `dsh.profile.bundles` and native `@koromix/koffi-win32-x64/win32_x64/koffi.node` was present. This is an install smoke only, not live GUI or native-notification QA.

## [0.1.3] - 2026-12-25

Patch-исправление поверх `0.1.2`: устранён MAJOR false-positive статуса `done` при stale join каталога.

### Fixed

- **Stale same-name/label каталогная запись больше не маскирует launch error.** Патч `delegate-agent-card-and-live-status` (manifest + `scripts/build-client.mjs`) теперь считает child↔call связь доказанной только если она относится к ЭТОМУ вызову: каталогная запись создана не раньше старта этого вызова (`createdAt >= callStart - 2s`), либо (когда `createdAt` недоступен) на блоке есть авторитетная activation-meta (`meta.name` / `meta.agent`). Голое совпадение имени/label со старой записью не считается наблюдением ребёнка.
- **Для `delegate_agent` fallback `args.agent` как preset изолирован только для wire-name `delegate_agent`** (не расширяет семантику чужих toolview).

### Changed

- `tests/client-task-agents.test.mjs` расширен кейсами: stale name reuse + launch error => failed (not done); stale label fallback + error => failed; отсутствие привязки + isError => failed; abort + живой ребёнок этого вызова (fresh createdAt, без activation meta) => running, затем terminal not failed.

### Packaging / verification

- `package.json` версия поднята до `0.1.3`; version-assert обновлён в `tests/host-config.test.mjs`.
- Документация/public metadata подготовлены для публичного кандидата без изменений runtime-логики продукта.
- В vendor snapshot `dsh-opencode-classic-sidebar` санитизирован только комментарий-пример локального Windows-пути (реальные username/имя папки заменены нейтральными плейсхолдерами; исполняемая логика не менялась). Локальная модификация раскрыта в `vendor/client/manifest.json` и `THIRD_PARTY_NOTICES.md`; `lib/client.js` пересобран штатной сборкой.
- Клиентский bundle пересобран детерминированно из raw-снимков (`npm run build:client`, `npm run build:client -- --check`).
- Профильные тесты: `tests/client-task-agents.test.mjs`, `tests/client-contract.test.mjs`, `tests/client-message-rewind.test.mjs`, `tests/host-message-rewind.test.mjs`, `tests/host-notify-bridge.test.mjs` — PASS (см. отчёт прогона).
- Тарбол собирается командой `npm pack` (локальный tarball, без публикации); размер и SHA-256 фиксируются в отчёте релиза.

## [0.1.2] - 2026-12-25

Локальное patch-исправление поверх `0.1.1`: rich card и правдивый статус для `delegate_agent` в UI task-agents. Контракт `messageRewind` messages-only из `0.1.1` сохранён без изменений.

### Fixed

- **`delegate_agent` получил rich card в том же UI, что и `task/subagent/subagent_fork/send_message`.** Генерируемый патч `delegate-agent-card-and-live-status` (manifest + `scripts/build-client.mjs`) регистрирует слот `tool.call.toolview` с ключом `delegate_agent` (тот же `Card`, тот же priority/locale), не меняя raw-sнимок `vendor/client/task-agents/client.js` (SHA-256 raw сохранён).
- **Тип агента для `delegate_agent` берётся из `args.agent` / `meta.agent`.** Для ping (`send_message`) семантика `args.agent` как целевого ребёнка сохранена; fallback на `meta.agent` используется только для non-ping вызовов.
- **Статус не становится ложно `failed` при Stop/abort родительского вызова, пока ребёнок жив.** Если tool-result родителя пришёл с `isError`, но дочерний агент наблюдается как живой (`entry`/active timing), карточка остаётся в рабочем состоянии; после завершения ребёнка используется наблюдаемый lifecycle (done/stopped по timing/entry), а не вечный running. Реальная ошибка запуска без наблюдаемого ребёнка остаётся `failed`.

### Changed

- **Манифест/сборка:** `vendor/client/manifest.json` объявляет `generatedPatches` для `task-agents` (`delegate-agent-card-and-live-status`); `scripts/build-client.mjs` применяет патч fail-closed (pre/post guards).
- **Версия пакета:** `0.1.2`. Старые артефакты `0.1.0`/`0.1.1` в `dist/` сохраняются.

### Notes

- Покрыт дефолтный wire-name `delegate_agent`. Если `agentDelegate.toolName` переименован в нестандартное значение, host-tool работает под новым именем, но статическая client-side регистрация карточки в этом релизе рассчитана на дефолт `delegate_agent`.
- `lib/client.js` пересобран детерминированно: `382262 bytes, sha256:28890f211e4c1ec0d9e66c28bcfd7f3890d53ace5ff23bef1d0ee8d5abcf3be1`. `npm run build:client -- --check` — OK.
- Проверки (Node v24.16.0, `node --test --test-concurrency=1`):
  - `tests/client-contract.test.mjs` — PASS (16 passed, 0 failed).
  - `tests/client-message-rewind.test.mjs` — PASS (6 passed, 0 failed).
  - `tests/client-task-agents.test.mjs` — PASS (9 passed, 0 failed, VM/bundle-based).
  - `tests/host-message-rewind.test.mjs` — PASS (10 passed, 0 failed).
  - `tests/host-notify-bridge.test.mjs` — PASS (7 passed, 0 failed).
  - `tests/form-settings.test.mjs`, `tests/host-composer.test.mjs`, `tests/host-config.test.mjs`, `tests/waiter-adapter.test.mjs` — не выполнены в этом окружении: helper-резолвер DSH runtime ищет `@deepseek-ai/schemastery` внутри `DSH_RUNTIME_MODULES`, но указанный runtime находится внутри `app.asar` и plain Node `existsSync` не видит пути внутри asar; waiter дополнительно требует `DSH_CORDIS_ENTRY`. Код/версии этих тестов не менялись (кроме version-assert в `host-config`, совместимого с 0.1.2).
- Упаковка: `npm pack --pack-destination dist` (prepack build:client --check OK) → `dist/dsh-opencode-old-ui-experience-ak-0.1.2.tgz` (240355 bytes, sha256: 902062ca4f2336a4301c91d64a1e554ce9b8b64ad567a5d6209f699c4df0482b). Существующие `dist/dsh-opencode-old-ui-experience-ak-0.1.0.tgz` и `dist/dsh-opencode-old-ui-experience-ak-0.1.1.tgz` сохранены.

## [0.1.1] - 2026-12-25

Локальное patch-исправление опасного поведения неопубликованной локальной `0.1.0` (установлена в профиле). Экспортируемый API/контракт пакета не менялся; изменён только пользовательский контракт `messageRewind`.

### Changed

- **`messageRewind` переведён на messages-only контракт (только переписка/диалог).** Обычный rewind возвращает исходный текст в composer; edit отправляет исправленный текст. Активный ход блокирует rewind; очистка старой сессии/fork после rewind сохранена.
- **Host enforcement:** `lib/host/message-rewind/index.js` больше не инжектит `workspaceChanges/webServer`; `inspect` возвращает только `{unfinished,queued}`; `execute` игнорирует любые `rewindFiles`/`withFiles`, не выполняет файловый restore и возвращает только `{sessionId,sourceSessionId}`. В `lib/host/message-rewind/rewind.js` удалена файловая diff-математика и сбор `records`/`workspace/changes`; осталась чистая диалоговая логика границы, команд и очереди.
- **Vendor/client UI message-rewind сделан явным локальным форком** upstream `dsh-message-rewind@1.7.5` (MIT, Copyright (c) 2026 xCube007): из UI удалены файловый список, галочка Restore file changes, файловые ошибки/предупреждения и запросы `rewindFiles/withFiles`. UI честно сообщает, что файлы на диске и внешние эффекты не изменяются.
- **Манифест/сборка снимков:** `vendor/client/manifest.json` помечает message-rewind как `locallyModified` с `localModifications` (id `messages-only-dialog-rewind`) и новым raw SHA-256 `61b38cb0395c41951256f7e8df0f2fe7f77bb97193698f8743d732483ff95ae8`; `scripts/build-client.mjs` валидирует `localModifications` и печатает в заголовке бандла `Local vendor modifications (snapshot bytes differ from upstream): ... dsh-message-rewind@1.7.5 snapshot:message-rewind/client.js local-modifications:messages-only-dialog-rewind`. Снимков теперь 8 неизменённых raw + 1 явно помеченный локальный форк message-rewind; generated patch `tray-clear-on-pagehide-only` для tray-flash сохранён.
- **Документация:** README/THIRD_PARTY_NOTICES/описание пакета обновлены под messages-only rewind, без обещаний восстановления файлов; явно указано, что штатный независимый core-сервис `@deepseek-ai/dsh-workspace-changes` может продолжать вести собственные записи сам по себе, а `messageRewind` от него не зависит, не вызывает его и не отключает.

### Removed

- **Удалён `lib/host/message-rewind/files.js`** и связанная с ним host-логика файлового restore из message-rewind.

### Tests

- Добавлены `tests/host-message-rewind.test.mjs` (9 тестов) и `tests/client-message-rewind.test.mjs` (6 тестов). Они исполняют реальный host-модуль против изолированного temp `$DSH_HOME`/workspace и реально собранный `lib/client.js` в VM с рендером UI и spy `fetch`: проверяются `rewindFiles:true` и отсутствие поля без файловых операций, неизменность байтов контрольных файлов, только диалоговый payload, edit/rollback/fork/очередь/команды, активный ход и недопустимые цели, отсутствие файлового UI и очистка child-сессии при ошибке.
- Проверка 2026-12-25: новые тесты на stock Node — **15/15 pass**; полный набор через Node-режим установленного DSH 0.3.0-rc.5 — **57/57 pass**; `node scripts/build-client.mjs --check` — OK: `lib/client.js` 381158 байт, SHA-256 `e5023b90fcc2474a743e6c67acb96ec97a9ee27d04b04ffb449e0c52bd312a29`.
- Изолированный smoke (отдельный temp `DSH_HOME`, профиль `web`, loopback): установка tgz 0.1.1 прошла, клиентский rewind-style смонтирован без файлового CSS/чекбокса, live-маршруты `inspect`/`execute` ответили ожидаемыми `missing-session`/`bad-action`; деструктивный откат на живой сессии не запускался.

## [0.1.0] - 2026-12-25

Первая версия Пакета, подготовленная к релизу. Публикация в GitHub и npm не выполнялась.

### Added

- **Единый npm-пакет-плагин** `dsh-opencode-old-ui-experience-ak` 0.1.0 для DSH 0.3.x (Windows Desktop): один патч-ряд `opencode-old-ui` в `cordis.patch.yml`, один host-root `lib/index.js` с `Config` и один клиентский бандл `lib/client.js`, монтирующие дочерние Cordis-плагины и снимающие их на лету.
- **Ядро без тумблеров (всегда включено):** классический сайдбар `dsh-opencode-classic-sidebar` 0.3.0 (плитки проектов, список сессий, дерево субагентов, маркеры внимания, pin/mark/archive/меню, представление архива, кнопки Plugins и Schedules в Windows caption strip, чипы баланса и квоты OpenCode Go) и тёмная тема `dsh-opencode-theme` 0.1.2.
- **Восемь мастер-тумблеров, все по умолчанию включены:** `taskAgents` (инструмент `task` с зафиксированным именем и inline-карточки субагентов), `rightbarPin` (панель Files справа при входе), `compactButton` (кнопка `/compact` в composer), `notifications` (мигание трея/панели задач первично, тосты вторичны), `waitForSubagent` (единое ожидание субагента), `agentDelegate` (инструмент `delegate_agent` по пресетам DSH, провайдер `spawn`), `fileDrag` (перетаскивание файлов в composer, режимы chip/attachment/mention), `messageRewind` (редактирование и откат сообщений с восстановлением файлов; деструктивно).
- **Уведомления как одна фича:** мигание трея и панели задач (`dsh-tray-flash` 0.5.2, `maxFlashSeconds:1800` по умолчанию) работает независимо от тостов; подтумблер `showToasts` (по умолчанию включён) и ровно один движок тостов: основной `dsh-notify` 0.2.0 (тёмный баннер DSH, Центр уведомлений Windows, SSE-транспорт и клик, открывающий сессию) или альтернативный локально модифицированный `dsh-desktop-notifications` 1.0.0 (`notifyComplete:false` по умолчанию, Electron либо PowerShell-WPF). Движки взаимоисключающи: старый снимается до монтирования нового. Клиент tray-flash монтируется через адаптер с расширенным `inject` (`uiSession.sessionStatus`), чтобы переживать OFF→ON; адаптер также очищает устаревшие dots при client-only dispose/HMR (см. «Fixed»).
- **`notify-bridge`** — собственный loopback-мост для альтернативного движка тостов: маркер `%TEMP%\dsh-notify-link.json`, приём клика баннера на `/__dsh-notify-link/open` и `/__dsh-notify/open`, совместимые маршруты `/__dsh-notify*` (SSE `/events`, очередь `/pending`, `/locale`, `/beacon`, `/state`) для того же клиентского транспорта `dsh-notify`; благодаря этому клик по баннеру должен открывать сессию. Общий heartbeat раз в 20 с шлёт активным SSE-потокам `: ping` (keep-alive) и в том же тике восстанавливает пропавший маркер — паритет с heartbeat оригинального `dsh-notify`.
- **Единый адаптер ожидания `waitForSubagent`** (`lib/host/waiter/index.js`): один слушатель `tools/execute` для `task`, `subagent`, `subagent_fork` и `delegate_agent`; при ON удерживает возврат до завершения локального ребёнка и (по настройке) его потомков, при OFF все вызовы асинхронны; внутренние `wait`/`waitSubagent` у `task-agents` принудительно выключены. Имя `task` зафиксировано, `agentDelegate.toolName` редактируется и учитывается адаптером. Тонкие настройки: `maxWaitMs` (0 — бесконечно), `waitForDescendants`, `tools`, `pollIntervalMs`. Ожидание не отменяет ребёнка; внешние provider-инструменты и workflow/agent-team не покрываются. Диагностические ветки `listDescendants()` обрабатываются явно: ветка с живым работающим агентом ожидается, неизвестная ветка без работающего агента приводит к fail-open с предупреждением, а не к вечному ожиданию.
- **Собственная форма настроек** в Plugin Manager (слот `plugins.row.config`): восемь мастер-тумблеров сверху применяются сразу; 78 тонких полей в сворачиваемых группах (Task-агенты, Уведомления из четырёх подгрупп, Ожидание субагента, Агент-делегат), из них 75 редактируемых. Фиксированы и показаны неактивными: `taskAgents.toolName` (всегда `task`, только чтение; ручные значения в YAML игнорируются host-ом), `taskAgents.wait` и `waitSubagent` (управляет мастер `waitForSubagent`); `agentDelegate.toolName` остаётся редактируемым. Есть черновик с валидацией, кнопки «Сохранить» и «Сбросить». Изменения сохраняются в профильный `cordis.patch.yml` и применяются live, без перезапуска DSH. Контракт v0.1.0 — только объявленные в схеме поля: неизвестные вложенные ключи могут показываться generic-контролами, но runtime `SettingsForms` отбрасывает их при сохранении, и их сохранение не обещается.
- **Вендоринг девяти клиентских и сопутствующих host-половин:** `dsh-opencode-classic-sidebar` 0.3.0, `dsh-opencode-theme` 0.1.2, `dsh-opencode-task-agents` 0.2.3, `dsh-rightbar-pin` 0.1.0, `dsh-compact-button` 0.1.0, `dsh-notify` 0.2.0, `dsh-tray-flash` 0.5.2, `dsh-file-drag` 0.4.1, `dsh-message-rewind` 1.7.5; также `dsh-agent-delegate` 0.1.0 и альтернативный `dsh-desktop-notifications` 1.0.0. Клиентские снимки сохранены как raw с SHA-256 в `vendor/client/manifest.json`; у task-agents и agent-delegate в host-копиях уточнены только model-facing описания инструментов, чтобы они нейтрально говорили о wait-политике.
- **Детерминированная сборка и защита от устаревшего бандла:** `npm run build:client` (`scripts/build-client.mjs`) собирает `lib/client.js` из девяти raw-снимков и авторских `src/client/root.js`/`settings-form.js`, проверяет SHA-256 манифеста и применяет объявленные поведенческие патчи (`generatedPatches`). Первый такой патч — `tray-clear-on-pagehide-only` для клиента tray-flash: `clearOnUnload()` перенесён из cleanup в обработчик `pagehide`, чтобы при выключенных уведомлениях не отправлять `DELETE` на уже снятый маршрут `/__tray-flash/dots` и не получать 405. Патч проверяется fail-closed: до и после применения во всём снимке должны быть ровно 2 вхождения идентификатора `clearOnUnload` (1 объявление функции + 1 вызов), а единственный вызов после патча обязан находиться в `pagehide`-обработчике; любое расхождение останавливает сборку. Raw-снимок и его SHA-256 не изменяются. `prepack` запускает `node scripts/build-client.mjs --check`, поэтому `npm pack` не упакует устаревший `lib/client.js`. Добавлен `.gitattributes`: `* text=auto eol=lf`, `vendor/client/** -text`, `lib/client.js -text`.
- **Зависимости и воспроизводимость:** нативный модуль `koffi` зафиксирован точным pin `3.3.8` (без диапазона) — для совместимости с уже разрешённой `koffi@3.3.8` в боевом desktop-профиле. Pin проверен в чистом изолированном профиле: без `allowBuilds` первый `add` падает с exit 1 `ERR_PNPM_IGNORED_BUILDS: Ignored build scripts: koffi@3.3.8` (зависимость записывается, native `koffi.node` отсутствует, bundle не зарегистрирован); с `allowBuilds: koffi@3.3.8: true`, заданным в `pnpm-workspace.yaml` профиля **до первого `add`**, установка проходит с exit 0, native `@koromix/koffi-win32-x64/win32_x64/koffi.node` установлен, пакет появляется в `dsh.profile.bundles`. Повтор того же `add` после неудачной попытки может вернуть exit 0 без регистрации bundle — надёжно пересоздать чистый профиль/`DSH_HOME` или добавить bundle вручную. Runtime-peer'ы `@deepseek-ai/schemastery` и `@deepseek-ai/dsh-tools` предоставляются установленным DSH. `devDependencies` нет.
- **Документация и лицензирование:** `README.md` (возможности, установка в тестовый профиль с `allowBuilds` до первого `add`, рекомендации по миграции desktop-профиля, разработка и сборка, включая `prepack` и особенность запуска тестов Node-режимом DSH, архитектура, ограничения), этот `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md` с перечнем компонентов, copyright-строками, семью изменёнными host-файлами, декларированным клиентским патчем и полным текстом MIT; `LICENSE` (MIT, Copyright (c) 2026 Anatoliy Kuznetsov).
- **Автоматические проверки:** наборы `node:test` для контракта клиентского бандла (включая регрессию tray remount, lifecycle очистки dots при OFF/HMR/pagehide и fail-closed guard генератора), формы настроек (фиксированные поля, generic-контролы), host-композитора, схемы конфигурации, `notify-bridge` (включая heartbeat) и адаптера ожидания на реальном Cordis (включая диагностические ветки); команда `node scripts/build-client.mjs --check`.

### Fixed

- **D1 — падение tray-клиента при повторном включении уведомлений (исправлено до релиза).** В Cordis rc.5 вложенный сервис `uiSession.sessionStatus` недоступен без явного `inject`, а вендор объявлял только `['uiSession']`: после OFF→ON `apply` падал, и в консоль шёл поток ошибок. Клиентский композитор монтирует tray-flash через адаптер с `inject: ['uiSession', 'uiSession.sessionStatus']`; `generatedPatches` переносит `clearOnUnload()` в `pagehide`. Финальная проверка в web-GUI подтвердила два полных цикла OFF→ON уведомлений и остальную матрицу с **0 ошибок и 0 предупреждений** в консоли (D1-циклы проходят).
- **Устаревшие точки внимания tray при client-only dispose/HMR.** Когда клиентский плагин снимается/HMR-перезагружается, а мастер `notifications` ещё включён и host tray жив, адаптер в `src/client/root.js` best-effort отправляет совместимый `DELETE /__tray-flash/dots` с `keepalive:true` и same-origin credentials, чтобы старые counts не оставались `live` до `dotsStaleSeconds`. При `notifications:false` (master-ref уже `false`) `DELETE` не отправляется, поэтому 405 из cleanup вендора исключён. При реальном уходе страницы (`pagehide`) вендорный обработчик отправляет один `DELETE`, а адаптер дедуплицирует по флагу `pageHidden` и второй запрос не шлёт.

**Финальная проверка перед релизом.** Web-GUI (DSH 0.3.0-rc.5) финальной сборки подтверждён QA: консоль — 0 ошибок и 0 предупреждений, D1-циклы проходят, мастера, тонкие настройки, форма и состав (shape) финального артефакта проверены; автотесты и `--check` проходят. Стабильный артефакт сборки: `lib/client.js` — **386 787 байт**, SHA-256 `8c004a7fd888e45328e609b8ea9ac7a3bd8860edb462d3f8019bb877e3b371c1`. Итоговый архив собирается командой `npm pack` (39 файлов), проходит проверку `prepack` и QA; его размер и SHA-256 в документации намеренно не фиксируются, поскольку архив включает эти же файлы и пересобирается после правки документации. **Native-часть Windows — реальные тосты, клик по ним, физическое мигание трея/панели задач и иконка — вручную на рабочем столе не проверялась.** Публикация в GitHub и npm не выполнялась.
