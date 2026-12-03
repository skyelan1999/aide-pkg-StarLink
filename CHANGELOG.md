# Changelog

## 0.1.10 — Active local mount workspaces

- 支持在 Aide 的额外本机挂载工作区内查询，只使用当前生效的宿主映射和 AI 可见索引。
- 对 Windows 盘符和路径按组件匹配；不使用未生效、歧义、过期或越界的挂载。

## 0.1.9 — Cold index recovery

- StarLink 数据查询可让支持后台续扫的 Aide 宿主继续处理当前 AI 可见索引，无需打开独立星图页面。
- 首次 HTTP 503 时重新验证工作区、锁定状态、可见策略后重试同一模式一次；有剩余批次时保留部分覆盖说明，不根据轻量状态检查判定索引为空。
- 兼容宿主合法的空快照表示，保留 Windows 盘符、SSH 工作区身份和 AI 范围限制；不改变工作台背景或用户权限。


## 0.1.8 — Windows workspace compatibility

- Windows 盘符工作区位于 Aide 的本机目录根，且映射到宿主已确认的标准 `/local` 路径时，StarLink 对话工具可读取对应 AI 可见索引。
- 核对工具绑定的工作区身份和真实根目录；跨盘符、越界和无法核验的自定义挂载继续拒绝，不改权限。
- 插件升级独立于 Aide 主程序升级；此项不改变知识星图界面。

## 0.1.7 — 2026-12-02

- 提供文件名、符号和索引内容专用搜索及精简结果，按索引修订复用查询。
- 搜索记录实际检查量及当页命中的发现顺序，不把独立命中连成证据路径。
- 移除路径全局 24 跳上限；逐页最多返回 64 跳，用相同索引修订继续。
- 查询需 Aide 0.1.19.0 RC1 或更新的 AI 范围索引宿主；旅程回放和长路径显示另需相应新版 Aide 工作台。

## 0.1.6 — 2026-11-12

- Use Unicode 17 default full case folding plus canonical normalization, preserving original excerpt positions (#804/#805 in Aide).
- Request and require explicit AI-scoped host graph snapshots; invalidate cached data after visibility changes (#796 in Aide). Requires the corresponding Aide host update.
- Includes authorized SSH workspace graph support from the merged 0.1.6 implementation; requires Aide 0.1.19.0 RC1. Host and installed plugin upgrades are separate.

## 0.1.4 — 2026-10-20

- 补充 MIT LICENSE，package.json 和插件清单明确声明 MIT。
- ZIP 随包分发许可证及包元数据，市场许可证登记更新为 MIT。
- 查询工具实现保持 0.1.3 版本。

## 0.1.3 — 2026-10-19

- 配合 Aide 0.1.17.2 RC1，检索有界标题和函数声明索引，返回命中片段及源行号。
- 不缓存全文，不生成调用关系；旧宿主继续使用摘要检索。
- 建议 AI 搜索 limit=5–20；保留覆盖范围、截断和过期标志。
- 17项插件回归通过；同目录结构题新增2项命中，详细比较方法随包提供。

## 0.1.2 — 2026-10-19

- 使用宿主支持的常驻插件进程和 HTTPS 连接复用。
- 按工作区/策略/锁屏代际隔离内存快照，使用增量游标同步变更、删除和服务端 reset。
- 复用归一化检索字段、节点和关系索引；只格式化最终返回的搜索项。
- 同快照对照：搜索热查询中位耗时提升 14.3 倍，所有结果与旧版一致；冷启动与全量装载单列。

## 0.1.1 — 2026-10-19

- 移除独立工作台与全部界面资源，直接在 Aide 对话中使用。
- 保留五个只读 AI 查询工具，工具实现与 v0.1.0 完全一致。
- 提供 Release 安装包和插件市场登记。

## 0.1.0 — 2026-10-19

- 新增五个可执行星图查询工具。
- 新增摘要、搜索、来源详情和证据路径快捷工作台。
- 返回索引完整性与来源范围；核对工作区和锁屏代际。
- 提供无外部依赖的 ZIP 打包和回归测试。


## 0.1.6 implementation details

- Query the matching host graph for SSH workspaces with no local-root fallback.
- Preserve explicit AI scope, lock/epoch/policy guards and Unicode/cache behavior.
- Unit tests and exact candidate ZIP/daemon acceptance against a real isolated SSH workspace passed; publication is separate.
