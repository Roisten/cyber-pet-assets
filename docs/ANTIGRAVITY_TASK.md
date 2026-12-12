# 给 Antigravity 的开发指令（复制整段粘贴）

```
请基于本仓库 cyber-pet-assets 开发「赛博解压桌面小人」互动网页。
先读 README.md、docs/USAGE.md、docs/PROMPTS_AND_ASSETS.md 和 app/index.html（已有可运行的参考实现）。

目标：在 app/ 参考实现基础上，升级为正式版 Vite + Vue 3 + TypeScript 项目：
1. 人物状态机：idle/angry/hype/sad/sleep/dizzy 为 loop，poke/pat 一次性播完回 idle；
   素材用 assets/sprite 序列帧 canvas 逐帧播放（读同名 JSON），切换交叉淡化不跳位。
2. 交互：单击 poke+气泡语录；3 秒连戳 ≥5 次 angry；长按 pat；快速拖拽 dizzy；
   30 秒无操作 sleep，点击唤醒。
3. 敲木鱼：assets/layers 三层分层，点击一次敲一次（槌子/木鱼/音效/功德+1 同步），
   功德 localStorage 持久化，支持自动敲。不要用 loop 视频。
4. 深呼吸：breathe-body + breathe-halo 分层，人物与光环同相位，
   4 秒吸气扩张变亮、6 秒呼气收缩变暗，支持 4-7-8 切换，阶段文字+倒计时。
5. 粒子与音效：assets/extras/sprites 与 assets/extras/sfx，首次交互解锁 AudioContext。
6. 语录配置表驱动，预留 audio 字段接老师原声。
7. 桌面端 Document PiP 置顶悬浮窗；移动端 PWA；页面不可见暂停动画。
8. 保持所有素材背景透明，深色赛博背景，不要给人物加白底。

验收：本地 dev server 打开可玩；敲木鱼点击次数与敲击次数严格一致；
呼吸光环涨缩肉眼清晰且与阶段文字同步；各状态切换人物大小不跳变。
```
