# Third-Party Notices / Уведомления о сторонних компонентах

Настоящий документ относится к npm-пакету **`dsh-opencode-old-ui-experience-ak`** версии **0.1.5** (далее — «Пакет»). Он перечисляет компоненты, включённые в Пакет, их авторов и правообладателей, применённые лицензии и изменения, внесённые при вендоринге. Пакет распространяется под лицензией MIT; полный текст MIT приведён в разделе 5 и применяется к каждому перечисленному компоненту вместе с его copyright-строкой.

## 1. Собственный пакет

| | |
|---|---|
| Пакет | `dsh-opencode-old-ui-experience-ak` 0.1.5 |
| Лицензия | MIT |
| Copyright | Copyright (c) 2026 Anatoliy Kuznetsov |
| Полный текст | файл [`LICENSE`](LICENSE) в корне Пакета |

Авторскими частями Пакета (не вендорными) являются, в частности: `lib/index.js` (host-root), `lib/config.js` (схема настроек), `lib/host/waiter/index.js` (единый адаптер ожидания), `lib/host/notify-bridge/index.js` (мост для альтернативного движка тостов), `src/client/root.js` (клиентский композитор), `src/client/settings-form.js` (форма настроек) и `scripts/build-client.mjs` (сборка клиентского бандла). Они распространяются под MIT с copyright-строкой Пакета.

## 2. Авторские компоненты проекта (Anatoliy Kuznetsov / kuznecov-anatoliy)

Следующие компоненты созданы автором Пакета и включены в него как вендорные host- и/или клиентские половины. Для первых трёх и для `dsh-compact-button` в исходных репозиториях есть файл `LICENSE` с copyright-строкой `Copyright (c) 2026 kuznecov-anatoliy`. Для остальных исходные пакеты были `private` без файла `LICENSE`; авторство и согласие на лицензию MIT подтверждены автором (Anatoliy Kuznetsov) явно. Чужие copyright-строки для этих компонентов не заявляются.

| Компонент и версия | Автор / происхождение | Copyright | Лицензия и подтверждение |
|---|---|---|---|
| `dsh-opencode-classic-sidebar` 0.3.0 | Anatoliy Kuznetsov; проект `kuznecov-anatoliy/dsh-opencode-classic-sidebar` | Copyright (c) 2026 kuznecov-anatoliy | MIT; файл `LICENSE` в исходнике, поле `license: MIT` в `package.json` |
| `dsh-opencode-theme` 0.1.2 | Anatoliy Kuznetsov; проект `kuznecov-anatoliy/dsh-opencode-theme` | Copyright (c) 2026 kuznecov-anatoliy | MIT; файл `LICENSE` в исходнике, поле `license: MIT` в `package.json` |
| `dsh-opencode-task-agents` 0.2.3 | Anatoliy Kuznetsov; проект `kuznecov-anatoliy/dsh-opencode-task-agents` | Copyright (c) 2026 kuznecov-anatoliy | MIT; файл `LICENSE` в исходнике, поле `license: MIT` в `package.json` |
| `dsh-rightbar-pin` 0.1.0 | Anatoliy Kuznetsov; исходный пакет `private`, без git-репозитория | © 2026 Anatoliy Kuznetsov — авторство подтверждено автором; явной copyright-строки в исходнике не было | В исходном `package.json` поле `license` отсутствовало, файла `LICENSE` не было; автор подтвердил авторство и распространение под MIT |
| `dsh-compact-button` 0.1.0 | Anatoliy Kuznetsov; исходный пакет `private` | Copyright (c) 2026 kuznecov-anatoliy | MIT; файл `LICENSE` в исходнике, поле `license: MIT` в `package.json` |
| `dsh-notify` 0.2.0 | Anatoliy Kuznetsov; исходный пакет `private`, без git-репозитория | © 2026 Anatoliy Kuznetsov — авторство подтверждено автором; явной copyright-строки в исходнике не было | В исходном `package.json` указано `license: MIT`; файла `LICENSE` в исходнике не было; авторство и MIT подтверждены автором |
| `dsh-wait-subagent` 0.1.0 (исходное имя `@local/dsh-wait-subagent`) | Anatoliy Kuznetsov; исходный пакет `private`, без git-репозитория; **исходный код не вендорится** | © 2026 Anatoliy Kuznetsov — авторство подтверждено автором; copyright-строки не было | В исходном `package.json` не было поля `license` и файла `LICENSE`; автор подтвердил авторство и MIT. Наш `lib/host/waiter/index.js` — авторское развитие идеи, а не копия исходного файла |
| `dsh-agent-delegate` 0.1.0 (исходное имя `@local/dsh-agent-delegate`) | Anatoliy Kuznetsov; исходный пакет `private`, без git-репозитория | © 2026 Anatoliy Kuznetsov — авторство подтверждено автором; copyright-строки не было | В исходном `package.json` не было поля `license` и файла `LICENSE`; автор подтвердил авторство и MIT |

## 3. Внешние компоненты

| Компонент и версия | Автор / источник | Copyright (из файла `LICENSE` источника) | Лицензия |
|---|---|---|---|
| `dsh-file-drag` 0.4.1 | Jiayu REN (JiayuREN1127), https://github.com/JiayuREN1127/dsh-file-drag; снимок установлен из GitHub-архива ветки `main` (не из npm-registry) | Copyright (c) 2026 Jiayu REN | MIT; файл `LICENSE` в источнике |
| `dsh-message-rewind` 1.7.5 | xCube007, https://github.com/xCube007/dsh-message-rewind | Copyright (c) 2026 xCube007 | MIT; файл `LICENSE` в источнике |
| `dsh-tray-flash` 0.5.2 | проект `xymy666/dsh-tray-flash`, https://github.com/xymy666/dsh-tray-flash | Copyright (c) 2026 dsh-tray-flash contributors | MIT; файл `LICENSE` в источнике |
| `dsh-desktop-notifications` 1.0.0 | FANLS05, https://github.com/FANLS05/dsh-desktop-notifications; вендорится **локально модифицированный снимок** из профиля пользователя, а не чистый upstream-релиз | Copyright (c) 2026 FANLS05 | MIT; файл `LICENSE` в источнике |

## 4. Что именно вендорено и что изменено

Клиентские половины девяти плагинов лежат в `vendor/client/` как локальные снимки; их SHA-256 зафиксированы в `vendor/client/manifest.json` (файл исходного репозитория, в npm-архив не входит) и проверяются при сборке. Шесть снимков остаются неизменёнными относительно исходных снимков (raw); три снимка локально модифицированы и явно помечены в манифесте (`locallyModified` + `localModifications`): `dsh-message-rewind` — локальный форк (messages-only), `dsh-opencode-classic-sidebar` — только санитаризация комментария-примера пути (исполняемая логика не изменялась), `dsh-file-drag` — адаптация чтения `workspaceFiles.readBytes` к DSH 0.4 с fallback для 0.3 и абсолютным путём в drag-payload. При сборке `lib/client.js` генератор применяет к встраиваемой копии объявленные в манифесте поведенческие патчи (`generatedPatches`) и заменяет ровно один вызов регистрации `window.__ModuleLoader__.load(` на внутренний `__dshRegister(`; генератор не редактирует файлы в `vendor/client/`. Ниже перечислены host-файлы и фактические изменения, внесённые при вендоринге по сравнению с исходными файлами (проверено побайтовым сравнением и SHA-256).

Из проверенных host-файлов вендоров при вендоринге затронуты **10** файлов (раздел 4.2): 9 изменены и 1 удалён (`files.js` у message-rewind); остальные host-файлы вендоров перенесены побайтово (раздел 4.1). Отдельно в генерируемом клиентском бандле есть декларированные поведенческие патчи для `dsh-tray-flash` и `dsh-opencode-task-agents` (раздел 4.3): они меняют только встраиваемые копии, raw-снимки и их SHA-256 не изменяются. Локально модифицированные vendor/client snapshots `dsh-message-rewind`, `dsh-opencode-classic-sidebar` и `dsh-file-drag` описаны отдельно в разделе 4.4.

### 4.1. Файлы, перенесённые без изменений

- **`dsh-opencode-classic-sidebar` 0.3.0** — `lib/host/classic-sidebar/index.js` побайтово совпадает с исходным `index.js`; `vendor/client/classic-sidebar/client.js` — локально модифицированный снимок исходного `client.js` (только санитаризация комментария-примера локального Windows-пути: реальные username/имя папки заменены нейтральными плейсхолдерами; исполняемая логика не изменялась; SHA-256 фиксируется в `vendor/client/manifest.json`, см. 4.4).
- **`dsh-opencode-theme` 0.1.2** — в Пакет входит только клиентская половина: `vendor/client/theme/client.js` — raw-снимок исходного `client.js`. Host-заглушка темы не переносилась.
- **`dsh-rightbar-pin` 0.1.0** — `vendor/client/rightbar-pin/client.js` — raw-снимок исходного `client.js`; host-заглушка не переносилась.
- **`dsh-compact-button` 0.1.0** — `vendor/client/compact-button/client.js` — raw-снимок исходного `client.js`; host-заглушка не переносилась.
- **`dsh-tray-flash` 0.5.2** — без изменений перенесены host-файлы `lib/host/tray-flash/lib/index.js`, `lib/host/tray-flash/src/attention.mjs`, `dots.mjs`, `koffi-loader.mjs`, `options.mjs`, `selftest-route.mjs`, `tray.mjs`, `win32.mjs`, а также `lib/host/tray-flash/assets/blank.ico` (все побайтово совпадают с установленным исходным пакетом). `vendor/client/tray-flash/client.js` — неизменённый raw-снимок `lib/client.js`; поведенческий патч применяется только к его копии в генерируемом `lib/client.js` (см. 4.3).
- **`dsh-file-drag` 0.4.1** — в Пакет входит только клиентская половина: `vendor/client/file-drag/client.js` — локально модифицированный снимок установленного `lib/client.js` (адаптация WorkspaceLocation/fallback, см. 4.4; SHA-256 в манифесте относится именно к локальным байтам). No-op host-половина вендора не переносилась.
- **`dsh-desktop-notifications` 1.0.0** — `lib/host/desktop-notifications/lib/popup.ps1` побайтово совпадает с локальным снимком профиля. Остальные host-файлы этого компонента изменены при вендоринге (см. 4.2).
- **`dsh-wait-subagent` 0.1.0** — исходный `index.js` не вендорится и не распространяется в Пакете; его место занимает наш авторский `lib/host/waiter/index.js`.
- **`dsh-notify` 0.2.0** — без изменений перенесены `lib/host/notify/lib/notify.js`, `lib/host/notify/lib/toast.ps1`, `lib/host/notify/lib/popup.ps1`, `lib/host/notify/locale/en.json`, `locale/notify.en.json`, `locale/notify.ru.json`, `locale/ru.json` и raw-снимок `vendor/client/notify/client.js`. Изменены только `index.js` и `impl.js` (см. 4.2).

### 4.2. Host-файлы, изменённые/удалённые при вендоринге (10 файлов: 9 изменённых, 1 удалённый)

**`dsh-opencode-task-agents` 0.2.3** (Copyright (c) 2026 kuznecov-anatoliy, MIT):

- `lib/host/task-agents/index.js` — изменена только model-facing строка описания инструмента `task` (около строки 231). Прежняя формулировка «with wait enabled the parent continues only after the child finishes» заменена на нейтральную: инструмент запускает субагента и возвращает имя активации (`activation name`); немедленно ли вызывающий получает управление или ждёт завершения ребёнка, определяется активной wait-политикой (обёрткой инструмента или вызывающим), а не самим инструментом. Логика выполнения, схема и регистрация инструмента не менялись.

**`dsh-agent-delegate` 0.1.0** (© 2026 Anatoliy Kuznetsov, MIT):

- `lib/host/agent-delegate/index.js` — изменена только model-facing строка описания инструмента `delegate_agent` (около строки 87). Убраны формулировки «immediately returns» и «completion notice arrives later»; теперь описание говорит, что инструмент возвращает имя активации (`activation name`), а немедленный возврат или ожидание завершения ребёнка определяется активной wait-политикой; для продолжения всё ещё работающего ребёнка предлагается `send_message`. Логика выполнения, схема и регистрация инструмента не менялись.

**`dsh-message-rewind` 1.7.5** (Copyright (c) 2026 xCube007, MIT; локальный форк поведения в рамках Пакета):

- `lib/host/message-rewind/index.js` — изменён под messages-only контракт: inject ограничен `sessionController/sessionQuery/workspaceController/connection` (без `workspaceChanges/webServer`); `inspect` возвращает только `{unfinished,queued}`; `execute` не читает и не обрабатывает флаги `rewindFiles`/`withFiles`, не выполняет файловый restore и возвращает только `{sessionId,sourceSessionId}`; fork/очистка старой сессии сохранены. В 0.1.5 внутри `purge` вызов `workspace/session-stop` дополнен `sessionIds: [sessionId]` для DSH 0.4 при сохранении legacy-поля `sessionId`; это единственное изменение данного host-файла поверх снимка messages-only.
- `lib/host/message-rewind/rewind.js` — удалена файловая математика (`inversePatch`, `textSide`, `terminated`) и сбор `records`/`workspace/changes` из `prepareCut`; осталась чистая диалоговая логика `prepareCut`, `commandSeq`, `pendingInbox`, `userError` (граница ветки, команды, очередь).
- `lib/host/message-rewind/files.js` — **удалён** (вместе с host-логикой файлового restore для message-rewind).

**`dsh-notify` 0.2.0** (© 2026 Anatoliy Kuznetsov, MIT; авторство и MIT подтверждены автором):

- `lib/host/notify/index.js` — динамический cache-busting-импорт `impl.js?v=...` заменён на статический `import * as impl from './impl.js'`; комментарии и пояснения к экспортам обновлены под единый бандл. Экспорты `name`, `inject`, `apply`, `Config`, `notifyTest` сохранены.
- `lib/host/notify/impl.js` — динамический импорт `lib/notify.js?v=...` заменён на статический `import * as notify from './lib/notify.js'`; добавлена константа `CLIENT_ID = 'dsh-opencode-old-ui-experience-ak'`; диагностика перезагрузки/состояния (`clientPath`, `rebuilt`, `hasSelf`) переведена с идентификатора `'dsh-notify'` на `CLIENT_ID`, потому что клиент теперь живёт в едином клиентском модуле Пакета.

**`dsh-desktop-notifications` 1.0.0** (Copyright (c) 2026 FANLS05, MIT; локально модифицированный снимок; изменения вендоринга внесены в рамках Пакета):

- `lib/host/desktop-notifications/lib/index.js` — динамический импорт `impl.js?v=...` заменён на статический `import * as impl from './impl.js'`; комментарии обновлены; экспорты `name`, `apply`, `notifyTest`, `Config` сохранены.
- `lib/host/desktop-notifications/lib/impl.js` — добавлена функция `profileDirectory()` (определяет каталог профиля по `DSH_PROFILE_DIR`, `DSH_PROFILE`+`DSH_HOME` или по расположению установленного Пакета) и передача `DSH_NOTIFY_PROFILE_DIR` в окружение дочернего процесса PowerShell, запускающего `toast.ps1`.
- `lib/host/desktop-notifications/lib/toast.ps1` — (1) каталог словарей локали теперь указывает на поставляемый рядом `lib/host/notify/locale` вместо отсутствующего пути старого профиля; (2) корень профиля определяется из `DSH_NOTIFY_PROFILE_DIR`/`DSH_PROFILE_DIR` или `DSH_HOME`+`DSH_PROFILE`, а старая схема из трёх `Split-Path` оставлена только как проверяемый fallback; (3) тема баннера берётся из живого маркера (`theme`), который публикует мост, с откатом на файл профиля.

Локальный снимок `dsh-desktop-notifications` уже отличался от upstream 1.0.0 до вендоринга (в частности, русскоязычными подписями/сообщениями и составом файлов); эти более ранние отличия относятся к самому локальному снимку и не перечисляются здесь как изменения, внесённые нашей командой. Файл `toast.ps1.orig` и скрипты разработки в Пакет не переносились. Наш `lib/host/notify-bridge/index.js` — отдельный авторский компонент Пакета, а не изменённый код FANLS05. Его SSE-heartbeat каждые 20 секунд шлёт активным потокам комментарий `: ping` (keep-alive) и восстанавливает отсутствующий временный маркер — паритет с heartbeat оригинального host `dsh-notify`.

### 4.3. Поведенческие патчи в генерируемом клиентском бандле (raw-снимки не изменены)

- **`dsh-tray-flash` 0.5.2** (Copyright (c) 2026 dsh-tray-flash contributors, MIT). Raw-файл `vendor/client/tray-flash/client.js` не изменён и совпадает с исходным `lib/client.js` и SHA-256 в манифесте. В генерируемом `lib/client.js` генератор по декларации `generatedPatches` (`id: tray-clear-on-pagehide-only`) применяет к встраиваемой копии один поведенческий патч: вызов `clearOnUnload()` перенесён из cleanup плагина в отдельный обработчик `pagehide` (`clearOnPageHide = () => clearOnUnload()`). Причина: при выключенных уведомлениях host уже снимает маршрут `/__tray-flash/dots`, и прежний вендорный `DELETE` из cleanup давал 405 в консоли; теперь cleanup при `notifications:false` `DELETE` не отправляет, а при реальном уходе страницы `pagehide` отправляет один `DELETE`. Патч проверяется fail-closed: до и после применения во всём тексте снимка должны быть ровно 2 вхождения идентификатора `clearOnUnload` (1 объявление `function clearOnUnload(` + 1 вызов), и после патча единственный вызов обязан быть в `pagehide`-обработчике; при расхождении сборка останавливается. Модифицированный производный код остаётся под MIT; copyright и лицензия dsh-tray-flash contributors сохранены.
- **Адаптер tray-flash** — в авторском `src/client/root.js` (не в raw-снимке вендора): клиент tray-flash монтируется через адаптер с `inject: ['uiSession', 'uiSession.sessionStatus']` вместо объявленного вендором `['uiSession']`, чтобы вложенный сервис был доступен и при повторном монтировании после OFF→ON. Адаптер также выполняет очистку устаревших точек при client-only dispose/HMR: если мастер `notifications` ещё включён и host tray жив, он best-effort отправляет совместимый `DELETE /__tray-flash/dots` с `keepalive:true` и same-origin credentials, чтобы старые counts не оставались `live` до `dotsStaleSeconds`. При `notifications:false` `DELETE` не отправляется; при `pagehide` вендорный обработчик отправляет один `DELETE`, а адаптер дедуплицирует по флагу `pageHidden`. Это авторская обёртка Пакета; файл `vendor/client/tray-flash/client.js` не изменяется.

- **`dsh-opencode-task-agents` 0.2.3** (Copyright (c) 2026 kuznecov-anatoliy, MIT). Raw-файл `vendor/client/task-agents/client.js` не изменён и совпадает с исходным `client.js` и SHA-256 в манифесте. В генерируемом `lib/client.js` генератор по декларации `generatedPatches` (`id: delegate-agent-card-and-live-status`) применяет к встраиваемой копии патч: регистрирует тот же `Card` под wire-ключом `delegate_agent` (дефолтный tool name host-инструмента `delegate_agent`), читает тип агента из `args.agent`/`meta.agent` для non-ping вызовов (не ломая `send_message`, где `agent` — целевой ребёнок), и подавляет ложный `failed` только когда ошибка tool-result родителя совпадает с живым или уже наблюдавшимся ребёнком (`entry`/`timing`). Реальная ошибка запуска без наблюдаемого ребёнка остаётся `failed`. Патч проверяется fail-closed pre/post guards. Модифицированный производный код остаётся под MIT; copyright и лицензия kuznecov-anatoliy сохранены.

Другие raw-снимки, кроме `tray-flash` и `task-agents`, не имеют объявленных поведенческих патчей; локально модифицированные снимки `message-rewind`, `classic-sidebar` и `file-drag` перечислены в 4.4. В остальных встраиваемых копиях при сборке лишь заменяется вызов регистрации на `__dshRegister(`.

### 4.4. Локально модифицированные vendor/client snapshots

- **`dsh-message-rewind` 1.7.5** (Copyright (c) 2026 xCube007, MIT). Файл снимка `vendor/client/message-rewind/client.js` является явным локальным форком upstream-снимка: его байты отличаются от upstream snapshot (`vendor/client/manifest.json` фиксирует SHA-256 `61b38cb0395c41951256f7e8df0f2fe7f77bb97193698f8743d732483ff95ae8`) и помечены `locallyModified: true` и `localModifications` с id `messages-only-dialog-rewind`. Генератор (`scripts/build-client.mjs`) валидирует `localModifications` и печатает в заголовке собранного бандла локальные модификации vendor-снимков.
- **Что изменено в snapshot message-rewind:** удалены файловый список, галочка «Restore file changes», файловые ошибки/предупреждения и запросы `rewindFiles`/`withFiles`; rewind/edit работает только с перепиской (messages-only). UI честно сообщает, что файлы на диске и внешние эффекты не изменяются.
- **Что сохранено (message-rewind):** исходная MIT-лицензия и copyright `Copyright (c) 2026 xCube007`; атрибуция upstream-компонента сохранена в этом документе и в тексте лицензии (раздел 5).

- **`dsh-opencode-classic-sidebar` 0.3.0** (Copyright (c) 2026 kuznecov-anatoliy, MIT). Файл снимка `vendor/client/classic-sidebar/client.js` локально модифицирован только для санитаризации комментария-примера пути: реальные username/имя локальной папки заменены нейтральными плейсхолдерами. Исполняемая логика, поведение, сигнатуры и runtime-код не изменялись. Снимок помечен в `vendor/client/manifest.json` как `locallyModified: true` с `localModifications` id `sanitize-comment-path-example`; SHA-256 снимка обновлён в манифесте и проверяется сборкой.
- **Что сохранено (classic-sidebar):** исходная MIT-лицензия и copyright `Copyright (c) 2026 kuznecov-anatoliy`; атрибуция upstream-компонента сохранена в этом документе и в тексте лицензии (раздел 5).

- **`dsh-file-drag` 0.4.1** (Copyright (c) 2026 Jiayu REN, MIT). Файл снимка `vendor/client/file-drag/client.js` локально модифицирован в пакете 0.1.5 для адаптации к DSH 0.4: исходный SHA-256 upstream-снимка заменён в `vendor/client/manifest.json` на SHA-256 локальных байтов `12caa791b5b9af05a2f2579bdc0113b07a9f6c91b69530c52070b02f16758a00`; снимок помечен `locallyModified: true` с id `workspace-location-and-compat-read`. Добавлены `absolutePathFor` и `readBytesCompat`: при перетаскивании payload содержит `absolutePath` из `data-files-path`; чтение сначала вызывает новый контракт DSH 0.4 `readBytes(sessionId, { path: absolutePath }, {})`, а при исключении или не-`ok` результате — прежний `readBytes(sessionId, relativePath, {})`; `dropAsCard` и `diagnose` используют этот адаптер. Остальная логика drag/chip/mention/settings не менялась. Само изменение является производной работой под MIT; copyright и лицензия автора сохранены.
- **Что сохранено (file-drag):** исходная MIT-лицензия и copyright `Copyright (c) 2026 Jiayu REN`; атрибуция внешнего компонента сохранена в этом документе и в тексте лицензии (раздел 5).

## 5. Copyright-строки и полный текст лицензии MIT

### 5.1. Сводка copyright-строк

- `dsh-opencode-old-ui-experience-ak` — **Copyright (c) 2026 Anatoliy Kuznetsov**
- `dsh-opencode-classic-sidebar`, `dsh-opencode-theme`, `dsh-opencode-task-agents`, `dsh-compact-button` — **Copyright (c) 2026 kuznecov-anatoliy**
- `dsh-notify`, `dsh-rightbar-pin`, `dsh-wait-subagent` (наше развитие), `dsh-agent-delegate` — **© 2026 Anatoliy Kuznetsov** (подтверждено автором; явных copyright-строк в исходных private-файлах не было)
- `dsh-file-drag` — **Copyright (c) 2026 Jiayu REN**
- `dsh-message-rewind` — **Copyright (c) 2026 xCube007**
- `dsh-tray-flash` — **Copyright (c) 2026 dsh-tray-flash contributors**
- `dsh-desktop-notifications` — **Copyright (c) 2026 FANLS05**

### 5.2. Текст лицензии MIT

Следующий текст применяется к каждому из перечисленных выше компонентов вместе с соответствующей copyright-строкой; для собственного Пакета он также воспроизведён в файле [`LICENSE`](LICENSE).

```text
MIT License

Copyright (c) 2026 Anatoliy Kuznetsov
Copyright (c) 2026 kuznecov-anatoliy
Copyright (c) 2026 Jiayu REN
Copyright (c) 2026 xCube007
Copyright (c) 2026 dsh-tray-flash contributors
Copyright (c) 2026 FANLS05

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 6. Компоненты, не входящие в поставку Пакета

- **`koffi`** — нативная runtime-зависимость (FFI для Win32 в трее), устанавливается отдельно из npm согласно `dependencies` Пакета. Версия зафиксирована точно: **`koffi: 3.3.8`** (без диапазона `^`/`~`) — для воспроизводимости и совместимости с протестированной сборкой. Для установки в свежий изолированный профиль его сначала инициализируют командой `dsh plugin --profile <profile> install`, затем в созданном `pnpm-workspace.yaml` задают `allowBuilds: koffi@3.3.8: true` и только после этого впервые выполняют `add` (иначе первый `add` завершается с exit 1 `ERR_PNPM_IGNORED_BUILDS`). Наличие `koffi.node` само по себе не доказывает успех; признаки успеха, особенность повтора после неудачной попытки и точная последовательность описаны в README и `docs/REFERENCE.md`. Бинарники и исходники `koffi` в tgz Пакета не включены. Проверенная версия — `koffi` 3.3.8: лицензия MIT, Copyright (C) 2026 Niels Martignène (автор — Niels Martignène, https://github.com/Koromix/koffi); собственный файл `LICENSE.txt` поставляется вместе с пакетом `koffi`.
- **`@deepseek-ai/schemastery`, `@deepseek-ai/dsh-tools`, `@deepseek-ai/*`, React и Cordis** — компоненты runtime DeepSeek Harness, предоставляются установленным DSH и в Пакет не входят.
- **`dsh-notify-link`** — отдельный плагин, на который был рассчитан локальный снимок `dsh-desktop-notifications`; в Пакет не входит и не монтируется. Его роль для альтернативного движка выполняет наш собственный `notify-bridge`.
