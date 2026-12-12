# Contribution Guide

[English](CONTRIBUTING.md) | [官话 - 简体中文](CONTRIBUTING-cmn_CN.md) | [官話 - 繁体中文](CONTRIBUTING-cmn_TW.md) | [廣東話](CONTRIBUTING-jyut.md)

See [Local development and builds](LOCAL_DEVELOPMENT-cmn_CN.md) for prerequisites, Chromium and Firefox commands, testing and packaging.

## 🤝 Contribution

### About Branches

#### Permanent Branches

- **Main**: Use this branch for bug fixes, developing new features, performance improvements, or modifications to internationalization (i18n) files.

#### Other Temporary Branches

- **feat/**: This branch is used to submit new features
- **doc/**: This branch is specifically used for fixing documentation, no functional changes.
- **fix/**: This branch is specifically used for fixing errors in the dev branch.

### Commit Convention

Every commit must use Conventional Commits: `<type>[optional scope]: <description>`. Write the subject, body, and footer entirely in English.

Before composing a message, run `git log -12 --oneline` and follow the relevant recent conventions for types, scopes, and wording. Use a concise imperative subject that accurately describes the change. Persistent instructions for coding agents are in the root [AGENTS.md](../AGENTS.md).

You can also refer to the [Angular commit message guidelines](https://github.com/angular/angular/blob/22b96b9/CONTRIBUTING.md#-commit-message-guidelines)

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation update
- `style`: Changes that do not affect the meaning of the code (white-space, formatting, missing semi-colons, etc)
- `refactor`: Code refactoring
- `test`: Add or update tests
- `chore`: Changes to the build process or toolchain
- `perf`: Performance improvement
- `ci`: Changes to continuous integration/delivery
Also welcome to add scope and footer
For example:

```text
fix(dock): adjust scaling margins to prevent dock overflow

Account for the scaled dock width when calculating its margins.
```

### I18n

- When doing translations, if you have a language you are not familiar with, you can use another language that you have translated and point out what language you cannot translate in the pull request.

- **Please MANUALLY MAINTAIN the i18n files!!!** Do not use `i18n Ally` or other extensions to maintain them. I know you might be confused or might not like this, but using `i18n Ally` for the maintenance will make it uncertain where to place the translations afterward or delete the code comments.
