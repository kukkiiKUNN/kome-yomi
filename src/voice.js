// 順番に読み上げるところ
const talk = { list: [], now: null, last: null, paused: false };

const best = { ja: ["Kyoko"], en: ["Samantha"], zh: ["Ting", "婷婷"] };
// 声の名前についている「(日本語（日本）)」などを取る
const shortName = (v) => v.name.replace(/\s*[(（].*(日本|英語|中国|英语|日语|中文|語|语|Japan|English|Chinese|China|Taiwan).*[)）]$/, "");
const goodVoice = /拡張|プレミアム|Enhanced|Premium|增强|優化|优化|高级/;

function voicesOf(lang) {
  const list = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang));
  const point = (v) => ((best[lang] || []).some((n) => v.name.startsWith(n)) ? 2 : 0) + (goodVoice.test(v.name) ? 1 : 0);
  return list.sort((a, b) => point(b) - point(a) || a.name.localeCompare(b.name));
}

function voiceOf(lang) {
  const list = voicesOf(lang);
  return list.find((v) => v.voiceURI === me.voices[lang]) || list[0];
}

// 1つの文を読む。読んだところまでを onStep に 0〜1 で知らせる
function speak(text, lang, onStep) {
  return new Promise((done) => {
    const s = new SpeechSynthesisUtterance(text);
    const voice = voiceOf(lang);
    if (voice) s.voice = voice;
    s.lang = voice?.lang || lang;
    s.volume = me.volume;
    s.pitch = me.high;
    s.rate = (me.speeds[lang] || me.speeds.en) + (me.hurry ? Math.min(0.6, Math.max(0, talk.list.length - 2) * 0.1) : 0);
    // 声が返事をしなくなったときも、次に進めるようにする
    const timer = setTimeout(end, 6000 + (text.length * 700) / s.rate);
    function end() {
      clearTimeout(timer);
      done();
    }
    s.onboundary = (e) => onStep?.((e.charIndex + (e.charLength || 1)) / text.length);
    s.onend = end;
    s.onerror = end;
    talk.voice = s;
    speechSynthesis.speak(s);
  });
}

async function readNext() {
  if (talk.now || talk.paused || !talk.list.length) return;
  const item = talk.list.shift();
  talk.now = item;
  showTalk();
  for (const part of item.parts) {
    if (talk.now !== item) return;
    await speak(part.say, part.lang, (n) => talk.now === item && part.show && lightUp(item, n));
    if (talk.now === item && part.show) lightUp(item, 1);
  }
  if (talk.now !== item) return;
  talk.now = null;
  talk.last = item;
  showTalk();
  readNext();
}

function addTalk(item) {
  talk.list.push(item);
  while (talk.list.length > me.max) dropped(talk.list.shift());
  showTalk();
  readNext();
}

function skip() {
  if (!talk.now) return;
  talk.last = talk.now;
  talk.now = null;
  speechSynthesis.cancel();
  showTalk();
  readNext();
}

function pause() {
  talk.paused = !talk.paused;
  if (talk.paused && talk.now) {
    // 途中のコメントは、再開したときに頭から読む
    talk.list.unshift(talk.now);
    lightUp(talk.now, 0);
    talk.now = null;
    speechSynthesis.cancel();
  }
  showTalk();
  readNext();
}

function clearTalk() {
  talk.list = [];
  showTalk();
}

// もう一度読む。今読んでいるものの次に入れる
function readAgain(item) {
  talk.list = talk.list.filter((i) => i !== item);
  if (talk.now !== item) talk.list.unshift(item);
  showTalk();
  readNext();
}

function dropTalk(item) {
  talk.list = talk.list.filter((i) => i !== item);
  showTalk();
}
