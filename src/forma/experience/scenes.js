// F-01's bounded presentation cues. There is no model-generated executable code.
(() => {
  'use strict';
  const topics = Object.freeze({
    touch: '指尖压力、托住玻璃球和防滑',
    hand: '灵巧手的结构和手指自由度',
    vision: '双目视觉、视野和测距',
    motion: '颈部转动和头部活动范围',
    walk: '双足行走、步速和动态平衡',
    sound: '麦克风阵列和声源定位',
    greeting: '挥手、点头和迎宾礼仪',
    arms: '左右手臂协作和双臂负载',
    language: '语音交互、理解与执行多步指令',
    size: '机身尺寸、身高和体重',
    joints: '全身关节与自由度',
    perception: '视觉、听觉和触觉配合',
    help: '机器人自我介绍和能力概览'
  });
  const has = key => typeof key === 'string' && Object.prototype.hasOwnProperty.call(topics, key);
  const cue = (cmd, text, side, value) => ({
    cmd,
    text,
    ...(side ? { side } : {}),
    ...(value != null ? { value } : {})
  });
  const look = (side, value, text) => cue('look', text, side, value);
  const view = (value, text) => cue('view', text, null, value);
  const hold = text => cue('hold', text, 'right');
  const front = text => look('front', 0, text);
  const wave = (m, text) => cue('wave', text, m.held ? 'left' : 'right');
  const sideFrom = m => (m.gaze === 'left' ? 'right' : 'left');
  const sideName = side => (side === 'left' ? '左' : '右');

  // Each phrase is read aloud while the corresponding animation is running.
  // Actions refer to F-01's own left/right. Only its right hand can hold the ball.
  function build(topic, memo = {}) {
    if (!has(topic)) return null;
    const m = memo || {};
    const next = m.topic === topic;
    const side = sideFrom(m);
    const which = sideName(side);
    let steps;
    switch (topic) {
      case 'touch':
        steps = m.held
          ? [
              look('down', 16, '看我掌心的玻璃球。它稍微一滑，各个指尖的受力就会变。'),
              view('hand', '按设计，指尖能分辨零点一牛顿的力，相当于托着约十克重的东西。'),
              hold('手指根据这些变化收紧一点，就能把球托稳。')
            ]
          : [
              hold('看我的右手。我把玻璃球托起来，让几根手指一起分担它的重量。'),
              view('hand', '指尖有压力传感器。球要滑动时，每根手指感受到的力都会变。'),
              hold('这时只要稍稍收拢手指，就能稳住球。')
            ];
        break;
      case 'hand':
        steps = [
          view(
            'hand',
            next
              ? '看指节之间的缝隙。它们给手指留出了弯曲的空间。'
              : '我的两只手各有十六个自由度，手指可以分开弯曲。'
          ),
          hold(
            m.held
              ? '球贴着弯曲的手指，指腹从下面托住它。'
              : '我用右手托一颗球。看，手指顺着球面弯了起来。'
          )
        ];
        break;
      case 'vision':
        steps = [
          view(
            'vision',
            next
              ? '你可以伸出手指，轮流闭上左右眼。手指看起来会稍微挪动。'
              : '面罩下的两台相机，从略微不同的位置看同一个物体。'
          ),
          look(
            side,
            46,
            next
              ? '物体离得越近，左右两幅图上的位置差就越大。'
              : '比较两幅图里物体的位置，再结合深度相机，就能估算距离。'
          ),
          front('我的水平视野设计为一百二十度。转动头部，能看到更靠边的地方。')
        ];
        break;
      case 'motion':
        steps = [
          look(side, 60, '我先向' + which + '转头。按设计，颈部左右转动的总范围是一百八十度。'),
          cue(
            'nod',
            next
              ? '现在我回头点一下。左右转头和上下点头可以分开控制。'
              : '再点点头。加上侧倾，颈部共有三个自由度。'
          ),
          view('motion', '这里是带动头部转动的颈部连杆。')
        ];
        break;
      case 'walk':
        steps = [
          cue(
            'walk',
            next
              ? '这次看手臂。一条腿迈出时，另一侧手臂会向前摆。'
              : '看我的双脚。迈步前，身体要先把重心移向支撑脚。'
          ),
          cue(
            'walk',
            next
              ? '手臂和腿反向摆动，能减小身体左右扭转的幅度。'
              : '左右脚交替支撑。设计步速是每秒一点六米，这里演示的是原地踏步。'
          )
        ];
        break;
      case 'sound':
        steps = [
          look(side, 50, '假设有人从我' + which + '边叫我，声音会先到达' + which + '侧的麦克风。'),
          look(
            side === 'left' ? 'right' : 'left',
            50,
            next
              ? '换到另一边，声音抵达的先后顺序也会反过来。'
              : '换到另一侧，时间差也会变。设计中有六个麦克风来判断方向。'
          ),
          front('这是声源定位的动作示意。网页并不知道你坐在哪边。')
        ];
        break;
      case 'greeting':
        steps = [
          wave(
            m,
            next
              ? '再看一次。我抬起手，朝来访的客人挥一挥。'
              : '欢迎来到福玛展台。见到客人时，我会先挥手。'
          ),
          cue('nod', '再轻轻点头，表示我在听。')
        ];
        break;
      case 'arms':
        steps = [
          cue('raise', '先看我的左臂，它能单独抬起来。', 'left'),
          cue(
            'raise',
            next
              ? '现在两条手臂一起抬起。双臂的设计负载是十二公斤。'
              : '两臂也能一起动作。设计负载是双臂合计十二公斤。',
            'both'
          ),
          cue('lower', '我放下双手。这里展示动作，没有给手臂加上实际重量。', 'both')
        ];
        break;
      case 'language':
        steps = [
          cue('nod', '比如你说，先点头，再挥手。我先做第一个动作。'),
          wave(
            m,
            next
              ? '接着挥手。你可以接着说，换一只手。'
              : '现在挥手。你也可以直接说，向左看，或者转一圈。'
          )
        ];
        break;
      case 'size':
        steps = [
          view('spec', '看全身更直观。我身高一米七二，肩宽五十二厘米。'),
          cue(
            'turn',
            next
              ? '转到侧面，可以看到肩、腰和膝盖的位置。'
              : '我转到侧面给你看。整机的设计重量是五十八公斤。',
            'left',
            75
          ),
          cue('turn', '现在转回正面。你也可以拖动我，自己换个角度看。', 'front', 0)
        ];
        break;
      case 'joints':
        steps = [
          cue('nod', '我全身有六十四个自由度。上下点头就用到其中一个。'),
          look(side, 45, '再向' + which + '转头。这是另一个能独立控制的方向。'),
          view(
            'motion',
            next
              ? '一个关节可以有多个自由度，关节数和自由度数要分开看。'
              : '单是颈部就有三个自由度。左右手各有十六个。'
          )
        ];
        break;
      case 'perception':
        steps = [
          look(side, 47, '假设有人从' + which + '边招呼我，我先根据声音转过去。'),
          view('vision', '再用双目相机估算面前物体的距离。'),
          hold('等玻璃球落在掌心，指尖的压力传感器就能感知受力变化。')
        ];
        break;
      case 'help':
        steps = next
          ? [
              cue('walk', '我还能做全身动作。你看，腿和手臂在交替摆动。'),
              cue('bow', '最后向你鞠个躬。你可以让我把几个动作连起来做。')
            ]
          : [
              wave(m, '你好，我是福玛一号，一款概念人形机器人。你可以用中文指挥我。'),
              hold('比如，我可以托起这颗玻璃球。你也可以问我怎么把它拿稳。')
            ];
        break;
    }
    return { topic, steps };
  }

  // Preserve stops, direct manipulation, inspection, personal questions and
  // requests to use the visitor's own camera/microphone for the host app.
  const skip =
    /停下|停住|停一|停止|暂停|打住|取消|不需要|不用|不必|不想|不许|不准|不要|别再|别动|别说|别演|别做|别给|别让|别转|别抬|先别|只(?:想听|要说|讲|说|听)|不演示|复位|重置|恢复|再来一次|重复刚才|换(?:个|只|一只|成|另一)|收起|放下|放回|放开|松开|左手托|左手拿|左手抓|放大|拉近|拉远|切换|切到|特写|打开|我叫|叫我|我的名字|我是谁|多少钱|价格|售价|购买|预约|发售|上市|我的(?:左|右|手|胳膊|身高|体重|脖子|关节|眼睛|腿|耳朵)|我(?:身高|体重|有多高|多高|多重)|权限|摄像头.{0,3}开|看(?:见|到|得见|得到|清|着)我|我穿|听(?:见|到|得见|得到)我|录音|写[一首篇个]|翻译|天气|歌词|笑话|怎么(?:开|关|切换|启用)|单臂|单手.{0,6}(?:重量|重|负载)|多重的球/;
  const topicRules = [
    [
      'sound',
      /听声辨位|听觉|声源|声学|耳朵|麦克风|声音.{0,8}(?:方向|方位|哪|位置|定位|来自|从|来)|(?:哪|方向|位置|定位|分辨|判断|感知).{0,6}(?:声音|声响)|(?:怎么|如何)听(?!懂|得)|(?:定位|方位|方向).{0,8}(?:说话|讲话)|从哪.{0,6}(?:叫|说话)|听.{0,3}(?:方位|方向)/
    ],
    [
      'vision',
      /双目|视野|视场|视角范围|视觉|眼睛|摄像头|相机|测距|(?:判断|估计|估算|测量|识别|知道|分辨|感知|看出).{0,7}(?:远近|距离|多远|位置|远还是近)|看多远|看得.{0,3}(?:远|清)|怎么看(?:到|见|清|东西|物体|周围|世界)/
    ],
    [
      'touch',
      /触觉|触感|抓取|抓握|压力传感|指尖.{0,5}(?:压力|力|感觉|感知)|感(?:受|知|应).{0,4}(?:压力|受力|重量|轻重|力度)|滑(?:落|走|掉|下)|防滑|(?:拿|抓|握|托|接|捏)(?:得|的)?稳|(?:球|易碎品).{0,8}(?:掉|摔|碎|滑|抓|握|拿|托)|(?:抓|握|托|拿|接|捏|夹).{0,6}(?:球|玻璃|易碎|鸡蛋|力道|力度|物品|物体|东西)|(?:手|拿|抓|握).{0,5}(?:力度|用力|力气)|手感|指腹/
    ],
    [
      'arms',
      /双臂|手臂|胳膊|协同搬运|载重|承重|负载|搬运|力气|(?:拿|举|提|搬|抱|托)(?:起|得|动)?.{0,3}(?:多重|多少斤|多少公斤|几公斤|多少千克)|左右手.{0,5}(?:配合|协调|协同|同时)/
    ],
    [
      'hand',
      /灵巧手|手指|手掌|指尖|指节|手部|手.{0,5}(?:自由度|关节|结构|功能|能力|会做|能做|能干|会干|传感器|灵活)|(?:那|你的|这只|一只|左|右)手(?:呢|怎么样|如何|$)/
    ],
    [
      'motion',
      /脖子|颈部|颈椎|头部|头.{0,4}(?:关节|自由度|转动|能转|转多|范围|几度)|转头|转动范围|扭头/
    ],
    ['joints', /自由度|关节|关节数|运动轴/],
    [
      'walk',
      /平衡|步态|步速|步行|迈步|走路|走动|走得|走多快|行走|速度有多快|踏步|摔倒|跌倒|重心|双足|双腿|腿部/
    ],
    ['greeting', /挥手|打(?:个|声)?招呼|迎宾|待客|欢迎客人|礼貌|礼仪|打招呼|问候/],
    [
      'language',
      /自然语言|语言(?:交互|理解|控制|指令)|语音|理解.{0,6}(?:指令|命令|话|意思)|听懂|听得懂|连续指令|多步指令|(?:说话|中文).{0,5}(?:控制|指挥|指令)|对话功能|聊天功能/
    ],
    ['size', /身高|肩宽|多高|多重|体重|身材|机身尺寸|整机尺寸|个头|几米高/],
    ['perception', /感知(?:系统|世界|环境|能力|周围|外界|模块)|多模态|传感器/],
    [
      'help',
      /(?:能|会|可以)(?:做|干|帮我做|替我做|表演|完成|执行|给我展示)?(?:些|点儿?)?(?:什么|啥|哪[几些种]|干嘛)|(?:有|支持|展示|演示|介绍|讲讲|说说|什么|哪些|啥).{0,5}(?:功能|本领|技能|动作|能力|特长)|能干嘛|会干嘛|自我介绍|介绍.{0,5}(?:你自己|自己|本领|功能|能力)|你有什么用/
    ]
  ];
  const direct =
    /^(?:给我|让我|请你?|我想|我想要|麻烦你?)?(?:看看|看一下|看一看|查看|给我看|展示一下|展示)(?:你|你的)?(?:灵巧手|手指|手部|手掌|手|脖子|颈部|眼睛|感知系统|关节|机械关节|视觉|相机|摄像头|面罩|全身)$/;
  const follow =
    /^(?:那|所以|哦|你|再|它|这个|这|能|请|好|嗯)*(?:是)?(?:怎么做到的|如何做到的|为什么|为啥|怎么实现的|是怎么做的|怎么做的|原理是什么|什么原理|然后|继续介绍|再说说|能展开讲讲|详细说说|展开讲讲|还有呢|还有|具体一点|说详细点|详细点|详细介绍一下|说说原理|解释一下|展开说说|怎么知道的|怎么回事|什么意思|再讲讲|继续讲|讲详细点|举个例子|演示一下|演示给我看|给我演示一下)(?:呢|啊|呀|吗|吧)*$/;
  const explain =
    /怎么|怎样|为啥|为什么|原理|讲讲|说说|讲解|解释|介绍|如何|聊聊|详细|好奇|想知道|感兴趣|想了解|什么功能|什么能力|多灵活|有什么|几个|多少|能做什么|多快|多少度|有哪些/;
  const act =
    /挥|打(?:个|声)?招呼|问候|鞠躬|举|抬|放|转头|转身|向[左右上下]看|迈步|走走|走路|走几步|点头|摇头|托|抓|拿|接住|握住|低头|踏步|行走|转圈|转一圈|唱歌/;
  function interpret(text, memo = {}) {
    if (typeof text !== 'string') return null;
    const s = text
      .slice(0, 360)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s，。？！、；,;.!?～~“”「」]/g, '');
    if (!s || window.F01Inquiry?.(text, memo) || skip.test(s) || direct.test(s)) return null;
    if (
      /我(?:的)?(?:眼睛|手指|手臂|有[啥什]|有哪|胳膊|关节|脖子|受伤)|疼痛|生病|诊断|不舒服|好痛|怎么治疗|摔伤|受了伤|受伤了|骨折|流血|骨头疼|不平衡|关掉|关闭|关上|禁用|切成|切[回到]|隐私|设置|登录|收费|改成|购买|多少钱|翻译|讲故事|编故事|作文/.test(
        s
      )
    )
      return null;
    const m = memo || {};
    if (follow.test(s)) {
      const t = m.held && (!m.topic || m.topic === 'hand') ? 'touch' : m.topic;
      return build(t, m);
    }
    if (
      /(?:球|这颗|它).{0,7}(?:重|颜色|尺寸|直径|多大|哪只手|几斤|几克)|(?:哪只手|什么颜色).{0,4}球/.test(
        s
      ) ||
      (m.held && /^(?:有多重|多重|重多少|多少公斤)$/.test(s))
    )
      return null;
    if (
      /(?:语音|语言|指令).{0,5}(?:识别不了|听不到|没声音|听不见|没反应|失败|不行|打不开|出错|错误|不工作|不支持|不准)/.test(
        s
      )
    )
      return null;
    if (
      act.test(s) &&
      !explain.test(s) &&
      !/功能|能力|平衡|步态|范围|灵活|触觉|托球演示|感知|压力|防滑|掉下|滑落|拿稳|抓稳|多重|声源|定位|指令|语言|双目|自由度|礼仪|迎宾|演示.{0,5}(?:走路|行走|转头|抓握|打招呼)|你会(?:走路|托球|打招呼|转头|挥手|行走)吗/.test(
        s
      )
    )
      return null;
    const topic = topicRules.find(([, re]) => re.test(s))?.[0];
    if (!topic) return null;
    const hint =
      /你|机器|福玛|f-?0?1|它|这个|这台|这款|功能|原理|演示|介绍|了解|设计|结构|讲|问|展示|体验|怎么|如何|为什么|多重|多高|多宽|多大|多久|几个|多少|哪|吗|呢|感兴趣|什么|好奇|说说|聊聊|转动范围/;
    if (!hint.test(s) && s.length > 7 && !m.held) return null;
    return build(topic, m);
  }
  window.F01Topics = topics;
  window.F01DemoFor = build;
  window.F01Demo = interpret;
})();

// A model may choose ordinary chat while describing an F-01 demonstration.
// Only map recognizable product cues to predefined animations.
window.F01ReplyTopic = function (question, reply, suggested) {
  if (window.F01Inquiry?.(question)) return 'talk';
  if (/不要演示|不用演示|别演示|不需演示|别动|先别|只说|别给我演|不想看|不要动/.test(question))
    return 'talk';
  if (Object.hasOwn(window.F01Topics, suggested)) return suggested;
  if (/编故事|写诗|故事|翻译|作诗|小说|歌词|文案|请教|应该怎么办|怎么治疗/.test(question)) return 'talk';
  if (!/你|机器人|福玛|展台|展厅|参观|f-?01|演示|本领|功能|接待|客人|能做到/i.test(question))
    return 'talk';
  let rules = [
    ['greeting', /挥(?:一?挥)?手|招(?:一?招)?手|挥动.{0,3}手|点头.{0,7}问好/],
    ['sound', /麦克风|到达.{0,4}时间差|声源定位/],
    ['touch', /玻璃球|指尖.{0,6}(?:传感|力度|打滑)|感知.{0,5}压力|拿稳易碎/],
    ['walk', /原地踏步|支撑脚|转移重心|交替迈步|重心.{0,6}支撑/],
    ['vision', /视差|双目|深度相机|视场角/],
    ['motion', /颈部|脖子.{0,4}转动/],
    ['hand', /灵巧手|手指.{0,7}自由度/],
    ['arms', /举起双手|抬起双臂|双臂.{0,8}负载/]
  ];
  return rules.find(([, re]) => re.test(reply))?.[0] || 'talk';
};
