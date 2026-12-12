# 貢獻指南

[English](CONTRIBUTING.md) | [官话 - 简体中文](CONTRIBUTING-cmn_CN.md) | [官話 - 繁体中文](CONTRIBUTING-cmn_TW.md) | [廣東話](CONTRIBUTING-jyut.md)

環境需求、各瀏覽器開發指令、測試和打包步驟請見[本機開發與建置](LOCAL_DEVELOPMENT-cmn_CN.md)。

## 🤝 貢獻

### 關於分支

#### 永久分支

- **Main**：用於錯誤修正開發新功能、性能改進或修改國際化（i18n）文件的分支。

#### 其他臨時分支

- **feat/**：用於提交新功能的分支
- **doc/**：專門用於修正文檔，無功能更改的分支。
- **fix/**：專門用於修正 dev 分支中的錯誤的分支。

### Commit 規範

你也可以參考 [Angular commit message guidelines](https://github.com/angular/angular/blob/22b96b9/CONTRIBUTING.md#-commit-message-guidelines)

- `feat`：新功能
- `fix`：錯誤修復
- `docs`：文檔更新
- `style`：不影響程式碼含義的更改（空白、格式、缺少分號等）
- `refactor`：重構程式碼
- `test`：添加或更新測試
- `chore`：對構建過程或工具鏈進行更改
- `perf`：效能改進
- `ci`：持續集成/交付更改
也歡迎添加範圍和腳註
例如：
`fix(dock)：xxx`
`變更描述`
`相關 PR：url`

### I18n

- 在進行翻譯時，如果你遇到一種你不熟悉的語言，你可以使用另一種你已經翻譯過的語言來翻譯，並在 PR 中指出你無法翻譯的那個語言。
- **請手動維護 i18n 國際化語系檔！！！** 請勿使用 `i18n Ally` 或其他擴充套件來進行維護。 我知道你可能會感到困惑，或者可能不喜歡這樣做，但使用 `i18n Ally` 進行維護後，將不確定翻譯放在哪裏，或刪除程式碼註解。
