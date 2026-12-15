// Run with node tests/scenes.cjs
const assert = require('node:assert/strict');
global.window = {};
require('../src/forma/experience/dialogue.js');
require('../src/forma/experience/scenes.js');
const { F01Demo: plan, F01DemoFor: build, F01Topics: labels } = window;
let count = 0;
const valid = {
  look: s =>
    ['front', 'up', 'down', 'left', 'right'].includes(s.side) &&
    Number.isFinite(s.value) &&
    s.value >= 0 &&
    s.value <= 75,
  turn: s => ['front', 'left', 'right'].includes(s.side) && s.value >= 0 && s.value <= 360,
  view: s => ['vision', 'motion', 'hand', 'spec'].includes(s.value),
  hold: s => s.side === 'right',
  wave: s => ['left', 'right'].includes(s.side),
  raise: s => ['left', 'right', 'both'].includes(s.side),
  lower: s => ['left', 'right', 'both'].includes(s.side),
  walk: () => true,
  nod: () => true,
  bow: () => true
};
function verify(p, expected, note) {
  count++;
  if (!expected) return assert.equal(p, null, note);
  assert.equal(p?.topic, expected, note);
  assert.ok(p.steps.length > 0 && p.steps.length <= 3, note);
  for (const s of p.steps) {
    assert.ok(valid[s.cmd]?.(s), JSON.stringify(s));
    assert.ok(typeof s.text === 'string' && s.text.length > 1 && s.text.length < 55, s.text);
    assert.ok(!/[<>]/.test(s.text));
  }
}
for (const topic of Object.keys(labels)) {
  const m = Object.freeze({ topic, held: true, gaze: 'left', name: '<script>' });
  verify(build(topic), topic, topic);
  verify(build(topic, m), topic, topic);
  verify(plan('能再详细说说吗', m), topic === 'hand' ? 'touch' : topic, topic);
}
for (const name of [
  'constructor',
  '__proto__',
  'hasOwnProperty',
  null,
  false,
  42,
  {},
  ['sound'],
  '<img>',
  'sound()'
]) {
  verify(build(name), null, String(name));
}
for (const [topic, items] of Object.entries({
  touch: [
    '你怎么知道球快滑落了',
    '你怎么拿稳玻璃球的',
    '你的触觉是怎么实现的',
    '能讲讲你怎么感受压力吗',
    '球为什么不会掉下去',
    '我想知道你接到玻璃球时，为什么它不会滑到地上',
    '你的手怎么感应力度',
    '你会托球吗',
    '你是怎么能拿稳东西的',
    '介绍一下你的抓取功能'
  ],
  hand: [
    '一只手有几个自由度',
    '这只手能做什么',
    '可以介绍一下灵巧手吗',
    '手指怎么动的',
    '你的手指关节灵活吗'
  ],
  vision: [
    '你怎么看东西的',
    '你是怎么判断距离的',
    '能说说双目视觉吗',
    '你的眼睛在哪里',
    '摄像头有多宽的视野',
    '双目相机跟一般的有什么不同'
  ],
  motion: ['颈部有几个自由度', '脖子可以转多少度', '转头范围有多大', '你能讲讲脖子的结构吗'],
  walk: [
    '你走得多快',
    '走路怎么保持平衡',
    '能不能讲讲你的步态',
    '你会走路吗',
    '你站得稳吗，怎么保持平衡的'
  ],
  sound: [
    '怎么判断声音方向',
    '你是怎么知道声音从哪边传来的',
    '讲讲麦克风阵列',
    '你能听声辨位吗',
    '能讲讲声源定位吗'
  ],
  greeting: ['你一般怎么打招呼', '能讲下迎宾功能吗', '你会怎么欢迎客人', '你会打招呼吗'],
  arms: ['你的双臂能搬多重', '你能举多重', '手臂能做到什么', '介绍一下手臂的功能'],
  language: [
    '我可以用自然语言控制你吗',
    '你能听懂我的指令吗',
    '你怎么理解复杂指令',
    '语音交互是怎么做的'
  ],
  size: ['你的身高和体重', '你多重', '你的肩宽有多宽', '介绍你的机身尺寸'],
  joints: ['你有多少个自由度', '你的关节都是怎么动的', '你全身关节有多少'],
  perception: ['能讲讲感知系统吗', '你怎么感知外界', '你都有哪些传感器'],
  help: ['你能做什么', '可以介绍一下你自己吗', '能讲讲你有什么功能', '你有什么本领', '你有哪些能力']
}))
  for (const text of items) verify(plan(text), topic, text);
for (const text of [
  '先点头，再挥手',
  '托起玻璃球',
  '把球放下',
  '抬起手臂',
  '请举起左手',
  '把手臂举起来',
  '举起双臂',
  '把双手放下',
  '能不能挥挥手',
  '朝我挥手',
  '先打个招呼，然后转一圈，最后鞠躬',
  '给我打个招呼',
  '向我挥挥手',
  '原地走几步',
  '原地踏步',
  '看看你的灵巧手',
  '给我看看感知系统',
  '我想看看关节',
  '给我转两圈',
  '朝左转头',
  '向左看',
  '请打开技术规格',
  '请放大头部特写',
  '换一只手',
  '重复刚才的动作',
  '再来一次',
  '恢复站姿',
  '停止',
  '别动',
  '不要给我演示你的触觉',
  '别再走路了',
  '把语音关掉',
  '这是什么球',
  '它多重',
  '多少公斤',
  '球在哪只手',
  '球是什么颜色',
  '你能看见我吗',
  '你能听到我说话吗',
  '你可以打开摄像头吗',
  '我叫小林',
  '我眼睛疼',
  '我手臂不舒服',
  '我有什么能力',
  '你会写诗吗',
  '你帮我写一首关于眼睛的诗吧',
  '我心情不好',
  '今天的天气怎样',
  '你是谁',
  '你是谁创造出来的',
  '谁设计了你的手',
  '你的续航是多少',
  '价格是多少',
  '什么时候上市',
  '语音识别不了',
  '打开麦克风权限',
  '你是谁开发的，价格是多少',
  '语音聊天收费吗',
  '',
  undefined,
  1,
  null,
  {},
  '<script>console.log(1)</script>'
])
  verify(plan(text, { topic: 'hand', held: true }), null, String(text));
assert.equal(plan('它是怎么做到的', { topic: 'hand', held: true }).steps.at(-1).cmd, 'hold');
assert.equal(plan('声源定位怎么做', { gaze: 'left' }).steps[0].side, 'right');
assert.equal(plan('怎么跟大家打招呼', { held: true }).steps[0].side, 'left');
assert.equal(plan('讲解一下触觉').steps[0].cmd, 'hold');
assert.equal(plan('你有什么功能').steps[0].cmd, 'wave');
console.log('Narrative checks passed:', count + 5);

const semantic = window.F01ReplyTopic;
assert.equal(
  semantic('展厅刚进来一群小朋友，你会怎样接待他们？', '我会先挥手、点点头。', 'talk'),
  'greeting'
);
assert.equal(semantic('请不要演示', '我会先挥手。', 'greeting'), 'talk');
assert.equal(semantic('用挥手写诗', '你向花儿挥手。', 'talk'), 'talk');
assert.equal(semantic('演示一下你的手指', '我的指尖传感器能分辨力度。', 'talk'), 'touch');
assert.equal(semantic('告诉我你怎么转身', '我会转身。', 'unrecognized'), 'talk');
console.log('Scene inference passed');

const { F01Inquiry: query, F01Talk: answer } = window;
const prior = { topic: 'help', held: true, hand: 'right', last: { cmd: 'hold', side: 'right' } };
for (const [question, expected] of [
  ['你是谁创造出来的', /Codex/],
  ['你到底是谁创造出来的？', /Codex/],
  ['谁把你做出来的', /Codex/],
  ['请问，你是由谁开发的？', /Codex/],
  ['谁设计了你的手', /Codex/],
  ['你的创造者是谁', /Codex/],
  ['你是哪个团队研发的', /Codex/],
  ['你是谁？', /虚拟人形机器人/],
  ['你用的什么大模型', /DeepSeek/],
  ['你用的是什么模型？', /DeepSeek/]
]) {
  const a = answer(question, prior);
  assert.deepEqual(
    a.steps.map(s => s.cmd),
    ['say'],
    question
  );
  assert.match(a.steps[0].text, expected, question);
  assert.equal(plan(question, prior), null, question);
  assert.equal(semantic(question, '欢迎来展台。', 'help'), 'talk', question);
  assert.equal(plan('详细说说', a.memo), null, 'Do not resume old demonstration');
  assert.equal(query('详细说说', a.memo).mode, 'chat');
  assert.equal(a.memo.held, true, 'A spoken answer should not alter the pose');
}
for (const question of [
  '你知道谁发明了机器人吗',
  '谁创造了人类？',
  '你是哪个国家的',
  '你用什么大模型，为什么选择它',
  '为什么人类走路需要保持平衡',
  '我最近工作压力很大',
  '写一首跟手指有关的诗',
  '只说不做，讲讲你的眼睛'
]) {
  assert.equal(query(question, prior)?.mode, 'chat', question);
  assert.equal(plan(question, prior), null, question);
}
console.log('Authorship, subject changes and non-demo questions passed');
