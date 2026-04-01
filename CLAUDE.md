# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Leaked source code of Anthropic's Claude Code CLI (2026-03-31). ~1,900 files, 512K+ lines of TypeScript. The `src/` directory is the original source preserved as-is — do not modify it unless explicitly asked. Contributions target documentation, tooling, and the MCP server.

## Commands

```bash
# Build
bun run build              # Dev build (esbuild)
bun run build:prod         # Minified production build
bun run build:watch        # Watch mode

# Web (Next.js in /web)
bun run build:web          # Build web component
bun run build:web:prod     # Production web build

# Lint & Type Check
npm run lint               # Biome linter
npm run lint:fix           # Auto-fix lint issues
npm run format             # Biome formatter
npm run typecheck          # tsc --noEmit
npm run check              # lint + typecheck combined

# Test (Vitest)
npm run test               # Run all tests
npm run test:watch         # Watch mode
npx vitest run tests/smoke/tools.test.ts  # Single test file

# Database (Drizzle ORM)
npm run db:generate        # Generate migrations
npm run db:migrate         # Run migrations
npm run db:studio          # Drizzle Studio GUI

# MCP Server (separate workspace)
cd mcp-server && npm install && npm run build
cd mcp-server && npm run dev   # Dev mode with tsx
```

## Architecture

### Core Pipeline

1. **Entrypoint** (`src/entrypoints/cli.tsx` → `src/main.tsx`) — Commander.js CLI parser, React/Ink renderer, lazy feature loading via Bun feature flags
2. **QueryEngine** (`src/QueryEngine.ts`, ~46K lines) — LLM API handler: streaming, tool loops, thinking mode, retries, token counting
3. **Tool System** (`src/Tool.ts`, ~29K lines) + `src/tools/` — ~40+ tools, each self-contained with input schema, permissions, and execution logic
4. **Command System** (`src/commands.ts`, ~25K lines) + `src/commands/` — ~85 slash commands
5. **Context** (`src/context.ts`) — Collects OS, shell, git, and user context for prompt construction

### Key Subsystems

| Directory | Purpose |
|-----------|---------|
| `src/bridge/` | IDE integration (VS Code, JetBrains) — bidirectional messaging, JWT auth |
| `src/coordinator/` | Multi-agent orchestration |
| `src/services/` | External integrations — Anthropic API, MCP, OAuth, LSP, analytics, plugins |
| `src/hooks/toolPermission/` | Per-tool permission checks |
| `src/components/` | ~140 Ink (React for CLI) UI components |
| `src/skills/` | Reusable skill workflows |
| `src/tasks/` | Task management system |
| `src/schemas/` | Zod v4 validation schemas |
| `src/memdir/` | Persistent memory system |

### Feature Flags

Bun strips inactive code at build time via `import { feature } from 'bun:bundle'`. Notable flags: `PROACTIVE`, `KAIROS`, `BRIDGE_MODE`, `DAEMON`, `VOICE_MODE`, `AGENT_TRIGGERS`, `MONITOR_TOOL`, `COORDINATOR_MODE`. Some features are gated behind `process.env.USER_TYPE === 'ant'` (Anthropic internal).

## Code Conventions

- **Imports**: ESM with explicit `.js` extensions (`from './commands.js'`). Vitest resolves these to `.ts` via a custom plugin.
- **Files/Dirs**: kebab-case (`commit-push-pr.ts`)
- **Classes/Components**: PascalCase (`BashTool`, `QueryEngine`)
- **Linter**: Biome (not ESLint) — tabs for indentation, single quotes, no semicolons, 100-char line width
- **Path resolution**: `tsconfig.json` uses `baseUrl: "."` so bare `src/...` imports resolve from repo root

## Testing

Vitest with a custom plugin that resolves `.js` imports to `.ts` source files. Tests live in `tests/` (smoke tests, integration tests). Web e2e tests use Playwright in `web/e2e/`. Test timeout is 30 seconds.

## Navigation Tips

- **Find a tool**: `src/tools/<ToolName>/` — each tool is a directory with implementation, UI, and permissions co-located
- **Find a command**: `src/commands/<command-name>/` or `src/commands/<command-name>.ts`
- **Trace an API call**: `src/QueryEngine.ts` → `src/services/api/`
- **IDE bridge**: `src/bridge/bridgeMain.ts`
- **MCP integration**: `src/services/mcp/`
