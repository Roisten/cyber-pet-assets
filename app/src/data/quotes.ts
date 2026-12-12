import type { QuoteCategory, QuoteItem } from '@/types/pet';

/**
 * 气泡语录配置表：
 * - states: 适用的状态分类（包含 'poke' | 'idle' | 'hype' | 'sad' | 'angry' | 'pat' | 'dizzy' | 'wakeup' | 'muyu' | 'breathe' | 'any'）
 * - audio: 预留原声字段，可直接填 '/assets/extras/voice/xxx.mp3' 或同源 WAV/OGG。
 *   存在 audio 字段时，触发该语录会自动通过单通道语音播放器播放老师原声。
 */
export const QUOTES: QuoteItem[] = [
  // ---- 日常陪伴 & 单击互动 (idle / poke) ----
  {
    id: 'q-idle-01',
    text: '趋势没走坏，就别自己吓自己。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-02',
    text: '仓位管理好，心态自然就稳了。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-03',
    text: '跌破关键位就认，别跟行情硬扛。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-04',
    text: '盘面不会因为你一直盯着就涨，先喝口水吧。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-05',
    text: '卖飞不可怕，追高被套才最难受。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-06',
    text: '空仓也是一种操作，而且胜过九成乱动。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-07',
    text: '计划你的交易，然后像机器人一样交易你的计划。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-08',
    text: '今天也要慢慢来，先把节奏放稳。',
    states: ['idle', 'poke', 'any'],
  },
  {
    id: 'q-idle-09',
    text: '少看两分钟分时图，眼睛和账户都会更舒服。',
    states: ['idle', 'poke'],
  },
  {
    id: 'q-idle-10',
    text: '市场永远不缺机会，缺的是不亏大钱的耐心。',
    states: ['idle', 'poke'],
  },

  // ---- 打鸡血 / 开心 (hype) ----
  {
    id: 'q-hype-01',
    text: '打鸡血！主升浪的气势这不就来了！',
    states: ['hype'],
  },
  {
    id: 'q-hype-02',
    text: '账户飘红啦！记得锁住一部分利润哦~',
    states: ['hype'],
  },
  {
    id: 'q-hype-03',
    text: '放量突破！今天晚餐必须加个鸡腿！',
    states: ['hype'],
  },
  {
    id: 'q-hype-04',
    text: '势头正旺，保持清醒别飘，涨停交给趋势！',
    states: ['hype'],
  },
  {
    id: 'q-hype-05',
    text: '信心比黄金还贵，今日状态满分！',
    states: ['hype'],
  },

  // ---- 套牢 / 安慰 (sad) ----
  {
    id: 'q-sad-01',
    text: '被套了…先抱抱，不破底线别慌着割在地板上。',
    states: ['sad'],
  },
  {
    id: 'q-sad-02',
    text: '绿盘只是一时的天气，云后面还有太阳呢。',
    states: ['sad'],
  },
  {
    id: 'q-sad-03',
    text: '浮亏不是终点，先复盘一下仓位和逻辑吧。',
    states: ['sad'],
  },
  {
    id: 'q-sad-04',
    text: '别在情绪最崩溃的时候做决定，先深呼吸两轮。',
    states: ['sad'],
  },
  {
    id: 'q-sad-05',
    text: '哪怕这笔交了学费，记住教训就是下一次的本金。',
    states: ['sad'],
  },

  // ---- 连戳发火 (angry) ----
  {
    id: 'q-angry-01',
    text: '别戳啦！再戳我要把你自选股全删掉啦！',
    states: ['angry'],
  },
  {
    id: 'q-angry-02',
    text: '喂！手速这么快不去打新，跑来一直戳我干嘛！',
    states: ['angry'],
  },
  {
    id: 'q-angry-03',
    text: '不准再戳了！去把止损线检查一遍再回来！',
    states: ['angry'],
  },
  {
    id: 'q-angry-04',
    text: '好气哦！给你三秒钟冷静一下，快去喝水！',
    states: ['angry'],
  },

  // ---- 长按摸头 (pat) ----
  {
    id: 'q-pat-01',
    text: '嘿嘿，摸摸头好舒服…今天也要顺顺利利哦~',
    states: ['pat'],
  },
  {
    id: 'q-pat-02',
    text: '收到你的好运摸头啦，把红盘好运传给你！',
    states: ['pat'],
  },
  {
    id: 'q-pat-03',
    text: '慢下来一点也没关系，我会一直在这里陪你。',
    states: ['pat'],
  },
  {
    id: 'q-pat-04',
    text: '摸摸头充电完成，糟糕的情绪全部清空~',
    states: ['pat'],
  },

  // ---- 发晕 (dizzy) ----
  {
    id: 'q-dizzy-01',
    text: '哎呀晃晕了…比早盘上蹿下跳还刺激…',
    states: ['dizzy'],
  },
  {
    id: 'q-dizzy-02',
    text: '停一下停一下…头顶小星星都转出残影了…',
    states: ['dizzy'],
  },
  {
    id: 'q-dizzy-03',
    text: '天旋地转…分时图都在跟着一起打转呢…',
    states: ['dizzy'],
  },

  // ---- 唤醒 (wakeup) ----
  {
    id: 'q-wake-01',
    text: '唔…我醒啦，刚刚还梦到一根大阳线呢~',
    states: ['wakeup'],
  },
  {
    id: 'q-wake-02',
    text: '早安！刚才打了个盹，现在精神满满陪你！',
    states: ['wakeup'],
  },
  {
    id: 'q-wake-03',
    text: '嗯…开盘了吗？没有的话我们再摸会鱼~',
    states: ['wakeup'],
  },

  // ---- 敲木鱼里程碑 (muyu) ----
  {
    id: 'q-muyu-01',
    text: '功德+1，贪念-1，浮躁退散，回本有望。',
    states: ['muyu'],
  },
  {
    id: 'q-muyu-02',
    text: '电子木鱼敲得稳，手痒追高全忍住。',
    states: ['muyu'],
  },
  {
    id: 'q-muyu-03',
    text: '心静自然神清气爽，施主今日心态极佳。',
    states: ['muyu'],
  },

  // ---- 深呼吸 (breathe) ----
  {
    id: 'q-breathe-01',
    text: '吸气数四秒，把今天所有的焦躁都交给呼吸。',
    states: ['breathe'],
  },
  {
    id: 'q-breathe-02',
    text: '慢慢呼气，稳住心跳才能看清下一段节奏。',
    states: ['breathe'],
  },
];

export function getQuotesForCategory(category: QuoteCategory): QuoteItem[] {
  const matched = QUOTES.filter((q) => q.states.includes(category));
  if (matched.length > 0) return matched;
  return QUOTES.filter((q) => q.states.includes('any') || q.states.includes('idle'));
}

export function pickQuote(
  category: QuoteCategory,
  lastId?: string,
  rng: () => number = Math.random
): QuoteItem {
  const pool = getQuotesForCategory(category);
  const candidates =
    pool.length > 1 && lastId ? pool.filter((item) => item.id !== lastId) : pool;
  const list = candidates.length > 0 ? candidates : pool;
  const idx = Math.min(list.length - 1, Math.max(0, Math.floor(rng() * list.length)));
  return list[idx] ?? QUOTES[0]!;
}
