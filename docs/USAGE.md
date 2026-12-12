# 赛博解压桌面小人 · 素材 v2（可交互版）

v1 的问题：状态做成 loop 视频，点击类交互对不上动作；透明 WebM 兼容性差。
v2 全部换成可控格式，所有素材背景透明（逐个验证 alpha 通道）。

## 目录
- `animated-webp/`：透明动图 WebP，`<img>` 直接用，loop 状态无限循环、poke/pat 播一次。适合快速接入。
- `sprite/`：序列帧精灵图（透明 WebP）+ 同名 JSON（frameWidth/Height、cols、rows、frameCount、fps、loop）。
  canvas 逐帧绘制，可暂停、变速、播一次、停在某一帧——交互控制用这个。
- `layers/`：分层素材，程序驱动交互：
  - 敲木鱼：`muyu-body.png` + `muyu-fish.png` + `muyu-mallet.png`
  - 呼吸：`breathe-body.png`（无光环身体）+ `breathe-halo.png`（独立光环）
- `breathe-new/`：重生成的呼吸视频版（10 秒，4 秒吸气光环扩张变亮 + 6 秒呼气收缩变暗），含透明 WebM/动图 WebP。
- `demo.html`：可实际点击验证的交互 demo（敲木鱼 + 呼吸），实现逻辑可直接参考移植。

## 敲木鱼：点击一次敲一次（不要用 loop 视频）
三层叠放：身体 → 木鱼（transform-origin 50% 85%）→ 槌子（transform-origin 50% 92%，静止 rotate(-24deg)）。
每次 pointerdown 执行一次 knock()：
1. 槌子 WAAPI 动画 320ms：rotate(-24deg) → rotate(14deg)（35% 处击中）→ 回到 -24deg；
2. 木鱼同步 340ms：scale(1,1) → scale(1.05,0.93) + brightness(1.7) + 青色 drop-shadow 发光 → 恢复；
3. 同一时刻播敲击音、飘「功德+1」、计数 +1 持久化。
连点：每次点击 cancel 旧动画后重播，敲击次数与点击次数严格一致。自动敲用 setInterval 调同一个 knock()。

## 呼吸：人物与光环同相位深呼吸
不要用固定 loop 视频硬套节奏；用 rAF 按呼吸相位 k（0=呼气末，1=吸气末）驱动：
- 节奏：默认 4 秒吸气 + 6 秒呼气（深呼吸）；可选 4-7-8（吸 4 / 屏 7 / 呼 8）。
- 缓动：正弦 ease-in-out k = 0.5 - 0.5*cos(pi*t)，吸呼转换柔和。
- 光环：scale = 0.82 + 0.38k（涨缩 38%，清晰可见）；opacity = 0.45 + 0.55k；brightness = 0.8 + 0.7k。
- 人物（同相位）：translateY = -18k px（吸气上浮）；scale = 1 + 0.025k（微微扩张）；brightness = 1 + 0.08k。
- UI 同步显示阶段（吸气/屏息/呼气）+ 倒计时秒数，与光环同一时钟。

## 其他状态
idle/angry/hype/sad/sleep/dizzy 为 loop，poke/pat 为一次性（播完回 idle）。
触发规则同 v1 指引：连戳 ≥5 → angry；单击 → poke；长按/点头部 → pat；
快速拖拽 → dizzy；30 秒无操作 → sleep。粒子贴图与音效沿用 v1 包 extras/。

## 透明验证
animated-webp 与 sprite 均为带 alpha 的 WebP，交付前逐个抽帧检查四角 alpha=0、人物完整无白边。
