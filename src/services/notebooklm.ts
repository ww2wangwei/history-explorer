/**
 * NotebookLM 集成服务 —— 连接桩（stub）
 *
 * 当前状态：基础连接骨架，等用户后续指令再扩展具体功能。
 *
 * ─────────────────────────────────────────────────
 *  NotebookLM 是什么
 * ─────────────────────────────────────────────────
 *  Google 的 AI 笔记本工具：上传"源"（PDF/Markdown/网页/YouTube），
 *  然后基于源做摘要、问答、生成播客、生成信息图等。
 *  官网：https://notebooklm.google.com
 *
 * ─────────────────────────────────────────────────
 *  NotebookLM 目前的接入方式
 * ─────────────────────────────────────────────────
 *  NotebookLM 没有公开 API（截至 2026-09），所以"连接"有 3 种可行路径：
 *
 *  A. **导出源文件**（推荐）
 *     - 把 app 内的数据（朝代/人物/思想/宗教/科技/...）打包成
 *       Markdown / JSON 文件，用户上传到 NotebookLM
 *     - 优点：稳定、无 API 依赖
 *     - 用法：调用 `exportSourcesAsMarkdown()` 生成文件
 *
 *  B. **网页 URL 注入**
 *     - NotebookLM 接受 https URL 作为源
 *     - 我们可以暴露一个只读路由（如 `/export/<topic>.md`），
 *       让 NotebookLM 直接拉取
 *     - 优点：动态、零维护
 *     - 缺点：需要公网部署
 *
 *  C. **浏览器自动化**（最脆弱）
 *     - Playwright 控制用户已登录的 Chrome 上传文件
 *     - 优点：可触发 NotebookLM 的"生成"功能
 *     - 缺点：违反 ToS、需要用户在跑浏览器、容易失效
 *
 * ─────────────────────────────────────────────────
 *  待办（等用户指令）
 * ─────────────────────────────────────────────────
 *  □ 确认要走 A / B / C 中的哪条路径
 *  □ 确认要导出哪些主题（朝代/人物/思想/科技/音乐/...全集 or 单一？）
 *  □ 确认是否需要定时同步（如果有新内容自动推送）
 *  □ 是否需要把 NotebookLM 生成的内容回流到 app
 */

import { THINKERS } from '@/data/allThoughts'
import { RELIGIONS } from '@/data/allReligion'
import { TECHNOLOGIES } from '@/data/allTechnology'
import { MUSIC } from '@/data/allMusic'
import { MYTHOLOGIES } from '@/data/mythologies'
import { TRADITIONS } from '@/data/traditions'

/** 导出选项 */
export interface ExportOptions {
  /** 要导出的主题（默认全选） */
  topics?: Array<'thoughts' | 'religions' | 'technologies' | 'music' | 'mythologies' | 'traditions'>
  /** 单文件 vs 多文件（默认多文件，每个主题一个 .md） */
  singleFile?: boolean
  /** 是否包含原文详情（默认 false，只导出元数据） */
  includeFullContent?: boolean
}

/** 导出文件 */
export interface ExportFile {
  filename: string
  mimeType: 'text/markdown' | 'application/json'
  content: string
}

/**
 * 把 app 内的学习数据导出为 NotebookLM 可接受的源文件。
 *
 * 调用示例：
 *   const files = exportSourcesAsMarkdown()
 *   files.forEach(f => downloadFile(f))  // 触发浏览器下载
 *
 * 用户随后：
 *   1. 打开 https://notebooklm.google.com
 *   2. 新建笔记本 → 添加源 → 上传这些 .md 文件
 *   3. 让 NotebookLM 基于源生成摘要 / 信息图 / 播客
 */
export function exportSourcesAsMarkdown(opts: ExportOptions = {}): ExportFile[] {
  const topics = opts.topics ?? ['thoughts', 'religions', 'technologies', 'music', 'mythologies', 'traditions']
  const files: ExportFile[] = []

  if (topics.includes('thoughts')) {
    files.push({
      filename: 'thoughts.md',
      mimeType: 'text/markdown',
      content: serializeArray('💡 中国与世界思想家', THINKERS as unknown as Array<Record<string, unknown>>, opts.includeFullContent),
    })
  }
  if (topics.includes('religions')) {
    files.push({
      filename: 'religions.md',
      mimeType: 'text/markdown',
      content: serializeArray('🛕 世界宗教', RELIGIONS as unknown as Array<Record<string, unknown>>, opts.includeFullContent),
    })
  }
  if (topics.includes('technologies')) {
    files.push({
      filename: 'technologies.md',
      mimeType: 'text/markdown',
      content: serializeArray('⚙️ 科技发明', TECHNOLOGIES as unknown as Array<Record<string, unknown>>, opts.includeFullContent),
    })
  }
  if (topics.includes('music')) {
    files.push({
      filename: 'music.md',
      mimeType: 'text/markdown',
      content: serializeArray('🎵 音乐作品', MUSIC as unknown as Array<Record<string, unknown>>, opts.includeFullContent),
    })
  }
  if (topics.includes('mythologies')) {
    files.push({
      filename: 'mythologies.md',
      mimeType: 'text/markdown',
      content: serializeArray('🐉 世界神话', MYTHOLOGIES as unknown as Array<Record<string, unknown>>, opts.includeFullContent),
    })
  }
  if (topics.includes('traditions')) {
    files.push({
      filename: 'traditions.md',
      mimeType: 'text/markdown',
      content: serializeArray('🏮 中国传统', TRADITIONS as unknown as Array<Record<string, unknown>>, opts.includeFullContent),
    })
  }

  return files
}

/** 把对象数组序列化成 Markdown */
function serializeArray(
  title: string,
  items: Array<Record<string, unknown>>,
  includeFull?: boolean,
): string {
  const lines: string[] = [`# ${title}`, '', `> 共 ${items.length} 条`, '']
  for (const it of items) {
    const name = (it.name as string) || (it.title as string) || (it.id as string) || '未命名'
    const summary = (it.summary as string) || (it.description as string) || ''
    lines.push(`## ${name}`)
    if (summary) lines.push('', summary)
    if (includeFull) {
      // 把除 name/title/summary/description 外的字段全列出来
      for (const [k, v] of Object.entries(it)) {
        if (['id', 'name', 'title', 'summary', 'description'].includes(k)) continue
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          lines.push(`- **${k}**: ${v}`)
        }
      }
    }
    lines.push('')
  }
  return lines.join('\n')
}

/**
 * 触发浏览器下载（前端使用）
 *
 * 用法：
 *   const files = exportSourcesAsMarkdown()
 *   files.forEach(f => downloadAsFile(f))
 */
export function downloadAsFile(file: ExportFile): void {
  const blob = new Blob([file.content], { type: file.mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * 把所有源打包成 ZIP（懒加载 JSZip）。
 *
 * 注意：当前未实现（需引入 JSZip 依赖），等用户确认要走这条路径再加。
 */
export async function exportSourcesAsZip(_opts: ExportOptions = {}): Promise<Blob> {
  throw new Error('not implemented yet — 需要引入 JSZip 依赖')
}

/** 配置 / 状态 */
export const NOTEBOOKLM_CONFIG = {
  /** NotebookLM 官网（用户手动上传源的去向） */
  url: 'https://notebooklm.google.com',
  /** 推荐的源文件总大小上限（NotebookLM 单源建议 ≤ 50MB） */
  maxSourceSizeMB: 50,
} as const
