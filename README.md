<div align="center">
  <table>
    <tr>
      <td align="center" valign="middle">
        <img src="assets/icon-ready.svg" alt="Viktor — Focus Lock" width="200" />
      </td>
      <td align="center" valign="middle">
        <h1>Viktor — Focus Lock</h1>
        <h3>Reclaim your focus. One page at a time.</h3>
        <p>A browser focus companion that stays by your side, helping you remain on the page you choose and resist the urge to leave.</p>
        <p>
          <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-000000?logo=googlechrome&logoColor=white" alt="Chrome" />
          <img src="https://img.shields.io/badge/JavaScript-ES%20Modules-000000?logo=javascript&logoColor=white" alt="JavaScript" />
          <img src="https://img.shields.io/badge/License-Proprietary-000000" alt="License" />
          <img src="https://img.shields.io/badge/Current Version-v1.2.2-000000" alt="License" />
        </p>
      </td>
    </tr>
  </table>
</div>

---

## 📖 About Viktor

Viktor is a browser focus companion designed to help you stay on the page you choose, keep distractions at bay, and make more intentional decisions about your time online.

With a persistent floating mascot, focused browsing sessions, and a deliberate unlock process, Viktor brings a small but meaningful presence to your browsing experience.

Built as a Chrome Manifest V3 extension, Viktor operates entirely within your browser. Sessions and preferences are stored locally, with no backend or external account required.

## ✨ Focus Modes

### ∞ Indefinite

Stay focused for as long as you need. The session has no timer-based end, and you can request an unlock whenever you choose. Confirming the request is available after a **10-second waiting period**.

### ⏱ Timer

Choose a duration from **1 to 720 minutes**. Viktor displays the remaining time and ends the session when the timer expires. You can also request an unlock before time is up, subject to the same waiting period.

## 💻 Keep computer awake

During an active focus session, Viktor can prevent the computer from sleeping due to inactivity. This option is enabled by default and can be toggled in the panel **Settings**. Viktor uses the `"system"` level of the `chrome.power` API, which prevents system sleep but allows the screen to be turned off or dimmed. This does not prevent a full computer shutdown.

## 🌐 Available Languages

Choose the interface language from Viktor's **Settings** panel:

- **English (United States)**
- **Español (España)**
- **Português (Brasil)**

Your selection is saved locally. If no saved preference is available, Viktor uses a supported Chrome display language, with English as the fallback.

## 🧩 Your Companion on the Page

- A draggable mascot and compact panel that stay close while you work.
- Clear ready and protected states, with session status and timer information.
- Keyboard-accessible controls and support for reduced-motion preferences.
- Best-effort protection for selected same-tab navigation attempts.
- Session persistence and attempts to recover a protected tab in some lifecycle scenarios.

Navigation protection and tab recovery have browser limitations. Viktor cannot guarantee that every navigation, tab closure, browser shutdown, or extension disablement will be prevented. See [Architecture and known limitations](docs/ARCHITECTURE.md) for details.

## 📚 Documentation

- [Architecture, behavior, and limitations](docs/ARCHITECTURE.md)
- [Visual identity and interface principles](docs/VISUAL_IDENTITY.md)
- [Code standards](docs/CODE_STANDARDS.md)
- [AI-assisted development](docs/AI_CODING.md)
- [Contribution and Issue workflow](CONTRIBUTING.md)
- [Chrome browser acceptance checklist](tests/chrome-acceptance.md)
- [Security policy](SECURITY.md)
- [Privacy policy](PRIVACY_POLICY.md)
- [Releases and changelogs](https://github.com/mouraobuilds/viktor/releases)
- [License and usage permissions](LICENSE.md)

## 🤝 Feedback and Contributions

Found a problem or have an idea? Share it through [GitHub Issues](https://github.com/mouraobuilds/viktor/issues). Contributions follow the project's Issue-based process: read and review [how to contribute](CONTRIBUTING.md) and wait for the project owner's assignment before beginning implementation or submitting changes.

## Sponsors

Viktor is independently developed and maintained. If it helps you protect your time and attention, you can [![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/C4X22BN7F5).

Support is completely voluntary and is not required to use Viktor. Contributions help make time for ongoing maintenance and future improvements. Sharing Viktor or sending thoughtful feedback is also a meaningful way to support the project. Thank you!

## 📄 License

Viktor is available under the [Viktor Source-Available Collaboration License (VSACL)](LICENSE.md). It is **not** a permissive open-source license; consult the license for terms governing access, contributions, redistribution, and commercial use.

---

<div align="center">
  <sub>Made with focus and care by <a href="https://github.com/mouraobuilds">mouraobuilds</a>.</sub>
</div>
