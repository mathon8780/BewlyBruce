# 貢獻指南

[English](CONTRIBUTING.md) | [官话 - 简体中文](CONTRIBUTING-cmn_CN.md) | [官話 - 繁体中文](CONTRIBUTING-cmn_TW.md) | [廣東話](CONTRIBUTING-jyut.md)

環境要求、各瀏覽器開發指令、測試同打包步驟請睇[本機開發同建置](LOCAL_DEVELOPMENT-cmn_CN.md)。

## 🤝 貢獻

### 關於分支

#### 永久分支

- **Main**：用呢個分支進行執 bug、新功能嘅開發、改進效能抑或執語系檔（i18n）。

#### 其他臨時分支

- **feat/**：提交新功能嘅分支
- **doc/**：專門愛嚟執文檔，無功能變動嘅分支。
- **fix/**：專門愛嚟執 dev 分支上嘅 bug。

### Commit 慣例

你亦可以參考 [Angular commit message guidelines](https://github.com/angular/angular/blob/22b96b9/CONTRIBUTING.md#-commit-message-guidelines)

- `feat`：新功能
- `fix`：執 bugs
- `docs`：文檔更新
- `style`：唔影響代碼意思嘅變動（空白、格式、冇咗分號等）
- `refactor`：代碼重構
- `test`：新增或更新測試
- `chore`：對建設過程或工具鏈進行更改
- `perf`：效能改進
- `ci`：持續集成/交付更改
歡迎添加範疇同腳註
例如：
`fix(dock)：xxx`
`變更描述`
`相關 PR：url`

### i18n

- 喺翻譯嗰陣，若然你遇到一種你唔熟嘅語言，你可以用第種識翻譯嘅語言來翻譯，兼且喺 PR 講明你唔識譯邊種語言。
- **請手動維護 i18n 國際化語系檔！！！** 請勿使用 `i18n Ally` 抑或其他擴充套件維護。 我知你可能唔係幾明，抑或可能唔鍾意咁樣，但係用 `i18n Ally` 進行維護之後，你唔之你翻譯咗嘅內容擺喺邊處，或剷咗程式碼註解。
