# Services

All FastAPI REST API calls will live in this directory (one file per resource),
switchable between mocks and the live API via `VITE_USE_MOCKS`.

UI components must never call `fetch` directly (see `docs/PROJECT.md` §2).

*No API integration is included in MVP Step 1.*
