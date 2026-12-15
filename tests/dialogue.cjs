// Run with node tests/dialogue.cjs. The interpreter is a browser script with a pure API.
const assert = require('node:assert/strict');
global.window = {};
require('../src/forma/experience/dialogue.js');
const ask = window.F01Talk;
let tested = 0;
const check = (request, expected, words, prev) => {
  const before = JSON.stringify(prev);
  const { steps, memo } = ask(request, prev);
  assert.equal(JSON.stringify(prev), before, 'input mutated');
  assert.ok(steps.length > 0 && steps.length <= 8);
  for (const step of steps) assert.ok(step.text && step.text.length < 100);
  const actual = steps
    .map(({ cmd, side, value }) => [cmd, side, value].filter(k => k != null).join('/'))
    .join(' ');
  assert.equal(actual, expected, request);
  if (words) assert.match(steps.map(s => s.text).join(''), words, request);
  tested++;
  return memo;
};
for (const row of [
  ['向我挥挥手', 'wave/right', /你好，很高兴见到你。/],
  ['托起玻璃球', 'hold/right', /就在我掌心/],
  ['转一圈', 'turn/left/360', /背面/],
  ['你能做什么？', 'say', /托球/],
  ['先点头，再挥手', 'nod wave/right'],
  ['左手举起来', 'raise/left'],
  ['看看你的灵巧手', 'view/hand'],
  ['介绍一下自己', 'say', /概念人形机器人/],
  ['你能看见我吗？', 'say', /看不到你/],
  ['把球放下', 'release'],
  ['恢复站姿', 'reset'],
  ['你多高，能做什么', 'say say', /1 米 72.*托球/],
  ['你多重？', 'say', /58/],
  ['你走得多快？', 'say', /1.6/],
  ['你能举多重？', 'say', /12/],
  ['你的续航是多少', 'say', /4 小时/],
  ['你还有多少电', 'say', /没有连接/],
  ['可以买吗，什么时候发售', 'say say', /概念/],
  ['你的外壳是什么材料做的', 'say', /陶瓷/],
  ['怎么判断声音方向', 'say', /麦克风/],
  ['能看到我吗', 'say', /摄像头/],
  ['你能听到我说话吗', 'say', /浏览器/],
  ['我可以用自然语言控制你吗', 'say', /中文/],
  ['你怎么知道球快滑落了', 'say', /指尖/],
  ['你有多少个自由度', 'say', /64/],
  ['一只手有几个自由度', 'say', /16/],
  ['请打开技术规格', 'view/spec'],
  ['给我看看感知系统', 'view/vision'],
  ['我想看看关节', 'view/motion'],
  ['摄像头有多宽的视野', 'say', /120/],
  ['向左转头三十度，再往右看', 'look/left/30 look/right/30'],
  ['看向正前方', 'look/front/0'],
  ['转回正面', 'turn/front/0'],
  ['看向我', 'look/front/0'],
  ['脸朝前', 'look/front/0'],
  ['介绍下你自己', 'say', /概念人形机器人/],
  ['帮我拿个球', 'hold/right'],
  ['跟大家打个招呼', 'wave/right'],
  ['这只手能做什么', 'say', /每只手/],
  ['原地转一圈', 'turn/left/360'],
  ['先挥手，再转一圈，最后鞠躬', 'wave/right turn/left/360 bow'],
  ['恢复速度', 'speed/1'],
  ['先举起右手然后把它放下来', 'raise/right lower/right'],
  ['先把左手举起来，再把右手举起来，然后放下双手', 'raise/left raise/right lower/both'],
  ['朝右转身九十度', 'turn/right/90'],
  ['向右转一百二十度', 'turn/right/120'],
  ['向后转', 'turn/left/180'],
  ['正面朝我', 'turn/front/0'],
  ['左转45度右转90度', 'turn/left/45 turn/right/90'],
  ['给我转两圈', 'turn/left/360 turn/left/360'],
  ['先摇摇头，再鞠个躬', 'shake bow'],
  ['点两次头再挥手', 'nod nod wave/right'],
  ['可不可以跟我挥挥手呀', 'wave/right'],
  ['抬头，再低头', 'look/up/28 look/down/28'],
  ['把头向右转一下', 'look/right/30'],
  ['原地走几步', 'walk'],
  ['举起双手', 'raise/both'],
  ['请挥左手', 'wave/left'],
  ['挥手打招呼', 'wave/right'],
  ['给我拿杯咖啡', 'say', /虚拟展台/],
  ['不要挥手', 'say', /不会执行/],
  ['换成左手托球', 'say', /只能用右手/],
  ['停一下', 'stop'],
  ['恢复正常速度', 'speed/1'],
  ['慢一点', 'speed/0.6'],
  ['快一点', 'speed/1.5'],
  ['镜头拉近', 'zoom/near'],
  ['看全身', 'zoom/full'],
  ['拉远', 'zoom/far'],
  ['讲个笑话', 'say', /踏步/],
  ['未知指令', 'say', /没听懂/]
])
  check(...row);
let m = check('我叫小林', 'say', /小林/);
m = check('你记得我的名字吗？', 'say', /小林/, m);
m = check('向我挥手', 'wave/right', /小林/, m);
m = check('换只手', 'wave/left', /换左手/, m);
m = check('再来两次', 'wave/left wave/left', null, m);
m = check('举起左手', 'raise/left', null, m);
m = check('换一只手', 'lower/left raise/right', /换右手/, m);
m = check('放下', 'lower/right', null, m);
m = check('托起玻璃球', 'hold/right', null, m);
m = check('它是什么颜色', 'say', /琥珀色/, m);
m = check('它多重', 'say', /没有设定实际重量/, m);
m = check('多重？', 'say', /没有设定实际重量/, m);
m = check('那你多重？', 'say', /58/, m);
m = check('怎么拿稳球？', 'say', /压力/, m);
m = check('把它放下', 'release', null, m);
m = check('这颗有多少克', 'say', /没有设定实际重量/, m);
m = check('再拿起来', 'hold/right', null, m);
m = check('你是怎么做到的', 'say', /玻璃球/, m);
m = check('先点头，再向右转身', 'nod turn/right/45', null, m);
m = check('重复刚才的动作', 'nod turn/right/45', null, m);
m = check('换一边', 'turn/left/45', null, m);
check('我叫什么', 'say', /小林/, m);
check('我叫什么', 'say', /告诉我/);
assert.ok(ask('点头一千次，挥手900次，转两圈，再走一步').steps.length <= 8);
console.log('Dialogue tests passed:', tested);
