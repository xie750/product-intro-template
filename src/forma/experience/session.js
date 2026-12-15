(() => {
  const scene = $('#live'),
    log = $('#transcript'),
    welcome = $('#welcome'),
    box = $('#command'),
    send = $('#commandForm'),
    status = $('#motionState'),
    acts = $('#stopAction'),
    present = $('#present'),
    tray = $('#tray'),
    confirmBox = $('#liveConfirm'),
    hints = $('#nextHints');
  const { prompts, welcomes, demo } = PRODUCT.tour;
  const labels = {
    say: '正在回答',
    wave: '挥手',
    nod: '点头',
    shake: '摇头',
    bow: '鞠躬',
    walk: '原地踏步',
    look: '转头',
    turn: '转身',
    hold: '托起玻璃球',
    release: '放下玻璃球',
    raise: '举手',
    lower: '放下手臂',
    stop: '已停止',
    reset: '恢复站姿',
    zoom: '调整视角',
    speed: '调整速度',
    view: '机体特写'
  };
  const node = (tag, cls = '', text = '') => {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  };
  let memo = {},
    speed = 1,
    task = 0,
    busy = false,
    guided = false,
    confirmCB = null,
    returnFocus,
    voice;
  function hideLayers() {
    confirmBox.hidden = tray.hidden = true;
    $('#library').setAttribute('aria-expanded', 'false');
    confirmCB = null;
    for (const x of scene.querySelectorAll('.talkCard > :not(#tray,#liveConfirm)')) x.inert = false;
  }
  function openLayer(el) {
    returnFocus = document.activeElement;
    hideLayers();
    el.hidden = false;
    for (const x of scene.querySelectorAll('.talkCard > :not(#tray,#liveConfirm)')) x.inert = true;
    el.querySelector('button').focus({ preventScroll: true });
  }
  function ask(title, info, confirm, cb) {
    $('#backConfirm').hidden = false;
    openLayer(confirmBox);
    $('b', confirmBox).textContent = title;
    $('p', confirmBox).textContent = info;
    $('#okConfirm').textContent = confirm;
    confirmCB = cb;
  }
  function closeLayers() {
    hideLayers();
    returnFocus?.focus({ preventScroll: true });
  }
  on('#hideTray', closeLayers);
  on('#backConfirm', closeLayers);
  on('#okConfirm', () => {
    let cb = confirmCB;
    closeLayers();
    if (cb) cb();
  });
  on('#library', () => {
    voice.hangup();
    openLayer(tray);
    $('#library').setAttribute('aria-expanded', 'true');
  });
  function promptBtn(text, symbol) {
    const b = node('button', '', text);
    if (symbol && /^[a-zA-Z]+$/.test(symbol)) {
      b.insertAdjacentHTML('afterbegin', icon(symbol));
    }
    b.onclick = () => submit(text);
    return b;
  }
  welcomes.forEach(([ic, t]) => $('#suggest').append(promptBtn(t, ic)));
  for (const [title, ...list] of prompts) {
    const group = node('div');
    list.forEach(t => group.append(promptBtn(t)));
    $('.trayContent').append(node('h3', '', title), group);
  }
  function add(text, user = false, label = '') {
    welcome.hidden = true;
    log.hidden = false;
    const msg = node('div', 'msg' + (user ? ' user' : ''));
    if (!user) {
      const title = node('div', 'speaker'),
        img = node('img');
      img.alt = '';
      img.src = files[5];
      const play = node('button');
      play.innerHTML = icon('vol');
      play.title = '朗读这条回复';
      play.setAttribute('aria-label', play.title);
      play.onclick = () => {
        voice.hangup();
        if (busy) interrupt();
        voice.speak(text, true);
      };
      title.append(img, PRODUCT.model, play);
      msg.append(title);
    }
    msg.append(node('p', '', text));
    if (label) msg.append(node('div', 'actionToken', label));
    log.append(msg);
    while (log.children.length > 70) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    return msg;
  }
  function suggestions() {
    const c = memo.last?.cmd;
    const examples = ['author', 'manufacturer', 'identity'].includes(memo.topic)
      ? ['你用什么大模型？', '你能做什么？']
      : memo.topic === 'model'
        ? ['谁创造了你？', '你能做什么？']
        : memo.topic === 'conversation'
          ? ['你能做什么？', '看看你的手']
          : memo.held
            ? ['把球放下', '怎么拿稳球？']
            : ['wave', 'raise'].includes(c)
              ? ['换一只手', c === 'wave' ? '再来一次' : '放下双手']
              : c === 'look'
                ? ['另一边', '回正']
                : c === 'turn'
                  ? ['面对我', '看看全身']
                  : memo.topic
                    ? ['详细说说', '挥挥手']
                    : ['你能做什么？', '转一圈'];
    hints.replaceChildren(...examples.map(q => promptBtn(q)));
  }
  function display(text) {
    status.textContent = text;
    $('#theatre').classList.toggle('performing', busy);
    acts.hidden = !busy;
    liveStage.speaking(false);
    present.innerHTML =
      icon(guided ? 'stopShape' : 'play') + '<span>' + (guided ? '结束演示' : '发布演示') + '</span>';
  }
  function interrupt(stop = false) {
    task++;
    if (stop) voice?.hangup();
    window.fBrain?.abort();
    log.querySelectorAll('.thinking').forEach(x => x.remove());
    voice?.cancelReading();
    voice?.stopMic();
    busy = guided = false;
    if (stop) {
      liveStage.halt();
      liveStage.hideInfo();
      memo = { name: memo.name, topic: memo.topic };
      hints.replaceChildren();
    } else liveStage.finish();
    display(stop ? '已停止' : '准备就绪');
  }
  function syncMemo(step) {
    const { cmd, side } = step;
    if (['say', 'speed'].includes(cmd)) return;
    if (cmd === 'stop' || cmd === 'reset') {
      memo = { name: memo.name };
      return;
    }
    window.trackMotion(memo, step);
  }
  async function run(steps, isDemo = false, finalMemo) {
    const token = ++task;
    busy = true;
    guided = isDemo;
    hints.replaceChildren();
    const performed = [];
    for (let i = 0; i < steps.length; i++) {
      if (token !== task) return;
      const step = steps[i];
      step.started = true;
      const c = step.cmd,
        name = labels[c] || '正在回应';
      if (c === 'speed') speed = step.value;
      if (c === 'reset') speed = 1;
      if (isDemo && c === 'release') liveStage.act({ cmd: 'zoom', value: 'full' }, 1);
      const seq = steps.length > 1 ? i + 1 + ' / ' + steps.length + '  ·  ' : '';
      display(seq + name);
      syncMemo(step);
      memo.reply = step.text;
      if (finalMemo && i === steps.length - 1) memo = { ...finalMemo };
      if (!['say', 'speed', 'stop', 'reset'].includes(c)) {
        performed.push(step);
        memo.actions = performed.slice();
      }
      const ms = liveStage.act(step, speed);
      const msg = add(step.text, false, steps.length > 1 ? seq + name : '');
      rememberTurn('assistant', step.text);
      if (step.ai) $('.speaker', msg).append(node('em', '', 'DeepSeek'));
      const reading = voice.hear(step.text);
      await Promise.all([new Promise(r => setTimeout(r, Math.max(ms, step.duration || 0))), reading]);
      if (token !== task) return;
      liveStage.finish();
    }
    if (finalMemo) memo = { ...finalMemo, held: memo.held };
    busy = guided = false;
    suggestions();
    display(memo.held ? '正在托球' : steps.at(-1)?.cmd === 'stop' ? '已停止' : '准备就绪');
    voice.next();
  }
  const turns = [];
  function rememberTurn(role, content) {
    let last = turns.at(-1);
    if (last?.role === role) last.content = (last.content + content).slice(-240);
    else turns.push({ role, content });
    if (turns.length > 16) turns.shift();
  }
  function feature(text, plan) {
    memo.topic = plan.topic;
    voice.narrate();
    const steps = plan.steps.map(step => ({
      ...step,
      duration: Math.min(5600, Math.max(2200, step.text.length * 112))
    }));
    let active = true,
      tail = steps.at(-1);
    if (!['greeting', 'help'].includes(plan.topic)) {
      const now = task + 1;
      fBrain
        .explain(turns, plan.topic)
        .then(line => {
          if (now !== task || !active || !line || tail.started) return;
          const keywords = {
            touch: /力|滑|指|握|托|稳|摩擦/,
            vision: /距离|位置|视|深度|相机|眼/,
            sound: /声音|麦克风|时间|声源|方位|先后|时差/,
            walk: /重心|支撑|平衡|脚|手臂/,
            hand: /球|手指|指节|手掌|指腹|触觉/,
            arms: /臂|负载|手/,
            size: /身高|高度|体重|公斤|厘米|肩宽/,
            motion: /颈|头|关节/,
            language: /指令|理解|语音|对话/,
            joints: /关节|自由度|活动/,
            perception: /听|视|声|触/
          };
          if (
            keywords[plan.topic]?.test(line) &&
            !/(绝对|一定|不会摔|百分之百|真正听到|真的看到|我听见了|摄像头拍到|现场定位)/.test(line)
          ) {
            tail.text = line;
            tail.ai = true;
            tail.duration = Math.max(tail.duration, Math.min(5800, line.length * 108));
          }
        })
        .catch(() => {});
    }
    run(steps).finally(() => (active = false));
  }
  async function freely(text, answerOnly = false) {
    memo.topic = 'conversation';
    memo.more = false;
    const token = ++task;
    busy = true;
    hints.replaceChildren();
    display('正在思考');
    let stream = add('正在想怎么回答你…');
    stream.classList.add('thinking');
    $('button', stream).hidden = true;
    const content = $('p', stream);
    try {
      const { text: answer, topic } = await fBrain.respond(turns, t => {
        if (token !== task || !t) return;
        content.textContent = t;
        log.scrollTop = log.scrollHeight;
      });
      if (token !== task) return;
      stream.remove();
      const inferred = answerOnly ? 'talk' : F01ReplyTopic(text, answer, topic);
      let plan = F01DemoFor(inferred, memo);
      if (plan && !/不要演示|别演示|不用演示|只说|别动|不要动|不想看|别给我演/.test(text)) {
        const steps = plan.steps.map(s => ({ ...s }));
        steps[0].text = answer;
        steps[0].ai = true;
        steps[0].duration = Math.min(5700, Math.max(2300, answer.length * 100));
        if (plan.topic === 'greeting' && /点头|点点头/.test(answer)) {
          const parts = answer.match(/^(.{2,40}?[挥招](?:一?挥|一?招)?手)[、，。；！ ]*(.{3,})$/);
          if (parts) {
            steps[0].text = parts[1] + '。';
            steps[0].duration = 2400;
            steps[1].text = parts[2].replace(/^再?点/, '再点');
            steps[1].ai = true;
          }
        }
        memo.topic = plan.topic;
        voice.narrate();
        run(steps);
      } else {
        const c = 'say';
        run([{ cmd: c, text: answer, ai: true }]);
      }
    } catch (err) {
      if (token !== task) return;
      stream.remove();
      run([{ cmd: 'say', text: fBrain.message(err) }]);
    }
  }
  function submit(t, fromMic = false) {
    const text = t.trim().slice(0, 180);
    if (!text) {
      voice.announce('试试问「你怎么判断声音的方向？」', 2800);
      box.focus();
      return;
    }
    if (!fromMic && voice.calling) voice.hangup();
    if (/^(播放|开始|来一段|看看)?(?:产品|发布|发布会|现场|动作)演示[。！!]*$/.test(text)) {
      beginDemo();
      return;
    }
    interrupt();
    hideLayers();
    voice.announce('');
    box.value = '';
    send.classList.remove('hasText');
    if (matchMedia('(max-width:820px)').matches) box.blur();
    add(text, true);
    rememberTurn('user', text);
    const inquiry = F01Inquiry(text, memo);
    if (inquiry?.mode === 'chat') return freely(text, true);
    if (inquiry?.mode === 'fact') {
      const direct = F01Talk(text, memo);
      memo.topic = inquiry.topic;
      return run(direct.steps, false, direct.memo);
    }
    let plan = F01Demo(text, memo);
    if (plan) return feature(text, plan);
    const { steps, memo: after } = F01Talk(text, memo);
    if (after.name) memo.name = after.name;
    const missed = steps.filter(s => /这句我还没听懂/.test(s.text));
    const unknown = missed.length === steps.length;
    const hasQuestion =
      missed.some(s => s.cmd === 'say') &&
      steps.every(s => ['say', 'wave', 'nod'].includes(s.cmd)) &&
      !/挥手|点头|打招呼|发售|售价|隐私|续航|摄像头|看见我|别动|不要|停止/.test(text);
    const social =
      /开玩笑|说个笑话|讲.{0,3}笑话|心情|聊聊|最近|有趣|故事|诗|歌|天气|喜欢|动物|今天|周末|如果|假如|你觉得|你认为|一起聊|我想聊|你想不想|为什么|有什么建议|你好吗|开心|难过|你好啊|过得怎么样/.test(
        text
      );
    if (
      unknown ||
      hasQuestion ||
      (social &&
        steps.every(s => s.cmd === 'say' || s.cmd === 'nod' || s.cmd === 'wave') &&
        !/挥手|打招呼|鞠躬|点头|价格|续航|销售|购买|安全|隐私|看到我|看见我/.test(text))
    )
      return freely(text);
    if (missed.length && !unknown) {
      for (const s of missed) steps.splice(steps.indexOf(s), 1);
      after.reply = steps.at(-1).text;
    }
    if (steps.some(s => s.cmd === 'stop')) voice.hangup();
    run(steps, false, after);
  }
  function beginDemo() {
    interrupt(true);
    hideLayers();
    voice.announce('');
    speed = 1;
    liveStage.reset();
    voice.narrate();
    run(
      demo.map(step => ({ ...step })),
      true
    );
  }
  function clear() {
    turns.length = 0;
    interrupt(true);
    memo = {};
    speed = 1;
    voice.forget();
    voice.announce('');
    hideLayers();
    liveStage.reset();
    log.replaceChildren();
    log.hidden = true;
    welcome.hidden = false;
    hints.replaceChildren();
    box.value = '';
    send.classList.remove('hasText');
    display('准备就绪');
  }
  voice = formaVoice({ submit, hush: () => interrupt(), ask });
  window.fBrain = window.createProductChat(window.F01Topics);
  if (CLOUD_CHAT) $('#chatMode').textContent = 'DeepSeek 云端对话';
  on('#privacyNote', () => {
    voice.hangup();
    interrupt();
    ask(
      '语音和对话如何处理？',
      '语音由浏览器识别，音频可能送往浏览器的语音服务。' +
        (CLOUD_CHAT
          ? '自由聊天和功能讲解会把文字及最近几轮上下文发给 DeepSeek，站点不保存聊天内容。回复来自 AI 和概念机资料，可能有误。'
          : '当前使用预设讲解和动作，不会向云端大模型发送问题。') +
        '请勿说出隐私信息。',
      '知道了',
      () => {}
    );
    $('#backConfirm').hidden = true;
    $('#okConfirm').focus({ preventScroll: true });
  });
  on('#clearChat', () => {
    voice.hangup();
    if (log.hidden && !box.value) return clear();
    ask('重置这次体验？', '清空本页对话，恢复默认站姿和镜头。', '确认重置', clear);
  });
  on('#resetPose', () => {
    interrupt(true);
    liveStage.reset();
    speed = 1;
    hideLayers();
    display('准备就绪');
  });
  on('#stopAction', () => interrupt(true));
  on('#present', () => {
    if (guided) interrupt(true);
    else beginDemo();
  });
  send.onsubmit = e => {
    e.preventDefault();
    if (!voice.recording) submit(box.value);
    else voice.stopMic();
  };
  box.oninput = () => send.classList.toggle('hasText', !!box.value.trim());
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.isComposing) e.stopPropagation();
  });
  document.addEventListener('keydown', e => {
    if (scene.hidden || e.key !== 'Escape' || e.isComposing) return;
    if (!tray.hidden || !confirmBox.hidden) closeLayers();
    else if (voice.calling) {
      voice.hangup();
      interrupt();
    } else if (busy) interrupt(true);
    else voice.cancelReading();
  });
  function route(id) {
    if (id === 'live') {
      liveStage.activate();
      if (!log.hidden) log.scrollTop = log.scrollHeight;
    } else {
      voice.hangup();
      interrupt();
      hideLayers();
      liveStage.pause();
    }
  }
  window.addEventListener('forma:route', e => route(e.detail));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !scene.hidden) {
      voice.hangup();
      interrupt();
      liveStage.pause();
    } else if (!scene.hidden) liveStage.activate();
  });
  function follow() {
    const [id, num] = location.hash.slice(1).split('-');
    if (id === 'home') show(0, true);
    else if (id === 'parts') show([1, 2, 3].includes(+num) ? +num : 1, true);
    else changeScreen(['spec', 'gallery'].includes(id) ? id : 'live');
  }
  $('#nav')
    .parentElement.querySelectorAll('[data-nav]')
    .forEach(b => b.addEventListener('click', () => mark(b.dataset.nav)));
  function mark(id) {
    let hash = '#' + id;
    if (location.hash !== hash) window.history.pushState(null, '', hash);
  }
  window.addEventListener('popstate', follow);
  $('.primaryCta').addEventListener('click', () => mark('live'));
  follow();
})();
