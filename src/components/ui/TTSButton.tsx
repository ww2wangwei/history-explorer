/**
 * 朗读按钮（TTS）
 *
 * 优先使用 Web Speech API（SpeechSynthesisUtterance）。
 * 点击切换播放/停止；播放中显示 ⏸ 停止图标。
 */
import { memo, useEffect, useRef, useState } from 'react'

interface Props {
  /** 要朗读的纯文本（自动去除 markdown 标记） */
  text: string
  /** 标题（用于设置语音提示） */
  title?: string
  /** 颜色变体 */
  accent?: string
}

function stripMarkdown(s: string): string {
  return s
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\n+/g, '。 ')
    .replace(/[#*~_>]/g, '')
    .trim()
    .slice(0, 5000)  // 防止过长
}

function TTSButtonImpl({ text, title, accent = '#9b7eb6' }: Props) {
  const [speaking, setSpeaking] = useState(false)
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    return () => {
      // 卸载时停止朗读
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const toggle = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      // 浏览器不支持 TTS
      alert('当前浏览器不支持朗读功能')
      return
    }
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const u = new SpeechSynthesisUtterance(stripMarkdown(text))
    u.lang = 'zh-CN'
    u.rate = 1.0
    u.pitch = 1.0
    if (title) u.text = `${title}。 ${stripMarkdown(text)}`
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    utterRef.current = u
    window.speechSynthesis.speak(u)
    setSpeaking(true)
  }

  return (
    <button
      onClick={toggle}
      className="w-8 h-8 flex items-center justify-center rounded-lg bg-ink-900/60 hover:bg-ink-900/80 backdrop-blur text-base"
      style={{ color: speaking ? accent : 'rgba(255,255,255,0.85)' }}
      title={speaking ? '停止朗读' : '朗读'}
      aria-label={speaking ? '停止朗读' : '朗读'}
    >
      {speaking ? '⏸' : '🔊'}
    </button>
  )
}

export default memo(TTSButtonImpl)
