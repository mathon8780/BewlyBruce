# 贡献指南

[English](CONTRIBUTING.md) | [官话 - 简体中文](CONTRIBUTING-cmn_CN.md) | [官話 - 繁体中文](CONTRIBUTING-cmn_TW.md) | [廣東話](CONTRIBUTING-jyut.md)

环境要求、各浏览器开发命令、验证和打包步骤见[本机开发与构建](LOCAL_DEVELOPMENT-cmn_CN.md)。

## 🤝 贡献

### 关于分支

#### 常驻分支

- **Main**: 用此分支进行错误修复、新功能的开发、性能改进或对国际化（i18n）文件的修改。

#### 其他临时分支

- **feat/**: 此分支用于提交新的功能
- **doc/**: 此分支专门用于修复文档, 不涉及功能改动。
- **fix/**: 此分支专门用于修复 dev 分支中出现的错误。

### Commit 规范

每次提交都必须遵循 Conventional Commits 格式：`<type>[可选 scope]: <description>`。提交标题、正文和 footer 均使用英语。

编写提交信息前，先运行 `git log -12 --oneline`，参考近期相关提交的类型、scope 和措辞。标题使用简洁的英语祈使句，准确描述本次改动。面向代码代理的持久规则见仓库根目录的 [AGENTS.md](../AGENTS.md)。

你也可以参照 [Angular commit message guidelines](https://github.com/angular/angular/blob/22b96b9/CONTRIBUTING.md#-commit-message-guidelines)

- `feat`：新功能
- `fix`：修复 Bug
- `docs`：文档更新
- `style`：不影响代码含义的更改（空格、格式、缺少分号等）
- `refactor`：重构代码
- `test`：添加或更新测试
- `chore`：构建过程或工具链的变更
- `perf`：性能改进
- `ci`：持续集成/交付的变更
也欢迎增加 scope 和 footer
例如:

```text
fix(dock): adjust scaling margins to prevent dock overflow

Account for the scaled dock width when calculating its margins.
```

### I18n

- 在进行翻译时，如果你遇到一种你不熟悉的语言，可以使用另一种你已经翻译过的语言，并在 PR 中指出你无法翻译的语言。

- **请手动维护 i18n 国际化文件！！！** 不要使用 `i18n Ally` 或其他扩展来维护它们。我知道你可能会感到困惑或不喜欢这样做，但使用 `i18n Ally` 进行维护会不确定翻译放在哪里或删除代码注释。
