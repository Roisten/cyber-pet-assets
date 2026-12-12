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
  animated-webp/   透明动图 WebP（<img> 直接用，12fps，540×720）
  sprite/          序列帧精灵图（透明 WebP）+ 同名 JSON 帧数据（canvas 逐帧控制）
  layers/          分层素材：敲木鱼三层 + 呼吸两层（程序驱动交互）
  breathe-new/     呼吸视频版（透明 WebM / 动图 WebP / 白底 MP4）
  extras/
    sprites/       粒子贴图 13 张（星星/爱心/青筋/功德+1/回本+1/涨停!/被套了…）
    sfx/           合成音效 6 个（敲木鱼/pop/boing/sparkle/descend/snore）
docs/
  PROMPTS_AND_ASSETS.md   每个素材的生成提示词 + 使用说明
  USAGE.md                v2 交互实现指引（敲木鱼联动 / 呼吸节奏公式）
demo.html          可实际点击验证的交互 demo（敲木鱼 + 呼吸光环）
app/index.html     可运行的完整互动版（状态机/敲木鱼/深呼吸/PiP），本地起静态服务器打开
preview_all.jpg    全部状态透明版预览
```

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

- 音效为合成占位，原声到位后同名替换即可。
- 呼吸另有视频版在 `assets/breathe-new/`，与分层程序驱动版二选一或混用。
