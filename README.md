# 赛博解压桌面小人 · 动态素材库

面向股民的赛博解压桌面小人互动项目素材：Q 版黑发女孩（粉紫/青蓝霓虹挑染、黑裙粉蝴蝶结、裙摆金色走势图纹）的动态状态素材，全部背景透明，可直接用于 Web 互动开发（Vue 3 + TypeScript 推荐）。

![全部状态预览](preview_all.jpg)

## 素材一览

| 状态 | 文件名 | 类型 | 时长 | 触发方式 |
|---|---|---|---|---|
| 待机 | `idle` | loop | 5s | 默认状态 |
| 暴躁/发火 | `angry` | loop | 4s | 3 秒内连戳 ≥5 次，3–5 秒后回待机 |
| 打鸡血/开心 | `hype` | loop | 4s | 「打鸡血」按钮 / 行情大涨 |
| 套牢/难过 | `sad` | loop | 5s | 「我被套了」按钮 / 行情大跌 |
| 调整呼吸 | `breathe` | loop | 10s | 深呼吸模式（4 秒吸气 + 6 秒呼气） |
| 赛博敲木鱼 | `muyu` | 分层交互 | — | 点击一次敲一次（见下） |
| 睡眠 | `sleep` | loop | 5s | 30 秒无操作，点击唤醒 |
| 被戳反应 | `poke` | 一次性 | 2.4s | 单击人物，播完回待机 |
| 被摸头反应 | `pat` | 一次性 | 2.6s | 长按 / 点击头部，播完回待机 |
| 发晕 | `dizzy` | loop | 4s | 快速拖拽/晃动后 2–3 秒 |

## 目录结构

```
assets/
  animated-webp/   透明动图 WebP（<img> 或 ImageDecoder 直接用，12fps，540×720）
  sprite/          序列帧精灵图（透明 WebP）+ 同名 JSON 帧数据（canvas 逐帧控制）
  layers/          分层素材：敲木鱼三层 + 呼吸两层（程序驱动交互）
  breathe-new/     呼吸视频版（透明 WebM / 动图 WebP / 白底 MP4）
  extras/
    sprites/       粒子贴图 13 张（星星/爱心/青筋/功德+1/回本+1/涨停!/被套了…）
    sfx/           合成音效 6 个（敲木鱼/pop/boing/sparkle/descend/snore）
app/               正式版 Vite + Vue 3 + TypeScript + PWA 互动应用
  src/
    components/    PetStage / PetSpriteCanvas / MuyuStage / BreatheStage / ControlDock 等
    composables/   usePetStateMachine / useMuyu / useParticles / usePiP / useVisibility
    services/      audioEngine (Web Audio) / frameDecoder (ImageDecoder + Blob 降级)
    data/          petStates.ts（状态配置）/ quotes.ts（气泡语录与原声配置表）
    utils/         breatheMath.ts（深呼吸同相位公式）/ assets.ts
docs/
  PROMPTS_AND_ASSETS.md   每个素材的生成提示词 + 使用说明
  USAGE.md                v2 交互实现指引（敲木鱼联动 / 呼吸节奏公式）
demo.html          独立轻量交互验证 demo（敲木鱼 + 呼吸光环）
preview_all.jpg    全部状态透明版预览
```

## 快速启动与开发（Vite + Vue 3 + TypeScript）

在仓库根目录执行：

```bash
npm install          # 安装工作区依赖
npm run dev          # 启动本地开发服务器（默认 http://localhost:5173）
npm run typecheck    # TypeScript + vue-tsc 严格类型检查
npm run test         # 运行 Vitest 单元测试
npm run build        # 构建自包含生产包到 app/dist/（含 PWA 与所需静态素材）
npm run preview      # 预览生产构建产物
```

### 核心工程亮点

1. **双层自适应渲染引擎**：支持 WebCodecs `ImageDecoder` 的浏览器直接在 `540×720` `<canvas>` 上逐帧解码播放并实现 260ms 平滑交叉淡化，绕过单张精灵图超大纹理（20–25MP）限制且全状态零跳位；不支持的浏览器自动降级为内存 Blob 双 `<img>` 缓冲，每次一次性动作刷新 ObjectURL 确保从第 0 帧完整播放。
2. **敲木鱼精确联动**：修正 `muyu-mallet.png` 挥击支点（`transform-origin: 20% 88%`）与逆时针向木鱼挥敲轨迹（`12deg → -42deg → 12deg`），点击、空格键与自动敲击严格 1:1 计数持久化（`cyber-pet:gongde`，兼容迁移旧版 `gongde` 键）。
3. **同相位深呼吸**：单一 `rAF` 时钟驱动光环缩放/亮度与人物悬浮，支持 `4-6` 与 `4-7-8` 实时切换、暂停续接及页面隐藏自动冻结。
4. **桌面置顶 & 移动 PWA**：桌面端支持 Document Picture-in-Picture 置顶小窗，不支持的浏览器自动降级为右下角可拖拽迷你浮窗；生产构建内置 `manifest.webmanifest` 与 `sw.js` 离线缓存。

## 两种接入方式

**快速接入**：直接用 `assets/animated-webp/*.webp` 当 `<img>`，状态切换换 src 即可，背景透明。

**精细控制**：用 `assets/sprite/*.webp` + JSON 在 canvas 逐帧绘制，可暂停、变速、播一次、停帧。JSON 含 frameWidth/frameHeight/cols/rows/frameCount/fps/loop。

## 敲木鱼：点击一次敲一次

不要用 loop 视频。用 `assets/layers/` 三层叠放（身体 → 木鱼 → 槌子），每次 `pointerdown` 执行一次敲击动画：槌子 320ms 挥下击中、木鱼同步发光震动、飘「功德+1」、播敲击音、计数持久化。连点连敲，次数严格一致。完整参数见 [docs/USAGE.md](docs/USAGE.md)，可运行实现见 [demo.html](demo.html)。

## 调整呼吸：人物与光环同相位深呼吸

用 `assets/layers/breathe-body.png`（无光环身体）+ `breathe-halo.png`（独立光环），按呼吸相位 k（0=呼气末，1=吸气末）用 rAF 驱动：

- 节奏：4 秒吸气 + 6 秒呼气（可选 4-7-8），正弦缓动
- 光环：`scale = 0.82 + 0.38k`，`opacity = 0.45 + 0.55k`，`brightness = 0.8 + 0.7k`
- 人物：`translateY = -18k px`，`scale = 1 + 0.025k`，与光环同一时钟

## 给 Antigravity / AI 编程工具的使用提示词

```
请用本仓库素材实现赛博解压桌面小人互动组件（Vue 3 + TypeScript）：
1. 人物层优先用 assets/sprite 序列帧 canvas 逐帧播放（读同名 JSON），
   或 assets/animated-webp 透明动图快速接入；状态切换交叉淡化 200-300ms，不跳位。
2. 状态机：idle(默认) / angry(3s连戳≥5) / hype(打鸡血) / sad(被套) /
   breathe(深呼吸) / muyu(敲木鱼) / sleep(30s无操作) / poke(单击一次性) /
   pat(长按一次性) / dizzy(快速拖拽)。一次性动作播完回 idle。
3. 敲木鱼用 assets/layers 三层分层素材，点击一次敲一次（参数见 docs/USAGE.md），
   功德计数 localStorage 持久化，飘字用 assets/extras/sprites/gongde.png。
4. 呼吸用 breathe-body + breathe-halo 分层，人物与光环同相位深呼吸
   （4s吸气扩张变亮、6s呼气收缩变暗，公式见 docs/USAGE.md），支持 4-7-8。
5. 粒子层用 assets/extras/sprites 透明 PNG；音效用 assets/extras/sfx，
   首次交互后解锁 AudioContext。
6. 点击人物随机弹气泡语录（配置表驱动，预留 audio 字段接原声）。
7. 桌面端 Document PiP 置顶悬浮窗，移动端 PWA；页面不可见时暂停动画。
```

## 生成提示词

每个状态的图生视频提示词原文见 [docs/PROMPTS_AND_ASSETS.md](docs/PROMPTS_AND_ASSETS.md)。素材由静态立绘图生视频后逐帧键出透明背景，交付前逐个验证 alpha 通道（四角全透明、无白边）。

## 说明

- 语录配置表位于 `app/src/data/quotes.ts`，每条语录预留 `audio?: string` 字段，填入老师原声路径后即可在气泡弹出时单通道自动播放。
- 基础音效为合成占位，原声到位后同名替换 `assets/extras/sfx/*.wav` 即可。
- 呼吸另有视频版在 `assets/breathe-new/`，与分层程序驱动版二选一或混用。
