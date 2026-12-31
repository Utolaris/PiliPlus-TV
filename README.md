<div align="center">
  <img src="icon.png" width="112" alt="PiliPlus-TV 图标">
  <h1>PiliPlus-TV</h1>
  <p>用遥控器在 Android 电视和机顶盒上看哔哩哔哩。</p>
  <p><a href="https://github.com/Utolaris/PiliPlus-TV/releases/latest/download/PiliPlus-TV.apk"><strong>下载最新版 APK</strong></a> · <a href="https://github.com/Utolaris/PiliPlus-TV/releases">版本记录</a> · <a href="https://github.com/Utolaris/PiliPlus-TV/issues">反馈问题</a></p>
</div>

PiliPlus-TV 是一个非官方电视客户端，基于 BBLL 1.5.2 改造，参考 [PiliPlus](https://github.com/bggRGjQaUbCoE/PiliPlus) 的接口和交互设计。你可以边看边选集，接着上次的位置播放，也可以用电视输入法搜索中文。

## 安装到电视

1. 下载 **PiliPlus-TV.apk**，通过 U 盘或电视自带的远程安装功能打开。GitHub 自动生成的 Source code 压缩包用于查看源码。
2. 安装后，在电视应用列表中打开 **哔哩哔哩**。英文系统显示 **PiliPlus-TV**。
3. 如需查看动态和同步观看进度，进入左侧头像页扫码登录。

支持 Android 5.0 及以上，安装包包含 ARM、ARM64、x86 和 x86_64。包名为 `tv.piliplus.bbll`，可以和原版 BBLL 共存，两者独立保存登录状态和设置。

已安装同签名版本时，直接覆盖安装即可。使用 ADB 的用户也可以执行：

```sh
adb connect <电视IP>:5555
adb -s <电视IP>:5555 install -r PiliPlus-TV.apk
```

## 遥控器怎么用

| 想做什么 | 操作 |
| --- | --- |
| 刷新推荐 | 在「推荐」页选中任意视频，长按 **↑ 2 秒**，回到顶部并刷新。 |
| 搜中文 | 在搜索页向上移动到顶部输入框，按 **确定** 唤起系统输入法。也可使用内置 T9 或全键盘。 |
| 边看边选集 | 在有分集的视频中按 **菜单键**，右侧展开封面和标题。上下选集，确定切换，返回收起。打开面板不会暂停播放。 |
| 调整画质、音轨或倍速 | 按 **确定** 呼出控制栏，进入齿轮菜单。 |
| 从头播放 | 同一账号有有效进度时自动续播。底部提示出现后 **5 秒内按 ←** 从头播放，提示消失后左键恢复快退。 |
| 退出视频 | **返回** 先收起已打开的面板或控制栏。全屏播放时按一次即可退出。 |

## 常用设置

- **防止误退**：在「设置 → 播放设置」打开「退出视频需按两次返回键」，首次按返回后，在 2 秒内再按一次退出。
- **显示直播**：在「设置 → 直播设置」打开「显示直播入口」。默认隐藏，首次进入直播页时才加载。
- **画面与弹幕**：首次安装使用经典主题和原图封面，弹幕默认关闭。覆盖安装保留已有选择。

## 遇到问题

- **没有自动续播**：确认电视与其他设备登录的是同一账号，且打开的是同一分集。云端进度取决于接口返回，播放到末尾的视频会从头开始。
- **搜索不到中文内容**：顶部输入框使用电视的系统输入法。若只有英文键盘，请先在电视系统设置中启用中文输入法。
- **请求失败**：部分接口可能返回 HTTP 412 或错误码 -352。请稍后再试。反馈时附上电视型号、系统版本、操作步骤和视频 BV 号，截图请遮挡账号信息、登录二维码和 Cookie。

## 从源码构建

本仓库包含补丁、资源和构建脚本。构建需要自行准备 BBLL 1.5.2 的原始 APK，脚本按这个版本的资源 ID 和类名应用补丁。无需下载 PiliPlus 源码。

在 macOS 上准备 Swift、Bun、JDK 21、apktool 3.0.2、Android SDK Platform 36、Build Tools 36.0.0，以及本机 Android 调试密钥 `~/.android/debug.keystore`。将 `ANDROID_HOME` 指向 SDK 目录。

在仓库根目录执行：

```sh
apktool d /path/to/BBLL1.5.2.apk -o ../BBLL1.5.2/apktool
bash build.sh
```

脚本在 `work/` 中应用补丁，生成并检查签名、对齐和电视启动入口，最终输出 `../PiliPlus-TV.apk`。首个发布包沿用测试版签名。自行构建时使用的是你自己的密钥，签名不同的 APK 无法互相覆盖。

### 开发与检查

- [patch.ts](patch.ts) 是补丁入口。[Api.java](Api.java) 处理接口适配，[player.ts](player.ts) 和 [resume.ts](resume.ts) 接入播放器与续播逻辑。
- [appearance.ts](appearance.ts) 管理主题、图标和焦点样式，[loading.ts](loading.ts) 与 [Rows.java](Rows.java) 处理列表刷新和分页。
- 缓冲动画来自 PiliPlus 的 `assets/images/loading.webp`，由 [Icons.swift](Icons.swift) 转换成 Android 逐帧动画。

将 `org.json:json:20240303` 放在 `tools/json.jar`，运行离线检查：

```sh
mkdir -p test
javac -cp tools/json.jar -d test Api.java Contract.java
java -ea -cp test:tools/json.jar tv.piliplus.Contract
javac -d test compileOnly/E.java Rows.java RowsContract.java
java -ea -cp test tv.piliplus.RowsContract
```

运行 `bash check.sh` 可按 [cases.txt](cases.txt) 检查游客可访问的在线接口。
