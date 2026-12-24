# PiliPlus-TV 1.5.2 · 本地测试版

中文应用名为「哔哩哔哩」，英文名为 PiliPlus-TV。安装包在上一级目录。包名 tv.piliplus.bbll，保留原 BBLL 的电视入口和交互，可与原版共存，账号数据独立。使用本机 Android 调试签名。

## 电视操作

首次启动使用经典主题，直接进入首页，默认关闭弹幕、使用原图封面。升级保留已保存的选择。直播默认隐藏，进入「设置 → 直播设置 → 显示直播入口」开启；关闭后返回首页。直播页在首次进入时才创建。

播放时按菜单键，从右侧展开带封面和标题的选集列表。上下移动，确定切换，返回关闭。分集没有独立封面时使用视频封面。按确定呼出控制栏，齿轮仍可调整画质。焦点描边跟随应用主题色，播放图标和对勾标记当前分集和设置。视频直接加载，不展示封面。缓冲时使用 PiliPlus 的小电视动画（assets/images/loading.webp），构建时由 Icons.swift 转为兼容旧版 Android 的逐帧动画。

移除了原设备信息面板、网络归属地查询、Firebase 和 App Center 上报入口。关于页面指向本私有仓库，需要有权限的 GitHub 账号访问。

## 构建

在本目录执行 `bash build.sh`。Icons.swift 在 macOS 上将 icon.png 适配成桌面图标和电视横幅。需要 Swift、Bun、JDK 21、apktool 3.0.2、Android SDK 平台 36 和 build-tools 36.0.0、已有的 Android 调试密钥。输入为 ../BBLL1.5.2/apktool；work 是可重新生成的副本。patch.ts 接入 intercept.smali，Api.java 编译为 classes3.dex。

## 接口变更

- 参考 ../PiliPlus/lib/utils/wbi_sign.dart 和 lib/http 下的 video、search、live、member、dynamics 等请求实现。统一在 OkHttp 请求发出前签名，按日取 nav 密钥，保留 BBLL 的登录 Cookie、清晰度选择、原始弹幕数据和写操作。播放请求不再把登录 Cookie 值放进查询串。
- 推荐、搜索、播放、字幕信息、UP 主投稿和直播流使用新请求；番剧采用 PiliPlus 的 pgcUrl 兼容路径。直播流、番剧、投稿、动态和关注入口的响应转回 BBLL 模型。
- 旧标签精选接口返回 HTTP 404，现按标签名搜索视频并分页。结果按搜索排序。详情保留 BBLL 所需的 View、Card、Related 和 Tags 聚合结构。稍后再看保留原单次列表请求；直播分区仍用 Web 路径。

## 移动端标识与验证

接口、直播和直播弹幕使用 PiliPlus 的 BrowserUa.mob。普通视频和番剧的音视频分片独立使用 PiliPlus 的 playerHeaders(false)，即 BrowserUa.pc 和站点根地址 Referer，避免媒体节点拒绝移动端请求。播放回归测试会按 BBLL 的选址顺序读取实际音视频的头 1024 字节，检查 HTTP 206 和 MP4 文件头。启动时忽略旧版缓存的桌面 UA，刷新也不会再随机选择桌面标识。按 AnonymousAccount 的流程向 B 站申请 buvid3、buvid4，配合 b_nut 在当前进程内复用。仅对 B 站 HTTPS 请求补充设备 Cookie，保留服务端已设的设备 Cookie 和登录状态。申请失败时继续原请求，一分钟内不重复申请。

## 检查

在 tools/json.jar 放置 org.json:json:20240303。离线检查运行：

```sh
javac -cp tools/json.jar -d test Api.java Contract.java
java -ea -cp test:tools/json.jar tv.piliplus.Contract
```

执行 `bash check.sh` 可按 cases.txt 进行游客只读接口检查。账号接口需要登录；投稿、粉丝和直播分区等请求可能收到 HTTP 412 或 -352。构建脚本会检查 APK 签名、对齐和电视启动入口。
