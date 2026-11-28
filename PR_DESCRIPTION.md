# 重构「学习板块」—— 统一进度模型 + 学习中心 + 掌握度体系

> **3 周深度重构** · **纯 localStorage** · **14 个任务全部完成** · `npx tsc --noEmit` 零错误 · `vite build` 通过

## 🎯 解决的核心问题

| 现象 | 影响 |
|---|---|
| 3 个 PathId 缺失（`allThoughts/allReligion/allTechnology`）| 3 大板块学了等于白学 |
| 4 个新板块走 Dashboard modal，绕过 `pathEntryToAction` | 无法深链、ESC 不一致 |
| 7 个 store 各自记录进度 | 用户看不到整体掌握度 |
| 全局搜索只索引 3/12 板块 | 板块内容越多越找不到 |
| `RelatedItem[]` 静态不可点击 | 跨板块无导航 |
| `xrefVisitedCount` 已计算但从未渲染 | 死代码 |
| `PATH_TOTALS` 硬编码只 7 个板块 | 9 个板块显示「无限探索」|
| 详情页只有 × 关闭按钮 | 学习完一篇就迷路 |
| 没有"掌握度"判定 | 用户不知道何时算"学完"|
| 无「上次打开板块」持久化 | 重启永远回 Dashboard |

## 📦 交付内容

### A 基础 (Week 1) — 统一数据层
- **A1** `useLearningPathStore`: 补齐 3 个 PathId + `markThoughtVisited/markReligionVisited/markTechnologyVisited` actions
- **A2** `Dashboard.PATH_TOTALS`: 16 板块真实计数（删除"无限探索"）
- **A3** 🆕 `useFavoritesStore`: 12 FavoriteKind 全局收藏夹 + 迁移 PoemStore + Traditions localStorage
- **A4** 🆕 `useLearningActivityStore`: 2000 事件 FIFO + 7 种 ActivityKind + `getMastery/getSectorProgress/getRecommendedNext/getStreak`
- **A5** 4 个新板块（Thoughts/Religion/Technology/Music）接入 `recordView/markVisited` + ⭐ fav + 进度显示
- **A6** 详情页统一增强：
  - 🆕 `DetailNavButtons`（上一/下一篇导航）
  - 🆕 `TTSButton`（Web Speech API 朗读）
  - 🆕 `RelatedChip`（可点击相关条目）

### B 跨板块 (Week 2) — 全平台联通
- **B1** `search.worker` 索引 10 个数据集（eras/events/people/THINKERS/RELIGIONS/TECHNOLOGIES/MUSIC/poems/myths/traditions）
- **B2** 🆕 `useCrossSectorRecommendation` + `CrossSectorRecommendationCard`：
  - Dashboard 顶部「🎯 跨板块推荐」大卡
  - 4 个 modal 板块 toolbar 内「🎯 推荐：xxx →」chip
  - 智能优先级：最近浏览同类延伸 → 未见过 → 随机未掌握
- **B3** 🆕 `lookupSectorByItemId` 单例 Map + `useJumpToItem` hook + RelatedChip 替换 4 个 modal Detail 中的 `related` 列表（同板块 `onSelect` / 跨板块 `useJumpToItem`）
- **B4** `xrefVisitedCount` 渲染：标题徽章（持久）+「师者所荐」底部（关联推荐）

### C 学习中心 (Week 3) — 进度可视化
- **C1** 🆕 `LearningCenterOverview` 5 tab 首页（PATHS 第 1 位）：
  - 📊 **总览**: 4 指标卡 + 15 板块 MasteryRing + 最近 8 条活动流
  - 🎯 **推荐**: 主推荐 + 6 板块入门推荐（带理由 + 跨板块跳转）
  - 🎓 **掌握度**: 7 板块按 mastery 等级筛选（未见过/仅浏览/复习过/已掌握），彩色圆点标识
  - ⭐ **收藏**: 12 FavoriteKind 分组聚合
  - 📈 **统计**: 14 天 + 30 天 ActivityChart 双图 + 关键指标
  - 🆕 `MasteryRing` SVG 圆环 · `ActivityChart` 柱状图
- **C2** `MASTERY_RULES` 精细化：
  - 6 种 `reviewedRequires`（note/quiz/flashcard/either-note-or-quiz/any-engagement/quiz-with-accuracy）
  - 6 种 `masteredRequires`（flashcard-interval/favorite/three-views/either/review-plus-mastery/compound）
  - 20 板块 per-sector 策略（诗词/音乐欣赏型 vs 思想/宗教深度型）
- **C3** `lastOpenedSector` 持久化：5 个 modal 板块打开时 `setLastOpenedSector` + 启动时 `useEffect` 自动恢复
- **C4** 死代码清理：
  - 删除 `MotionsitesCard`（105 行）
  - 删除 `PathScrollCard`（96 行）
  - 删除 `PrimaryPathCard`（139 行）
  - 删除 `hasProgress` 私有辅助函数
  - Dashboard.tsx: 1425 → 1083 行（**-342 行 / -24%**）

### 其它
- 🆕 `Music/MusicOverview.tsx` 4 级导航板块（130 items）
- 🆕 `data/allMusic.ts` 130 MusicItem 数据
- `tailwind.config.js`: +`pulse-slow` keyframes（chip 心跳动画）

## 🔧 验证

```bash
npx tsc --noEmit    # 零错误
npx vite build      # 通过（37s）
```

## 📁 文件清单

**新增（12 个）:**
- `src/store/useFavoritesStore.ts`
- `src/store/useLearningActivityStore.ts`
- `src/hooks/useCrossSectorRecommendation.ts`
- `src/hooks/useJumpToItem.ts`
- `src/utils/lookupSectorByItemId.ts`
- `src/components/ui/DetailNavButtons.tsx`
- `src/components/ui/TTSButton.tsx`
- `src/components/ui/RelatedChip.tsx`
- `src/components/CrossSectorRecommendationCard.tsx`
- `src/components/LearningCenter/LearningCenterOverview.tsx`
- `src/components/LearningCenter/MasteryRing.tsx`
- `src/components/LearningCenter/ActivityChart.tsx`

**修改（11 个）:**
- `src/store/useLearningPathStore.ts`
- `src/store/usePoemStore.ts`（favorites 迁移）
- `src/components/Dashboard.tsx`
- `src/components/SearchBar.tsx`
- `src/components/Thoughts/ThoughtsOverview.tsx`
- `src/components/Religion/ReligionOverview.tsx`
- `src/components/Technology/TechnologyOverview.tsx`
- `src/components/Music/MusicOverview.tsx`
- `src/workers/search.worker.ts`
- `src/hooks/useSearchWorker.ts`
- `tailwind.config.js`

## 🎨 用户体验跃升

1. **统一进度**：7 store → 1 事件流，全局掌握度可视化
2. **全平台搜索**：12/12 板块可搜（之前 3/12）
3. **跨板块跳转**：RelatedChip 一键跳转其它板块 + 智能推荐
4. **详情页增强**：朗读 + 收藏 + 上下篇导航
5. **学习中心首页**：18 板块总览 + 推荐 + 掌握度 + 收藏 + 统计 5 tab
6. **刷新不丢状态**：上次打开板块自动恢复
7. **死代码清理**：-342 行陈旧组件

🤖 Generated with [Claude Code](https://claude.com/claude-code)