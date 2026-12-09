# Security Policy

## Supported Versions

Use this section to tell people about which versions of your project are
currently being supported with security updates.

| Version | Supported          |
| ------- | ------------------ |
| 1.0.0   | :white_check_mark: |
| < 1.0.0 | :x:                |

## Reporting a Vulnerability

Use this section to tell people how to report a vulnerability.

**Do not** disclose security vulnerabilities publicly through GitHub Issues or
Pull Requests. Instead, report it privately to the project owner through an
appropriate private communication channel.

Please include:

- A description of the vulnerability.
- The affected component or functionality.
- Steps to reproduce the issue.
- Potential impact, if known.
- Any suggested mitigation.

You can expect:

- An acknowledgment that your report was received.
- Periodic updates on the status of the investigation and remediation.
- A determination of whether the vulnerability is accepted or declined.
- If accepted, a fix in a future release of Viktor.

Viktor is a client-side Chrome Manifest V3 extension with no backend. Sessions
and preferences are stored locally in the browser through `chrome.storage.local`;
no credentials, tokens, or private user data are collected or transmitted by
the extension. Report any findings that could affect the confidentiality,
integrity, or availability of locally stored session data, extension behavior,
or Chrome extension APIs used by Viktor.

Responsible disclosure helps protect Viktor and its users.