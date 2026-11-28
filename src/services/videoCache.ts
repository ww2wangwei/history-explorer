/**
 * videoCache.ts — 场景视频的按需下载与本地缓存
 *
 * 设计目标
 * ─────────
 * 1. 视频不进安装包（316MB → 0），首次进入场景时按需下载
 * 2. 下载过的视频缓存在本地，第二次直接读缓存，不重复下载
 * 3. 下载失败 / 无网络 / CDN 未配置 → 返回 null，调用方回退到图片
 * 4. Web 与原生共用一套接口，存储后端不同（Cache API vs Filesystem）
 *
 * CDN 地址来自 VITE_VIDEO_CDN 环境变量。留空 = 不启用下载，
 * 全部走图片兜底 —— 这样在 CDN 部署好之前，App 也能正常用。
 */
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Capacitor } from '@capacitor/core'
import manifest from '@/data/video-manifest.json'

export interface VideoMeta {
  scenario: string
  bytes: number
  scenes: string[]
}

const MANIFEST = manifest as unknown as {
  totalBytes: number
  count: number
  videos: Record<string, VideoMeta>
}

/** CDN 根地址。留空表示不下载（全部图片兜底）。 */
const CDN_BASE = (import.meta.env.VITE_VIDEO_CDN || '').replace(/\/+$/, '')

/**
 * 开发模式本地兜底：dev 下视频仍在 public/scenes/，直接从本地读。
 * 生产构建里该目录已被排除，这条路径不会命中。
 */
const DEV_LOCAL = import.meta.env.DEV

/** CDN 是否已配置 */
export function isCdnConfigured(): boolean {
  return CDN_BASE.length > 0 || DEV_LOCAL
}

/** 视频是否在清单里（可下载） */
export function hasVideo(fileName: string): boolean {
  return fileName in MANIFEST.videos
}

export function videoMeta(fileName: string): VideoMeta | undefined {
  return MANIFEST.videos[fileName]
}

/** 某个场景的全部视频大小合计（字节） */
export function scenarioBytes(scenarioId: string): number {
  let sum = 0
  for (const meta of Object.values(MANIFEST.videos)) {
    if (meta.scenario === scenarioId) sum += meta.bytes
  }
  return sum
}

// ═══════════════════════════════════════════════════════════
// 存储后端
// ═══════════════════════════════════════════════════════════

/**
 * 原生端：存到应用私有目录（Filesystem 的 Directory.Data）。
 * 应用卸载时随之清除，不占用用户公共存储。
 */
async function nativeCachePath(fileName: string): Promise<string> {
  const dir = `${Directory.Data}/scenes`
  await Filesystem.mkdir({ path: dir, directory: Directory.Data, recursive: true })
  return `${dir}/${fileName}`
}

async function nativeRead(fileName: string): Promise<string | null> {
  try {
    const path = await nativeCachePath(fileName)
    const res = await Filesystem.getUri({ path, directory: Directory.Data })
    return res.uri
  } catch {
    return null
  }
}

async function nativeWrite(fileName: string, blob: Blob): Promise<void> {
  // Capacitor 的 writeFile 接受 string | Blob；Blob 直接写盘，不用手工转字节数组
  const path = await nativeCachePath(fileName)
  await Filesystem.writeFile({
    path,
    data: blob,
    directory: Directory.Data,
    recursive: true,
  })
}

async function nativeHas(fileName: string): Promise<boolean> {
  try {
    const path = await nativeCachePath(fileName)
    const stat = await Filesystem.stat({ path, directory: Directory.Data })
    return stat.size > 0
  } catch {
    return false
  }
}

// ═══════════════════════════════════════════════════════════
// Web 端：Cache Storage（容量大、可离线、跨会话保留）
// ═══════════════════════════════════════════════════════════

const CACHE_NAME = 'history-scene-videos-v1'

function webCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return Promise.resolve(null)
  return caches.open(CACHE_NAME).catch(() => null)
}

async function webRead(fileName: string): Promise<string | null> {
  const cache = await webCache()
  if (!cache) return null
  const hit = await cache.match(`/__videos__/${fileName}`)
  if (!hit) return null
  const blob = await hit.blob()
  return URL.createObjectURL(blob)
}

async function webWrite(fileName: string, blob: Blob): Promise<void> {
  const cache = await webCache()
  if (!cache) return
  await cache.put(`/__videos__/${fileName}`, new Response(blob))
}

async function webHas(fileName: string): Promise<boolean> {
  const cache = await webCache()
  if (!cache) return false
  const hit = await cache.match(`/__videos__/${fileName}`)
  return !!hit
}

// ═══════════════════════════════════════════════════════════
// 对外接口
// ═══════════════════════════════════════════════════════════

/** 视频是否已缓存到本地 */
export async function isCached(fileName: string): Promise<boolean> {
  if (!CDN_BASE) return false
  try {
    return Capacitor.isNativePlatform() ? await nativeHas(fileName) : await webHas(fileName)
  } catch {
    return false
  }
}

/**
 * 获取可播放的视频地址。
 * 优先级：本地缓存 → CDN 下载并缓存 → null（调用方回退图片）
 *
 * @param fileName 视频文件名（如 'xuanwumen-prelude.mp4'）
 * @param onProgress 下载进度回调（0~1）
 */
export async function resolveVideoUrl(
  fileName: string,
  onProgress?: (ratio: number) => void
): Promise<string | null> {
  if (!CDN_BASE && !DEV_LOCAL) return null
  if (!hasVideo(fileName)) return null

  // 开发模式：视频仍在 public/scenes/，直接读本地
  if (DEV_LOCAL && !CDN_BASE) {
    onProgress?.(1)
    return `${import.meta.env.BASE_URL}scenes/${fileName}`
  }

  const isNative = Capacitor.isNativePlatform()

  // 1. 本地缓存命中
  try {
    const cached = isNative ? await nativeRead(fileName) : await webRead(fileName)
    if (cached) return cached
  } catch {
    /* 缓存读取失败 → 走下载 */
  }

  // 2. 从 CDN 下载
  const url = `${CDN_BASE}/scenes/${fileName}`
  try {
    const resp = await fetch(url)
    if (!resp.ok) {
      console.warn('[videoCache] 下载失败', resp.status, url)
      return null
    }

    // 有进度信息时流式读取，便于回调
    const total = Number(resp.headers.get('content-length')) || 0
    if (resp.body && onProgress && total > 0) {
      const reader = resp.body.getReader()
      const chunks: BlobPart[] = []
      let received = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) {
          chunks.push(value)
          received += value.length
          onProgress(Math.min(1, received / total))
        }
      }
      const blob = new Blob(chunks, { type: 'video/mp4' })
      onProgress(1)
      if (isNative) await nativeWrite(fileName, blob)
      else await webWrite(fileName, blob)
      return URL.createObjectURL(blob)
    }

    const blob = await resp.blob()
    if (isNative) await nativeWrite(fileName, blob)
    else await webWrite(fileName, blob)
    return URL.createObjectURL(blob)
  } catch (e) {
    console.warn('[videoCache] 下载异常', fileName, e)
    return null
  }
}

/**
 * 预下载某个场景的全部视频（进入场景时调用，静默失败）
 * @returns 成功下载的个数
 */
export async function prefetchScenario(
  scenarioId: string,
  onProgress?: (done: number, total: number) => void
): Promise<number> {
  if (!CDN_BASE) return 0
  const files = Object.entries(MANIFEST.videos)
    .filter(([, m]) => m.scenario === scenarioId)
    .map(([f]) => f)
  if (files.length === 0) return 0

  let done = 0
  for (const f of files) {
    try {
      await resolveVideoUrl(f)
    } catch {
      /* 单个失败不影响其余 */
    }
    done++
    onProgress?.(done, files.length)
  }
  return done
}

/** 已缓存的视频总字节数（用于展示占用空间） */
export async function cachedBytes(): Promise<number> {
  let sum = 0
  for (const [file, meta] of Object.entries(MANIFEST.videos)) {
    try {
      if (await isCached(file)) sum += meta.bytes
    } catch {
      /* ignore */
    }
  }
  return sum
}

/** 清空视频缓存 */
export async function clearCache(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Filesystem.rmdir({ path: `${Directory.Data}/scenes`, directory: Directory.Data, recursive: true })
    } else {
      await caches.delete(CACHE_NAME)
    }
  } catch {
    /* ignore */
  }
}

/** 清单总览（供 UI 展示） */
export const videoManifest = {
  count: MANIFEST.count,
  totalBytes: MANIFEST.totalBytes,
  cdnBase: CDN_BASE,
  enabled: isCdnConfigured(),
}
