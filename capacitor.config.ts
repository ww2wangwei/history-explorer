import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Capacitor 配置 — 历史探索者 Android 原生包
 *
 * 关键点：
 *  - webDir 指向 vite 构建产物 dist/（构建时必须用 BUILD_MODE=app，让 base='/'）
 *  - server.androidScheme 用 https —— Capacitor 4+ 默认；
 *    WebView 通过 https://localhost 提供 webDir 下的文件，绝对路径 /bgm/… 天然命中
 *  - backgroundColor 与 CSS 的 --bg-page-rgb 对齐，避免启动瞬间白闪
 */
const config: CapacitorConfig = {
  appId: 'com.history.explorer',
  appName: '历史探索者',
  webDir: 'dist',
  android: {
    backgroundColor: '#100e0b',
    // 允许 WebView 加载本地文件 + 远程 API（高德 / AI / Bing 图）
    allowMixedContent: true,
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      // 启动图：与内置 Splash 组件（墨滴晕染）衔接，避免白屏
      launchShowDuration: 0,
      backgroundColor: '#100e0b',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#100e0b',
      overlaysWebView: false,
    },
    Keyboard: {
      // 输入框被键盘遮挡时自动滚动
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
}

export default config
