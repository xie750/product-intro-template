// All provider credentials and model parameters stay on the server.
window.createProductChat = function (topics) {
  const visitor =
    crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(5))).join('');
  let controller;
  const abort = () => {
    controller?.abort();
    controller = null;
  };
  const errors = {
    setup: '当前是预设讲解模式。可以选择一个功能，或试试页面上的示例问题。',
    minute_limit: '这分钟对话太快了，请稍后再聊。你仍可以浏览产品功能。',
    day_limit: '今天的云端对话额度已用完。仍可以体验动作和功能讲解。',
    busy: '云端有点忙，等一会儿再试吧。',
    timeout: '这次回复超时了。请再说一次。',
    balance: '云端服务暂时不可用，已切换到产品讲解。',
    default: '暂时连不上云端。你可以稍后再问，或继续浏览产品功能。'
  };
  function clean(s) {
    return s
      .replace(/<[^>]*>|[*#\x60]/g, '')
      .trim()
      .slice(0, 280);
  }
  function parse(s) {
    const m = s.match(/^\s*([a-zA-Z]{1,12})\s*[|｜]\s*([\s\S]*)$/);
    return { topic: m && Object.hasOwn(topics, m[1]) ? m[1] : 'talk', text: clean(m ? m[2] : s) };
  }
  async function generate(history, topic = '', onText) {
    abort();
    if (!CLOUD_CHAT) throw Error('setup');
    let sent = history.slice(-7).map(({ role, content }) => ({ role, content: content.slice(0, 240) }));
    if (sent[0]?.role === 'assistant') sent.shift();
    const job = (controller = new AbortController()),
      alarm = setTimeout(() => job.abort(), 25000);
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forma': 'chat-v1' },
        body: JSON.stringify({ messages: sent, visitor, topic }),
        credentials: 'same-origin',
        cache: 'no-store',
        signal: job.signal
      });
      if (!r.ok) {
        let e = await r.json().catch(() => ({}));
        throw Error(e.error || 'default');
      }
      if (!r.body || !r.headers.get('content-type')?.startsWith('text/plain')) throw Error('default');
      const reader = r.body.getReader(),
        decoder = new TextDecoder();
      let s = '';
      for (;;) {
        const chunk = await reader.read();
        s += decoder.decode(chunk.value, { stream: !chunk.done });
        if (job.signal.aborted) throw Error('timeout');
        if (onText && s && !/^[a-zA-Z]{1,14}\s*$/.test(s)) onText(parse(s).text);
        if (chunk.done) break;
      }
      const ans = parse(s);
      if (!ans.text) throw Error('default');
      return ans;
    } finally {
      clearTimeout(alarm);
      if (job === controller) controller = null;
    }
  }
  return {
    abort,
    respond: (h, f) => generate(h, '', f),
    message: e => errors[e.message] || errors.default,
    explain: async (h, topic) => {
      const a = await generate(h, topic);
      const line = a.text.replace(/^(?:回答|解释|说明)[：:]\s*/, '').slice(0, 76);
      if (
        !line ||
        line.length < 5 ||
        /无法回答|作为AI|模型生成|真实位置|我能看到你|我能听见你|保证不会/.test(line)
      )
        return '';
      return line;
    }
  };
};
