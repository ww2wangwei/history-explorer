import { useEffect, useReducer, useRef, useState, lazy, Suspense, useMemo } from 'react'
import { useReducedMotionGlobal } from '@/hooks/useReducedMotion'
import Timeline from '@/components/Timeline/Timeline'
import SearchBar from '@/components/SearchBar'
import AmbientBackground from '@/components/AmbientBackground'
import InkFlowField from '@/components/InkFlowField'
import { useHistoryStore } from '@/store/useHistoryStore'
import { useNotesStore } from '@/store/useNotesStore'
import { useCardsStore } from '@/store/useCardsStore'
import { useGoalStore } from '@/store/useGoalStore'
import { useLearningPathStore } from '@/store/useLearningPathStore'
import { useApiKeysStore } from '@/store/useApiKeysStore'
import { audioEngine } from '@/utils/audioEngine'
import { isDue } from '@/utils/sm2'
import { countTodayReviews } from '@/utils/cardStats'
import { formatYear } from '@/utils/time'
import TMapTest from '@/components/AmapTest'
import EraRail from '@/components/Map/EraRail'
import Dashboard from '@/components/Dashboard'
import FlashcardsTrigger from '@/components/Flashcards/FlashcardsTrigger'
import ThemeToggle from '@/components/ThemeToggle'
import AppTabBar, { type AppTabId } from '@/components/App/AppTabBar'
import AppSectorList from '@/components/App/AppSectorList'
import { isNative } from '@/lib/native'
// ❌ LadderPanel 已 lazy（line 56）
import {
  layoutReducer,
  getInitialLayoutState,
  shouldShowTimeline,
  pathEntryToAction,
  type LayoutAction,
} from './Layout/layoutReducer'

// 次要页 lazy 化：d3-force / react-markdown 等大依赖按需加载，缩小首屏主 bundle
const RelationshipGraph = lazy(() => import('@/components/RelationshipGraph'))
const FiguresOverview = lazy(() => import('@/components/Figures/FiguresOverview'))
const WarsOverview = lazy(() => import('@/components/Wars/WarsOverview'))
const CulturesOverview = lazy(() => import('@/components/Cultures/CulturesOverview'))
const GeographyOverview = lazy(() => import('@/components/Geography/GeographyOverview'))
const TimeTravelLobby = lazy(() => import('@/components/TimeTravel/TimeTravelLobby'))
const FlashcardsPanel = lazy(() => import('@/components/Flashcards/FlashcardsPanel'))
const GoalSettings = lazy(() => import('@/components/Flashcards/GoalSettings'))
const PoemsOverview = lazy(() => import('@/components/Poems/PoemsOverview'))
const CivilizationsOverview = lazy(() => import('@/components/Civilizations/CivilizationsOverview'))
const QuestionsOverview = lazy(() => import('@/components/Questions/QuestionsOverview'))
const ArtsOverview = lazy(() => import('@/components/Arts/ArtsOverview'))
const WorldHistoryOverview = lazy(() => import('@/components/WorldHistory/WorldHistoryOverview'))
const MythologiesOverview = lazy(() => import('@/components/Mythologies/MythologiesOverview'))
const TraditionsOverview = lazy(() => import('@/components/Traditions/TraditionsOverview'))
const ApiKeysSettings = lazy(() => import('@/components/Settings/ApiKeysSettings'))
// 🎯 性能优化：LadderPanel + ladders.ts(1MB) 拆出主 bundle
const LadderPanel = lazy(() => import('@/components/Ladder/LadderPanel'))
// 🎯 性能优化：AIChatPanel + people.json/eras.json 拆出主 bundle
const AIChatPanel = lazy(() => import('@/components/AIChatPanel'))
// 🎯 性能优化：条件渲染的大组件（EraDetail 38KB / ScenarioPlayer 36KB）懒加载
const EventDetail = lazy(() => import('@/components/DetailPanel/EventDetail'))
const EraDetail = lazy(() => import('@/components/DetailPanel/EraDetail'))
const NotesPanel = lazy(() => import('@/components/NotesPanel/NotesPanel'))
const NotesOverview = lazy(() => import('@/components/NotesOverview'))
const ScenarioPlayer = lazy(() => import('@/components/TimeTravel/ScenarioPlayer'))
const PoemMapPinCard = lazy(() => import('@/components/Poems/PoemMapPinCard'))
const QuizLauncher = lazy(() => import('@/components/Quiz/QuizLauncher'))
const ToastHost = lazy(() => import('@/components/ToastHost'))

function PageFallback() {
  return (
    <div className="flex items-center justify-center h-full text-ink-400">
      <div className="animate-pulse text-sm">载入中…</div>
    </div>
  )
}

/**
 * `history:*` 事件 → Action 的映射
 *
 * 之前有 5 个独立的 useEffect（每个挂一个 window listener），现在合并为一个。
 * 增删一条 reopen 路径只需在此表加一行。
 */
const HISTORY_EVENT_TO_ACTION: Record<string, LayoutAction> = {
  'history:go-dashboard': { type: 'OPEN_HOME' },
  // `history:enter-map` 由 useJumpToMap 主动 dispatch，含义是「退出所有覆盖层 + 切到 map」；
  // viewMode 同步由 useJumpToMap 自己 setViewMode('map')。
  'history:enter-map': { type: 'OPEN_MAP' },
  'history:go-geography': { type: 'OPEN_GEOGRAPHY' },
  'history:go-wars': { type: 'OPEN_WARS' },
  'history:go-cultures': { type: 'OPEN_CULTURES' },
  'history:go-poems': { type: 'OPEN_POEMS' },
  'history:go-civilizations': { type: 'OPEN_CIVILIZATIONS' },
}

export default function Layout() {
  // 响应 prefers-reduced-motion —— 全局禁用 GSAP 动画
  useReducedMotionGlobal()

  // ============ 历史 store（全局） ============
  // 🎯 性能优化：单项 selector + useShallow 避免整 store 重订阅
  const currentYear = useHistoryStore(s => s.currentYear)
  const selectedEventId = useHistoryStore(s => s.selectedEventId)
  const selectedEraId = useHistoryStore(s => s.selectedEraId)
  const selectEvent = useHistoryStore(s => s.selectEvent)
  const selectEra = useHistoryStore(s => s.selectEra)
  const setViewMode = useHistoryStore(s => s.setViewMode)
  const detailView = useHistoryStore(s => s.detailView)
  const setDetailView = useHistoryStore(s => s.setDetailView)
  const mapFocusTarget = useHistoryStore(s => s.mapFocusTarget)
  const setMapFocus = useHistoryStore(s => s.setMapFocus)
  const setMapPosition = useHistoryStore(s => s.setMapPosition)

  // ============ Layout 局部状态机 ============
  const [ui, dispatch] = useReducer(layoutReducer, undefined, getInitialLayoutState)
  const main = ui.main

  // ============ App 版导航（原生包用底部 Tab，Web 版用顶栏）============
  const isApp = isNative()
  const [appTab, setAppTab] = useState<AppTabId>('home')
  /** App 版「板块」Tab 的上一步（用于返回） */
  const [appTabStack, setAppTabStack] = useState<AppTabId[]>([])

  // ============ 其他 store 派生 ============
  const notesCount = useNotesStore(s => Object.keys(s.notes).length)
  const cardsCount = useCardsStore(s => Object.keys(s.cards).length)
  const cardsArr = useCardsStore(s => s.cards)  // 🎯 取一次，下面 useMemo 派生
  const goalTarget = useGoalStore(s => s.target)
  const todayCount = useCardsStore(s => countTodayReviews(s.cards))
  const eraSelectionHistory = useHistoryStore(s => s.eraSelectionHistory)
  const undoEraSelect = useHistoryStore(s => s.undoEraSelect)
  // 🎯 性能优化：Date.now() 不能放 selector（每次返回新值 → 无限重渲染）
  const dueCount = useMemo(() => {
    const now = Date.now()
    return Object.values(cardsArr).filter(c => isDue(c, now)).length
  }, [cardsArr])

  // ============ More 菜单：click-outside 关闭 ============
  const moreMenuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ui.moreMenuOpen) return
    const onDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        dispatch({ type: 'CLOSE_MORE_MENU' })
      }
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [ui.moreMenuOpen])

  // ============ 合并的 history:* 事件监听（替代 5 个重复 useEffect） ============
  useEffect(() => {
    const handler = (e: Event) => {
      const action = HISTORY_EVENT_TO_ACTION[e.type]
      if (action) dispatch(action)
    }
    Object.keys(HISTORY_EVENT_TO_ACTION).forEach(name => {
      window.addEventListener(name, handler)
    })
    return () => {
      Object.keys(HISTORY_EVENT_TO_ACTION).forEach(name => {
        window.removeEventListener(name, handler)
      })
    }
  }, [])

  // ============ mapFocusTarget 兜底：直接进入地图视图 ============
  // 当某些边缘路径绕过 history:enter-map 事件时，这里强制切到地图。
  useEffect(() => {
    if (!mapFocusTarget) return
    setViewMode('map')
    if (main.mode !== 'map') dispatch({ type: 'OPEN_MAP' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapFocusTarget])

  // ============ selectedEventId/selectedEraId → 自动切换 detailView ============
  // 仅当从 null 变成非 null 时重置（避免覆盖 NotesOverview 主动设置的 'notes'）
  const prevSelectedRef = useRef<{ event: string | null; era: string | null } | null>(null)
  useEffect(() => {
    const prev = prevSelectedRef.current
    const becameSelected =
      prev !== null &&
      ((prev.event == null && selectedEventId) || (prev.era == null && selectedEraId))
    const initialMount = prev === null
    prevSelectedRef.current = { event: selectedEventId, era: selectedEraId }
    if (initialMount) {
      if (selectedEventId && !selectedEraId) setDetailView('event')
      else if (selectedEraId && !selectedEventId) setDetailView('era')
      else if (!selectedEventId && !selectedEraId) setDetailView('event')
    } else if (becameSelected) {
      if (detailView === 'notes') return
      if (selectedEventId && !selectedEraId) setDetailView('event')
      else if (selectedEraId && !selectedEventId) setDetailView('era')
    }
  }, [selectedEventId, selectedEraId, setDetailView, detailView])

  // ============ 详情面板可见性 ============
  const showDetailPanel = !!selectedEventId || !!selectedEraId
  const bothSelected = !!(selectedEventId && selectedEraId)
  const showEvent = detailView === 'event' && !!selectedEventId
  const showEra = detailView === 'era' && !!selectedEraId
  const showNotes = detailView === 'notes' && (!!selectedEventId || !!selectedEraId)
  const notesTarget = selectedEventId
    ? { kind: 'event' as const, id: selectedEventId }
    : selectedEraId
    ? { kind: 'era' as const, id: selectedEraId }
    : null

  // ============ ESC 键盘：总览/复习页激活时由内部处理，详情面板/朝代撤销由这里 ============
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (main.mode === 'overview' || main.mode === 'flashcards') return  // 各自内部处理
      if (showDetailPanel) {
        selectEvent(null)
        selectEra(null)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [main.mode, showDetailPanel, selectEvent, selectEra])

  // ============ 全局键盘快捷键 ============
  // 用 ref 模式把所有 setter 缓存到 ref，effect 只挂一次（避免 13 个依赖导致的重渲染）
  const handlersRef = useRef({
    main, dueCount, eraSelectionHistory,
    selectEvent, selectEra, undoEraSelect, setViewMode, dispatch,
    currentYear: useHistoryStore.getState().currentYear,  // 实时读，下面会同步
  })

  // 同步最新状态到 ref（每次渲染后）
  handlersRef.current = {
    main, dueCount, eraSelectionHistory,
    selectEvent, selectEra, undoEraSelect, setViewMode, dispatch,
    currentYear,
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const { main, dueCount, eraSelectionHistory, selectEvent, selectEra, undoEraSelect, setViewMode, dispatch, currentYear } = handlersRef.current

      // Esc: 关闭详情面板 / 撤销朝代 / 退出覆盖层
      if (e.key === 'Escape') {
        if (selectedEventIdRef.current) { selectEvent(null); e.preventDefault(); return }
        if (selectedEraIdRef.current && eraSelectionHistory.length > 0) {
          undoEraSelect(); e.preventDefault(); return
        }
        if (selectedEraIdRef.current) { selectEra(null); e.preventDefault(); return }
        // 主视图层级退出（timeTravel 单独处理 scenarioId）
        if (main.mode === 'timeTravel' && main.scenarioId !== null) {
          dispatch({ type: 'EXIT_SCENARIO' }); e.preventDefault(); return
        }
        if (main.mode === 'timeTravel' && main.scenarioId === null) {
          dispatch({ type: 'OPEN_HOME' }); e.preventDefault(); return
        }
        if (main.mode !== 'home' && main.mode !== 'map' && main.mode !== 'graph') {
          dispatch({ type: 'LEAVE_OVERLAY' }); e.preventDefault(); return
        }
      }

      // u: 撤销朝代选择
      if (e.key === 'u' || e.key === 'U') {
        if (eraSelectionHistory.length > 0) {
          undoEraSelect(); e.preventDefault(); return
        }
      }

      // ← / →: ±1 年；Shift + ±10 年
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const step = e.shiftKey ? 10 : 1
        const delta = e.key === 'ArrowLeft' ? -step : step
        useHistoryStore.getState().setYear(currentYear + delta)
        e.preventDefault()
        return
      }

      // g: 切到地图视图
      if (e.key === 'g' || e.key === 'G') {
        if (main.mode !== 'map') {
          setViewMode('map')
          dispatch({ type: 'OPEN_MAP' })
        }
        e.preventDefault()
        return
      }

      // r: 切到关系图谱
      if (e.key === 'r' || e.key === 'R') {
        if (main.mode !== 'graph') {
          setViewMode('graph')
          dispatch({ type: 'OPEN_GRAPH' })
        }
        e.preventDefault()
        return
      }

      // f: 打开复习卡片（仅当有待复习时）
      if (e.key === 'f' || e.key === 'F') {
        if (dueCount > 0 && main.mode !== 'flashcards') {
          dispatch({ type: 'OPEN_FLASHCARDS' })
        }
        e.preventDefault()
        return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // 单独 ref 跟踪 useHistoryStore 里两个常变字段（避免 13 依赖）
  const selectedEventIdRef = useRef(selectedEventId)
  selectedEventIdRef.current = selectedEventId
  const selectedEraIdRef = useRef(selectedEraId)
  selectedEraIdRef.current = selectedEraId

  // ============ 渲染分支 ============
  // 渲染主区域（基于 main.mode）
  const renderMain = () => {
    switch (main.mode) {
      case 'home':
        return null  // 走外层 <Dashboard /> 分支
      case 'map':
        return <TMapTest />
      case 'graph':
        return (
          <Suspense fallback={<PageFallback />}>
            <RelationshipGraph />
          </Suspense>
        )
      case 'flashcards':
        return (
          <Suspense fallback={<PageFallback />}>
            <FlashcardsPanel isActive onClose={() => dispatch({ type: 'OPEN_HOME' })} />
          </Suspense>
        )
      case 'overview':
        return (
          <Suspense fallback={<PageFallback />}>
            <NotesOverview
              variant="page"
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'figures':
        return (
          <Suspense fallback={<PageFallback />}>
            <FiguresOverview
              isActive
              initialPersonId={main.initialPersonId}
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'wars':
        return (
          <Suspense fallback={<PageFallback />}>
            <WarsOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
              onViewOnMap={() => {
                setViewMode('map')
                dispatch({ type: 'OPEN_MAP' })
              }}
            />
          </Suspense>
        )
      case 'cultures':
        return (
          <Suspense fallback={<PageFallback />}>
            <CulturesOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'geography':
        return (
          <Suspense fallback={<PageFallback />}>
            <GeographyOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'poems':
        return (
          <Suspense fallback={<PageFallback />}>
            <PoemsOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'civilizations':
        return (
          <Suspense fallback={<PageFallback />}>
            <CivilizationsOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'timeTravel':
        return main.scenarioId !== null ? (
          <Suspense fallback={<PageFallback />}>
            <ScenarioPlayer
              scenarioId={main.scenarioId}
              onExit={() => dispatch({ type: 'EXIT_SCENARIO' })}
            />
          </Suspense>
        ) : (
          <Suspense fallback={<PageFallback />}>
            <TimeTravelLobby
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
              onStart={(scenarioId) => dispatch({ type: 'START_SCENARIO', scenarioId })}
            />
          </Suspense>
        )
      case 'ladder':
        return (
          <Suspense fallback={<PageFallback />}>
            <LadderPanel onClose={() => dispatch({ type: 'OPEN_HOME' })} />
          </Suspense>
        )
      case 'questions':
        return (
          <Suspense fallback={<PageFallback />}>
            <QuestionsOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'arts':
        return (
          <Suspense fallback={<PageFallback />}>
            <ArtsOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'worldHistory':
        return (
          <Suspense fallback={<PageFallback />}>
            <WorldHistoryOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'mythologies':
        return (
          <Suspense fallback={<PageFallback />}>
            <MythologiesOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
      case 'traditions':
        return (
          <Suspense fallback={<PageFallback />}>
            <TraditionsOverview
              isActive
              onClose={() => dispatch({ type: 'OPEN_HOME' })}
            />
          </Suspense>
        )
    }
  }

  // home 模式渲染 Dashboard，其他模式渲染 renderMain()
  const showHome = main.mode === 'home'
  const showTimeline = shouldShowTimeline(main)

  return (
    <div className="h-full w-full flex flex-col bg-ink-900 text-parchment-50 ink-wash-bg overflow-hidden">
      {/* 顶部 Header
          - App（原生包）：单行 —— 返回键 + 搜索 + 主题 + 更多
            视图切换交给底部 Tab 栏，顶栏不再放按钮组
          - Web 窄屏（<640px）：两行 —— 第 1 行 搜索 + 主题 + 更多；第 2 行 导航按钮
          - Web 宽屏：单行，所有元素一行排开
          原因：桌面端元素总宽约 700px+，手机 360px 必然溢出 */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between sm:px-4 h-auto sm:h-12 border-b border-ink-400/40 bg-paper-warm/80 backdrop-blur z-10">
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 h-12 px-3 sm:px-0">
          {/* App：返回键（非首页时出现） */}
          {isApp && main.mode !== 'home' && (
            <button
              onClick={() => {
                audioEngine.playModalClose()
                dispatch({ type: 'OPEN_HOME' })
                setAppTab('home')
              }}
              className="w-9 h-9 -ml-1 shrink-0 rounded-lg flex items-center justify-center text-ink-300 active:bg-ink-700 text-xl"
              aria-label="返回首页"
            >
              ‹
            </button>
          )}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* 朱砂印章 logo（墨·朱砂 v2） */}
            <div
              className="vermilion-seal vermilion-seal-stamped"
              style={{ width: 32, height: 32, fontSize: 17, transform: 'rotate(-12deg)' }}
            >
              史
            </div>
            {/* 标题：窄屏让位给搜索框 */}
            <h1 className="hidden sm:block font-brush text-bone tracking-wide">历史探索者</h1>
          </div>
          <SearchBar />
          {/* 视图切换按钮组 —— Web 专用；App 用底部 Tab 代替 */}
          <div className="hidden sm:flex rounded-lg bg-paper-card/60 border border-ink-400/40 overflow-hidden shrink-0 ml-auto">
            <button
              className={`px-2.5 py-1.5 text-xs shrink-0 whitespace-nowrap transition-colors ${
                main.mode === 'map'
                  ? 'bg-vermilion-500/30 text-vermilion-300'
                  : 'text-ink-400 hover:text-parchment-50 hover:bg-paper-warm/80'
              }`}
              onClick={() => {
                audioEngine.playClick()
                setViewMode('map')
                dispatch({ type: 'OPEN_MAP' })
              }}
              title="地图视图"
            >
              🗺️ 地图
            </button>
            <button
              className={`px-2.5 py-1.5 text-xs shrink-0 whitespace-nowrap transition-colors ${
                main.mode === 'graph'
                  ? 'bg-vermilion-500/30 text-vermilion-300'
                  : 'text-ink-400 hover:text-parchment-50 hover:bg-paper-warm/80'
              }`}
              onClick={() => {
                audioEngine.playClick()
                setViewMode('graph')
                dispatch({ type: 'OPEN_GRAPH' })
              }}
              title="关系图谱"
            >
              🕸️ 图谱
            </button>
            {/* 学习引导（核心返回入口） */}
            <button
              className={`px-2.5 py-1.5 shrink-0 whitespace-nowrap text-xs flex items-center gap-1.5 transition-colors ${
                main.mode === 'home'
                  ? 'bg-vermilion-500/30 text-vermilion-300'
                  : 'text-ink-400 hover:text-parchment-50 hover:bg-paper-warm/80'
              }`}
              onClick={() => { audioEngine.playModalClose(); dispatch({ type: 'OPEN_HOME' }) }}
              title="返回学习引导主页"
            >
              🏠 引导
            </button>
            {/* 复习按钮（带数字徽章） */}
            <FlashcardsTrigger
              dueCount={dueCount}
              todayCount={todayCount}
              target={goalTarget}
              active={main.mode === 'flashcards'}
              onClick={() => dispatch({ type: 'OPEN_FLASHCARDS' })}
            />
          </div>
          {/* 主题切换按钮 */}
          <ThemeToggle />
          {/* 更多菜单 */}
          <div className="relative shrink-0" ref={moreMenuRef}>
            <button
              className={`px-2 py-1.5 rounded-lg whitespace-nowrap text-xs flex items-center gap-1 transition-colors border relative ${
                ui.moreMenuOpen || main.mode === 'overview'
                  ? 'bg-vermilion-500/30 text-vermilion-300 border-vermilion-500/60'
                  : 'bg-paper-card/70 hover:bg-paper-warm border-ink-400/40 text-vermilion-300'
              }`}
              onClick={() => { audioEngine.playClick(); dispatch({ type: 'TOGGLE_MORE_MENU' }) }}
              title="更多"
              aria-haspopup="menu"
              aria-expanded={ui.moreMenuOpen}
            >
              ⋯ 更多
              {notesCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-vermilion-500 ring-2 ring-ink-800" />
              )}
            </button>
            {ui.moreMenuOpen && (
              <div
                className="absolute top-full right-0 mt-1 w-44 py-1 rounded-lg bg-ink-800 border border-ink-600 shadow-2xl z-50"
                role="menu"
              >
                <button
                  className="w-full text-left px-3 py-2 text-xs text-parchment-50 hover:bg-ink-700 flex items-center justify-between gap-2 transition-colors"
                  onClick={() => {
                    audioEngine.playModalOpen()
                    dispatch({ type: 'CLOSE_MORE_MENU' })
                    dispatch({ type: 'OPEN_OVERVIEW' })
                  }}
                  role="menuitem"
                >
                  <span>📒 我的笔记</span>
                  {notesCount > 0 && <span className="text-ink-300">{notesCount}</span>}
                </button>
                <button
                  className="w-full text-left px-3 py-2 text-xs text-parchment-50 hover:bg-ink-700 flex items-center justify-between gap-2 transition-colors"
                  onClick={() => {
                    audioEngine.playClick()
                    dispatch({ type: 'CLOSE_MORE_MENU' })
                    dispatch({ type: 'OPEN_GOAL_SETTINGS' })
                  }}
                  role="menuitem"
                >
                  <span>🎯 每日目标</span>
                  <span className="text-ink-300">{goalTarget}</span>
                </button>
                <button
                  className="w-full text-left px-3 py-2 text-xs text-parchment-50 hover:bg-ink-700 flex items-center gap-2 transition-colors border-t border-ink-700 mt-1 pt-2"
                  onClick={() => {
                    audioEngine.playClick()
                    dispatch({ type: 'CLOSE_MORE_MENU' })
                    useApiKeysStore.getState().setModalOpen(true)
                  }}
                  role="menuitem"
                >
                  <span>🔑 API Keys</span>
                  <span className="text-ink-300 text-[10px]">
                    {useApiKeysStore.getState().amapKey ? '已设置' : '未配置'}
                  </span>
                </button>
                {mapFocusTarget && (
                  <button
                    className="w-full text-left px-3 py-2 text-xs text-vermilion-300 hover:bg-ink-700 flex items-center gap-2 transition-colors border-t border-ink-700 mt-1 pt-2"
                    onClick={() => {
                      audioEngine.playClick()
                      dispatch({ type: 'CLOSE_MORE_MENU' })
                      setMapFocus(null)
                      setMapPosition({ center: [0, 20], zoom: 1 })
                    }}
                    role="menuitem"
                  >
                    🔄 重置地图视图
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        {/* 当前年份 —— 窄屏放第一行右侧，宽屏留在原位 */}
        <div className="hidden sm:block text-sm font-serif text-ink-300 shrink-0 ml-3">
          当前：<span className="text-vermilion-300 text-base ml-1.5">{formatYear(currentYear)}</span>
        </div>
      </header>

      {/* 窄屏导航行：视图切换 + 复习 —— 横向滚动，避免挤爆
          App 版隐藏：这些入口已由底部 Tab 栏承载 */}
      <nav
        className={`sm:hidden flex items-center gap-2 px-3 py-1.5 border-b border-ink-400/40 bg-paper-warm/60 overflow-x-auto ${isApp ? 'hidden' : ''}`}
        style={{ scrollbarWidth: 'none' }}
      >
        <div className="flex rounded-lg bg-paper-card/60 border border-ink-400/40 overflow-hidden shrink-0">
          <button
            className={`px-2.5 py-1.5 text-xs shrink-0 whitespace-nowrap transition-colors ${
              main.mode === 'map'
                ? 'bg-vermilion-500/30 text-vermilion-300'
                : 'text-ink-400 active:bg-vermilion-500/30 active:text-vermilion-300'
            }`}
            onClick={() => {
              audioEngine.playClick()
              setViewMode('map')
              dispatch({ type: 'OPEN_MAP' })
            }}
          >
            🗺️ 地图
          </button>
          <button
            className={`px-2.5 py-1.5 text-xs shrink-0 whitespace-nowrap transition-colors ${
              main.mode === 'graph'
                ? 'bg-vermilion-500/30 text-vermilion-300'
                : 'text-ink-400 active:bg-vermilion-500/30 active:text-vermilion-300'
            }`}
            onClick={() => {
              audioEngine.playClick()
              setViewMode('graph')
              dispatch({ type: 'OPEN_GRAPH' })
            }}
          >
            🕸️ 图谱
          </button>
          <button
            className={`px-2.5 py-1.5 shrink-0 whitespace-nowrap text-xs flex items-center gap-1.5 transition-colors ${
              main.mode === 'home'
                ? 'bg-vermilion-500/30 text-vermilion-300'
                : 'text-ink-400 active:bg-vermilion-500/30 active:text-vermilion-300'
            }`}
            onClick={() => { audioEngine.playModalClose(); dispatch({ type: 'OPEN_HOME' }) }}
          >
            🏠 引导
          </button>
        </div>
        <FlashcardsTrigger
          dueCount={dueCount}
          todayCount={todayCount}
          target={goalTarget}
          active={main.mode === 'flashcards'}
          onClick={() => dispatch({ type: 'OPEN_FLASHCARDS' })}
        />
        {/* 当前年份 —— 窄屏常驻导航行末尾 */}
        <span className="ml-auto shrink-0 text-xs font-serif text-ink-300 whitespace-nowrap">
          <span className="text-vermilion-300 text-sm">{formatYear(currentYear)}</span>
        </span>
      </nav>

      {/* AmbientBackground 动态背景 */}
      <AmbientBackground />
      {/* InkFlowField 鼠标墨流场（鼠标移动留下墨色轨迹）*/}
      <InkFlowField />

      {/* 中间：主区域 + 详情面板 */}
      <main className="flex-1 min-h-0 flex relative overflow-hidden">
        <div className="flex-1 min-w-0 min-h-0 relative overflow-hidden">
          {/* App 版「板块」Tab —— 分类列表页 */}
          {isApp && appTab === 'sectors' ? (
            <AppSectorList
              onNavigate={action => {
                dispatch(action)
                setAppTab('home')
              }}
              onOpenFlashcards={() => {
                dispatch({ type: 'OPEN_FLASHCARDS' })
                setAppTab('home')
              }}
              onOpenNotes={() => {
                dispatch({ type: 'OPEN_OVERVIEW' })
                setAppTab('home')
              }}
              onOpenGoal={() => {
                dispatch({ type: 'OPEN_GOAL_SETTINGS' })
                setAppTab('home')
              }}
              onOpenApiKeys={() => {
                useApiKeysStore.getState().setModalOpen(true)
                setAppTab('home')
              }}
            />
          ) : showHome ? (
            <Dashboard
              isActive={showHome}
              onEnterMap={() => {
                setViewMode('map')
                dispatch({ type: 'OPEN_MAP' })
                if (isApp) setAppTab('map')
              }}
              onEnterPath={(pathId, eraId) => {
                const action = pathEntryToAction(pathId, eraId)
                dispatch(action)
                if (eraId && pathId !== 'allFigures') {
                  useLearningPathStore.getState().recordVisit(pathId, eraId)
                }
              }}
              onEnterLadder={() => dispatch({ type: 'OPEN_LADDER' })}
            />
          ) : (
            <div className="w-full h-full flex">
              <div className="flex-1 min-w-0 relative">{renderMain()}</div>
              {/* 右侧时代栏：地图模式常驻
                  - 宽屏：详情面板打开时隐藏侧栏体（480px + 280px 会挤爆桌面宽度）
                  - 窄屏：始终挂载 —— 它是抽屉，不占布局空间；否则详情面板一打开，
                    用户就再也进不去时代栏了 */}
              {main.mode === 'map' && <EraRail hidePanel={showDetailPanel} />}
            </div>
          )}
        </div>

        {/* 右侧详情面板
            - 窄屏：绝对定位全屏覆盖（480px 在 360px 屏上会挤爆主区）
            - 宽屏：右侧固定 480px 侧栏 */}
        {showDetailPanel && (
          <aside
            className="absolute inset-0 z-20 w-full sm:relative sm:inset-auto sm:z-auto sm:w-[480px] border-l border-ink-600 bg-ink-800/95 backdrop-blur overflow-hidden flex flex-col flex-shrink-0 min-h-0"
          >
            <div className="flex items-center border-b border-ink-600 text-xs bg-ink-800">
              {bothSelected ? (
                <>
                  <button
                    className={`flex-1 px-3 py-2.5 border-r border-ink-600 transition-colors ${
                      detailView === 'event'
                        ? 'bg-vermilion-500/30 text-vermilion-300 border-b-2 border-vermilion-500'
                        : 'text-ink-300 hover:bg-ink-700 hover:text-parchment-50'
                    }`}
                    onClick={() => setDetailView('event')}
                  >
                    📅 事件
                  </button>
                  <button
                    className={`flex-1 px-3 py-2.5 border-r border-ink-600 transition-colors ${
                      detailView === 'era'
                        ? 'bg-vermilion-500/30 text-vermilion-300 border-b-2 border-vermilion-500'
                        : 'text-ink-300 hover:bg-ink-700 hover:text-parchment-50'
                    }`}
                    onClick={() => setDetailView('era')}
                  >
                    🏛️ 朝代
                  </button>
                  <button
                    className={`flex-1 px-3 py-2.5 border-r border-ink-600 transition-colors ${
                      detailView === 'notes'
                        ? 'bg-vermilion-500/30 text-vermilion-300 border-b-2 border-vermilion-500'
                        : 'text-ink-300 hover:bg-ink-700 hover:text-parchment-50'
                    }`}
                    onClick={() => setDetailView('notes')}
                  >
                    📝 笔记
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={`flex-1 px-3 py-2.5 border-r border-ink-600 transition-colors ${
                      detailView !== 'notes'
                        ? 'bg-vermilion-500/30 text-vermilion-300 border-b-2 border-vermilion-500'
                        : 'text-ink-300 hover:bg-ink-700 hover:text-parchment-50'
                    }`}
                    onClick={() => setDetailView(selectedEventId ? 'event' : 'era')}
                  >
                    {selectedEventId ? '📅 事件详情' : '🏛️ 朝代详情'}
                  </button>
                  <button
                    className={`flex-1 px-3 py-2.5 border-r border-ink-600 transition-colors ${
                      detailView === 'notes'
                        ? 'bg-vermilion-500/30 text-vermilion-300 border-b-2 border-vermilion-500'
                        : 'text-ink-300 hover:bg-ink-700 hover:text-parchment-50'
                    }`}
                    onClick={() => setDetailView('notes')}
                  >
                    📝 笔记
                  </button>
                </>
              )}
              <button
                className="px-3 py-2.5 text-ink-300 hover:text-parchment-50 hover:bg-red-900/40 text-base transition-colors"
                onClick={() => {
                  selectEvent(null)
                  selectEra(null)
                }}
                title="关闭 (ESC)"
                aria-label="关闭"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto">
              <Suspense fallback={<div className="h-full flex items-center justify-center text-ink-400 animate-pulse text-sm">载入中…</div>}>
                {showEvent && selectedEventId && <EventDetail eventId={selectedEventId} />}
                {showEra && selectedEraId && <EraDetail eraId={selectedEraId} />}
                {showNotes && notesTarget && (
                  <NotesPanel kind={notesTarget.kind} targetId={notesTarget.id} />
                )}
              </Suspense>
            </div>
          </aside>
        )}
      </main>

      {/* 底部：时间轴 */}
      {showTimeline && (
        <footer className="relative z-10">
          <Timeline />
        </footer>
      )}

      {/* App 版底部 Tab 栏 —— 替代 Web 版的顶栏按钮组 */}
      {isApp && (
        <AppTabBar
          active={appTab}
          dueCount={dueCount}
          todayCount={todayCount}
          target={goalTarget}
          onChange={tab => {
            switch (tab) {
              case 'home':
                dispatch({ type: 'OPEN_HOME' })
                setAppTab('home')
                break
              case 'map':
                setViewMode('map')
                dispatch({ type: 'OPEN_MAP' })
                setAppTab('map')
                break
              case 'flashcards':
                dispatch({ type: 'OPEN_FLASHCARDS' })
                setAppTab('home')
                break
              case 'sectors':
                setAppTab('sectors')
                break
            }
          }}
        />
      )}

      {/* 学习目标设置浮层 */}
      <Suspense fallback={null}>
        <GoalSettings
          isOpen={ui.goalSettingsOpen}
          onClose={() => dispatch({ type: 'CLOSE_GOAL_SETTINGS' })}
        />
      </Suspense>

      {/* 第三方 API Key 设置浮层 */}
      <Suspense fallback={null}>
        <ApiKeysSettings
          isOpen={useApiKeysStore(s => s.modalOpen)}
          onClose={() => useApiKeysStore.getState().setModalOpen(false)}
        />
      </Suspense>
      <Suspense fallback={null}>
        <AIChatPanel />
      </Suspense>
      <Suspense fallback={null}>
        <QuizLauncher />
      </Suspense>
      <Suspense fallback={null}>
        <ToastHost />
      </Suspense>
      {/* 诗词地图图钉浮层（地图模式右上角） */}
      <Suspense fallback={null}>
        <PoemMapPinCard
          onJumpToAllPoems={() => dispatch({ type: 'OPEN_POEMS' })}
        />
      </Suspense>
    </div>
  )
}
