# 📱 Android 原生包构建指南

历史探索者的 Android 原生应用，基于 **Capacitor 8** 壳化现有 Vite 构建产物。
React 代码与 Web 版完全共用 —— 原生包只提供容器、状态栏、键盘等系统能力。

---

## 📦 产物

| 项目 | 值 |
|------|-----|
| 应用 ID | `com.history.explorer` |
| 应用名 | 历史探索者 |
| minSdk | 24（Android 7.0） |
| targetSdk / compileSdk | 36（Android 16） |
| APK 大小 | ≈ 453 MB（`public/` 资源全量打包） |
| 输出路径 | `android/app/build/outputs/apk/debug/app-debug.apk` |

> **为什么这么大**：场景视频 175 个共 323MB + 世界史插图 60MB + 地球纹理 28MB。
> 这是「全量离线可用」的代价。想瘦身见文末「减小体积」。

---

## 🔧 环境要求

| 工具 | 版本 | 说明 |
|------|------|------|
| Node.js | ≥ 20 | 本项目验证于 24.11.1 |
| JDK | 21 (LTS) | AGP 8.13 要求 ≥ 17，推荐 21 |
| Android SDK | Platform 36 + Build-Tools 36.0.0 | `ANDROID_HOME` 指向 SDK 根目录 |
| Gradle | 8.14.3 | 由 wrapper 自动下载 |

### 磁盘规划（本项目）

**所有 Android 相关文件都放 E 盘**，C 盘只留源码。已配置的目录：

| 路径 | 内容 | 大小 |
|------|------|-----:|
| `E:\Android\sdk` | Android SDK | 540 MB |
| `E:\Android\gradle-home` | Gradle 全局缓存 + wrapper 分发 | 1.7 GB |
| `E:\Android\npm-cache` | npm 缓存 | 23 MB |

用户级环境变量（`setx`）：

```bash
setx ANDROID_HOME "E:\Android\sdk"
setx ANDROID_SDK_ROOT "E:\Android\sdk"
setx GRADLE_USER_HOME "E:\Android\gradle-home"
npm config set cache "E:\Android\npm-cache"
```

> **关键**：不设 `GRADLE_USER_HOME` 的话，Gradle 缓存（~1GB）和 npm 缓存（~1.5GB）
> 全都落在 C 盘的 `~/.gradle` 与 `~/AppData/Local/npm-cache`。

### 安装 SDK（Windows 示例）

```bash
# 1. 命令行工具
mkdir -p /e/Android/sdk/cmdline-tools
cd /e/Android/sdk/cmdline-tools
curl -sSL -o cmdtools.zip \
  https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip
unzip -q cmdtools.zip && mv cmdline-tools latest && rm cmdtools.zip

# 2. 平台与构建工具
export JAVA_HOME="C:/Program Files/Microsoft/jdk-21.0.12.101-hotspot"
yes | /e/Android/sdk/cmdline-tools/latest/bin/sdkmanager.bat \
  --sdk_root=E:/Android/sdk \
  "platform-tools" "platforms;android-36" "build-tools;36.0.0"

# 3. 工程配置
echo "sdk.dir=E:/Android/sdk" > android/local.properties
```

> `platforms;android-36` 与 `build-tools;36.0.0` 是本项目实际用到的版本。
> `android-35` / `build-tools;35.0.0` 用不到，别装（省 237MB）。

---

## 🚀 构建

### 一条命令

```bash
npm run apk:debug
```

等价于：`build:app` → `cap sync android` → `gradle assembleDebug`。

### 分步

```bash
# 1. 构建 web 产物（base='/'，与 Web 版 /history/ 不同）
npm run build:app

# 2. 同步到 Android 工程（拷贝 dist → android/app/src/main/assets/public）
npx cap sync android

# 3. 打 APK
cd android
gradlew assembleDebug
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`

---

## 📱 安装到手机

```bash
# USB 连接手机并开启「USB 调试」
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

或把 APK 传到手机手动安装（需允许「安装未知来源应用」）。

---

## 🔑 关键设计决策

### 1. 双构建模式（vite `--mode`）

`vite.config.ts` 按 mode 切换部署形态：

| mode | `base` | 用途 | 预压缩 |
|------|--------|------|--------|
| `web`（默认） | `/history/` | 静态托管在子路径 | 生成 `.gz` / `.br` |
| `app` | `/` | Capacitor WebView 根路径 | 不生成（WebView 不认 Content-Encoding） |

**为什么 app 模式必须 `base='/'`**：Capacitor 的 Android WebView 通过 `https://localhost`
提供 `assets/public/` 下的文件。若 base 仍是 `/history/`，JS/CSS 会请求
`https://localhost/history/assets/xxx.js` → 404 → 白屏。

### 2. 资源路径统一走 `resolveAsset()`

`src/utils/asset.ts` 根据 `import.meta.env.BASE_URL` 拼接前缀。
所有数据文件里的绝对路径（`/bgm/…`、`/scenes/…`、`/world-history/…`）都必须经过它，
否则 web 模式下会 404。

新增资源时的规则：**不要写死 `/history/`**，用 `resolveAsset('/xxx/yyy.ext')`。

### 3. 时间轴用 Pointer Events

原实现只监听 `mousedown/mousemove/mouseup`。移动端 WebView 对未标记为可点击的元素
不派发合成 mouse 事件，拖不动时间轴 —— 而拖时间轴是本应用的核心交互。
现改为 `pointerdown/pointermove/pointerup` + `setPointerCapture` + `touch-action: none`，
鼠标与触摸共用一条路径。

### 4. 大媒体资源不压缩打包

`android/app/build.gradle` 里 `androidResources.noCompress += ['mp4','webp','jpg','png','mp3',...]`。
这些格式本身已压缩，aapt 再压一遍几乎无收益，却会让 WebView 读取 assets 时实时解压，
内存峰值翻倍（大视频尤其致命）。

### 5. 窄屏布局（断点 640px = Tailwind `sm:`）

| 元素 | 宽屏 | 窄屏 |
|------|------|------|
| Header | 单行 | 两行：搜索行 + 横向滚动导航行 |
| 详情面板 | 右侧 480px 侧栏 | 全屏覆盖 |
| 时代栏 EraRail | 右侧 280px 常驻 | 右侧抽屉（右下角「🕰️ 时代」把手） |
| 时间轴缩放按钮 | 24×24 | 36×36（最小可点尺寸） |

---

## 🔌 原生能力（`src/lib/native.ts`）

Web 版与原生版共用同一份代码，插件的 web 实现是 no-op，调用方无需分支判断。

| 函数 | 作用 |
|------|------|
| `syncStatusBar(theme)` | 状态栏图标颜色跟随应用主题 |
| `setupKeyboard()` | 关闭输入框上方 accessory bar |
| `preventWebViewZoom()` | 阻止双击/双指缩放（会破坏时间轴拖拽） |
| `dismissSplash()` | 关闭原生启动屏（内置 Splash 动画播完后） |
| `tapFeedback()` | 轻震动反馈 |

---

## 📉 减小 APK 体积

当前 471MB 的可选方案：

| 方案 | 减重 | 代价 |
|------|------|------|
| 场景视频改为按需下载 | **-323MB** → ≈148MB | 首次播放需联网 |
| 8K 地球纹理降级到 2K | -25MB | 高清模式消失 |
| `world-history` 插图转 WebP | -30MB | 需转码全部 129 张 |
| 启用 R8 混淆 | -5MB | 需配置 keep 规则 |

---

## 🧪 验证

```bash
# 移动端布局验证（Playwright 手机视口 412x839）
npm run verify:app:mobile

# 桌面端回归验证（1440x900）
npm run verify:app:desktop

# 类型检查
npm run check
```

验证脚本用系统已装的 Chrome（不额外下载 Playwright 自带的 Chromium，省磁盘）。
需先起一个根路径静态服务器（等价于 WebView 的资源提供方式）：

```bash
cd dist && python -m http.server 4173 --bind 127.0.0.1
```

**移动端验证项**：资源可达性、Header 无横向溢出、窄屏导航行、
时间轴鼠标 + 触摸拖拽（CDP 派发真实 touch 事件）、详情面板全屏、
时代栏抽屉、控制台无致命错误。

**桌面端验证项**：Header 单行、标题可见、无横向溢出、
时代栏侧栏 280px、抽屉把手隐藏、详情面板 480px 且靠右。

---

## ❓ 常见问题

**Q: gradlew 报 `JAVA_HOME is set to an invalid directory`**
Git Bash 的 POSIX 层不识别 `C:/...` 路径。改用 `sh ./gradlew` 或直接调
`gradle.bat`；也可把 JAVA_HOME 设为 `/c/Program Files/Microsoft/jdk-21...`。

**Q: `Your project path contains non-ASCII characters`**
项目路径含中文。已在 `android/gradle.properties` 加 `android.overridePathCheck=true`。

**Q: Gradle 下载超时**
`services.gradle.org` 在国内不稳定，且 wrapper 的默认超时只有 10s（已改为 120s）。
用镜像下载后放进 wrapper 缓存目录：

```bash
# 镜像下载（~215MB）
mkdir -p "$GRADLE_USER_HOME/wrapper/dists/gradle-8.14.3-all/10utluxaxniiv4wxiphsi49nj"
cd "$GRADLE_USER_HOME/wrapper/dists/gradle-8.14.3-all"
curl -sSL -o gradle-8.14.3-all.zip \
  https://mirrors.cloud.tencent.com/gradle/gradle-8.14.3-all.zip
unzip -q gradle-8.14.3-all.zip
# 目录名 10utluxaxniiv4wxiphsi49nj 是 wrapper 按 distributionUrl 算出的哈希，
# 用错的目录名 wrapper 会重新下载
mkdir -p 10utluxaxniiv4wxiphsi49nj
cp -r gradle-8.14.3 10utluxaxniiv4wxiphsi49nj/
cp gradle-8.14.3-all.zip 10utluxaxniiv4wxiphsi49nj/
touch 10utluxaxniiv4wxiphsi49nj/gradle-8.14.3-all.zip.ok
```

**Q: `JAVA_HOME is set to an invalid directory`**
Git Bash 的 POSIX 层不识别 `C:/...` 形式，`gradlew` 的 `[ -x "$JAVA_HOME/bin/java" ]`
检查会失败。改用 `sh ./gradlew`，或直接调 `gradle.bat`。

**Q: APK 装不上（INSTALL_FAILED_UPDATE_INCOMPATIBLE）**
签名变了，先 `adb uninstall com.history.explorer` 再装。

---

## 🐛 踩过的坑（供后人参考）

| 症状 | 根因 | 修法 |
|------|------|------|
| 原生包白屏 | vite `base` 仍是 `/history/`，JS 请求 `/history/assets/…` 404 | 用 `vite build --mode app`（`base='/'`） |
| 资源 404（Web 版也错） | 数据文件里的绝对路径没走 `resolveAsset()` | 统一用 `resolveAsset('/xxx/yyy')` |
| 触屏拖不动时间轴 | 只监听 mouse 事件 | 改 Pointer Events + `touch-action: none` |
| 全局搜索完全失效 | worker 里神话/传统用了 `name`/`description`，真实字段是 `title`/`summary` | 字段名对齐数据 |
| APK 构建报 XML 错误 | XML 注释里出现 `--` | 注释中避免连续双横线 |
| Gradle 缓存撑爆 C 盘 | 未设 `GRADLE_USER_HOME` | 指向 E 盘 |
| 详情面板打开后找不到时代栏 | EraRail 随详情面板一起卸载 | 窄屏常驻（抽屉不占布局） |
