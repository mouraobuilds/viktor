# Privacy Policy

**Last Updated:** December 25, 2026  
**Applies to:** Viktor — Focus Lock (Version 1.2.0)

## 1. Introduction

Viktor — Focus Lock ("Viktor", "the Extension", or "we") is a Chrome Manifest V3 browser extension designed to help users maintain focus by protecting a selected webpage against supported navigation attempts.

Viktor is built with a privacy-first approach. The Extension operates entirely within the user's browser, without a backend, external account system, or cloud-based data storage.

This Privacy Policy explains what information Viktor accesses, how it is processed and stored, and how user privacy is protected.

By installing and using Viktor, you acknowledge the practices described in this policy.

## 2. Information Collection and Processing

Viktor does not collect or transmit personal information to external servers.

The Extension processes only the information necessary to provide its core functionality.

### 2.1. Locally Stored Information

Viktor uses the Chrome Storage API (`chrome.storage.local`) to store information such as:

- Focus session state and configuration.
- Selected focus mode and timer duration.
- User preferences and interface language.
- The `viktorKeepAwake` preference that controls whether the system is kept awake during active focus sessions.
- Information required to maintain or recover an active session.
- Original and last known webpage URLs associated with focus sessions.
- Website domain names used to associate the floating Viktor interface with its saved position.

In particular, the Extension may store:

- `originalUrl`: the original URL associated with a focus session.
- `lastKnownUrl`: the last known URL associated with a focus session, used to support session recovery.
- `viktorPosition`: locally stored interface-position information associated with website domain names, such as `google.com` or `github.com`, rather than complete webpage URLs.

This information remains within the user's browser and is used exclusively to provide Viktor's focus-session functionality and preserve user preferences.

Viktor does not transmit these stored URLs, domain names, or other locally stored session information to the developer or external services.

### 2.2. Browser and Tab Information

Viktor accesses certain browser and tab information to:

- Identify the tab associated with a focus session.
- Monitor relevant navigation events.
- Detect supported attempts to leave a protected page.
- Maintain session state across relevant browser lifecycle events.
- Attempt to recover protected sessions when supported by Chrome.

This information is processed locally and is used exclusively to provide the Extension's focus-protection functionality.

Although Viktor may store limited webpage URLs associated with focus sessions and website domain names for interface positioning, it does not maintain a browsing history database, build user browsing profiles, or transmit browsing activity to external servers.

### 2.3. Website Content and Page Access

Viktor's content scripts are configured to run on HTTP and HTTPS webpages. This access allows the Extension to provide its floating interface and support its focus-session functionality.

Viktor may inject scripts and interface elements into webpages to display the floating mascot, provide the control panel, and implement the Extension's interaction and protection mechanisms.

Page access is used exclusively for the Extension's stated functionality.

Viktor does not read, collect, extract, or store website content, form entries, input field values, passwords, or other information entered by users into webpages.

## 3. Permissions and Their Purpose

Viktor requests browser permissions only when necessary to implement its core functionality.

The following permissions serve these purposes:

| Permission       | Purpose                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `storage`        | Store focus sessions, preferences, and configuration locally.                                                                                          |
| `tabs`           | Identify and manage the tab associated with a protected session.                                                                                       |
| `alarms`         | Track timer-based sessions and detect when their configured duration expires.                                                                          |
| `webNavigation`  | Monitor relevant navigation events and detect supported attempts to leave a protected page.                                                            |
| `power`          | Prevent system sleep while at least one active focus session is protected and the user has enabled the setting. The display may still dim or turn off. |
| Host permissions | Allow the Extension to access webpages where its interface and focus-protection functionality are required.                                            |

These permissions are not used for advertising, user profiling, or unrelated data collection.

## 4. Data Storage and Security

Viktor stores the information required for its functionality locally using Chrome's `chrome.storage.local` API.

This includes session information, original and last known webpage URLs associated with focus sessions, website domain names used for interface positioning, and user preferences.

Viktor does not operate a backend server or maintain an external database containing user information.

The Extension does not transmit the following information to the developer or external services:

- Personal identification information.
- Account credentials or authentication tokens.
- Financial or payment information.
- Private communications.
- Location information.
- Website content, form entries, or input field values.
- Stored session URLs, website domain names, or browsing information.

Because information remains within the browser, its protection also depends on the security of the user's device, browser profile, and Chrome environment.

## 5. Data Sharing and Third Parties

Viktor does not sell, rent, trade, or share user information with third parties.

The Extension does not integrate external analytics, advertising, or tracking services as part of its functionality.

No user information is transmitted to the developer or external services through Viktor's normal operation.

Chrome and the browser environment remain subject to their own privacy policies and data-handling practices.

## 6. Data Retention and Deletion

Locally stored information is retained as necessary to maintain user preferences and focus sessions.

Users can remove Viktor's locally stored information by:

- Clearing the Extension's stored data through Chrome's extension management settings.
- Removing the Viktor extension from Chrome, which causes Chrome to remove its associated locally stored extension data as part of the extension's removal process.

Viktor does not maintain external copies, backups, or synchronized versions of locally stored information. No Viktor-managed data is retained outside the user's browser after the Extension is uninstalled.

## 7. Children's Privacy

Viktor does not knowingly collect personal information from children or any other users.

Since the Extension does not operate a backend or collect personal information for external processing, it does not maintain user profiles or accounts.

## 8. Changes to This Privacy Policy

This Privacy Policy may be updated when Viktor's functionality, permissions, or privacy practices change.

Any revised version will be published in the project's official repository, with an updated revision date.

Users are encouraged to review this document periodically to remain informed about Viktor's privacy practices.

## 9. Contact

For questions, concerns, or requests regarding this Privacy Policy or Viktor's data-handling practices, contact the project owner through the project's official GitHub repository:

https://github.com/mouraobuilds/viktor

For security vulnerabilities, please follow the private reporting procedure described in [SECURITY.md](SECURITY.md).

## 10. Privacy Commitment

Viktor is designed to help users protect their attention without compromising their privacy.

The Extension operates locally, minimizes data access to what is necessary for its functionality, and does not rely on external data collection or user tracking.

**Your focus belongs to you. Your data does too.**

---

Viktor — Focus Lock  
Developed and maintained by [mouraobuilds](https://github.com/mouraobuilds).
