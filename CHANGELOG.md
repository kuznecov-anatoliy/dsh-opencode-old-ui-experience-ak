# Changelog

Все заметные изменения Пакета `dsh-opencode-old-ui-experience-ak` документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/); версионирование следует [Semantic Versioning](https://semver.org/lang/ru/).

## [Unreleased]

### Changed — documentation only

- Rewrote `README.md` as an English landing page and practical guide for an unofficial, independent community project (OpenCode-inspired styling only; not affiliated with or endorsed by OpenCode, Anomaly or DeepSeek): concise first screen, GitHub Release install and safety steps, implemented feature boundaries, dated comparison limited to documented upstream V1/V2 facts, declared vs independently observed verification environment, settings overview, limitations and FAQ.
- Added `docs/REFERENCE.md` (settings tables, feature boundaries, installation/upgrade notes, development, architecture and provenance) and `docs/RELEASING.md` (future-release accuracy and artifact checklist).
- Corrected disclosed behavior against the shipped code: the 0.1.3 task-card stale guard is partial (~2-second `createdAt` tolerance) and the click target is derived from the unfiltered catalog entry; tray/dot defaults can flash while DSH is focused; rollback draft restoration is an attempt, not a guarantee; the 71-test suite exercises basic tray-client dot reporting/cleanup, notify-bridge loopback fence/routes/queues/SSE delivery/heartbeat, and renderer/transport mount selection; it does not exercise the host flash scheduler, native rendering, or the real browser `dsh-notify` SSE/click transport; rewind cleanup is asynchronous and best-effort with an archive fallback. Scoped platform claims to Windows x64 DSH Desktop and kept the observed Russian-only form labels as a limitation.
- Recorded publisher-facing proposals: the proposed repository About/topics in `docs/RELEASING.md`, and a revised English `v0.1.3` release body pending outside the repository. **None was applied; no package metadata (`package.json`) or published GitHub metadata was changed by this entry.**
- No runtime, API, configuration, dependency, vendor, test or artifact behavior changed. The package version remains `0.1.3` (a patch over the unpublished local `0.1.2`); the `v0.1.3` tag and release assets are untouched.
- **Frozen artifact caveat.** The GitHub Release `v0.1.3` tarball was built before this cleanup. It still packages the older README and `package.json` description (including the overstated OpenCode V1 restoration claim) and an older CHANGELOG snapshot; those assets are intentionally not rewritten. Distributing corrected docs or metadata in a new tarball or through npm would require a new patch release later (for example `0.1.4`); no npm publication exists or is promised by this pass. Earlier released sections below are kept as originally written and may contain stronger historical wording.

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
