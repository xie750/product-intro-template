window.formaVoice = function ({ submit, hush, ask }) {
  const synth = window.speechSynthesis,
    Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  const speakBtn = $('#speakMode'),
    micBtn = $('#listen'),
    box = $('#command'),
    fb = $('#feedback');
  let soundChosen = false,
    calling = false,
    relisten = 0,
    recognizer,
    session = 0,
    reading = null,
    readToken = 0,
    recording = false,
    enabled = false,
    draft = '',
    hold = 0,
    fbTimer,
    utterTimer,
    lastMessage = '';
  const normalizeASR = text =>
    text
      .trim()
      .replace(/([一-龥])\s+(?=[一-龥])/g, '')
      .replace(/(声音的?|声源的?|音源的?)(?:放下|放向|方象|反向)(?=[。？！,!？?]|$)/g, '$1方向')
      .replace(/(判断|分辨|识别|定位|辨别|听到|确定)(?:生源|声援|伸冤)/g, '$1声源')
      .replace(/(令|林|零|凌|玲)巧手/g, '灵巧手')
      .replace(/保持保持平衡/g, '保持平衡')
      .replace(
        /(怎么|如何|怎样|是咱们)(?:那|哪|纳)(?:稳|文|闻)(?=东西|玻璃球|球|中洗|物体|杯子)/g,
        '怎么拿稳'
      )
      .replace(/拿稳中洗/g, '拿稳东西')
      .replace(/(把(?:玻璃)?球|球怎么|球能)(?:那|哪|拿)(?:稳|闻|文)/g, '$1拿稳')
      .replace(/怎么知道我在那片/g, '怎么判断我的声音从哪边来')
      .replace(/^在详细说说/g, '再详细说说')
      .replace(/(声音的?|声源的?)放下的/g, '$1方向的')

      .replace(/([一两这哪那另])\s*(?:之|直|支|知|枝|只)\s*(?=手)/g, '$1只')
      .replace(/换\s*一\s*至少(?=[，。！？,.!？?]|$)/g, '换一只手')
      .replace(/据\s*可\s*供(?=[，。！？,.!？?]|$)/g, '鞠个躬')
      .replace(/原\s*的\s*走/g, '原地走')
      .replace(
        /(点头|摇头|挥手|挥挥手|鞠躬|转一圈|举起[左右双]手|放下[左右双]手|抬头|低头)\s*在\s*(?=挥|点|举|转|低|抬|走|托|向|鞠|摇|放)/g,
        '$1再'
      );

  const announce = (text, ms = 4500) => {
    clearTimeout(fbTimer);
    fb.textContent = text;
    fb.hidden = !text;
    if (text && ms) fbTimer = setTimeout(() => (fb.hidden = true), ms);
  };
  function cancelReading() {
    readToken++;
    clearTimeout(utterTimer);
    if (reading) {
      const r = reading;
      reading = null;
      synth?.cancel();
      r();
    }
    liveStage.speaking(false);
  }
  function selectVoice() {
    return synth
      ?.getVoices()
      .filter(v => /^(zh|cmn)/i.test(v.lang))
      .sort((a, b) => rank(b) - rank(a))[0];
  }
  function rank(v) {
    return (
      (/zh[-_]CN/i.test(v.lang) ? 25 : 0) +
      (v.localService ? 100 : 0) +
      (/Tingting|Huihui|Xiaoxiao|Yunxi/i.test(v.name) ? 3 : 0)
    );
  }
  function setEnabled(value) {
    enabled = !!value && !!synth && !!window.SpeechSynthesisUtterance;
    if (value && !enabled) announce('当前浏览器缺少语音合成，文字对话仍可使用。');
    if (!enabled) cancelReading();
    changeIcon(speakBtn, enabled ? 'vol' : 'mute', enabled ? '关闭语音回复' : '开启语音回复');
    speakBtn.setAttribute('aria-pressed', String(enabled));
  }
  function speak(text, force = false) {
    cancelReading();
    if (!text || (!enabled && !force) || recording || document.hidden) return Promise.resolve();
    if (!synth || !window.SpeechSynthesisUtterance) {
      setEnabled(false);
      announce('当前浏览器无法朗读，请查看文字回复。');
      return Promise.resolve();
    }
    return new Promise(resolve => {
      const n = ++readToken;
      reading = resolve;
      const read = new SpeechSynthesisUtterance(
        text.replace(/F[- ]?0?1/gi, '福玛一号').replace(/N\b/g, '牛顿')
      );
      const voice = selectVoice();
      if (voice) read.voice = voice;
      read.lang = 'zh-CN';
      read.rate = 1.11;
      read.pitch = 0.99;
      const done = (err = false) => {
        if (n !== readToken) return;
        clearTimeout(utterTimer);
        reading = null;
        liveStage.speaking(false);
        resolve();
        if (err) {
          setEnabled(false);
          announce('设备未能播放中文语音，已切换到文字回复。');
        }
      };
      read.onstart = () => {
        if (n === readToken) liveStage.speaking(true);
      };
      read.onend = () => done();
      read.onerror = e => done(!['canceled', 'interrupted'].includes(e.error));
      utterTimer = setTimeout(
        () => {
          if (n === readToken) {
            done(true);
            synth.cancel();
          }
        },
        Math.max(7000, text.length * 480 + 3000)
      );
      try {
        synth.resume();
        synth.speak(read);
      } catch {
        done(true);
      }
    });
  }
  function stopMic(restore = true) {
    session++;
    clearTimeout(hold);
    if (recording) {
      recording = false;
      if (restore) box.value = draft;

      if (recognizer) {
        try {
          recognizer.abort();
        } catch {}
        recognizer = null;
      }
      announce('');
    }
    box.readOnly = false;
    box.placeholder = '输入指令，或点击麦克风…';
    changeIcon(micBtn, 'micShape', calling ? '打断并说话' : '语音对话');
    micBtn.setAttribute('aria-pressed', 'false');
    $('#commandForm').classList.toggle('hasText', !!box.value.trim());
  }
  function setCall(v) {
    calling = v;
    clearTimeout(relisten);
    $('#talkNow').classList.toggle('inCall', v);
    $('#talkNow span').textContent = v ? '结束对话' : '开始语音对话';
    micBtn.title = v ? '打断并说话' : '语音对话';
  }
  function hangup() {
    setCall(false);
    stopMic();
    if (reading) cancelReading();
  }
  function fail(msg) {
    hangup();
    announce(msg, 6500);
  }
  function next() {
    clearTimeout(relisten);
    if (calling)
      relisten = setTimeout(() => {
        if (!calling || recording || document.hidden || $('#live').hidden) return;
        if (box.value.trim() || !$('#tray').hidden || !$('#liveConfirm').hidden) {
          hangup();
          return;
        }
        beginMic();
      }, 500);
  }
  function connect() {
    if (!soundChosen) setEnabled(true);
    setCall(true);
    beginMic();
  }
  function beginMic() {
    if (!Recognizer) {
      setCall(false);
      announce('此浏览器不支持语音输入。请用支持语音识别的浏览器，或直接打字。');
      return;
    }
    hush();
    cancelReading();
    clearTimeout(relisten);
    draft = box.value;
    box.value = '';
    recording = true;
    const tag = ++session;
    box.readOnly = true;
    box.placeholder = '请说话…';
    changeIcon(micBtn, 'stopShape', '取消语音输入');
    micBtn.setAttribute('aria-pressed', 'true');
    const current = fn => x => {
      if (tag === session && recording) fn(x);
    };
    const onPartial = current(t => (box.value = t));
    const onText = current(text => {
      if (!text.trim()) return fail('没有听清，请靠近麦克风再试。');
      stopMic(false);
      box.value = '';
      const words = normalizeASR(text);
      if (
        /^(?:结束通话|挂断|结束对话|停止对话|退出语音|关闭麦克风|停止聆听|先不聊了|不聊了)[。！？?!]*$/.test(
          words
        )
      ) {
        hangup();
        announce('语音对话已结束。');
        return;
      }
      submit(words, true);
    });
    hold = setTimeout(
      current(() => fail('没有收到语音，请再试一次或打字。')),
      22000
    );
    announce('请允许使用麦克风，开始语音对话。', 0);
    try {
      const rec = (recognizer = new Recognizer());
      rec.lang = 'zh-CN';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onstart = current(() => announce('正在听，请说话…', 0));
      rec.onresult = current(e => {
        let txt = '';
        for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
        if (e.results[e.results.length - 1]?.isFinal) onText(txt);
        else onPartial(txt);
      });
      rec.onerror = current(e =>
        fail(
          {
            'not-allowed': '请在浏览器内允许麦克风访问，或用文字输入。',
            'audio-capture': '找不到麦克风，请检查设备或打字。',
            network: '浏览器无法连接语音服务，请换用系统听写或直接打字。',
            'no-speech': '没有听清，请再试一次。'
          }[e.error] || '浏览器语音服务不可用，可以继续打字。'
        )
      );
      rec.onend = current(() => {
        if (box.value.trim()) onText(box.value);
        else fail('没有听清，请再试一次。');
      });
      rec.start();
    } catch {
      fail('当前页面无法使用浏览器语音识别，请改用系统听写或文字。');
    }
  }

  on('#speakMode', () => {
    soundChosen = true;
    setEnabled(!enabled);
    if (enabled && !calling) speak(lastMessage || '语音回复已开启。');
  });
  function toggleVoice() {
    if (calling) {
      if (recording) {
        hangup();
        announce('语音对话已结束。', 1800);
        return;
      }
      beginMic();
      return;
    }
    connect();
  }
  on('#listen', toggleVoice);
  on('#talkNow', () => {
    if (calling) {
      hangup();
      hush();
      announce('语音对话已结束。', 1800);
    } else toggleVoice();
  });
  box.addEventListener('pointerdown', () => {
    if (calling) hangup();
  });
  return {
    stopMic,
    hangup,
    next,
    announce,
    cancelReading,
    speak,
    narrate: () => {
      if (!soundChosen && synth) setEnabled(true);
    },
    hear: t => {
      lastMessage = t;
      return speak(t);
    },
    forget: () => (lastMessage = ''),
    get calling() {
      return calling;
    },
    get recording() {
      return recording;
    },
    get enabled() {
      return enabled;
    }
  };
};
