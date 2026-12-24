# PiliPlus-TV 1.5.2 · 本地测试版

中文应用名为「哔哩哔哩」，英文名为 PiliPlus-TV。安装包在上一级目录。包名 tv.piliplus.bbll，保留原 BBLL 的电视入口和交互，可与原版共存，账号数据独立。使用本机 Android 调试签名。

## 构建

在本目录执行 `bash build.sh`。Icons.swift 在 macOS 上将 icon.png 适配成桌面图标和电视横幅。需要 Swift、Bun、JDK 21、apktool 3.0.2、Android SDK 平台 36 和 build-tools 36.0.0、已有的 Android 调试密钥。输入为 ../BBLL1.5.2/apktool；work 是可重新生成的副本。patch.ts 接入 intercept.smali，Api.java 编译为 classes3.dex。

## 接口变更

- 参考 ../PiliPlus/lib/utils/wbi_sign.dart 和 lib/http 下的 video、search、live、member、dynamics 等请求实现。统一在 OkHttp 请求发出前签名，按日取 nav 密钥，保留 BBLL 的登录 Cookie、清晰度选择、原始弹幕数据和写操作。播放请求不再把登录 Cookie 值放进查询串。
- 推荐、搜索、播放、字幕信息、UP 主投稿和直播流使用新请求；番剧采用 PiliPlus 的 pgcUrl 兼容路径。直播流、番剧、投稿、动态和关注入口的响应转回 BBLL 模型。
- 旧标签精选接口返回 HTTP 404，现按标签名搜索视频并分页。结果按搜索排序。详情保留 BBLL 所需的 View、Card、Related 和 Tags 聚合结构。稍后再看保留原单次列表请求；直播分区仍用 Web 路径。

## 移动端标识与验证

接口、直播和直播弹幕使用 PiliPlus 的 BrowserUa.mob。普通视频和番剧的音视频分片独立使用 PiliPlus 的 playerHeaders(false)，即 BrowserUa.pc 和站点根地址 Referer，避免媒体节点拒绝移动端请求。播放回归测试会按 BBLL 的选址顺序读取实际音视频的头 1024 字节，检查 HTTP 206 和 MP4 文件头，结果见 playback.log。启动时忽略旧版缓存的桌面 UA，刷新也不会再随机选择桌面标识。按 AnonymousAccount 的流程向 B 站申请 buvid3、buvid4，配合 b_nut 在当前进程内复用。仅对 B 站 HTTPS 请求补充设备 Cookie，保留服务端已设的设备 Cookie 和登录状态。申请失败时继续原请求，一分钟内不重复申请。

本轮 mobile.log 的 10 项定向检查中 7 项通过，包括 UP 主资料。UP 主投稿返回 HTTP 412，直播分区详情和粉丝列表返回 -352。另测热门页通过；本机 Android 12 模拟器已安装、冷启动并加载热门内容，见 local.png。接口检查在本机 JVM 上运行。APK 验签通过。

## 上一版验证记录

- `bash check.sh`：按 cases.txt 发起游客只读请求，日志中的路径为迁移前的调用入口。2026-12-24 结果见 checks.log：38 项中 27 项通过。包括普通视频和番剧 DASH 音视频地址、直播地址及清晰度、弹幕分段、标签第二页、登录二维码生成。
- 7 项返回 -101：关注列表、历史、稍后再看、视频动态、动态关注入口、账号资料、账号统计。4 项受服务端限制：UP 主投稿 HTTP 412，UP 主资料、粉丝、直播分区详情 -352。需在正常会话中复测。
- `javac -cp tools/json.jar -d test Api.java Contract.java && java -ea -cp test:tools/json.jar tv.piliplus.Contract`：离线验证编码、UP 主分页、动态和关注字段、写操作路由。未实际点赞、投币、收藏或关注。
- 本机 Android 12 模拟器安装、冷启动和热门页加载通过，截图 local.png。止于首次协议页面，未验证扫码授权、实际音视频解码或遥控器全流程。APK v1/v2/v3 验签、对齐和电视启动入口检查通过。
