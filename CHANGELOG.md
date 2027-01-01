# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- OpenRouter models that accept image input now show 🖼️ in the CLI, wizard, desktop and VS Code pickers. Use `polypus models --vision` to filter the catalog. This does not enable image attachments in chat.

## [0.6.12] — 2026-07-02

Correções e uma feature de segurança, todas descobertas por um benchmark diagnóstico
interno (Polypus vs OpenCode vs Aider + stress de hooks/swarm).

### Adicionado

- **Proteção real de caminho** — `permissions.protect` (globs) + flag `--protect <globs>` no
  `run`: torna os arquivos casados **read-only no nível do SO** durante a execução, bloqueando a
  escrita de _qualquer_ tool (write_file, edit_file, shell, python), não só das tools diretas.
  Comandos que removem a proteção (`attrib -r`, `chmod +w`, `icacls /grant`) passam a ser
  bloqueados como destrutivos. (#214)
- **Hooks: contexto da tool via variáveis de ambiente** (`POLYPUS_TOOL`, `POLYPUS_PATH`,
  `POLYPUS_COMMAND`, `POLYPUS_ARGS`) — um hook `PreToolUse` em `run_command` agora consegue
  inspecionar o comando; antes era cego a ele. (#213)

### Corrigido

- **Swarm perdia trabalho silenciosamente no merge** — merges de workers com edições sobrepostas
  eram descartados por um `git checkout -f HEAD` (workaround de Windows) e reportados como
  "mesclado sem conflito". Agora o resultado é decidido pelo status do git e o conflito é
  reportado honestamente, mantendo o branch para inspeção. (#212)
- **Parser do modo emulado vazava `<![CDATA[…]]>`** para o arquivo gravado com modelos que
  envolvem o conteúdo em CDATA (ex.: Gemini), quebrando o código. (#210)
- **finish-gate aceitava `finish` logo após um `run_command` falhar** — o agente declarava
  "concluído" com teste vermelho; agora o finish é rejeitado uma vez e o erro é reinjetado para
  o modelo corrigir. (#211)

## [0.6.11] — 2026-07-01

### Added

- **Polimento de TUI (v1)** — a resposta final do agente agora é renderizada como
  **markdown no terminal** (títulos, negrito/itálico, `código` inline, blocos de
  código com moldura, listas), com degradação automática sob `NO_COLOR`/pipe. As
  linhas de tool call ganham **duração** (`✓ … (0.4s)`), e o diff de confirmação
  em modo `review` trunca hunks muito longos com `… +N linhas`. (issue
  [#202](https://github.com/GaberRB/polypus/issues/202))

### Notes

- O diff colorido por hunk já existia; esta entrega adiciona o markdown, o timing
  e o truncamento. A **statusline persistente** e o picker interativo ficam como
  follow-up (itens de maior risco de redraw).

## [0.6.10] — 2026-07-01

### Added

- **Checkpoints & rewind de arquivos (independente de git)** — antes de cada
  edição (`write_file`, `edit_file`, `apply_patch`, `move_file`, `delete_file`) o
  harness tira um snapshot content-addressed do estado anterior do arquivo em
  `~/.polypus/checkpoints/<sessão>`, permitindo desfazer mudanças do agente mesmo
  em diretório sem git ou com a árvore suja. Novo comando `polypus checkpoints
  <id>` lista os pontos e `--restore <n>` volta o workspace ao estado antes do
  checkpoint `n` (`--file` restaura um único arquivo; `--dir` escolhe a raiz).
  Deletes e moves são reversíveis; dedupe por hash; GC automático após 7 dias.
  Configurável via `checkpoints: "auto" | "off"`. (issue
  [#201](https://github.com/GaberRB/polypus/issues/201))

## [0.6.9] — 2026-07-01

### Added

- **Diagnósticos pós-edit no loop** — depois de cada edição (`write_file`,
  `edit_file`, `apply_patch`, `move_file`), o harness roda checagens rápidas e
  escopadas (TypeScript via `tsc --noEmit --incremental`; Python via `ruff`) nos
  arquivos tocados e realimenta os erros ao modelo, que corrige antes de seguir —
  em vez de só descobrir no `--verify` final. É a maior alavanca da tese
  custo×qualidade: transforma o compilador em revisor gratuito dentro do loop.
  Best-effort (timeout por checagem, padrão 10s; nunca trava o loop), com
  build-info incremental por workspace para acelerar execuções repetidas.
  Configurável via `diagnostics: "auto" | "on" | "off"`. (issue
  [#199](https://github.com/GaberRB/polypus/issues/199))

## [0.6.8] — 2026-07-01

### Added

- **Prompt caching + telemetria de custo** — o harness agora marca `cache_control`
  em pontos estáveis do prompt (tools, system e histórico) para reaproveitar o
  prefixo entre iterações do loop a ~0.1x do preço de input, em vez de reprocessar
  tudo a cada passo. Cobre o provider **Anthropic nativo** e modelos **Claude via
  OpenRouter** (injeção de `cache_control` nas mensagens); OpenAI/Gemini/DeepSeek
  cacheiam automaticamente e têm os tokens cacheados lidos do usage. O custo passa a
  re-precificar cache (read 0.1x, write 1.25x) e o `usage.jsonl` registra
  `cacheReadTokens`/`cacheCreationTokens`. Configurável via `caching: "auto" | "off"`.
  (issue [#200](https://github.com/GaberRB/polypus/issues/200))

## [0.6.7] — 2026-06-30

### Added

- **Hook system — paridade OpenCode** — `PreToolUse`, `PostToolUse` e `Stop` com stdout injetado no contexto do modelo. Loop automático de lint/typecheck/testes: o agente vê os erros e corrige sozinho, sem intervenção humana. Matcher por tool name (`on: ["write_file"]` ou `"*"`), substituições `{path}` / `{tool}` / `{workspace}`, truncamento configurável (`maxOutputChars`, padrão 1 000). Guard anti-loop integrado.
- **UX de eventos no CLI** — timeline em tempo real com `↪ PostToolUse(write_file) ✓ (1.2s)` e output do hook indentado. `--compact` / tecla `h` colapsa para linha única com contagem.
- **UX de eventos no VSCode / Cowork** — `hook_event` no stream NDJSON; painel colapsável com badge de evento, comando, tempo e status (✓/✗/spinner).
- **`docs/hooks.md`** — documentação completa: `PreToolUse`, `PostToolUse`, `Stop`; campos, substituições, exemplos Node/Python/Git, migração do formato antigo, seção de segurança.
- **Página `docs/hooks.html`** no site do projeto com diagrama de fluxo, exemplos por linguagem (tabs), visualização da timeline CLI e referência de campos. (issue [#197](https://github.com/GaberRB/polypus/issues/197))

### Deprecated

- Campos `afterWrite`, `afterEdit`, `afterTool` e `beforeCommand` em `hooks.json` — continuam funcionando com aviso no stderr; migre para o campo `hooks` com `event`.

## [Unreleased]

### Added

- **Custom Provider** — integre qualquer API de IA no Polypus sem alterar código:
  - Schema zod `CustomProviderConfig`: auth `none` / `api-key` / `oauth2-client-credentials`, contrato de request/response com template `{{prompt}}`, `{{params.x}}`, `{{auth.token}}`, JSONPath de resposta, safety mode por provedor.
  - `CustomProvider` (`src/core/providers/custom.ts`): `OAuth2Client` com token cache em memória e auto-refresh 30s antes da expiração; substituição de placeholders em URL, headers e body.
  - JSONPath inline (`src/core/protocol/jsonpath.ts`): `$.a.b`, `arr[0]`, `arr[*].name` — zero dependências externas.
  - `testCustomProvider`: smoke test end-to-end (auth → chat "Oi" → JSONPath extrai resposta).
  - `upsertCustomProvider` / `removeCustomProvider` / `findCustomProvider` exportados em `lib.ts`.
  - **VSCode — painel lateral "Provedores Custom"**: formulário webview com seleção de auth type acompanhada de descrição, campos dinâmicos por tipo, aviso de credencial inline (`${ENV_VAR}` recomendado), detecção automática de `{{params.x}}` e geração de campos de valor, teste de conectividade integrado, safety mode (Bypass / Read-Only / Review).
  - Custom providers aparecem no switcher de modelo com ícone 🔌.
  - i18n bilíngue (pt-BR + en) para todas as novas strings. (issue [#191](https://github.com/GaberRB/polypus/issues/191))

- `polypus web-server` — WebSocket server (port 9876) that spawns `polypus run --json --stream` as a child process and forwards NDJSON events line-by-line to WebSocket clients (`ws`). Supports `run`, `stop`, `respond_ask` and `respond_confirm` messages, enabling the Chrome/VSCode extension bridge. (Task 06)
- Chrome extension scaffold (`apps/chrome/`) — Manifest V3, tsconfig, esbuild build pipeline, icons, shared types, i18n, permissions. (Task 01)
- Popup UI (`apps/chrome/src/popup/`) — React app with task input, status indicator, locale toggle, connection status feedback. (Task 02)
- Side Panel UI (`apps/chrome/src/sidepanel/`) — React chat app with streaming assistant text, timeline of web actions (navigate/click/type/extract/scroll/screenshot), confirm cards for review mode, usage bar, permission bar. (Task 03)
- Service Worker (`apps/chrome/src/background/`) — WebSocket client with exponential backoff reconnect, NDJSON event routing to popup/side-panel, session state management, badge updates. (Task 04)
- Content Script (`apps/chrome/src/content/`) — Injected web actions: navigate, extract, scroll, getHtml, click, type, execute, wait. Responds to `chrome.runtime.onMessage` from background. (Task 05)
- Screenshot optimizer (`apps/chrome/src/content/screenshot.ts`) — JPEG compression (80%, max 1280px), interactive element extraction (links, buttons, inputs with CSS selectors), vision model detection. (Task 07)
- Plan mode + permissions (`apps/chrome/src/shared/permissions.ts`) — PermissionBar UI with mode selector (plan/review/bypass), domain allow/block list with `isUrlAllowed` and `isActionAllowed` enforcement. (Task 08)
- Chrome extension landing page (`docs/chrome.html`) — bilingual landing page with architecture diagram, use cases, installation steps, permission modes, linked from `docs/index.html` and `docs/vscode.html` nav. i18n strings in `docs/app.js`. (Task 09)
- Web tools in core (`src/core/tools/web.ts`) — 9 bridge tools (`web_navigate`, `web_extract`, `web_scroll`, `web_screenshot`, `web_get_html`, `web_wait`, `web_click`, `web_type`, `web_execute`) registered in `registry.ts`. Headless fallback for `web_navigate` (fetch-based). (Task 10)

## [0.6.6] - 2026-06-27

### Changed
- repl: o `/agents` agora abre um seletor interativo em vez de só imprimir a lista — navegue pelos agentes com ↑/↓ (o ativo já vem pré-selecionado, com `provider · model · toolMode` e `[padrão]` no hint) e Enter ativa o escolhido na sessão; Esc mantém o atual. Sem TTY, cai na lista estática de antes. O `/agent <nome>` continua para troca direta por nome.

## [0.6.5] - 2026-06-27

### Added
- tools: a tool `ask_user` agora é interativa no modo headless de streaming. Em `run --json --stream`, em vez de devolver "sem UI", o agente emite um evento NDJSON `ask_user` (`{ id, question, options, multi }`) e bloqueia até o host responder com uma linha `ask_response` no stdin — permitindo que UIs (ex.: o Cowork desktop) rendam as escolhas como botões clicáveis. O evento genérico de `tool_call`/`tool_result` do `ask_user` é suprimido no stream para não duplicar.

### Changed
- prompt: o system prompt e a descrição do `ask_user` agora instruem o agente a chamar `ask_user` sempre que ofereceria 2+ opções/abordagens, em vez de listá-las em prosa para o usuário digitar de volta (`multi=true` quando cabe escolher mais de uma).

## [0.6.4] - 2026-06-26

### Fixed
- repl: o picker de `/` (slash) e de `@` (arquivo) não sobrescreve mais o início do prompt ao inserir a seleção. O teardown do picker deixava o cursor na coluna 0 enquanto o readline ainda o considerava após o prompt; agora o prompt é redesenhado (`rl.prompt(true)`) para ressincronizar antes do eco.

## [0.6.3] - 2026-06-26

### Added
- tools: novas tools de rede `web_search` (busca keyless via DuckDuckGo), `web_fetch` (lê uma URL e devolve texto limpo) e `download` (salva um arquivo no workspace).
- permissions: novo gate `authorizeNetwork` no `PermissionEngine`. As proteções de SSRF (IP privado/loopback/link-local, incl. metadata cloud `169.254.169.254`), https-only e bloqueio de credenciais na URL valem em **todos os modos, inclusive bypass** — espelhando como comandos destrutivos e segredos já são bloqueados. `plan` nega rede, `review` pede confirmação, `bypass` libera só após os guards.
- config: novo bloco `permissions.network` (`allowDomains`/`denyDomains`/`allowedPorts`) para restringir o acesso de rede.

### Security
- net: cliente HTTP endurecido (`safe-fetch`) com validação do IP resolvido no momento da conexão (fecha DNS-rebinding/TOCTOU), teto de tamanho de resposta, timeout, `AbortSignal` e redirects re-validados a cada hop.

## [0.6.2] - 2026-06-26

### Added
- repl: novos slash commands `/usage`, `/models`, `/estimate`, `/index` e `/retrieve` — antes só existiam como subcomandos de CLI. (#180)
- repl: autocomplete de slash — digitar `/` abre uma lista filtrável dos comandos (com descrição); continuar digitando filtra por subsequência e Enter insere o comando. (#180)

## [0.6.1] - 2026-06-26

### Added
- cli: `polypus usage` agora mostra **eficiência por modelo** (tabela com execuções, tokens, custo, custo/exec e US$/1k tokens) e barras comparativas de custo entre modelos, além da visão por dia. Nova flag `--global` agrega o uso de todos os projetos. (#177)
- core: o uso passa a ser gravado também em `.poly/usage.jsonl` do projeto (além do log global `~/.polypus/usage.jsonl`), e o `swarm` agora registra uso por worker. (#177)

## [0.6.0] - 2026-06-26

### Added
- core: perfis de execução `quality` (padrão) vs `fast`, com escape hatches `--fast`/`--quality`/`--no-verify` e toggles de REPL `/quality` `/fast` `/verify` `/planfirst`.
- core: verificação fechada ligada por padrão — roda as checagens do projeto antes de aceitar `finish` e itera até passar; detecção multi-ecossistema (Node, Rust, Go, Python). No swarm, worker que falha nas checagens não é mesclado.
- core: plano-antes-de-agir (instruções "plan-first" + tool `update_plan`) e finish-gate (rejeita `finish` sem resumo).
- core: auto-contexto proativo — índice semântico quando há embeddings, senão fallback por keyword sem setup.
- core: skills de projeto (`.poly/skills/`) e globais (`~/.polypus/skills/`) com índice no prompt, tool `use_skill` e aviso de ativação.
- core: tool `ask_user` — perguntas interativas de escolha única/múltipla (degrada com elegância no modo headless).
- ui: seletor de arquivos com `@` no REPL — lista e filtra os arquivos do diretório ao digitar, escolha com as setas.

### Changed
- core: parser do protocolo emulado tolera `name` com aspas simples ou sem aspas; auto-correção orienta em tool desconhecida.

## [0.5.1] - 2026-06-26

### Changed
- É necessário apertar duas vezes o Enter em algumas horas (#174)

### Fixed
- Corrigido o problema em que era necessário pressionar `Enter` duas vezes em alguns momentos para confirmar ações ou comandos. O tratamento de entrada do usuário foi ajustado para garantir que a leitura seja concluída de forma mais eficiente. (#174)
## [0.5.0] - 2026-06-25

Expands the agent's toolset (8 → 14 tools) and hardens `run_python_script`.

### Added
- New tool `read_file` slicing: optional `start_line`/`end_line` (1-based, inclusive) to read just a
  part of a large file, returned with line numbers; without them the whole-file behavior is unchanged. (#157)
- New tool `apply_patch`: apply a unified diff (the `@@` hunk format from `git diff`) to a workspace
  file in one shot — context-anchored (tolerates small line drift), all-or-nothing (nothing is written
  if a hunk doesn't match), gated like a write. Dependency-free parser/applier. (#158)
- New tools `delete_file` and `move_file`: native file management gated by the same allow/deny-list as
  writes. `delete_file` refuses non-empty directories; `move_file` creates the destination's parents. (#159)
- New tool `file_stats`: report a path's size, type (file/dir/symlink) and last-modified time without
  reading its contents. (#160)
- New tool `find_files`: list workspace files matching a glob (e.g. `src/**/*.test.ts`) without reading
  their contents, respecting the allow/deny-list and skipping node_modules/.git. (#161)
- New tool `code_outline`: list a TS/JS file's top-level symbols (functions, classes, interfaces, types,
  enums, function consts) with line numbers — a quick map without reading the whole file. (#162)
- `run_python_script`: a missing third-party module now yields an actionable hint
  (`pip install <pkg>`, mapping e.g. `yaml` → `pyyaml`) instead of a bare traceback. (#151)

### Changed
- `run_python_script`: description now scopes the supported formats to the Python standard library
  (JSON, CSV, XML, SQLite) and notes that YAML/.xlsx need third-party packages. (#151)
- `run_python_script`: also tries the Windows Python launcher (`py -3`) when `python3`/`python` aren't
  on PATH, so it works on installs that only ship the launcher. (#152)
- `run_python_script`: the per-script timeout is configurable with `POLYPUS_PYTHON_TIMEOUT_MS`
  (default 120000), mirroring the `POLYPUS_SWARM_*_TIMEOUT_MS` convention. (#153)
- Interactive runs now surface an actionable hint when a tool fails on a missing prerequisite
  (e.g. `run_python_script` without Python installed), in addition to feeding the raw error to the
  agent for auto-correction. Bilingual. (#154)

### Docs
- `.poly/skills/python-tool.md`: a skill teaching the agent to use `run_python_script` well. (#155)

## [0.4.37] - 2026-06-25

### Added
- New tool `run_python_script`: runs an inline Python 3 script (fed over stdin, no shell) to read or transform structured files such as CSV, JSON, XML, YAML and spreadsheets. Gated by the permission mode like `run_command`, with a 120s timeout and output clamp. (#149)
## [0.4.36] - 2026-06-24

### Changed
- core: expor config/agentes, model picker e chat cru na lib (#143)

## [0.4.35] - 2026-06-23

### Changed
- core: modo run --json --stream (eventos NDJSON ao vivo) para o Cowork (#115)

## [0.4.34] - 2026-06-23

### Changed
- core: biblioteca embarcavel (@gaberrb/polypus/lib) para o Cowork (#136)

## [0.4.33] - 2026-06-23

### Changed
- core: store de projetos recentes (~/.polypus/recent-projects.json) (#124)

## [0.4.32] - 2026-06-23

### Changed
- core: helper de info de git (isGitRepo/repoRoot/branch) (#125)

## [0.4.31] - 2026-06-23

### Changed
- core: health-check de provider (testConnection) para o onboarding do Cowork (#123)

### Added
- Health-check function `testConnection` for provider onboarding (#123)

## [0.4.30] - 2026-06-23

### Changed
- Índice do repositório + retrieval semântico (RAG) para seleção de contexto (#49)

## [0.4.29] - 2026-06-23

### Changed
- Corrige saída ilegível quando o agente responde/pergunta no meio do run (spinner vs streaming) (#110)

## [0.4.28] - 2026-06-22

### Changed
- shift tab para alternar os modos (#99)

## [0.4.27] - 2026-06-22

### Changed
- Referenciar arquivos via polypus (#97)

### Added
- Support for empty `@` mentions to list all files in the current directory. When a user types just `@`, Polypus will now list the contents of the current directory (`.`) as context, making it easier to reference files interactively. (#97)

## [0.4.26] - 2026-06-22

### Changed
- A busca de apis do OpenRouter (#91)

### Added
- Improved OpenRouter model search filters: added support for sorting by popularity (`popularity` and `popularity-desc`) and filtering by minimum popularity (`minPopularity`). Updated the CLI (`polypus models`) to include these options and enhanced the table legend to explain the new sorting criteria. (#91)

## [0.4.25] - 2026-06-22

### Added
- `--workers <n>` for swarm (CLI `polypus swarm` and the REPL `/swarm`): sets
  **both** the subtask count and the concurrency, so a **single agent** can fan
  out to N real **parallel** workers (overrides the per-endpoint cap). Previously
  one agent defaulted to 2 subtasks run **serially**, and `--workers` didn't
  exist. The REPL `/swarm` now parses `--workers N` out of the line.

### Fixed
- The agent no longer hangs trying to start long-running servers: `run_command`
  now **refuses** dev-server/watcher commands (`npm run dev`/`start`, `start /B
  node …`, `vite`, `nodemon`, `--watch`, …) — which never return and block the
  run until timeout, looping the agent — and tells it to use one-shot checks
  (`build`/`test`) instead. The system prompt also warns against starting servers.
  (the swarm hang reported with `start /B node dist/index.js`)

## [0.4.24] - 2026-06-22

### Fixed
- `auto-release.yml` failed to compile (and so never created the Release on merge)
  because a step referenced the `secrets` context in its `if:` — which isn't
  allowed and invalidated the whole workflow. Removed that step; merging a
  `polypus/issue-*` PR now creates the GitHub Release and publishes to npm as
  intended. (#83 follow-up)

## [0.4.23] - 2026-06-22

### Added
- Task generator: decompose a PRD into independent, parallelizable tasks with
  per-task model/usage/cost estimates (`src/core/agent/task-generator.ts`), plus a
  `.poly/skills/task-generation.md` skill documenting the workflow. Autonomously
  implemented by Polypus from issue #83. (#83)

## [0.4.22] - 2026-06-22

### Changed
- The autonomous agent's approval is now a **comment**, not a GitHub Environment
  reviewer. Labeling an issue `polypus-go` runs the `estimate` job (posts the cost
  estimate); the implementation only runs after the repo **owner** comments
  `/polypus approve` on the issue (`author_association == OWNER` — admin-only). No
  Environment/reviewer setup needed. (#83 follow-up)

## [0.4.21] - 2026-06-22

### Changed
- The project's `.poly/` workspace (agent operating instructions + skills) is now
  **tracked in git** instead of gitignored. As the scaffold README says, you can
  commit `.poly/` to standardize how AI agents work in the repo — and it means
  skills the autonomous agent creates under `.poly/skills/` become real, reviewable
  changes (a `.poly`-only run no longer shows up as "no changes"). Only `.poly/`
  was un-ignored; `.polypus/` stays ignored. (#83 follow-up)

## [0.4.20] - 2026-06-22

### Changed
- Swarm com 1 agente: o mesmo agente divide o trabalho em sub-agentes (sem exigir 3+ configurados) (#84)

## [0.4.19] - 2026-06-22

### Added
- **MCP (Model Context Protocol) support** — connect external tool servers.
  Declare them in `.poly/mcp.json` (`mcpServers: { name: { command, args, env } }`)
  and Polypus spawns each over the stdio transport, performs the JSON-RPC
  handshake, lists their tools and exposes them to the agent (native and
  emulated) namespaced as `mcp__<server>__<tool>`. Dependency-free minimal client
  (`src/core/mcp/`); servers that fail to start are skipped; spawned servers are
  shut down at the end of the run; external MCP tools are disabled in `plan`
  mode. Bilingual status line. (#52)

## [0.4.18] - 2026-06-22

### Added
- `polypus estimate "<task>"` — estimates the effort (complexity, steps, tokens)
  and the USD cost to implement a task, without making any changes. `--json` for
  a machine-readable contract.
- The autonomous `agent.yml` now runs in two jobs: **estimate** (posts the cost
  estimate as an issue comment and derives a step budget) and **implement**,
  which is gated behind an `autonomous-agent` Environment so it waits for your
  **manual approval** before doing anything. There is no spend cap by design —
  the estimate plus your approval are the control. (follow-up to #61)

## [0.4.17] - 2026-06-22

### Added
- Docs for the autonomous agent: a dedicated, detailed page (`docs/agent.html`)
  with an end-to-end diagram, examples, the guard-rails, and a step-by-step
  `POLYPUS_PR_TOKEN` setup guide — framed around the tool self-improving. Linked
  from the site nav and the CI/CD page (which now lists `agent.yml` /
  `auto-release.yml` and the `POLYPUS_PR_TOKEN` secret), and summarized in the
  README with the one-time setup. (follow-up to #61)

## [0.4.16] - 2026-06-22

### Added
- The autonomous `agent.yml` workflow now does the **full release cycle**: after
  the CI gate it patch-bumps the version and updates the CHANGELOG
  (`scripts/prepare-release.mjs`) and regenerates `context.md`, so the PR it opens
  is release-ready. A new `auto-release.yml` then **creates the GitHub Release
  when that PR is merged** (branch `polypus/issue-*`), which triggers
  `release.yml` → `npm publish`. So labeling an issue `polypus-go` and merging the
  resulting PR ships the change to npm end-to-end. Auto-release needs a
  `POLYPUS_PR_TOKEN` PAT so the created Release triggers the publish workflow.
  (follow-up to #61)

## [0.4.15] - 2026-06-21

### Fixed
- The autonomous `agent.yml` workflow no longer fails at the "Open the pull
  request" step when GitHub Actions isn't permitted to create PRs. It now uses
  an optional `POLYPUS_PR_TOKEN` PAT when present, and otherwise degrades
  gracefully: the run stays green and posts the branch compare link as an issue
  comment instead of erroring. (follow-up to #61)

## [0.4.14] - 2026-06-21

### Added
- Autonomous implementation workflow (`.github/workflows/agent.yml`). Label an
  issue `polypus-go` (opt-in) and a runner executes Polypus headlessly
  (`run --mode bypass --verify --json --budget`) to implement it, gates on the
  local CI (typecheck/build/test), and opens a PR titled `feat: … (Closes #N)`.
  The model is a configurable cheap OpenRouter model (`POLYPUS_AGENT_MODEL`
  repo variable, default DeepSeek V3) with a per-run USD budget
  (`POLYPUS_BUDGET_USD`, default 0.50). Guard-rails: runs only on the project's
  own repo and refuses to open a PR if a secret is detected in the diff. Builds
  on the headless `--json` (#62), `--verify` (#54) and budget (#59) features.
  Evaluating review-bot feedback to cut false positives is tracked as a
  follow-up. (#61)

## [0.4.13] - 2026-06-21

### Added
- Streaming model responses. OpenAI-compatible providers (OpenRouter, Ollama,
  generic gateways) now stream the answer token-by-token instead of waiting for
  the whole completion: text appears live and ESC interrupts mid-generation
  rather than only between steps. Implemented via an optional `onDelta` callback
  on `ChatRequest` and an `onAssistantDelta` agent event; streamed tool-call
  deltas are aggregated by index. Active in native tool mode (emulated stays
  non-streaming so its XML protocol isn't shown raw, and `--json` keeps its
  single-object output). The native Anthropic provider falls back to
  non-streaming. Bilingual (en/pt-BR). (#57)

## [0.4.12] - 2026-06-21

### Changed
- Swarm reliability overhaul (`polypus swarm` and the REPL `/swarm`):
  - **End-to-end cancellation:** `AbortSignal` is threaded through
    `runSwarm → runWorker → runAgent` (and `decompose`); ESC/Ctrl+C now cancels
    via the shared `listenForCancel` (extracted to `src/ui/cancel.ts`). On
    cancel, already-committed workers still merge and the rest are cleaned up.
  - **Per-worker idle timeout:** a watchdog (reset on each step) aborts a worker
    that stops making progress (`POLYPUS_SWARM_IDLE_TIMEOUT_MS`, default 5 min)
    instead of hanging the whole run.
  - **Resilience:** workers never reject — a failed/aborted worker yields an
    unfinished outcome, so the merge loop for committed workers always runs.
  - **Automatic concurrency cap:** a bounded pool runs at most N workers, where
    `recommendConcurrency` sums per-endpoint capacity (local Ollama capped at 2,
    hosted runs all) — avoiding the local contention that could freeze a run. (#46)

## [0.4.11] - 2026-06-21

### Added
- Custom tools and hooks, declared in `.poly/` — extend Polypus without touching
  the core:
  - **Custom tools** (`.poly/tools/*.json`: `name`, `description`, `parameters`
    schema, `command` template with `{arg}` placeholders) are loaded into the
    agent's tool set for both native and emulated modes and run through the
    permission engine.
  - **Hooks** (`.poly/hooks.json`): `afterWrite`/`afterEdit`/`afterTool` run a
    shell command after a successful tool (e.g. `npx prettier -w {path}` to
    format on save), and `beforeCommand.deny` blocks `run_command` calls
    containing any listed substring.
  Bilingual (en/pt-BR). (#53)

## [0.4.10] - 2026-06-21

### Added
- Automatic context compaction for long sessions. When the prompt grows past a
  token threshold (default 120k, set `POLYPUS_COMPACT_THRESHOLD` or disable with
  `POLYPUS_NO_COMPACT`), Polypus summarizes the older middle of the conversation
  into a single brief — preserving the system prompt and the most recent turns —
  so long tasks don't overflow the context window or get needlessly expensive.
  The cut is chosen so it never orphans a tool-call/result pair. Shows
  `↯ context compacted: ~120k → ~28k tokens`. Bilingual (en/pt-BR). (#51)

## [0.4.9] - 2026-06-21

### Added
- Session persistence and resume. Each task now saves the conversation to
  `~/.polypus/sessions/<id>.json` (agent, mode, messages — with secrets redacted
  on save). `polypus run --continue` resumes the most recent session and
  `polypus run --resume <id>` a specific one; `polypus sessions` lists them. In
  the REPL, `/sessions` lists and `/resume <id>` switches. So a long task no
  longer has to start from zero after you quit. Bilingual (en/pt-BR). (#56)

## [0.4.8] - 2026-06-21

### Added
- Token budget + cost analytics. Runs now show an estimated USD cost next to the
  token count (using the OpenRouter price catalog for OpenRouter agents). A new
  `--budget <usd>` flag stops the run via the existing abort signal once the
  estimated session spend reaches the cap. Every run is appended to
  `~/.polypus/usage.jsonl`, and `polypus usage` aggregates tokens and cost per
  day with a grand total. Cost is simply omitted when pricing is unknown
  (e.g. local Ollama). Bilingual (en/pt-BR). (#59)

## [0.4.7] - 2026-06-21

### Added
- Test-driven verification loop: `polypus run "<task>" --verify` runs the
  project's checks after the agent calls `finish` (auto-detected from
  `package.json`: `typecheck`, `build`, `test`) and, if any fail, feeds the
  output back to the agent to fix — iterating until green or a retry budget
  (3 fixes) is exhausted. Turns "generated code" into "code that actually
  builds and passes its tests". Opt-in so it never adds cost unless requested.
  Bilingual (en/pt-BR). (#54)

## [0.4.6] - 2026-06-21

### Added
- Diff/hunk approval in `review` mode: before a `write_file`/`edit_file` is
  applied, Polypus now shows the **real colored unified diff** (instead of a
  one-line summary) and lets you approve all, reject, or — when the change has
  more than one hunk — pick exactly which hunks to apply. Only the approved
  hunks are written. Backed by a dependency-free line diff
  (`src/core/permissions/diff.ts`) and a richer confirmation contract that can
  return the reconstructed content. Degrades safely to whole-file approval when
  there is a single hunk. Bilingual (en/pt-BR). (#58)

## [0.4.5] - 2026-06-21

### Added
- Safety policy layer (`src/core/permissions/policy.ts`): a deny-list of
  obviously destructive shell commands (`rm -rf /`, fork bomb, `mkfs`,
  `dd of=/dev/sd*`, `curl … | sh`, `chmod 777 /`, …) is now refused in **every**
  permission mode, including `bypass`. File writes are scanned for hard-coded
  secrets (private-key blocks, AWS access keys, GitHub/Slack/OpenAI/Google
  tokens) and blocked with guidance to use an environment variable instead —
  also in all modes. Conservative patterns keep false positives low. Bilingual
  messages (en/pt-BR). (#63)

## [0.4.4] - 2026-06-21

### Added
- Headless/JSON mode: `polypus run "<task>" --json` emits a single JSON object
  (`{ result, events }`) instead of the colored TUI — with the run reason, step
  count, summary, `filesChanged` (derived from successful `write_file`/`edit_file`
  calls), token usage, and a structured event log. Gives CI and scripts a stable
  contract to parse (`… --json | jq '.result.filesChanged'`) instead of scraping
  colored text. Intended for use with `--mode bypass` (no TTY for confirmations).
  Bilingual help/error strings. (#62)

## [0.4.3] - 2026-06-21

### Added
- `@`-mentions: reference files and directories directly in a task or REPL prompt
  (e.g. `fix the bug in @src/ui/banner.ts following @.poly/skills/`). Polypus
  resolves each `@path` against the allow-list and injects the file contents
  (truncated) or directory listing into the task as explicit context, so you no
  longer have to describe paths in prose and hope the agent opens the right file.
  Missing or denied paths are skipped with an inline note. Bilingual (en/pt-BR).
  (#50)

## [0.4.2] - 2026-06-21

### Added
- New `search` tool for the agent: regex content search across the workspace
  (grep/ripgrep-style), returning `path:line: snippet`. It respects the
  allow/deny-list (same gating as `read_file`), skips `node_modules`/`.git` and
  other generated directories, supports an optional `glob` filter and
  `max_results` cap, and skips binary/oversized files. Pure-Node so it is
  portable and deterministic — the agent no longer has to grep via `run_command`
  or read files blindly to find where something is used. (#48)

## [0.4.1] - 2026-06-18

### Added
- `/swarm <task>` slash command in the interactive REPL — runs a task as a
  parallel swarm (same 3+ agent gate and live dashboard as `polypus swarm`),
  so you no longer have to leave the session to use it. Shows in `/help`. (#41)
- Large pastes in the REPL are now captured as a whole via bracketed paste and
  shown compactly as `[Pasted text #N +M lines]`, while the full text is still
  sent to the agent — so a multi-line paste no longer gets split into several
  prompts or truncated. Falls back cleanly when bracketed paste isn't available. (#42)

## [0.4.0] - 2026-06-18

### Added
- Project operating instructions are now auto-loaded into the agent's system
  prompt: on a fresh run Polypus reads `.poly/agents.md` (or `AGENTS.md` at the
  root) and injects it, telling the agent the referenced paths are relative to
  `.poly/` so it follows the repo's conventions instead of guessing. (#33)
- `polypus init` — scaffold a `.poly/` workspace in the current directory with a
  didactic starter set: `agents.md` (role + golden rules + skills index),
  `skills/` (coding + spec-driven), a lean Spec-Driven Development template
  (`templates/spec.md`) and a `README.md`. Idempotent (existing files are kept;
  `--force` overwrites), with locale-aware content (en / pt-BR). Pairs with the
  auto-loading of `.poly/agents.md` so a fresh project follows its conventions
  out of the box. Docs and site updated. (#37)

### Changed
- `polypus swarm` now requires **3 or more configured agents**; with fewer it
  fails fast with a clear message (swarm degenerates into a single-agent run
  otherwise). The `--help` description states the requirement. (#34)

### Fixed
- The startup banner showed a hardcoded `v0.1.0` instead of the real version.
  It now reads the version from `package.json` (shared via `src/core/version.ts`,
  the single source of truth also used by `polypus --version`), so the banner and
  `--version` always match. (#32)

## [0.3.0] - 2026-06-18

### Added
- Live swarm dashboard: `polypus swarm` now renders the orchestrator plus a row
  per worker with its status, current action and step count, redrawn in place
  (with a plain-text fallback when output is piped). (#21)
- `context.md` (living project summary with an auto-generated, CI-verified module
  map) and `rules.md` (project conventions and what is/isn't expected). The PRD
  and review bots now load them as grounding context to improve their output,
  the docs site links them as essential reading, and `npm run context`
  regenerates the module map. (#22)

## [0.2.2] - 2026-06-17

### Added
- `polypus prd <issue#>` — generate a structured PRD from a GitHub issue using a
  free OpenRouter model, plus a `prd-bot` GitHub Actions workflow that posts the
  PRD as a comment when an issue is labeled `accepted`. (#12)
- `polypus review <pr#>` — automated first-pass code review of a PR diff using a
  free OpenRouter model, plus a `pr-review` workflow that comments on opened and
  reopened PRs. (#15)
- Docs site: an interactive CI/CD page (`docs/cicd.html`) with a clickable
  pipeline diagram and YAML examples, plus Contributing and Changelog sections
  and feature cards reflecting the auto-correction, PRD and review agents. (#23)

### Changed
- Hardened the `prd`/`review` commands: numeric issue/PR ref validation, a
  fail-fast guard when `--input -` is used without a pipe, and a configurable
  diff cap via `POLYPUS_MAX_DIFF_CHARS`. (#16)

### Fixed
- `write_file` no longer dead-loops when the model's response is truncated at the
  output token limit (so `content` arrives empty/partial and the call fails with
  `Received: [path]`). The agent loop now detects the cut-off (`finishReason`
  length/max_tokens) and tells the model to write large files in smaller pieces
  instead of resending the same oversized output. (#25)

## [0.2.1] - 2026-06-17

### Fixed
- The CLI now reads its version from `package.json` instead of a hardcoded
  string, so `polypus --version` stays in sync with releases. (#11)

## [0.2.0] - 2026-06-17

### Added
- Auto-correction layer for failed tool calls: on failure the raw error is
  enriched with its likely cause and missing context (real file contents, nearby
  paths, the editable allow-list, or the tool schema) so the model can self-heal
  instead of looping. (#7)

### Changed
- CI pipeline, issue-gated PR workflow, and OSS governance docs.
- Package scoped for npm publishing as `@gaberrb/polypus`.

## [0.1.0] - Initial release

### Added
- Agentic coding harness with a tool-using agent loop (`read_file`, `write_file`,
  `edit_file`, `run_command`, `list_dir`).
- Provider support: OpenRouter, Ollama, native Anthropic, and generic
  OpenAI-compatible endpoints.
- Tool-calling for models without native function-calling via an XML tool
  protocol injected into the prompt and parsed back (emulated mode).
- OpenRouter model discovery with price/context/tool filters (`polypus models`).
- Parallel swarm: a lead agent decomposes a task and workers run concurrently in
  isolated git worktrees, merging at the end (`polypus swarm`).
- Permission modes (`plan` / `review` / `bypass`) with a path allow-list.
- Interactive TUI: animated banner, thinking spinner, ESC-to-cancel, REPL.
- Secret loading from `~/.polypus/.env` and `./.env`.
- Bilingual interface (Portuguese pt-BR default, English).

[Unreleased]: https://github.com/GaberRB/polypus/compare/v0.6.11...HEAD
[0.6.11]: https://github.com/GaberRB/polypus/compare/v0.6.10...v0.6.11
[0.6.10]: https://github.com/GaberRB/polypus/compare/v0.6.9...v0.6.10
[0.6.9]: https://github.com/GaberRB/polypus/compare/v0.6.8...v0.6.9
[0.6.8]: https://github.com/GaberRB/polypus/compare/v0.6.7...v0.6.8
[0.6.7]: https://github.com/GaberRB/polypus/compare/v0.6.6...v0.6.7
[0.6.6]: https://github.com/GaberRB/polypus/compare/v0.6.5...v0.6.6
[0.6.5]: https://github.com/GaberRB/polypus/compare/v0.6.4...v0.6.5
[0.6.2]: https://github.com/GaberRB/polypus/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/GaberRB/polypus/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/GaberRB/polypus/compare/v0.5.1...v0.6.0
[0.5.1]: https://github.com/GaberRB/polypus/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/GaberRB/polypus/compare/v0.4.37...v0.5.0
[0.4.37]: https://github.com/GaberRB/polypus/compare/v0.4.36...v0.4.37
[0.4.36]: https://github.com/GaberRB/polypus/compare/v0.4.35...v0.4.36
[0.4.35]: https://github.com/GaberRB/polypus/compare/v0.4.34...v0.4.35
[0.4.34]: https://github.com/GaberRB/polypus/compare/v0.4.33...v0.4.34
[0.4.33]: https://github.com/GaberRB/polypus/compare/v0.4.32...v0.4.33
[0.4.32]: https://github.com/GaberRB/polypus/compare/v0.4.31...v0.4.32
[0.4.31]: https://github.com/GaberRB/polypus/compare/v0.4.30...v0.4.31
[0.4.30]: https://github.com/GaberRB/polypus/compare/v0.4.29...v0.4.30
[0.4.29]: https://github.com/GaberRB/polypus/compare/v0.4.28...v0.4.29
[0.4.28]: https://github.com/GaberRB/polypus/compare/v0.4.27...v0.4.28
[0.4.27]: https://github.com/GaberRB/polypus/compare/v0.4.26...v0.4.27
[0.4.26]: https://github.com/GaberRB/polypus/compare/v0.4.25...v0.4.26
[0.4.25]: https://github.com/GaberRB/polypus/compare/v0.4.24...v0.4.25
[0.4.24]: https://github.com/GaberRB/polypus/compare/v0.4.23...v0.4.24
[0.4.23]: https://github.com/GaberRB/polypus/compare/v0.4.22...v0.4.23
[0.4.22]: https://github.com/GaberRB/polypus/compare/v0.4.21...v0.4.22
[0.4.21]: https://github.com/GaberRB/polypus/compare/v0.4.20...v0.4.21
[0.4.20]: https://github.com/GaberRB/polypus/compare/v0.4.19...v0.4.20
[0.4.19]: https://github.com/GaberRB/polypus/compare/v0.4.18...v0.4.19
[0.4.18]: https://github.com/GaberRB/polypus/compare/v0.4.17...v0.4.18
[0.4.17]: https://github.com/GaberRB/polypus/compare/v0.4.16...v0.4.17
[0.4.16]: https://github.com/GaberRB/polypus/compare/v0.4.15...v0.4.16
[0.4.15]: https://github.com/GaberRB/polypus/compare/v0.4.14...v0.4.15
[0.4.14]: https://github.com/GaberRB/polypus/compare/v0.4.13...v0.4.14
[0.4.13]: https://github.com/GaberRB/polypus/compare/v0.4.12...v0.4.13
[0.4.12]: https://github.com/GaberRB/polypus/compare/v0.4.11...v0.4.12
[0.4.11]: https://github.com/GaberRB/polypus/compare/v0.4.10...v0.4.11
[0.4.10]: https://github.com/GaberRB/polypus/compare/v0.4.9...v0.4.10
[0.4.9]: https://github.com/GaberRB/polypus/compare/v0.4.8...v0.4.9
[0.4.8]: https://github.com/GaberRB/polypus/compare/v0.4.7...v0.4.8
[0.4.7]: https://github.com/GaberRB/polypus/compare/v0.4.6...v0.4.7
[0.4.6]: https://github.com/GaberRB/polypus/compare/v0.4.5...v0.4.6
[0.4.5]: https://github.com/GaberRB/polypus/compare/v0.4.4...v0.4.5
[0.4.4]: https://github.com/GaberRB/polypus/compare/v0.4.3...v0.4.4
[0.4.3]: https://github.com/GaberRB/polypus/compare/v0.4.2...v0.4.3
[0.4.2]: https://github.com/GaberRB/polypus/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/GaberRB/polypus/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/GaberRB/polypus/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/GaberRB/polypus/compare/v0.2.2...v0.3.0
[0.2.2]: https://github.com/GaberRB/polypus/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/GaberRB/polypus/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/GaberRB/polypus/releases/tag/v0.2.0
[0.1.0]: https://github.com/GaberRB/polypus/tree/616e9d7
