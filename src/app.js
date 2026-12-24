// 画面を動かすところ
const $ = (id) => document.getElementById(id);
const all = (q) => document.querySelectorAll(q);

// 設定（はじめの値）
const me = {
  lang: ["ja", "zh", "en"].find((l) => navigator.language.startsWith(l)) || "en",
  user: "", key: "", voices: {}, volume: 1, speed: 1.1, high: 1, hurry: true,
  chat: true, name: true, gift: true, follow: true, join: false,
  same: true, long: 60, max: 10, ng: "", muted: [], top: false
};
const t = (key, data) => fill(words[me.lang][key], data || {});
const htmlLang = { ja: "ja", en: "en", zh: "zh-CN" };

let state = "idle";
let saveTimer = null;
let newVersion = null;
const seen = new Set();
const before = new Map();

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => mac.save(me), 300);
}

// ---------- 言葉の切りかえ ----------
function showWords() {
  document.documentElement.lang = htmlLang[me.lang];
  all("[data-t]").forEach((e) => (e.textContent = t(e.dataset.t)));
  all("[data-hint]").forEach((e) => { e.placeholder = t(e.dataset.hint); e.setAttribute("aria-label", e.placeholder); });
  all("[data-label]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.label)); if (e.tagName === "BUTTON") e.title = t(e.dataset.label); });
  all("#lang button").forEach((b) => b.setAttribute("aria-checked", b.dataset.lang === me.lang));
  all(".why").forEach((e) => (e.textContent = t(e.dataset.why)));
  all("#feed .mute").forEach((b) => (b.title = t("mute")) && b.setAttribute("aria-label", t("mute")));
  $("keyNote").textContent = t("keySafe");
  $("keyOpen").textContent = t(me.key ? "keyChange" : "keySet");
  mac.lang(me.lang);
  showState();
  showVoices();
  showMuted();
  showNew();
  showTalk();
}

// ---------- 接続 ----------
function showState() {
  const busy = ["connecting", "waiting", "live", "again"].includes(state);
  $("stateText").textContent = t(state);
  $("dot").className = state === "live" ? "live" : busy ? "busy" : ["badName", "badKey", "lost", "tooMany"].includes(state) ? "bad" : "";
  $("go").textContent = t(busy ? "stop" : "go");
  $("go").classList.toggle("on", busy);
  $("user").readOnly = busy;
  if (state !== "live") $("people").textContent = "";
}

$("form").onsubmit = (e) => {
  e.preventDefault();
  if ($("go").classList.contains("on")) {
    mac.stop();
    state = "idle";
    return showState();
  }
  me.user = $("user").value.trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, "").replace(/^@/, "").split(/[/?#]/)[0];
  $("user").value = me.user;
  save();
  if (!me.user) {
    state = "badName";
    showState();
    return $("user").focus();
  }
  if (!me.key) return openKey();
  mac.start(me.user, me.key);
};

mac.onLive((item) => {
  if (item.kind === "state") {
    state = item.state;
    return showState();
  }
  if (item.kind === "people") return ($("people").textContent = t("people", { n: item.count.toLocaleString() }));
  if (item.kind === "room") return;
  if (item.id) {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    if (seen.size > 1000) seen.delete(seen.values().next().value);
  }
  take(item);
});

// ---------- 届いたものを、読む文にする ----------
function take(item) {
  const name = cleanName(item.user.name) || item.user.id;
  item.show = item.text;
  let why = "";

  if (item.kind === "chat") {
    const text = cleanText(item.text);
    const lang = findLang(text, item.lang, me.lang);
    item.say = lang || me.lang;
    item.show = text || item.text;
    if (!me.chat) why = "off";
    else if (!lang) why = "whyOther";
    else if (hasNg(text, me.ng.split("\n"))) why = "whyNg";
    else if (me.same && again(item.user.id, text)) why = "whySame";
    const letters = Array.from(text);
    const cut = letters.length > me.long;
    const short = cut ? letters.slice(0, me.long).join("") : text;
    if (cut) item.show = short + "…";
    item.parts = [{ say: sayText(short, lang) + (cut ? words[lang || me.lang].cut : ""), lang, show: true }];
    if (me.name && name) {
      const nameLang = findLang(name, item.lang, me.lang) || me.lang;
      item.parts.unshift({ say: words[nameLang].sayName.replace("{name}", name), lang: nameLang });
    }
  } else {
    item.say = me.lang;
    if (!me[item.kind]) why = "off";
    const key = { gift: item.count > 1 ? "sayGift" : "sayGift1", follow: "sayFollow", join: "sayJoin" }[item.kind];
    item.show = t({ gift: "didGift", follow: "didFollow", join: "didJoin" }[item.kind], { gift: item.gift, n: item.count });
    if (hasNg(name, me.ng.split("\n"))) why = "whyNg";
    const nameLang = findLang(name, "", me.lang);
    // 画面の言葉の声では読めない名前は、その言葉の声で先に読む
    const split = me.lang !== "ja" && nameLang && nameLang !== "en" && nameLang !== me.lang;
    item.parts = [{ say: t(key, { name: split ? "" : name, gift: item.gift, n: item.count }).trim(), lang: me.lang, show: true }];
    if (split) item.parts.unshift({ say: name, lang: nameLang });
  }
  if (me.muted.some((m) => m.id === item.user.id)) why = "whyMute";
  // 入室は多いので、読まないときは一覧にも出さない
  if (item.kind === "join" && why) return;
  addRow(item, why === "off" ? "" : why);
  if (!why) addTalk(item);
}

// 同じ人が30秒以内に同じことを書いたか
function again(id, text) {
  const old = before.get(id);
  before.delete(id);
  before.set(id, { text, time: Date.now() });
  if (before.size > 500) before.delete(before.keys().next().value);
  return old && old.text === text && Date.now() - old.time < 30000;
}

// ---------- 左の一覧 ----------
function face(user) {
  const box = document.createElement("span");
  box.className = "face";
  box.style.setProperty("--hue", hue(user.id || user.name));
  box.textContent = Array.from(cleanName(user.name) || "?")[0].toUpperCase();
  if (user.pic) {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.alt = "";
    img.onerror = () => img.remove();
    img.src = user.pic;
    box.append(img);
  }
  return box;
}

const hue = (text) => Array.from(text).reduce((n, c) => (n * 31 + c.codePointAt(0)) % 360, 7);

function make(tag, name, text) {
  const e = document.createElement(tag);
  e.className = name;
  if (text !== undefined) e.textContent = text;
  return e;
}

function addRow(item, why) {
  const feed = $("feed");
  const low = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 60;
  const row = make("div", "item");
  row.dataset.user = item.user.id;
  const body = make("div", "body");
  const text = make("p", "text", item.show);
  text.lang = htmlLang[item.say];
  body.append(make("p", "who", item.user.name), text);
  row.append(face(item.user), body);
  if (item.kind !== "chat") {
    row.classList.add("event");
    text.insertAdjacentHTML("afterbegin", icons[item.kind]);
  }
  const mute = make("button", "mute round");
  mute.innerHTML = icons.mute;
  mute.title = t("mute");
  mute.setAttribute("aria-label", t("mute"));
  mute.onclick = () => addMute(item.user);
  row.append(mute);
  item.row = row;
  if (why) dropRow(item, why);
  feed.append(row);
  while (feed.children.length > 200) feed.firstChild.remove();
  $("noList").hidden = true;
  if (low) feed.scrollTop = feed.scrollHeight;
}

function dropRow(item, why) {
  if (item.row.classList.contains("drop")) return;
  item.row.classList.add("drop");
  const tag = make("span", "why", t(why));
  tag.dataset.why = why;
  item.row.querySelector(".who").append(tag);
}

function dropped(item) {
  dropRow(item, "whyFull");
}

// ---------- 右の大きい文字 ----------
function makeLine(item) {
  const box = make("div", "line");
  const who = make("p", "who");
  who.append(face(item.user), item.user.name);
  const big = make("p", "big");
  big.lang = htmlLang[item.say];
  if (Array.from(item.show).length > 34) big.classList.add("long");
  if (item.kind !== "chat") big.insertAdjacentHTML("afterbegin", icons[item.kind]);
  const read = make("span", "read");
  // 単語の途中で行が変わらないように、単語ごとにまとめる
  for (const { segment } of new Intl.Segmenter(big.lang, { granularity: "word" }).segment(item.show)) {
    const w = make("span", segment.length < 16 ? "word" : "");
    Array.from(segment).forEach((c) => w.append(make("i", "", c)));
    read.append(w);
  }
  big.append(read);
  box.append(who, big);
  item.line = box;
  item.letters = [...read.querySelectorAll("i")];
  item.lit = 0;
  return box;
}

// 読んだところまで文字を光らせる
function lightUp(item, n) {
  if (!item.letters) return;
  const to = Math.round(Math.min(1, n) * item.letters.length);
  item.letters.forEach((c, i) => {
    c.style.transitionDelay = i >= item.lit && i < to ? `${(i - item.lit) * 35}ms` : "0ms";
    c.classList.toggle("on", i < to);
  });
  item.lit = to;
}

let backFor = null;
function showTalk() {
  const now = talk.now;
  const list = [talk.last, now, ...talk.list.slice(0, 4)].filter(Boolean);
  const box = $("lines");
  const main = now || talk.list[0] || talk.last;

  // 消える行のぶん、上にずれないようにする
  let gone = 0;
  [...box.children].forEach((e) => {
    if (list.some((i) => i.line === e)) return;
    if (!main?.line || e.compareDocumentPosition(main.line) & 4) gone += e.offsetHeight;
    e.remove();
  });
  if (gone) {
    box.style.transition = "none";
    box.style.transform = `translateY(${(box.y || 0) + gone}px)`;
    box.offsetHeight;
    box.style.transition = "";
  }
  list.forEach((item, i) => {
    const e = item.line || makeLine(item);
    if (box.children[i] !== e) box.insertBefore(e, box.children[i] || null);
    e.classList.toggle("now", item === now);
    e.classList.toggle("old", item === talk.last && item !== now);
  });
  if (main) {
    box.y = Math.round($("view").clientHeight * 0.44 - main.line.offsetTop - main.line.offsetHeight / 2);
    box.style.transform = `translateY(${box.y}px)`;
  }

  all("#feed .now").forEach((e) => e.classList.remove("now"));
  now?.row?.classList.add("now");
  if (now && backFor !== now) showBack((backFor = now));

  $("empty").hidden = list.length > 0;
  document.body.classList.toggle("paused", talk.paused);
  $("pause").innerHTML = icons[talk.paused ? "play" : "pause"];
  $("pause").title = t(talk.paused ? "resume" : "pause");
  $("pause").setAttribute("aria-label", $("pause").title);
  $("wait").textContent = talk.paused && !talk.list.length ? t("paused") : t("next", { n: talk.list.length });
}

// うしろの色は、コメントした人のアイコンから作る
function showBack(item) {
  const layer = make("div", "layer");
  const h = hue(item.user.id || item.user.name);
  layer.style.background = `radial-gradient(in oklch circle at 20% 15%, oklch(.6 .11 ${h}), transparent 62%), radial-gradient(in oklch circle at 85% 82%, oklch(.54 .11 ${h + 45}), transparent 64%), oklch(.4 .08 ${h + 22})`;
  if (item.user.pic) {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.alt = "";
    img.onload = () => layer.append(img);
    img.src = item.user.pic;
  }
  $("back").append(layer);
  layer.offsetHeight;
  layer.classList.add("show");
  setTimeout(() => { while ($("back").children.length > 1 && $("back").firstChild !== layer) $("back").firstChild.remove(); }, 1600);
}

// ---------- ボタン ----------
$("pause").onclick = pause;
$("skip").onclick = skip;
$("clear").onclick = clearTalk;
mac.onMenu((name) => ({ pause, skip, clear: clearTalk })[name]?.());

const samples = [
  ["りんご", "初見です、よろしくお願いします！", "ja"],
  ["Emma", "I love this stream, hello from Canada!", "en"],
  ["小明", "主播晚上好，今天玩什么游戏？", "zh"],
  ["そら", "今のうますぎるwww", "ja"]
];
function test() {
  const now = Date.now();
  samples.forEach(([name, text, lang], i) => take({ kind: "chat", id: "", user: { id: `sample${i}-${now}`, name, pic: "" }, text, lang }));
  take({ kind: "gift", id: "", user: { id: `sample9-${now}`, name: "みかん", pic: "" }, gift: "Rose", count: 5 });
}
$("test").onclick = test;

// ---------- 設定 ----------
function openPanel(yes) {
  $("panel").inert = !yes;
  $("panel").classList.toggle("open", yes);
  $("open").setAttribute("aria-expanded", yes);
  (yes ? $("shut") : $("open")).focus({ preventScroll: true });
}
$("open").onclick = () => openPanel(true);
$("shut").onclick = () => openPanel(false);
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("keyBox").open && $("panel").classList.contains("open")) openPanel(false);
});

all("#lang button").forEach((b) => (b.onclick = () => {
  me.lang = b.dataset.lang;
  save();
  showWords();
}));

function showVoices() {
  const box = $("voices");
  box.textContent = "";
  for (const lang of ["ja", "en", "zh"]) {
    const row = make("div", "row");
    const list = voicesOf(lang);
    row.append(make("span", "", t(lang)));
    if (!list.length) row.append(make("span", "none", t("noVoice")));
    else {
      const pick = make("select", "");
      pick.setAttribute("aria-label", t(lang));
      list.forEach((v) => {
        const place = v.lang.split(/[-_]/)[1];
        const o = new Option(v.name.replace(/\s*[(（].*(日本|英語|中国|英语|日语|中文|Japan|English|Chinese|China|Taiwan).*[)）]$/, "") + (lang === "ja" ? "" : ` (${place})`), v.voiceURI);
        pick.append(o);
      });
      pick.value = voiceOf(lang).voiceURI;
      pick.onchange = () => { me.voices[lang] = pick.value; save(); };
      const play = make("button", "round");
      play.innerHTML = icons.play;
      play.title = t("play");
      play.setAttribute("aria-label", `${t(lang)}: ${t("play")}`);
      play.onclick = () => { if (!talk.now) { speechSynthesis.cancel(); speak(words[lang].hello, lang); } };
      row.append(pick, play);
    }
    box.append(row);
  }
}
speechSynthesis.onvoiceschanged = showVoices;

function showRange(e) {
  e.style.setProperty("--p", `${((e.value - e.min) / (e.max - e.min)) * 100}%`);
  const out = e.parentElement.querySelector("output");
  if (out) out.textContent = Number(e.value).toFixed(1);
}

function showSettings() {
  $("user").value = me.user;
  $("volume").value = me.volume;
  $("ng").value = me.ng;
  all("[data-num]").forEach((e) => (e.value = me[e.dataset.num]));
  all("[data-on]").forEach((e) => (e.checked = me[e.dataset.on]));
  all("input[type=range]").forEach(showRange);
}
$("volume").oninput = (e) => { me.volume = Number(e.target.value); showRange(e.target); save(); };
$("ng").oninput = (e) => { me.ng = e.target.value; save(); };
all("[data-num]").forEach((e) => {
  e.oninput = () => {
    if (e.type === "range") showRange(e);
    if (e.value && e.checkValidity()) { me[e.dataset.num] = Number(e.value); save(); }
  };
  e.onchange = () => (e.value = me[e.dataset.num]);
});
all("[data-on]").forEach((e) => (e.onchange = () => {
  me[e.dataset.on] = e.checked;
  if (e.dataset.on === "top") mac.top(e.checked);
  save();
}));

function addMute(user) {
  if (me.muted.some((m) => m.id === user.id)) return;
  me.muted.push({ id: user.id, name: user.name });
  save();
  talk.list.filter((i) => i.user.id === user.id).forEach((i) => dropRow(i, "whyMute"));
  talk.list = talk.list.filter((i) => i.user.id !== user.id);
  if (talk.now?.user.id === user.id) { dropRow(talk.now, "whyMute"); skip(); }
  showMuted();
  showTalk();
}

function showMuted() {
  const box = $("muted");
  box.textContent = "";
  if (!me.muted.length) return box.append(make("p", "row none", t("noMuted")));
  me.muted.forEach((m) => {
    const row = make("div", "row");
    const b = make("button", "small", t("unmute"));
    b.onclick = () => { me.muted = me.muted.filter((x) => x !== m); save(); showMuted(); };
    row.append(make("span", "", m.name || m.id), b);
    box.append(row);
  });
}

// ---------- APIキー ----------
function openKey() {
  $("key").value = me.key;
  $("keyNote").textContent = t("keySafe");
  $("keyNote").className = "";
  $("keyBox").showModal();
  $("key").focus();
}
$("keyOpen").onclick = openKey;
$("keyPage").onclick = () => mac.openKeyPage();
$("keyShut").onclick = () => $("keyBox").close();
$("key").oninput = () => { $("keyNote").textContent = t("keySafe"); $("keyNote").className = ""; };
$("keyForm").onsubmit = (e) => {
  e.preventDefault();
  const key = $("key").value.trim();
  if (!key) {
    $("keyNote").textContent = t("keyEmpty");
    return ($("keyNote").className = "bad");
  }
  me.key = key;
  mac.save(me);
  $("keyBox").close();
  $("keyOpen").textContent = t("keyChange");
  if (me.user && !$("go").classList.contains("on")) mac.start(me.user, me.key);
};

// ---------- アップデート ----------
const sizeText = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))}KB` : `${(n / 1024 / 1024).toFixed(1)}MB`);

async function check(byHand) {
  if (byHand) $("check").textContent = t("checking");
  const r = await mac.update();
  if (r.state === "ready" || r.state === "dmg") newVersion = r;
  if (byHand) $("check").textContent = t({ latest: "latest", error: "updateBad", ready: "check", dmg: "check" }[r.state]);
  showNew();
}
function showNew() {
  const b = $("new");
  b.hidden = !newVersion;
  if (!newVersion) return;
  const full = newVersion.state === "dmg";
  b.textContent = full ? t("dmg") : t("ready", { v: newVersion.version });
  b.title = full ? "" : t("readyNote", { n: newVersion.count, s: sizeText(newVersion.size) });
}
$("new").onclick = () => (newVersion.state === "dmg" ? mac.openDmgPage() : mac.restart());
$("check").onclick = () => check(true);

// ---------- はじまり ----------
(async () => {
  all("[data-icon]").forEach((e) => (e.innerHTML = icons[e.dataset.icon]));
  Object.assign(me, await mac.load());
  showSettings();
  showWords();
  if (me.top) mac.top(true);
  const v = await mac.version();
  const showVersion = () => ($("version").textContent = t("version", { v }));
  showVersion();
  all("#lang button").forEach((b) => b.addEventListener("click", showVersion));
  addEventListener("resize", showTalk);
  setTimeout(check, 3000);
  setInterval(check, 3 * 60 * 60 * 1000);
})();
