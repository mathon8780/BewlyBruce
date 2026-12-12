# 仓库优化记录

## 已实施

| 范围 | 改动 | 主要实现 |
| --- | --- | --- |
| 设置 | 后台按存储键串行合并变更字段，不同键可并行；标签页监听存储变化，保留本地待保存字段；保存失败可向调用方传播 | `useStorageLocal.ts`、`background/messageListeners/storage.ts` |
| 导入 | 设置类型、枚举及过滤规则在入口校验，整份通过后再应用；默认值与类型集中维护 | `logic/settings.ts` |
| 分页 | 修复番剧与动态末页遗漏；失败后恢复 loading；排行榜和弹窗忽略过期响应，提供重试 | `useAsyncTask.ts`、相关页面与弹窗 |
| 启动 | 挂载成功后接管首页；样式等待有截止时间；异步视图加载失败显示重试入口 | `runtime.ts`、`extensionStyles.ts`、`lazyComponent.ts` |
| 评论 | 初次发现评论后处理变更节点；延迟 Shadow Root 只检查待发现元素，隐藏页面暂停发现 | `commentFilter.ts` |
| 订阅 | 两类订阅并行读取，各自保持分页顺序；失败保留成功页面，完成全集去重排序后展示；显示已加载数量 | `subscribedSeries.ts` |
| 预览 | 同视频共享进行中请求；最后一个调用方离开后取消后台请求；变更操作显式禁止合并 | `inflightRequest.ts`、`api.ts`、`background/utils.ts` |
| 壁纸 | 图片缓存按字节控制，保存记录与缓存分开；提供占用与清理入口；未引用且超过一分钟的图片可清理 | `wallpaperStorage.ts`、设置关于页 |
| 资源 | 扩展按输入名称加载本机字体，不枚举字体列表，构建时跳过仅供本地样式预览使用的字体目录；频道图标、顶栏弹窗及其他语言按需加载；修复占位图资源地址 | `fontSettings.ts`、`localFonts.ts`、`prepare.ts`、`i18n.ts`、顶栏、样式 |
| 共享逻辑 | 新旧顶栏共用悬停、定位和弹窗逻辑。首次登录后读取未读数，切换账号时清除旧弹窗和计数，忽略旧响应 | `useTopBar.ts`、`useTopBarLayout.ts`、`useTopBarData.ts`、`useTopBarPolling.ts` |
| 交互与权限 | 清理 Select 全局事件，补键盘选择、弹窗焦点管理和 Input 属性透传；校验窗口消息来源，收窄可访问资源并移除 tabs 权限 | 基础控件、iframe、`manifest.ts` |
| 构建发布 | 移除未启用的演示页与构建入口；清理只针对生成目录；发布源码包与构建源码对应；统一 Node 24 | 配置与构建脚本 |
| 顶栏分页 | 收藏、历史和动态支持手动及滚动翻页。历史分页游标独立于列表，删空当前页后仍能继续加载 | `usePopupPagination.ts`、`useAsyncTask.ts` |
| 列表操作 | 顶栏按条目拦截重复提交，历史和稍后再看整页操作串行执行。收藏批处理共享响应校验，单独处理未确认的请求 | `useListAction.ts`、`Favorites.vue` |
| 设置界面 | 分类标题跟随当前语言和选项。切换分类时保留未完成的字体校验，新输入使旧结果失效 | `Settings.vue`、`FontSettings.vue` |
| 收藏 | 取消成功后按资源和收藏时间过滤旧记录。切换列表时保留侧栏吸顶空间 | `Favorites.vue`、`useFolderPrivacy.ts`、`FolderTransferDialog.vue` |
| 合集 | 校验分页长度、数量和重复项，异常时保留已有快照。首次加载先展示列表，再补全头像 | `favoriteSeason.ts`、`useFavoriteSeason.ts` |

## 验证范围

检查命令见[本机开发与构建](LOCAL_DEVELOPMENT-cmn_CN.md)。单元测试使用模拟接口，不能覆盖登录后的实际页面、浏览器布局或扩展商店审核。订阅全局排序仍需保留全集，浏览窗口上限只限制当前展示的数据。

## 历史测量

2026-10-26 的字体转换将单个中文字库从 24,400,944 字节缩至 10,024,652 字节，约减少 59%。此数据仅指字体文件。更早的[性能审查](PERFORMANCE_AUDIT-cmn_CN.md)与[实施记录](PERFORMANCE_CHANGES-cmn_CN.md)保留当时的测量条件与结果。
