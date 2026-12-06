<div align="center">

# ◼ Viktor — Focus Lock

### Reclaim your focus. One page at a time.

A Chrome extension that helps you stay on the page you chose during a focus session—with a geometric companion always in view.

[![Chrome](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](manifest.json)
![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?logo=javascript&logoColor=111111)
![License](https://img.shields.io/badge/license-proprietary-9B1C1C)
![Status](https://img.shields.io/badge/status-in%20development-555555)

</div>

---

## 📖 About

Viktor is a focus-lock extension for Chrome. Choose a page, start a session, and let Viktor help you stay with what matters. Its compact interface stays on the page, while session controls are always close at hand.

Built as a **Chrome Manifest V3** extension with no backend, Viktor stores sessions and preferences locally in your browser.

## ✨ Features

- **Flexible focus sessions** — stay focused indefinitely or set a timer.
- **A companion on the page** — a floating mascot and compact panel with clear ready and locked states.
- **Intentional unlocking** — a short wait before confirming helps prevent impulsive exits.
- **Session continuity** — persisted state and recovery attempts in some tab-close or browser-restart scenarios.
- **English and Portuguese interface** — switch languages in the settings.
- **Accessible interaction** — named controls, keyboard support, and respect for reduced-motion preferences.

> Navigation protection and tab recovery are best-effort features. Chrome does not allow extensions to guarantee that every exit or tab closure can be prevented.

## 🚀 Development Installation

### Requirements

- Google Chrome
- Node.js 18 or later

### Load the extension in Chrome

```bash
npm install
npm run build
```

1. Open `chrome://extensions` and enable **Developer mode**.
2. Select **Load unpacked** and choose the generated folder, for example `dist/viktor-1.0.0/`.
3. Open an HTTP or HTTPS page and select Viktor from the extensions toolbar.

The build reads the version from `manifest.json` and creates an unpacked folder at `dist/viktor-<version>/` and a packed archive at `dist/viktor-<version>.zip`. The `dist/` directory is recreated on each build.

## 🧪 Development and Testing

```bash
npm test
npm run lint
npm run build
```

Automated tests use `node:test` and Chrome API mocks; they do not replace browser testing. For real-browser installation, interface, session, navigation, and recovery scenarios, see the [Chrome Acceptance Checklist](tests/chrome-acceptance.md).

## 📚 Documentation

- [Architecture and technical flows](docs/ARCHITECTURE.md)
- [Visual identity](docs/VISUAL_IDENTITY.md)
- [Code standards](docs/CODE_STANDARDS.md)
- [Contribution and Issue workflow](CONTRIBUTING.md)
- [License and usage permissions](LICENSE.md)
- [Chrome Acceptance Checklist](tests/chrome-acceptance.md)

This README provides an overview and getting-started instructions. Detailed architecture, limitations, validation, and contribution guidance live in the documents above.

## 🤝 Contributing

Suggestions and bug reports are welcome through [GitHub Issues](https://github.com/mouraobuilds/viktor/issues). Development follows an Issue-based workflow: read the [contribution guidelines](CONTRIBUTING.md) and wait for the project owner's assignment before starting implementation or submitting changes.

## Sponsors

Viktor is independently developed and maintained. If it helps you protect your time and focus, consider [supporting the developer on Ko-fi](https://ko-fi.com/mouraobuilds).

Your voluntary support helps sustain development, dedicate time to improvements, and keep the project maintained. Financial support is never required to use Viktor or follow its progress—sharing the project and sending feedback are valuable ways to help, too. Thank you for being part of it!

## 📄 License

Viktor is released under the [Viktor Source-Available Collaboration License (VSACL)](LICENSE.md), not a permissive open-source license. Review the license for permitted uses and restrictions on redistribution and commercial use.

---

<div align="center">
  <sub>Made with focus and care by Pedro Victor Braga Mourão.</sub>
</div>
