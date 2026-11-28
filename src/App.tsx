import { useEffect, useState } from 'react'
import Layout from '@/components/Layout'
import AdminApp from '@/components/Admin/AdminApp'
import Splash, { shouldShowSplash, markSplashSeen } from '@/components/Splash'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { dismissSplash, setupKeyboard, syncStatusBar } from '@/lib/native'

function App() {
  const [isAdmin, setIsAdmin] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
  )
  const [showSplash, setShowSplash] = useState(() => shouldShowSplash())

  useEffect(() => {
    const onPop = () => setIsAdmin(window.location.pathname.startsWith('/admin'))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // 原生包初始化：状态栏配色 + 键盘行为 + 关闭原生启动屏
  useEffect(() => {
    void setupKeyboard()
    void syncStatusBar('light')
    // 关闭原生启动屏（内置 Splash 动画播完后才真正露出内容）
    void dismissSplash()
  }, [])

  if (isAdmin) return <ErrorBoundary><AdminApp /></ErrorBoundary>

  if (showSplash) {
    return (
      <ErrorBoundary>
        <Splash
          onDone={() => {
            markSplashSeen()
            setShowSplash(false)
          }}
        />
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
      <Layout />
    </ErrorBoundary>
  )
}

export default App