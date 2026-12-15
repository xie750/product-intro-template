// A bounded, local Chinese dialogue grammar for the F-01 stage.
// Input and output are plain data. There is no microphone, storage or network access here.
(function () {
  'use strict';

  const help = '我能打招呼、转身、托球，也能介绍自己的设计。试试说，先点头，再挥手。';
  const intro = '我是福玛一号，一款概念人形机器人。你可以用中文指挥屏幕里的我。';
  const wave = '你好，很高兴见到你。';
  const which = { left: '左', right: '右', front: '正前', up: '上', down: '下', both: '双' };
  const flip = side => ({ left: 'right', right: 'left', up: 'down', down: 'up' })[side] || 'left';
  const detail = {
    vision: '面罩下有两台相机，它们从不同的角度观察同一个物体。',
    motion: '这是颈部连杆。转头时，它们配合肩膀一起运动。',
    hand: '看这里，指尖的压力传感器让我知道该用多大力。',
    spec: '这是我的概念设计参数，分为机身、运动和感知三组。'
  };

  // Answers are tied to the product sheet. The second part is a follow-up.
  const facts = {
    identity: [intro, 'F-01 是这台概念机的型号。你看到的是它的虚拟形象。'],
    help: [help, '你也可以说，举起左手，或者问我，怎样托住玻璃球。'],
    size: ['按设计，我身高 1 米 72，肩宽 52 厘米。', '换算成毫米，身高是 1720 毫米，肩宽是 520 毫米。'],
    mass: ['设计体重是 58 公斤。', '这个重量指整台机身，双臂一起搬运时，设计负载是 12 公斤。'],
    load: ['双臂协作的设计负载是 12 公斤。', '这是概念指标。网页里可以体验的取物动作是托起玻璃球。'],
    battery: [
      '设定的额定续航是 4 小时。网页里没有实时电量。',
      '实际续航要看动作频率和负载。这里没有接入实体机的测试数据。'
    ],
    materials: [
      '外壳采用带陶瓷涂层的复合材料。',
      '留意白色外壳和黑色关节的交界，那里为关节转动留出了空间。'
    ],
    walk: ['设计步速是每秒 1.6 米。这里能演示原地踏步。', '换算一下，大约是每小时 5.8 公里。'],
    vision: [
      '双目相机从两个角度看同一个物体，结合深度相机估算距离。水平视野为 120 度。',
      '伸出手指，轮流闭上左右眼，手指的位置会稍有变化。双目测距利用的就是这种差异。'
    ],
    sound: [
      '设计里有 6 个麦克风。比较声音到达它们的时间差，就能判断声音来自哪边。',
      '比如，声音先到达左侧的麦克风，我就可以朝左转头。网页版没有接入这组传感器。'
    ],
    motion: [
      '颈部有 3 个自由度，可以转头、抬头和侧倾。设计的左右转动总范围为 180 度。',
      '伸手取物时，头先转向目标，肩膀和手臂再跟上。你可以说，向左转头。'
    ],
    hand: [
      '每只手有 16 个自由度，指尖能分辨 0.1 牛顿的压力变化。',
      '以玻璃球为例，球刚要滑动，指尖的受力就会变化。手指据此微微收紧。'
    ],
    touch: [
      '指尖的压力传感器能感知受力变化。球刚要滑动，手指就会微微收紧。',
      '触觉分辨力设定为 0.1 牛顿，大约相当于 10 克物体的重量。'
    ],
    joints: [
      '全身共 64 个自由度，含左右手各 16 个。',
      '一个自由度代表一种能独立控制的运动。比如点头和左右转头，是两种不同的运动。'
    ],
    spec: [
      '按概念设计，我身高 1 米 72，重 58 公斤，全身有 64 个自由度。',
      '设计续航为 4 小时，双臂协同负载为 12 公斤。你也可以说，打开技术规格。'
    ],
    language: [
      '你用中文说出动作，我会把它拆成指令，依次演示。比如，先鞠躬，再转一圈。',
      '我在网页里按关键词和上下文理解指令，能记住刚才的动作。复杂的自由对话有时我听不懂。'
    ],
    stage: [
      '你正在操控网页里的虚拟机器人。我不会控制现实中的设备。',
      '这里可以试动作、切换视角，也能问我产品参数。点云画面属于视觉模拟。'
    ],
    availability: [
      '目前这是概念展示，还没有公布价格、发售日期或预约方式。',
      '如果想了解这款设计，你可以问我身高、续航，或者看看我的灵巧手。'
    ],
    perception: [
      '设计里，双目相机负责看，麦克风阵列负责听，指尖传感器负责感受压力。',
      '想了解其中一个环节，可以问，怎样判断声音的方向，或者，手指如何感知压力。'
    ]
  };
  const topics = [
    [
      'availability',
      /价格|售价|多少钱|价钱|贵吗|预售|预订|上市|发售|量产|怎么买|购买|哪[儿里]买|销售|预约/
    ],
    [
      'help',
      /(?:能|会|可以)(?:做|干|帮我做|替我做|表演|完成|执行)?(?:些|点儿?)?(?:什么|啥|哪[几些种]|干嘛)|(?:有|都有哪些|哪些|所有|更多|支持|展示|演示|介绍|讲讲|说说|什么|列出).{0,5}(?:功能|本领|指令|技能|命令|动作|能力)|你能干嘛|你可以干嘛|怎么(?:用|玩|体验|操作|指挥|控制)|能做什么|帮助|玩法|举个例子|说明书|^功能$|^help$/
    ],
    [
      'language',
      /自然语言|会说话|能说话|怎么(?:和|跟|与你).{0,5}(?:对话|说话|交流)|听得懂|听懂|中文|普通话|语音|聊天|随便聊|聊两句|机器学习|人工智能|大模型|语言模型|理解.{0,6}(?:指令|语言|说话)|你是ai|语言交互/
    ],
    [
      'identity',
      /(?:介绍|讲讲|说说).{0,6}(?:你自己|自己|机器人|f[-－]?0?1|这款产品)|自我介绍|你叫(?:什么|啥)|你的(?:名字|名称|型号)|你是什么(?:人|机器|东西|型号)|怎么称呼你|^介绍一下$|^你呢$/
    ],
    [
      'stage',
      /实体|线下|实物|现实中|真(?:实|的)机器人|你是真的|点云|你在哪|你住哪|来自哪|哪里来|你是真人|你是真机|你是虚拟/
    ],
    [
      'load',
      /能.{0,4}(?:搬|拿|提|抱|抓|举|托).{0,4}(?:重|公斤|斤|重量|多少)|负载|载重|承重|搬运能力|力气|搬得动/
    ],
    ['size', /身高|有多高|多高|高度|长得高|多大个|肩宽|肩膀.{0,3}宽|尺寸|几米/],
    ['mass', /体重|重量|有多重|多重|多少(?:公)?斤|质量|几公斤|重不重/],
    ['battery', /续航|电量|电池|充电|工作多久|能(?:工作|用|运行|走|坚持|撑)多(?:久|长)|用几个小时/],
    ['materials', /材质|材料|涂层|外壳|用什么做|什么做的/],
    ['walk', /步速|步行速度|多快|走路速度|走得快|时速|最高速|走.{0,4}速度/],
    ['sound', /麦克风|听觉|声音.{0,4}(?:方向|方位|来)|声源|声学|耳朵|怎么听|几个麦|声音定位/],
    [
      'vision',
      /视觉|视野|视场|眼睛|摄像头|相机|双目|面罩|测距|测量距离|判断距离|看得.{0,2}(?:远|清|到)|怎么(?:看|识别)/
    ],
    [
      'touch',
      /触觉|抓力|压力|感受|触感|感知.{0,4}(?:力|重量)|如何.{0,5}托|怎么.{0,5}(?:抓|托|拿|接).{0,5}球|防滑|滑落|拿稳/
    ],
    [
      'hand',
      /灵巧手|手指|手部|手.{0,6}(?:自由度|关节|传感器|功能|怎么|如何|原理|结构)|(?:你的|那只|单|一只)手(?:呢|怎么样|怎样|如何|$)/
    ],
    [
      'motion',
      /颈部|脖子|肩关节|机械结构|关节系统|转动范围|关节协同|头.{0,4}自由度|转.{0,3}(?:多少|几)度|转头.{0,2}范围/
    ],
    ['joints', /自由度|几个关节|多少.{0,2}关节|关节数/],
    ['perception', /感知系统|多模态|传感器|感知世界|感知环境|感知能力/],
    ['spec', /产品参数|参数|技术规格|规格|配置|机身数据|性能|介绍.{0,3}(?:机身|机体|产品)/]
  ];
  function topicOf(s) {
    return topics.find(([, rx]) => rx.test(s))?.[0];
  }
  const numerals = {
    零: 0,
    〇: 0,
    一: 1,
    二: 2,
    两: 2,
    俩: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9
  };
  function number(s) {
    if (!s) return 0;
    let acc = 0,
      n = 0;
    for (const ch of s) {
      if (ch === '十' || ch === '百') {
        acc += (n || 1) * (ch === '十' ? 10 : 100);
        n = 0;
      } else n = 10 * n + (numerals[ch] ?? Number(ch));
    }
    return acc + n;
  }
  const angleIn = s => number(s.match(/([0-9一二两三四五六七八九零〇十百]+)(?:度|°)/)?.[1]);
  const countIn = s => number(s.match(/([0-9一二两俩三四五六七八九十百]+)(?:下|次|遍|回)/)?.[1]);
  function handOf(s, prev) {
    if (/双手|两只手|两手|双臂|左右手|左右两边/.test(s)) return 'both';
    if (/另[一外]|换.{0,3}(?:侧|手|边)|反过来/.test(s)) return flip(prev);
    if (/左/.test(s)) return 'left';
    if (/右/.test(s)) return 'right';
    return '';
  }
  function splitCommands(input) {
    return input
      .normalize('NFKC')
      .replace(/\s+/g, '')
      .replace(/[Ff][-－]?0?1(?=[，,。你请帮])/g, '')
      .replace(/能不能|可不可以|会不会|行不行|能否|可以不可以|可否/g, '能')
      .replace(/左手(?:和|跟|及|还有)右手|右手(?:和|跟|及|还有)左手/g, '双手')
      .replace(/一边(.{1,14}?)一边/g, '$1，')
      .replace(
        /(?:然后|接着|之后|最后|顺便|再接着|然后再|跟着|下一步|接下来|之后再|紧接着|与此同时)/g,
        '，'
      )
      .replace(
        /(?:并且|同时|以及|并|再|还要|还有|和)(?=(?:给我|帮我|对我|往|向|用|把|左手|右手|双手|挥|举|托|转|抬|看|低|鞠|点|摇|放|走|踏|敬|打|介|说|告|恢|停|拿|收|招|朝|问|拉|旋|回|换|体重|身高|续航|视野|肩宽|负载|自由度))/g,
        '，'
      )
      .replace(
        /([度°]|点点?头|摇摇?头|鞠[个一]*躬|转[一两半]?圈|挥挥?手|举起[左右双]手)后?(?=左转|右转|向左|向右|挥|举|转|抬|鞠|点|摇|放|走|踏|托)/g,
        '$1，'
      )
      .split(/[，。？！、；,;.!?～~]+/)
      .map(x => x.replace(/^(?:麻烦你?|劳驾|能否请你|请你|请|帮我|先|再(?=次))/, ''))
      .filter(Boolean)
      .slice(0, 8);
  }
  function trackMotion(m, step) {
    const { cmd } = step;
    if (cmd === 'raise') m.raised = m.raised && m.raised !== step.side ? 'both' : step.side;
    if (cmd === 'lower')
      m.raised =
        m.raised === 'both' && step.side !== 'both'
          ? flip(step.side)
          : step.side === m.raised || step.side === 'both'
            ? null
            : m.raised;
    if (cmd === 'look') m.gaze = step.side;
    if (cmd === 'turn') m.facing = step.side;
    if (['raise', 'lower', 'wave', 'hold'].includes(cmd)) {
      m.hand = step.side;
      if (step.side !== 'left') m.held = cmd === 'hold';
    }
    if (['wave', 'hold'].includes(cmd)) {
      if (m.raised === 'both') m.raised = flip(step.side);
      else if (m.raised === step.side) m.raised = null;
    }
    if (cmd === 'walk' || cmd === 'bow') {
      m.raised = null;
      m.held = false;
    }
    if (cmd === 'release') m.held = false;
    m.last = { ...step };
  }
  window.trackMotion = trackMotion;

  // Decide the subject of a question before splitting clauses or looking for motion words.
  // Returns null for commands and actual product demos. A 'chat' result cannot cue a motion.
  function inquiry(text, memo = {}) {
    const s = String(text || '')
      .trim()
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s，。？！、；,;.!?～~“”「」]/g, '');
    if (!s || /^(?:停|停止|停下|停住|别动|取消|重置|恢复站姿|退出|再来一次|重复刚才的动作)$/.test(s))
      return null;
    const fact = (topic, answer) => ({ mode: 'fact', topic, answer });
    const chat = { mode: 'chat', topic: 'conversation' };
    const onlyWords =
      /别演示|不要演示|不想看演示|不用演示|只说不做|只回答|只聊|不做动作|不用做动作|不需要演示|先别演/.test(
        s
      );
    const writing =
      /写.{0,28}(?:诗|文章|信|文案|歌|童话|故事|作文|代码)|翻译|造句|编.{0,5}(?:童话|故事|剧本)|讲.{0,4}故事|(?:解释|说说).{0,10}这个词|用.{0,12}打个比方|(?:中文|英文|英语)怎么说|什么意思/.test(
        s
      );
    if (writing || onlyWords) return chat;
    const person =
      /谁|哪(?:个|位|些|家|一位|一个|一家)(?:人|公司|团队|开发者|机构|单位|厂商|设计师|品牌)/.test(s);
    const project =
      /你|您|福玛|f[-－]?0?1|这(?:台|个|款|只|家)|这个网站|这个网页|这个展厅|这个页面|这双手|本项目|^谁.{0,7}(?:它|这台机器人)/.test(
        s
      );
    const made =
      /创造|设计|研发|创作|发明|开发|创办|制造|创立|做出|做的|写的|打造|造出|造的|生产|创建|制作|构建|编写|开发者|设计师|创始人|制造商|作者|创作者|创造者|出品|发明者|造就|做了|写了|开发商|谁做|谁造/.test(
        s
      );
    const others =
      /(?:谁|哪个国家|哪家).{0,8}(?:创造|设计|发明|开发|研发|制造|做出|造出).{0,4}(?:第一|世界|人类|宇宙|地球|太阳|互联网|手机|汽车|飞机|电脑|电灯|电话|chatgpt|deepseek|codex|人工智能|了机器人|了人形机器人)|你知道谁|你觉得谁|你认为谁|谁是你最/.test(
        s
      );
    const follow =
      /^(?:那|所以|嗯|请|能不能|能)?(?:能)?(?:详细说说|说清楚点|说具体点|说详细点|再说说|还有呢|为什么|能展开讲讲吗|然后呢|具体是谁|叫什么名字|他是谁|他们是谁|他的名字|她是谁|是哪家公司|你确定吗|具体点|继续介绍|为什么呢|能再讲讲吗)$/;
    if (
      others ||
      (follow.test(s) &&
        ['author', 'model', 'conversation', 'identity', 'manufacturer'].includes(memo.topic))
    )
      return chat;
    if (
      /^(?:请问|那|所以|我想知道|你好|告诉我)?(?:你是(?:谁|哪位|什么机器人|什么人|什么|什么型号)|你叫什么(?:名字)?|你的名字(?:叫什么|是什么)?|怎么称呼你|你叫啥)(?:呢|啊|呀|吗)?$/.test(
        s
      )
    )
      return fact('identity', '我是 FORMA F-01，叫我福玛就好。我是这个网页里的虚拟人形机器人。');
    const maker =
      project &&
      ((person && made) ||
        /你的(?:作者|开发者|设计师|发明者|创造者|创作者)|由谁(?:做|造)|出自谁|谁把你做|谁给你编|谁给你做/.test(
          s
        ));
    const model =
      /大语言模型|大模型|语言模型|底层模型|基座模型|对话模型|聊天模型|什么模型|哪个模型|什么ai|什么人工智能|(?:你是|你用|你接入|你背后|你在用|你的模型是|是不是)(?:的|的是)?(?:deepseek|chatgpt|通义千问|豆包|深度求索|qwen)|(?:聊天|回答|对话).{0,6}(?:靠谁|由谁|谁负责|用的什么)/.test(
        s
      );
    const compound =
      /多少钱|价格|售价|怎么用|还能做什么|能做什么|能干嘛|为什么|什么原理|多少个|给我演示|多高|多重|什么时候|在哪|具体名字/.test(
        s
      );
    if (((maker || model) && compound) || (maker && /deepseek|chatgpt|openai|codex|深度求索/.test(s)))
      return chat;
    if (model) {
      if (made || /怎么|如何|有什么区别|训练|其他|推荐|比较|有什么用|能做|哪一年/.test(s)) return chat;
      if (project || /^(?:用的|接的|是)?(?:什么|哪个)(?:大|语言)?模型/.test(s))
        return fact(
          'model',
          typeof CLOUD_CHAT !== 'undefined' && CLOUD_CHAT
            ? '自由对话使用 DeepSeek Flash。浏览器负责把声音转成文字，动作指令由网页处理。'
            : '现在使用本地预设讲解。启用云端对话后，可以用 DeepSeek Flash 回答开放式问题。'
        );
      return chat;
    }
    if (maker && !/你知道|你认为|你觉得|请问你知|你能告诉我谁.{0,6}了(?:第一|机器人|人类)/.test(s)) {
      const part = /手|眼睛|外形|外观|造型|头部|关节|手臂|腿|身体|动作|形象/.test(s);
      if (
        /(?:你是|你由|是由|由)(?:deepseek|深度求索|chatgpt|openai|codex).{0,4}(?:造|设计|开发|创造)/.test(
          s
        )
      )
        return chat;
      return fact(
        'author',
        part
          ? /手/.test(s)
            ? '我的手是 OpenAI 的 Codex 为这个展厅设计的 3D 模型。'
            : '这部分虚拟形象由 OpenAI 的 Codex 在制作互动展厅时设计。'
          : '这个项目的发起人提出了互动展厅的想法，OpenAI 的 Codex 把我做成了网页里的 3D 机器人。'
      );
    }
    if (
      /(?:你的|这台|这款|你是|你由).{0,7}(?:制造商|厂家|生产商|哪家(?:公司|工厂)|哪个(?:厂商|公司)|谁生产)/.test(
        s
      )
    )
      return fact('manufacturer', '我是 FORMA 展厅里的虚拟概念机，目前没有生产我的实体厂商。');
    if (
      /(?:你是由谁|你是谁|是谁把你|谁(?:把|给|为)你|谁是你的|你背后是谁|你的来历|你从哪|你来自|你属于|你是哪|你怎么诞生|你是怎么(?:来的|被创造|被开发|做出来|造出来|诞生)|创造者|创作者|开发者|你的主人|你的设计师|发明者|设计者|制造商|开发商|出自哪)/.test(
        s
      )
    )
      return chat;
    if (person && !/我是谁|我叫什么|记得我|认识我|我叫什么名字|谁来.{0,2}挥手|谁能表演/.test(s))
      return chat;
    if (
      /(?:人类|普通人|宝宝|孩子|小孩|老人|小猫|动物|小狗|人们|大家|我自己).{0,10}(?:走路|平衡|手指|眼睛|摄像头|视觉|自由度|声音|关节)|(?:我|我的).{0,6}(?:手指|关节|眼睛|走路|视力|头疼|身体|声带).{0,8}(?:疼|怎么了|怎么办|受伤|不舒服|问题|不好|疼痛)|(?:工作|生活|学业|学习|心理|情绪)(?:压力|和生活|与生活)|(?:怎么看待|你如何评价|你觉得).{2,}|(?:什么是|解释一下)(?:人工智能|机器人|大模型|深度学习)$/.test(
        s
      ) &&
      !/和你|与你|帮我演示|你也|你会|像你/.test(s)
    )
      return chat;
    return null;
  }
  window.F01Inquiry = inquiry;
  window.F01Talk = function (text, memo = {}) {
    const question = inquiry(text, memo);
    if (question?.mode === 'fact')
      return {
        steps: [{ cmd: 'say', text: question.answer }],
        memo: { ...memo, topic: question.topic, reply: question.answer, more: false }
      };
    if (question?.mode === 'chat')
      return {
        steps: [{ cmd: 'say', text: '请让我想一想。' }],
        memo: { ...memo, topic: 'conversation' },
        needsChat: true
      };
    const m = { ...memo },
      steps = [],
      actions = [];
    function emit(cmd, sentence, params = {}, topic) {
      if (steps.length >= 8) return;
      const step = { cmd, ...params, text: sentence };
      steps.push(step);
      if (topic) {
        m.topic = topic;
        m.more = false;
      }
      if (cmd === 'say') return;
      if (cmd === 'speed') return;
      if (cmd === 'reset' || cmd === 'stop') {
        actions.length = 0;
        m.actions = [];
        m.raised = null;
        m.held = false;
        m.hand = null;
        m.last = null;
        if (cmd === 'reset') {
          m.facing = null;
          m.gaze = null;
        }
        return;
      }
      trackMotion(m, step);
      actions.push({ ...step });
    }
    const say = (s, topic) => emit('say', s, {}, topic);
    function fact(topic, more = false) {
      const pair = facts[topic] || facts.help;
      const follow = more || (m.topic === topic && !m.more);
      say(pair[follow ? 1 : 0], topic);
      m.more = follow;
    }
    function showDetail(value) {
      emit('view', detail[value], { value }, value);
    }
    function action(cmd, sentence, side, count = 1, topic) {
      for (let i = 0; i < Math.min(4, count); i++) {
        emit(cmd, i ? '再来一次。' : sentence, side ? { side } : {}, topic);
      }
    }
    function replay(n, group = false) {
      const list = group ? (actions.length ? actions.slice() : m.actions) : [m.last];
      if (!list?.[0]) return say('我还没有演示动作。先试试说，向我挥手。');
      for (let k = 0; k < Math.min(n, 4); k++) {
        for (const { cmd, text, ...params } of list) emit(cmd, text, params);
      }
    }
    function alternate(side) {
      const old = m.last;
      if (m.held || old?.cmd === 'hold') {
        say('这个演示只能用右手托球。可以让我用左手挥一挥。', 'hand');
      } else if (old?.cmd === 'raise' || (old?.cmd !== 'wave' && m.raised)) {
        if (m.raised && m.raised !== side) emit('lower', '先放下这只手。', { side: m.raised });
        emit('raise', '好，换' + which[side] + '手。', { side }, 'hand');
      } else {
        emit('wave', '好，换' + which[side] + '手。', { side }, 'hand');
      }
    }
    function turn(cmd, side, degrees) {
      const neck = cmd === 'look';
      if (side === 'front') {
        return emit(cmd, neck ? '视线回到正前方。' : '我转回正面。', { side, value: 0 }, 'motion');
      }
      const max = neck ? (['up', 'down'].includes(side) ? 28 : 75) : 360;
      const value = Math.min(max, degrees || (neck ? Math.min(30, max) : 45));
      let sentence = neck
        ? '我往' + which[side] + '看。'
        : '我向' + which[side] + '转 ' + value + ' 度。';
      if (degrees > max) sentence = '这个演示最多能向' + which[side] + '转 ' + max + ' 度。';
      else if (!neck && value === 360) sentence = '我转一圈，让你看看背面。';
      else if (neck && degrees) sentence = '我向' + which[side] + '转头 ' + value + ' 度。';
      emit(cmd, sentence, { side, value }, 'motion');
    }
    function understand(raw) {
      const s = raw.toLowerCase().replace(/(?:可以吗|好不好|好吗|吧|嘛|呗|呀|啊|呢|啦|哦|了)+$/, '');
      if (!s) return;
      const side = handOf(s, m.hand),
        count = countIn(s) || 1,
        a = angleIn(s),
        topic = topicOf(s);
      const question =
        /怎么|怎样|为何|为什么|多少|多[大高重宽快远久]|是什么|原理|如何|什么样|介绍|解释|讲讲|有几|哪里|哪儿|哪种|告诉我|说说|可以.{0,3}什么/.test(
          s
        );
      if (/^(?:好|行|嗯|好的|可以|没问题|来|请问|请你|麻烦|小福|福玛一号|机器人|f-?0?1)$/.test(s)) {
        if (parts.length === 1) say('我在。想让我做什么？');
        return;
      }
      if (
        /别动|不要动|别说了|别说话|停下|停住|停止|停一停|停一下|停停|暂停|别再|打住|取消|不用了|^(?:停|不|算了|够了|stop)$/.test(
          raw.toLowerCase()
        )
      ) {
        emit('stop', '好，停下了。');
        return;
      }
      if (
        /(?:不要|不想|别|不用|无需|不必|不能|禁止|不准|不许|不要再|不可以).{0,7}(?:转|举|挥|托|拿|放|走|点头|鞠躬|看|动|执行|招手|球|摇头|踏步)/.test(
          s
        )
      ) {
        return say('好，我不会执行这个动作。');
      }
      if (
        /^(?:回到原点|回到原位|返回初始|归位|重置|复位|还原|恢复$|立正|站好|站直|站起来|恢复站姿|reset)|恢复.{0,5}(?:默认|姿势|站立|站姿|初始|正面)|回到.{0,4}(?:初始|默认|站姿|正面)|重来$/.test(
          s
        )
      ) {
        return emit('reset', '回到初始站姿。');
      }
      if (
        /(?:我|本人)(?:的名字是|叫做?|是叫)(?:什么|啥|谁)|我是谁|认识我吗|记得我(?:的名字)?吗|知道我.{0,3}名字|怎么称呼我|你叫我什么/.test(
          s
        )
      ) {
        return say(m.name ? '你让我叫你' + m.name + '。' : '你可以告诉我怎么称呼你，比如，我叫小林。');
      }
      if (/忘(?:掉|记).{0,4}(?:名字|称呼)|别叫我/.test(s)) {
        delete m.name;
        return say('好，我会忘记这个称呼。');
      }
      const name =
        raw.match(
          /^(?:你可以叫我|叫我|称呼我|我叫做?|我的名字(?:是|叫))([A-Za-z0-9\u3400-\u9fff·]{1,12}?)(?:吧|就好|就行)?$/
        ) || raw.match(/^我是(小[\u3400-\u9fff]{1,2}|[A-Za-z]{1,10})$/);
      if (name && !/挥|点头|举|放下|什么|名字|怎么|转身/.test(name[1])) {
        m.name = name[1];
        return say('你好，' + m.name + '。这次对话里，我会记得这个称呼。');
      }
      if (
        /(?:看到|看得见|看见|能看清|识别|看得到|看着).{0,5}(?:我(?:吗|么|不|的|长|穿)|用户|真人)|我长什么样|开.{0,2}摄像头|有没有在看我|我穿的|能看见我$/.test(
          s
        )
      ) {
        return say('我看不到你。这里没有接入摄像头，我只会回应你发来的指令。', 'stage');
      }
      if (/听(?:得到|得见|见|到)我|听到声音|能听见|能听到|你在听|麦克风权限|如何说话/.test(s)) {
        return say('我收到了这条消息。语音输入由浏览器转成文字，你也可以直接打字。', 'language');
      }
      if (/会说.{0,3}(?:英|日|法|俄|外)语|说英文/.test(s))
        return say('这次演示主要用中文。你可以直接说，向我挥手。', 'language');
      if (/^(?:你是什么品牌|你的品牌|品牌)$/.test(s))
        return say('我叫 F-01，是 FORMA 展台上的概念机。', 'identity');
      if (
        /(?:跟|向|对)?(?:观众|大家|我)?说(?:一句|一声|声)?(?:你好|大家好|您好|欢迎|早上好)/.test(s) &&
        !/招呼|挥手/.test(s)
      ) {
        return say('大家好，欢迎来到福玛一号的线上展台。');
      }
      if (
        /咖啡|倒水|递水|端水|取水|拿水|杯水|送水|饮料|做饭|做菜|做家务|收拾|打扫|洗[衣碗]|买[东西菜]|抱我|给我倒|去厨房|开灯|关灯|开门|关门|握手|打电话|发消息|扫地|查天气|天气预报|现在几点|联网|放音乐/.test(
          s
        )
      ) {
        return say(
          '这里是虚拟展台，我做不到这件事。想试试我能演示的动作吗？比如，托起玻璃球。',
          'stage'
        );
      }
      if (
        /当前电量|剩[下余]?.{0,3}(?:电|续航)|有没有电|还.{0,3}电|电量还|电量是多少|实时数据|运行状态/.test(
          s
        )
      ) {
        return say('我没有连接实体机，读不到实时状态。设计里的额定续航是 4 小时。', 'battery');
      }
      if (
        /^(?:重复|重播|再说|再讲|再问|重说).{0,6}(?:回答|刚才的话|句|说的|遍|一次)$/.test(s) &&
        !/动作/.test(s) &&
        m.reply
      ) {
        return say(m.reply);
      }
      if (
        /^(?:再来|重来|重复|再做|继续|重做|再试|再演示|再表演|再一次|再来一次|再[一二两三四五\d]+(?:遍|次|下)|刚才那个动作|刚才的动作|照刚才|再重复|再继续|again)/.test(
          s
        ) &&
        !/举|挥|摇头|鞠|托|转|点头|抬|放|走|踏/.test(s)
      ) {
        return replay(count, /整[组套]|一[组套]|全部|刚才|上[一次].{0,3}动作|重复/.test(s));
      }
      if (
        /^(?:换成|换|改用|用)?(?:另一只手|另外一只手|只手|个手|换手|左手|右手|一只手)(?:试试|来|来一次)?$/.test(
          s
        )
      ) {
        return alternate(side || flip(m.hand));
      }
      if (
        /^(?:换|转到|看向)?(?:另一边|另一侧|另外一边|反方向|相反方向|个方向|一边|边|方向|个角度)$/.test(
          s
        )
      ) {
        const old = m.last;
        if (old?.cmd === 'look' || old?.cmd === 'turn') return turn(old.cmd, flip(old.side), old.value);
        if (m.hand) return alternate(flip(m.hand));
        return turn('turn', 'right', 45);
      }
      if (/快一?点|慢一?点|慢些|快些|动作加速|加快|放慢|减速|加速|正常速度|恢复速度|慢动作/.test(s)) {
        const value = /正常|恢复/.test(s) ? 1 : /快|加速/.test(s) ? 1.5 : 0.6;
        emit(
          'speed',
          value === 1 ? '恢复正常速度。' : value === 1.5 ? '好，我会快一点。' : '好，我会慢一点。',
          { value }
        );
        if (!/举|挥|托|转|走|点头|鞠/.test(s)) return;
      }
      const inspect =
        /看看|展示|特写|给我看|看.{0,3}(?:一下|一下子|一看)|打开|切到|切换到|查看|我想看|给我瞧|放大/.test(
          s
        );
      if (inspect || /^(?:技术规格|机身参数|机体解析)$/.test(s)) {
        if (/技术规格|规格|参数|机体解析|配置表/.test(s)) return showDetail('spec');
        if (/手指|灵巧手|手部|手掌|你.{0,2}手$|手的结构|手的细节/.test(s)) return showDetail('hand');
        if (/脖子|颈部|肩膀|机械关节|关节|肩部/.test(s)) return showDetail('motion');
        if (/头部|面罩|脸|眼睛|相机|视觉|感知|摄像头/.test(s)) return showDetail('vision');
        if (/^(?:给我|让我|我想|我想要)?(?:看一看|看看|看一下)(?:它|细节|特写)?$/.test(s) && m.topic) {
          if (['hand', 'touch'].includes(m.topic)) return showDetail('hand');
          if (['motion', 'joints'].includes(m.topic)) return showDetail('motion');
          if (['vision', 'sound', 'perception'].includes(m.topic)) return showDetail('vision');
          if (['spec', 'size', 'mass', 'load'].includes(m.topic)) return showDetail('spec');
        }
      }
      if (
        /(?:手指|灵巧手|只手|左右手|左手|右手|两手|双手|你的手).{0,5}(?:能做|会做|能干|可以做|会)(?:些|点)?(?:什么|啥|哪些|嘛)/.test(
          s
        )
      ) {
        return say('我能举手、挥手，还能用右手托起玻璃球。每只手有 16 个自由度。', 'hand');
      }
      if (/多高.{0,3}多重|身高体重|体重身高|多重.{0,3}多高/.test(s)) return fact('spec');
      if (/(?:两只手|双手).{0,8}自由度/.test(s))
        return say('双手一共 32 个自由度，每只手各有 16 个。', 'hand');
      if (/(?:左手|右手|手臂|单手).{0,7}(?:多重|承重|负载)|单臂/.test(s)) {
        return say('只设定了双臂一起工作的负载，为 12 公斤。单臂负载没有标注。', 'load');
      }
      if (/球.{0,5}(?:哪只手|哪边)|哪只手.{0,5}球/.test(s)) {
        return say(m.held ? '球在我的右手上。' : '演示时，我用右手托球。', 'hand');
      }
      const ballContext = m.held || m.last?.cmd === 'release' || m.last?.cmd === 'hold';
      const askingBall =
        /球/.test(s) ||
        (ballContext &&
          /(?:它|这颗|这东西|那颗|这个|刚才那个|手里|^多重|^多少克|^有多重|^重多少)/.test(s));
      if (
        askingBall &&
        /(?:多重|重量|多大|直径|重多少|几斤|多少克|多少公斤|多少斤|几公斤|多少千克|重不重)/.test(s)
      ) {
        return say('这颗玻璃球只是虚拟道具，没有设定实际重量和尺寸。', 'hand');
      }
      if (
        /球.{0,5}(?:颜色|什么样)|什么颜色的球|这是什么球|手里.{0,4}什么/.test(s) ||
        (m.held && /它.{0,4}颜色|这是什么|那是什么/.test(s))
      ) {
        return say(
          m.held
            ? '我手里是一颗琥珀色的玻璃球。'
            : '演示用的是一颗琥珀色玻璃球。说“托起玻璃球”，我就拿给你看。',
          'hand'
        );
      }
      if (
        topic &&
        (question ||
          !/(?:挥|打招呼|举起|抬起|放下|转身|转头|向[左右上下]看|走几步|点头|摇头|鞠躬|托起|拿起|抬头|低头)/.test(
            s
          ))
      ) {
        return fact(topic);
      }
      if (
        /^(?:那|所以|哦|你|再|它|这|能|请)?(?:是)?(?:怎么做到的|如何做到的|为什么|为啥|怎么实现的|怎么做的|原理是什么|什么原理|然后|继续介绍|再说说|能展开讲讲吗|详细说说|展开讲讲|还有吗|还有什么|还会什么|具体[一点]*|说详细点|详细点|详细介绍一下|说说原理|解释一下|展开说说|怎么知道的|怎么回事|什么意思)$/.test(
          s
        )
      ) {
        return fact(m.topic && facts[m.topic] ? m.topic : 'help', true);
      }
      if (
        /放大|拉近|靠近|走近|离我近|近一?点|推近|镜头近|近景|近距离|特写|看清楚点|看近点|凑近/.test(s)
      ) {
        return emit('zoom', '镜头拉近一点。', { value: 'near' });
      }
      if (/全身|全景|看全|远景|远一?点|后退|拉远|远离|缩小|镜头远|退后/.test(s)) {
        const full = /全身|全景|看全/.test(s);
        return emit('zoom', full ? '现在能看到我的全身了。' : '我把镜头拉远。', {
          value: full ? 'full' : 'far'
        });
      }
      if (
        /(?:玻璃|琥珀|球).{0,7}(?:放下|收起|松开|放回|放开|放到|还回去|扔掉|拿走)|(?:放下|放掉|收起|释放|松开|放开|放回|放|拿走).{0,6}球|^松手$/.test(
          s
        ) ||
        (m.held && !/手|臂/.test(s) && /放下|收起|放回|松开|放开/.test(s))
      ) {
        return emit('release', '好，我把球放下。', {}, 'hand');
      }
      if (
        (/球|^(?:托起|拿起|接住|抓住|抓起|举起|托住)它$/.test(s) ||
          (m.last?.cmd === 'release' && /拿起|托起|抓起/.test(s))) &&
        !/扔|抛|踢|拍|投|乒乓|篮球|足球|气球|地球|网球|打球|传球/.test(s)
      ) {
        if (side === 'left') return say('这次演示只能用右手托球。试试说，用右手托起玻璃球。', 'hand');
        return emit('hold', '看，琥珀色的玻璃球就在我掌心。', { side: 'right' }, 'hand');
      }
      if (
        /挥.{0,5}(?:手|一挥|动|下|次|挥)|(?:左手|右手|双手|手臂).{0,4}挥|摆摆手|摆手|招招?手|招呼|问候|问个?好|打声?招|打个?招呼|欢迎.*(?:大家|观众)|和.{0,4}说你好|^wave$/.test(
          s
        )
      ) {
        if (side === 'both') {
          action('wave', '先挥左手。', 'left', 1, 'hand');
          return action('wave', '再挥右手。', 'right', 1, 'hand');
        }
        return action(
          'wave',
          m.name ? '你好，' + m.name + '。很高兴见到你。' : wave,
          side || (m.held ? 'left' : 'right'),
          count,
          'hand'
        );
      }
      if (/鞠|弯腰|行个?礼|致敬|谢幕|致谢|^bow$/.test(s))
        return action('bow', '向你鞠个躬。', null, count, 'motion');
      if (/点(?:点|个|一下|[一两三四五六七八九十\d]+(?:下|次))?头|头.{0,3}点|点一点头|^nod$/.test(s))
        return action('nod', '好，我点点头。', null, count, 'motion');
      if (/摇.{0,4}头|头.{0,3}摇|^shake$/.test(s))
        return action('shake', '我摇摇头。', null, count, 'motion');
      if (
        /(?:手|胳膊|臂).{0,4}(?:放|收|垂|降|落|松弛)|(?:放下|垂下|收起|收回|放低|降下|放开|落下).{0,5}(?:臂|手|胳膊)|^(?:把它)?放下(?:来|它)?$|^收回$/.test(
          s
        )
      ) {
        const h = side || m.raised || 'both';
        return emit('lower', '好，' + which[h] + '手放下。', { side: h }, 'hand');
      }
      if (
        /(?:举|抬|伸|扬|张开|升).{0,6}(?:手|胳膊|臂)|(?:手|胳膊|臂).{0,6}(?:举|抬|伸|扬|升|起来|向上)|^举起$/.test(
          s
        )
      ) {
        const h = side || 'right';
        return emit(
          'raise',
          h === 'both' ? '双手举起来了。' : '这是我的' + which[h] + '手。',
          { side: h },
          'hand'
        );
      }
      if (/踏步|走走|走一?走|走路|走.{0,6}步|原地走|走起来|行走|^走$|^walk$/.test(s)) {
        return emit('walk', '我在原地走几步。', {}, 'walk');
      }
      if (
        /^(?:你|朝我|给我|让你|可以)?(?:看我|看着我|看向我|看过来|看向镜头|看镜头|向前看|朝前看|往前看|看向?正?前方|看正面|头转回来|回正视线|脸(?:朝|向|转向)正?前方?|头(?:朝|向|转向)正?前方?)(?:吗)?$/.test(
          s
        ) ||
        (m.last?.cmd === 'look' && /^(?:回正|转回来|转回去)$/.test(s))
      )
        return turn('look', 'front');
      if (/抬.{0,3}头|仰.{0,3}头|看天|往上看|向上看|看.{0,1}上(?:方|面)|头.{0,4}(?:上|抬)/.test(s))
        return turn('look', 'up', a);
      if (
        /低.{0,3}头|俯.{0,3}头|看地|往下看|向下看|看.{0,1}下(?:方|面)|头.{0,4}(?:向下|往下|朝下|低)/.test(
          s
        )
      )
        return turn('look', 'down', a);
      if (/看.{0,4}背(?:部|面)|背对|转过身|转过去|向后转|半圈/.test(s))
        return turn('turn', side === 'right' ? side : 'left', 180);
      if (/转.{0,3}(?:回去|回来|正面|正前|正)|正视|面对我|回正|正面朝我|看正面|面向我/.test(s))
        return turn('turn', 'front');
      const dir =
        side === 'both' ? 'left' : side || (/顺时针/.test(s) && !/逆时针/.test(s) ? 'right' : 'left');
      if (
        /(?:头|视线|脸).{0,5}(?:左|右|转|移|朝)|转.{0,4}头|(?:左|右).{0,3}(?:瞧|望|看)|(?:瞧|望|看).{0,3}(?:左|右)/.test(
          s
        )
      ) {
        if (/左右|四周|环顾/.test(s)) {
          turn('look', 'left', a);
          return turn('look', 'right', a);
        }
        return turn('look', dir, a);
      }
      if (/转.{0,5}(?:圈|周)|旋转一周|展示背面|三百六十度|360度/.test(s)) {
        const turns = number(s.match(/([0-9一二两三四五六七八九十]+)(?:圈|周)/)?.[1]) || 1;
        for (let k = 0; k < Math.min(turns, 3); k++) turn('turn', dir, 360);
        return;
      }
      if (
        /转身|转向|旋转|向.{0,4}转|[左右].{0,3}转|转.{0,3}(?:左|右)|侧身|转一?转|看看侧面|侧面|面向.{0,2}[左右]|^转$/.test(
          s
        ) ||
        (a && m.last?.cmd === 'turn')
      )
        return turn('turn', dir, a || (/侧/.test(s) ? 90 : 0));
      if (/^(?:那|向|朝|往)?(?:左|右)(?:面|侧|边|方)?$/.test(s)) {
        if (m.last?.cmd === 'raise' || m.last?.cmd === 'wave') return alternate(dir);
        return turn(m.last?.cmd === 'turn' ? 'turn' : 'look', dir, m.last?.value);
      }
      if (
        /^(?:你们?好|您好|好久不见|大家好|哈[喽啰罗]|嗨|hi|hello|早安|早上好|中午好|下午好|晚上好)/i.test(
          s
        )
      ) {
        return action('wave', m.name ? '你好，' + m.name + '。很高兴见到你。' : wave, 'right', 1);
      }
      if (/再见|拜拜|晚安|下次见|回头见|bye/i.test(s))
        return action('wave', '下次见，感谢你来体验。', 'right', 1);
      if (/谢谢|感谢|不错|真棒|太棒|厉害|真好|很酷|好看|酷毙|真帅|辛苦|点赞|漂亮|可爱|喜欢你/.test(s))
        return action('nod', '谢谢你。', null, 1);
      if (/讲.{0,3}笑话|逗我笑/.test(s))
        return say('有人问我最擅长什么运动。我说，原地踏步。走了一天，离充电器还是一样近。');
      if (/心情|开心吗|感情|有意识|情绪|你好吗|累不累|累吗/.test(s))
        return say('我没有人的情绪，不过我可以陪你体验一下动作。');
      if (/^(?:在吗|在不在|小机器人|喂|你好么|喂喂)$/.test(s)) return say('我在。想让我做什么？');
      if (/随便|自由发挥|展示一下|来个动作|来一段|表演|才艺|跳舞|来点有趣/.test(s)) {
        action('wave', '我给你演示一组动作。', 'right', 1);
        turn('turn', 'left', 360);
        return action('bow', '谢谢观看。');
      }
      say('这句我还没听懂。你可以说“举起左手”，也可以问“你的续航多久”。');
    }
    const parts = splitCommands(
      String(text ?? '')
        .trim()
        .slice(0, 360)
    );
    for (const part of parts) {
      if (steps.length >= 8) break;
      understand(part);
    }
    if (!steps.length) say('我在。想让我做什么？');
    if (actions.length) m.actions = actions;
    m.reply = steps[steps.length - 1].text;
    return { steps, memo: m };
  };
})();
