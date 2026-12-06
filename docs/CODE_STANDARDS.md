# Code Standards

This document defines the coding conventions and quality requirements for Viktor. It reflects the current JavaScript-based Chrome Manifest V3 extension, its repository configuration, and its existing code and tests. Read it together with [Contributing](../CONTRIBUTING.md), [Architecture](ARCHITECTURE.md), and [AI-Assisted Development](AI_CODING.md) when using AI assistance.

## 1. Scope and priorities

- Keep changes within the scope of the assigned Issue and follow the contribution workflow in [Contributing](../CONTRIBUTING.md).
- Preserve established behavior and architecture. Consult [Architecture](ARCHITECTURE.md) before changing component boundaries, message flows, or persisted data.
- Treat this document as the project-level guidance; repository configuration and existing patterns determine details not specified here. Discuss a proposed change to an established convention with the project owner before adopting it.
- Prefer small, readable, maintainable changes over unnecessary abstraction or dependencies.

## 2. Language, modules, and formatting

- Application code is JavaScript using the repository's ES module setup (`"type": "module"`). Use `import` and `export` where module boundaries call for them.
- Use `const` by default and `let` only when reassignment is needed. Avoid `var`.
- Use descriptive `camelCase` names for variables and functions, and `PascalCase` for classes and constructor-like models. Use `UPPER_SNAKE_CASE` for true module-level constants where that pattern is appropriate.
- Follow the checked-in Prettier configuration: two-space indentation, semicolons, double-quoted JavaScript strings, and trailing commas where supported. Do not reformat unrelated files.
- Keep comments focused on intent, constraints, or non-obvious behavior; do not restate what the code already makes clear.
- Use the existing CSS organization and Prettier CSS-order plugin rather than introducing a separate ordering convention.

## 3. Project structure and boundaries

- `background/` contains the extension service worker and coordinates Chrome events, sessions, persistence, and messages.
- `content/` contains code and styles injected into web pages. Keep page interaction and injected UI behavior here; avoid leaking page-specific concerns into the service worker.
- `shared/` contains reusable policies, models, and catalogs that are deliberately shared across extension contexts. Keep these modules independent of unrelated context-specific globals unless the architecture explicitly allows them.
- Interface catalogs are stored in the [`data/`](../data/) locale directories as `ui.json` files. Chrome manifest translations belong in the [`_locales/`](../_locales/) directories as `messages.json` files; follow the distinction between the two locale formats in [README](../README.md).
- [`tests/`](../tests/) contains automated Node.js tests. Place tests alongside the behavior they verify using the existing `*.test.js` naming convention.
- Keep manifest permissions and host access limited to what the feature needs. Update the manifest deliberately when a change requires new extension capabilities.

## 4. JavaScript and Chrome extension practices

- Keep Chrome API interactions in the appropriate extension context and follow the existing message-based boundaries between the content script and service worker.
- Register service-worker event listeners at module top level so they are available when Chrome starts the worker. Do not rely on in-memory worker state surviving suspension; use the established persistence and recovery model where state must survive restarts.
- Treat messages from other extension contexts as inputs: check message types and required values before acting. Keep message names and payload shapes consistent with existing `VIKTOR_*` messages.
- Use the project's existing session and navigation policies rather than duplicating their rules in UI or event-handler code.
- Handle rejected asynchronous operations and expected Chrome API failures at a meaningful boundary. Preserve useful context when propagating an error; do not silently swallow failures that affect correctness.
- Avoid unnecessary global state. Where classic scripts share globals by design, declare and maintain those globals consistently with [`eslint.config.mjs`](../eslint.config.mjs) and the existing architecture.
- Injected UI must avoid unintended interference with host pages. Scope styles and DOM queries to the extension UI, and clean up listeners or elements when their lifecycle ends.

## 5. Interface, localization, and accessibility

- Put user-facing interface text in the existing locale catalogs rather than hardcoding it in JavaScript or CSS.
- Keep locale keys and interpolation placeholders aligned across supported catalogs. When adding a locale, update both the data catalog and Chrome `_locales` resources as described in [README](../README.md) and register it in [`shared/ui-catalog.js`](../shared/ui-catalog.js).
- Prefer semantic, keyboard-operable controls and preserve accessible names, focus behavior, and visible states when changing the interface.
- Respect the established Viktor visual identity documented in [Visual Identity](VISUAL_IDENTITY.md).

## 6. Security, privacy, and reliability

- Never commit credentials, tokens, private user data, or other secrets. Do not log sensitive values.
- Request no more permissions, host access, or stored data than the feature requires. Explain and review any new permission as part of the change.
- Do not treat web-page content, message payloads, URLs, or persisted values as trusted without appropriate validation for their use.
- Avoid unsafe HTML injection and other patterns that allow page content to become executable markup or code.
- Account for extension lifecycle constraints, including service-worker suspension, tab closure, navigation, and API failures. Document best-effort limitations honestly rather than promising guarantees the browser cannot provide.

## 7. Tests and validation

- Add or update focused tests for behavior changes. Follow the existing Node.js built-in test runner conventions (`node:test`, assertions, and the repository's Chrome API mocks); do not add a test framework without approval.
- Cover relevant normal behavior, boundary conditions, and failure/recovery paths. Keep tests deterministic and independent of live browser services unless a manual browser acceptance test is specifically required.
- Run the automated suite from the repository root:

  ```sh
  npm test
  ```

- Test files are CommonJS under [`tests/`](../tests/), isolated from the root ES module package by [`tests/package.json`](../tests/package.json).
- Run `npm run build` to generate the installable extension under `dist/`. The build uses the manifest's runtime resources and excludes development and documentation files.
- Run `npm run clean` to remove the generated `dist/` directory.
- Run `npm run clean` to remove the generated package before or after local validation.

- Run ESLint for JavaScript changes:

  ```sh
  npm run lint
  ```

- Check formatting for changed supported files with the configured Prettier setup. `npm run format` writes across the repository's JavaScript, JSON, CSS, and Markdown files; do not run it indiscriminately if that would modify unrelated files.
- Report validation failures accurately, distinguishing issues introduced by the change from pre-existing failures.
- For browser-dependent behavior, perform the relevant manual Chrome checks documented in [Chrome Acceptance Checklist](../tests/chrome-acceptance.md). Load the generated `dist/` directory in Chrome to validate the packaged extension and report what was and was not verified.

## 8. Documentation and review readiness

- Update the [README](../README.md) or relevant technical documentation when behavior, setup, supported locales, limitations, or validation instructions change.
- Keep examples and commands consistent with the current repository; distinguish automated test results from manual browser checks.
- Before submitting, inspect the complete diff, ensure only Issue-related files changed, and summarize the implementation, validation performed, and known limitations in the Pull Request.
