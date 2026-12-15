(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const { brand, model, features, specs } = PRODUCT;
  document.title = `${brand} ${model} · ${PRODUCT.category}`;
  document.documentElement.style.setProperty('--accent', PRODUCT.accent);
  for (const key of ['brand', 'category', 'model', 'tagline', 'description']) {
    byId(key).textContent = PRODUCT[key];
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  // 切换图片、展开对应的功能介绍。功能编号跟随配置文件中的顺序。
  let current = 0;
  const photo = byId('photo');
  const buttons = features.map((feature, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(
      element('span', pad(index + 1)),
      element('strong', feature.title),
      element('p', feature.description),
      element('i', '')
    );
    button.addEventListener('click', () => select(index));
    byId('features').append(button);
    return button;
  });

  function select(index) {
    current = (index + features.length) % features.length;
    const feature = features[current];
    photo.alt = `${model} · ${feature.title}`;
    photo.src = feature.image;
    byId('count').textContent = `${pad(current + 1)} / ${pad(features.length)}`;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
  }

  byId('prev').disabled = byId('next').disabled = features.length === 1;
  byId('prev').addEventListener('click', () => select(current - 1));
  byId('next').addEventListener('click', () => select(current + 1));
  select(0);

  for (const [key, value] of specs) {
    byId('specs').append(element('dt', key), element('dd', value));
  }
  byId('showSpecs').hidden = !specs.length;
  byId('showSpecs').addEventListener('click', () => byId('details').showModal());

  // 本地回答只引用已配置的产品资料。优先匹配参数全名，再检查功能关键词。
  function localAnswer(question) {
    const query = question.toLowerCase();
    const matches = word => word && query.includes(word.toLowerCase());
    const describe = rows => ({
      topic: 'talk',
      text: rows.map(row => row.join('为')).join('，') + '。'
    });
    const exact = specs.filter(([key]) => matches(key));
    if (exact.length) return describe(exact);
    if (specs.length && /参数|规格|specs?\b/i.test(query)) return describe(specs);

    let bestScore = 0;
    let match;
    for (const feature of features) {
      const words = new Set([feature.title, ...feature.keywords]);
      let score = 0;
      for (const word of words) if (matches(word)) score += word.length;
      if (score > bestScore) {
        bestScore = score;
        match = feature;
      }
    }
    if (match) return { topic: match.id, text: match.description };
    const partial = specs.filter(
      ([key]) => key.length > 2 && (matches(key.slice(0, 2)) || matches(key.slice(-2)))
    );
    if (partial.length) return describe(partial);
    if (/介绍|你好|是什么|功能|亮点|特点/.test(query) || matches(model)) {
      return { topic: 'talk', text: `${brand} ${model} 是${PRODUCT.category}。${PRODUCT.description}` };
    }
    const examples = features
      .slice(0, 3)
      .map(f => f.title)
      .join('、');
    return { topic: 'talk', text: `产品资料中暂时没有这个问题的答案。可以试着问问${examples}。` };
  }

  const topics = Object.fromEntries(features.map(f => [f.id, f.title]));
  const brain = window.createProductChat(topics);
  const history = [];
  const ask = byId('ask');
  const question = byId('question');
  const answer = byId('answer');
  const status = byId('status');
  const mic = byId('mic');
  const read = byId('read');
  const idle = CLOUD_CHAT ? 'AI 产品问答' : '本地关键词问答';
  status.textContent = idle;
  byId('dataNote').textContent =
    '语音识别可能使用浏览器的在线服务。' +
    (CLOUD_CHAT
      ? '发送问题时，最近最多 7 条消息会交给 DeepSeek 生成回答。请勿输入隐私信息。'
      : '文字问答在本页完成。');
  let pending = false;

  ask.addEventListener('submit', async event => {
    event.preventDefault();
    const content = question.value.trim().slice(0, 240);
    if (pending || !content) return;
    stopListening();
    window.speechSynthesis?.cancel();
    pending = mic.disabled = byId('send').disabled = true;
    answer.textContent = question.value = '';
    status.textContent = '正在查阅产品资料…';
    history.push({ role: 'user', content });
    let reply;
    try {
      reply = await brain.respond(history, text => {
        answer.textContent = text;
      });
      status.textContent = idle;
    } catch (error) {
      reply = localAnswer(content);
      status.textContent = error.message === 'setup' ? '本地关键词问答' : '云端暂不可用，已查询本地资料';
    } finally {
      pending = mic.disabled = byId('send').disabled = false;
    }
    const index = features.findIndex(f => f.id === reply.topic);
    if (index >= 0) select(index);
    answer.textContent = reply.text;
    history.push({ role: 'assistant', content: reply.text });
    if (history.length > 6) history.splice(0, 2);
    speak();
  });

  // 只有用户主动开启后才朗读。识别结果先填入输入框，确认后再发送。
  function toggle(button, pressed, label) {
    button.setAttribute('aria-pressed', String(pressed));
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  let reading = false;
  function speak() {
    if (!reading || !answer.textContent) return;
    const utterance = new SpeechSynthesisUtterance(answer.textContent);
    utterance.lang = 'zh-CN';
    utterance.onerror = event => {
      if (!['canceled', 'interrupted'].includes(event.error))
        status.textContent = '朗读失败，请查看文字回答';
    };
    window.speechSynthesis.speak(utterance);
  }

  toggle(read, false, '开启回答朗读');
  read.addEventListener('click', () => {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      status.textContent = '此浏览器不支持朗读，请查看文字回答';
      return;
    }
    reading = !reading;
    toggle(read, reading, reading ? '关闭回答朗读' : '开启回答朗读');
    if (!reading) window.speechSynthesis.cancel();
    else if (!pending) speak();
  });

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let listener;
  toggle(mic, false, '语音输入');
  function stopListening(message = idle) {
    if (!listener) return;
    const previous = listener;
    listener = null;
    toggle(mic, false, '语音输入');
    status.textContent = message;
    previous.abort();
  }

  mic.addEventListener('click', () => {
    if (listener) return stopListening();
    if (!Recognition) {
      status.textContent = '此浏览器不支持语音输入，请打字提问';
      return;
    }
    window.speechSynthesis?.cancel();
    try {
      const session = (listener = new Recognition());
      session.lang = 'zh-CN';
      session.onresult = event => {
        if (listener !== session) return;
        question.value = event.results[0][0].transcript.slice(0, 240);
        stopListening('请确认识别内容后发送');
        question.focus();
      };
      session.onerror = event => {
        if (listener !== session) return;
        stopListening(
          event.error === 'not-allowed' ? '请允许麦克风权限，或打字提问' : '识别失败，请重试或打字提问'
        );
      };
      session.onend = () => {
        if (listener === session) stopListening('没有听清，请重试或打字提问');
      };
      session.start();
      toggle(mic, true, '取消语音输入');
      status.textContent = '正在听，请说出你的问题…';
    } catch {
      listener = null;
      status.textContent = '语音输入暂不可用，请打字提问';
    }
  });
})();
