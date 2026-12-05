# Contributing to Viktor

First of all, thank you for your interest in contributing to Viktor!

Viktor is an ongoing project, and contributions from people with different backgrounds, experiences, and ideas can help make it better.

Whether you have found a bug, identified an improvement, want to suggest a new feature, or simply want to help improve the documentation, your contribution is welcome.

This document explains how to participate in the project, submit contributions, and collaborate effectively.

## 1. About the Project

Viktor is a browser extension designed to help people maintain focus and productivity by limiting distractions while working in the browser.

The project aims to provide a focused, reliable, and intuitive experience, with a distinctive visual identity and a personality of its own.

All contributions should respect the project's core purpose, design principles, architecture, and long-term direction.

## 2. Ways to Contribute

There are several ways to contribute to Viktor:

- **Bug Reports:** Identify and report unexpected behavior, errors, or technical issues.
- **Feature Suggestions:** Propose new functionality or improvements to existing features.
- **Code Contributions:** Submit bug fixes, performance improvements, and approved features.
- **Documentation:** Improve explanations, technical documentation, and development guides.
- **Usability Feedback:** Suggest improvements to the user experience, interface, and accessibility.
- **Testing:** Help identify compatibility issues and verify that features work as expected.

Contributions of all sizes are appreciated.

## 3. Before You Start

Before working on a contribution, please:

1. Read the project's [`README.md`](README.md) to understand Viktor and its current development status.
2. Read the [`LICENSE.md`](LICENSE.md) to understand the terms governing access to and contributions to the project.
3. Read [`docs/CODE_STANDARDS.md`](docs/CODE_STANDARDS.md) to understand the project's coding conventions and quality requirements.
4. Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) to understand the project's architecture, structure, and technical decisions.
5. Check existing Issues and Pull Requests to avoid duplicating ongoing work.
6. Make sure your proposed changes are consistent with the project's objectives and established conventions.

All contributions must follow the mandatory Issue-based workflow described in Section 4.

## 4. Mandatory Issue-Based Workflow

Viktor follows a controlled contribution workflow to ensure that all development activities are properly documented, authorized, and traceable.

**No Fork, development branch, implementation intended for submission, or Pull Request may be created before an Issue has been documented and explicitly assigned by the project owner to the specific contributor.**

This requirement applies to all contributions, including bug fixes, features, refactoring, documentation, and other proposed changes.

### 4.1. Issue Creation

Every contribution must begin with an Issue.

Document Issues clearly, including the problem or opportunity, expected outcome, scope, relevant context, and acceptance criteria when applicable. The repository does not currently contain a dedicated Issue template.

The Issue should clearly describe:

- The problem or opportunity being addressed.
- The expected outcome.
- The scope of the proposed work.
- Relevant technical or contextual information.
- Acceptance criteria, when applicable.

Issues may be created by the project owner or proposed by community members.

Creating an Issue does not automatically authorize anyone to start working on it.

### 4.2. Owner Assignment and Authorization

Before any development work begins, the project owner must review the Issue and explicitly assign it to the contributor who is authorized to work on it.

Assignment is specific to the individual contributor and the corresponding Issue.

Only the contributor assigned to an Issue is authorized to implement and submit the changes associated with that Issue.

If an Issue has not been assigned to you, please do not:

- Fork the repository for that contribution.
- Create a development branch.
- Begin implementation intended for submission.
- Open a Pull Request.
- Submit code changes as an authorized contribution.

If you are interested in working on an Issue, express your interest in its discussion and wait for the project owner's assignment.

### 4.3. Fork and Branch Workflow

Once the project owner has assigned an Issue to a contributor, the contributor may begin the authorized development workflow.

The required sequence is:

1. **Issue Assignment:** The project owner assigns the existing Issue to the authorized contributor.
2. **Fork:** The contributor creates a Fork of the official Viktor repository under their own GitHub account.
3. **Clone:** The contributor clones their Fork to their local development environment.
4. **Branch:** The contributor creates a dedicated branch within their local clone, based on the latest appropriate version of the upstream `main` branch.
5. **Implementation:** The contributor implements the changes strictly within the scope of the assigned Issue.
6. **Testing:** The contributor tests and validates the implementation.
7. **Push:** The contributor pushes the development branch to their own Fork.
8. **Pull Request:** The contributor opens a Pull Request from their Fork to the official Viktor repository, referencing the assigned Issue.

**Important:** The Fork must be created before the development branch. Branches must be created within the contributor's Fork, not directly in the official repository.

Suggested branch naming conventions:

- `feature/issue-number-short-description`
- `fix/issue-number-short-description`
- `docs/issue-number-short-description`
- `refactor/issue-number-short-description`

For example:

`feature/42-focus-timer`

Contributors should never work directly on the official `main` branch.

### 4.4. Upstream Synchronization

Before starting implementation and whenever necessary during development, contributors should ensure that their Fork is synchronized with the official repository.

The official Viktor repository is considered the upstream repository.

Contributors should use the upstream `main` branch as the reference for their development branches, unless otherwise instructed by the project owner.

Care should be taken when synchronizing to avoid introducing unrelated changes or overwriting existing work.

### 4.5. Scope of Authorization

Authorization is limited to the scope of the assigned Issue.

If the implementation reveals additional requirements, architectural changes, or unrelated improvements, discuss them with the project owner before expanding the scope.

Work outside the original Issue must be documented in a separate Issue and explicitly assigned before proceeding.

## 5. Reporting Bugs

If you find a bug, please open an Issue and include a descriptive title, what happened and what you expected, reproduction steps, relevant environment details, and screenshots or logs when applicable. The repository does not currently contain a dedicated Issue template.

A good bug report should contain:

- **Title:** A short and descriptive summary of the problem.
- **Description:** What happened and what you expected to happen.
- **Steps to Reproduce:** Clear instructions for reproducing the issue.
- **Environment:** Browser version, operating system, and other relevant details.
- **Screenshots or Logs:** If applicable, include visual evidence or error messages.

Please be respectful and constructive when reporting issues.

Submitting a bug report does not automatically authorize you to implement a fix. Wait for the project owner's assignment.

## 6. Suggesting Features

Feature suggestions are welcome!

Before proposing a new feature, consider whether it supports Viktor's core purpose and improves the overall user experience.

When opening a feature request, please use the official Issue template and include:

- **Problem:** What problem are you trying to solve?
- **Proposed Solution:** How could the feature work?
- **Expected Benefits:** How would it improve Viktor?
- **Additional Context:** Examples, references, or mockups, if available.

Not every suggestion will necessarily be implemented, but thoughtful feedback is always appreciated.

Feature implementation requires a separate authorization through Issue assignment.

## 7. Code Contributions

Code contributions must follow the mandatory Issue-based workflow described in Section 4.

Code changes may only be submitted after the project owner has explicitly assigned the corresponding Issue to the contributor.

Once authorized, please follow these guidelines.

### 7.1. Coding Standards

All code contributions must comply with the project's official coding standards documented in [`docs/CODE_STANDARDS.md`](docs/CODE_STANDARDS.md).

Contributors are expected to follow the conventions, patterns, naming rules, formatting requirements, and quality guidelines established in that document.

If a contribution requires introducing a new convention or changing an existing standard, discuss it with the project owner before implementation.

### 7.2. Architecture Guidelines

All contributions must respect the project's documented architecture:

[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

Before modifying existing components or introducing new ones, contributors should understand how the affected functionality fits into Viktor's architecture.

Significant architectural changes must be discussed and approved by the project owner before implementation.

Contributors should avoid introducing unnecessary architectural complexity, duplicating existing functionality, or bypassing established design patterns.

### 7.3. General Guidelines

- Follow the existing project architecture and coding conventions.
- Keep changes focused and avoid unrelated modifications.
- Write clear, readable, and maintainable code.
- Use descriptive names for variables, functions, classes, and components.
- Avoid unnecessary dependencies.
- Consider performance, security, accessibility, and browser compatibility.
- Do not introduce breaking changes without prior discussion.
- Update relevant documentation when necessary.

### 7.4. Code Quality

Please ensure that your contribution:

- Does not introduce unnecessary complexity.
- Handles errors and unexpected situations appropriately.
- Does not expose sensitive information, credentials, or private data.
- Does not introduce known security vulnerabilities.
- Works consistently with the project's existing functionality.

### 7.5. Testing

Before submitting your contribution:

- Test the changes locally.
- Verify that existing functionality remains unaffected.
- Check for errors in the browser console.
- Run the project's available tests and validation tools.
- Include relevant testing information in your Pull Request.

If automated tests are unavailable for the affected functionality, describe the manual tests you performed.

## 8. Pull Requests

Pull Requests are only accepted when they correspond to an existing Issue that was previously documented and explicitly assigned by the project owner to the contributor.

Every Pull Request must reference its corresponding Issue.

Pull Requests must be created from the contributor's Fork and target the official Viktor repository.

The repository does not currently contain a Pull Request description template. Include the information listed in Section 8.1 when creating a Pull Request.

### 8.1. Pull Request Guidelines

Each Pull Request should:

1. Reference the assigned Issue using the appropriate GitHub closing keyword, such as `Closes #42`.
2. Explain the purpose of the changes.
3. Describe the main modifications.
4. Include testing information.
5. Include screenshots or recordings when relevant.
6. Mention any known limitations or potential side effects.

Pull Requests must remain focused on the scope of their assigned Issue.

### 8.2. Review Process

All Pull Requests are subject to review and approval by the project owner or authorized maintainers.

Feedback may include requests for clarification, modifications, additional tests, or changes to the proposed implementation.

Submitting a Pull Request does not guarantee acceptance or incorporation into Viktor.

The project owner retains final decision-making authority over the project's architecture, implementation, features, and development direction.

### 8.3. Merge Strategy: Squash and Merge Only

Viktor accepts contributions exclusively through GitHub's **Squash and Merge** strategy.

All Pull Requests must be integrated using Squash and Merge.

The repository is configured to allow only this merge method.

Other merge strategies, including regular merge commits and rebase merging, are not accepted.

Contributors should keep their Pull Requests organized and provide clear commit messages so that the resulting squashed commit accurately represents the contribution.

The project owner or an authorized maintainer is responsible for completing the merge after approval.

## 9. Design and User Experience Contributions

Viktor has a distinctive visual identity and personality.

Contributions involving interface design, illustrations, icons, animations, and user interactions should respect the established visual identity and design guidelines.

Before proposing significant visual changes, please discuss them with the project owner.

The goal is to maintain a consistent, recognizable, and intuitive experience throughout the extension.

## 10. Security Issues

If you discover a security vulnerability, please do not disclose it publicly through a GitHub Issue or Pull Request.

Instead, report it privately to the project owner through an appropriate private communication channel.

Please include:

- A description of the vulnerability.
- The affected component or functionality.
- Steps to reproduce the issue.
- Potential impact, if known.
- Any suggested mitigation.

Responsible disclosure helps protect Viktor and its users.

## 11. Intellectual Property and Licensing

Viktor is a proprietary, source-available project governed by the **Viktor Source-Available Collaboration License (VSACL), Version 1.0**.

Access to the source code and permission to contribute do not grant general rights to copy, redistribute, commercialize, or create independent projects based on Viktor.

All contributors must review and comply with the project's [`LICENSE.md`](LICENSE.md).

### 11.1. Contributions and Ownership

By submitting a contribution, you acknowledge and agree to the contribution terms established in Section 4 of the VSACL.

In particular:

- You retain ownership of your original contributions, unless otherwise agreed in writing.
- You grant the project owner the rights specified in Section 4.2 of the VSACL.
- You confirm that you have the legal right to submit your contribution.
- You agree not to submit third-party materials without the necessary permissions.
- You understand that accepted contributions may be incorporated into commercial versions of Viktor.

Contributions may be submitted through Pull Requests, patches, or other explicitly accepted channels.

Additional written agreements may be required when appropriate.

### 11.2. No Independent Redistribution

Contributing to Viktor does not grant permission to independently distribute, sell, sublicense, or incorporate the project's proprietary source code into unrelated projects.

All such activities remain subject to the VSACL.

## 12. Communication and Collaboration

We believe good collaboration starts with mutual respect.

When participating in discussions, reviews, or other project activities, please:

- Be respectful and constructive.
- Provide clear explanations for your suggestions.
- Be open to feedback and alternative approaches.
- Focus discussions on the project rather than individuals.
- Avoid personal attacks, harassment, or discriminatory behavior.
- Respect the time and effort of everyone involved.

A friendly and collaborative environment benefits everyone.

## 13. If You Are Using AI Coding Agents

Contributors who use AI coding agents or AI-assisted development tools must follow the project instructions and applicable skills in the repository's `.agents/skills/` directory. There is currently no `docs/AI_CODING.md` file.

This document explains how AI coding agents should be used within the Viktor project, including which skills are recommended or mandatory, project-specific instructions, workflow requirements, and restrictions applicable to AI-assisted contributions.

The repository's `.agents/` directory contains instruction documents and skills intended primarily for AI coding agents. Contributors using such agents are responsible for ensuring generated changes comply with this guide, the code standards, the architecture, and the license.

Contributors are responsible for reviewing AI-generated changes and ensuring that all submitted work complies with the project's requirements, coding standards, architecture, and licensing terms.

Using an AI coding agent does not exempt contributors from any of the rules established in this document.

## 14. Final Notes

Thank you for taking the time to contribute to Viktor.

Every thoughtful suggestion, bug report, improvement, and discussion helps move the project forward.

We appreciate your interest in helping Viktor become a better tool for people who want to focus on what matters.

**Let's build something meaningful together.**

---

**Viktor — Contributing Guidelines**

For coding requirements, refer to [`docs/CODE_STANDARDS.md`](docs/CODE_STANDARDS.md).

For architectural documentation, refer to [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

For licensing terms, please refer to [`LICENSE.md`](LICENSE.md).