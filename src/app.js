// 画面を動かすところ
// 設定（はじめの値）
const me = {
  lang: ["ja", "zh", "en"].find((l) => navigator.language.startsWith(l)) || "en",
  user: "", key: "", voices: {}, volume: 1, speeds: { ja: 1.1, en: 1.1, zh: 1.1 }, high: 1, hurry: true,
  chat: true, name: true, gift: true, follow: true, join: false, other: "read", reply: "to", dic: [],
  same: true, long: 60, max: 10, ng: "", muted: [], top: false, keys: false,
  look: "auto", blur: 0, thick: 0, goal: 100, memo: "", later: [],
  panels: [["chat"], ["now", "queue", "later"], ["graph", "gift", "people"]]
};
const t = (key, data) => fill(words[me.lang][key], data || {});
const htmlLang = (l) => (l === "zh" ? "zh-CN" : l || "");

let state = "idle";
let saveTimer = null;
let newVersion = null;
let version = "";
let tab = "all";
const seen = new Set();
const before = new Map();

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => mac.save("settings", me), 300);
}

function iconButton(icon, label, click) {
  const b = make("button", "icon");
  b.innerHTML = icons[icon];
  b.title = label;
  b.setAttribute("aria-label", label);
  b.onclick = click;
  return b;
}

// ---------- 言葉の切りかえ ----------
function showWords() {
  root.lang = htmlLang(me.lang);
  all("[data-t]").forEach((e) => (e.textContent = t(e.dataset.t)));
  all("[data-hint]").forEach((e) => { e.placeholder = t(e.dataset.hint); e.setAttribute("aria-label", e.placeholder); });
  all("[data-label]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.label)); if (e.tagName === "BUTTON") e.title = t(e.dataset.label); });
  all("#feed [data-w]").forEach((e) => (e.textContent = t(e.dataset.w)));
  all("#feed .icon").forEach((b) => { b.title = t(b.dataset.name); b.setAttribute("aria-label", b.title); });
  $("keyNote").textContent = t("keySafe");
  $("keyOpen").textContent = t(me.key ? "keyChange" : "keySet");
  $("version").textContent = t("version", { v: version });
  $("backNote").textContent = t("backHint");
  $("backNote").className = "note";
  $("backPick").textContent = t(backInfo ? "backChange" : "backPick");
  $("backClear").hidden = !backInfo;
  $("keysNote").textContent = t("keysHow");
  mac.lang(me.lang);
  showState();
  showTabs();
  showKinds();
  showSpeeds();
  showVoices();
  showPicks();
  showDic();
  showMuted();
  showNew();
  showLater();
  shown = null;
  showTalk();
  showGraph();
  showGifts();
  showPeople();
  showGoal();
  putPanels();
  editPanels(document.body.classList.contains("editing"));
}

// ---------- 接続 ----------
const busy = () => ["connecting", "waiting", "live", "again"].includes(state);
function showState() {
  $("stateText").textContent = t(state);
  $("dot").className = state === "live" ? "live" : busy() ? "busy" : ["badName", "badKey", "lost", "tooMany"].includes(state) ? "bad" : "";
  $("go").textContent = t(busy() ? "stop" : "go");
  $("go").classList.toggle("main", !busy());
  $("user").readOnly = busy();
}

$("form").onsubmit = (e) => {
  e.preventDefault();
  if (busy()) {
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
  if (item.kind === "room") return newStream(item);
  if (item.kind === "people") return addPeople(item.count);
  if (item.kind === "like") {
    today.likes = Math.max(today.likes, item.total);
    return showNums();
  }
  if (item.id) {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    if (seen.size > 1000) seen.delete(seen.values().next().value);
  }
  if (item.kind === "gift") addGift(item);
  if (item.kind === "follow") {
    today.follows++;
    showNums();
    showGoal();
  }
  item.first = item.kind !== "gift" && item.kind !== "follow" && meet(item.user, item.fan);
  take(item);
});

// ---------- 届いたものを、読む文にする ----------
const ngList = () => me.ng.split("\n");
const canRead = (lang) => !!lang && (["ja", "en", "zh"].includes(lang) || (me.other === "read" && voicesOf(lang).length > 0));

function take(item) {
  const name = useWords(cleanName(item.user.name) || item.user.id, me.dic);
  const nameLang = findLang(name, "", me.lang) || me.lang;
  const nameVoice = canRead(nameLang) ? nameLang : me.lang;
  item.show = item.text;
  item.time = Date.now();
  let why = "";

  if (item.kind === "chat") {
    // 「@名前」は別にして、本文だけで言語を見分ける
    const clean = cleanText(item.text), { to, text } = me.reply === "all" ? { to: "", text: clean } : cutReply(clean);
    const said = useWords(text, me.dic);
    const lang = findLang(said, item.lang, me.lang);
    item.say = canRead(lang) ? lang : "";
    item.show = clean || item.text;
    if (!me.chat) why = "off";
    else if (!lang) why = "whyNone";
    else if (!item.say) why = "whyOther";
    else if (hasNg(clean, ngList())) why = "whyNg";
    else if (me.same && again(item.user.id, clean)) why = "whySame";
    const letters = Array.from(said), long = letters.length > me.long;
    item.parts = [{ say: sayText(long ? letters.slice(0, me.long).join("") : said, lang) + (long ? (words[lang] || words.en).cut : ""), lang, show: true }];
    if (to && me.reply === "to") {
      const toName = useWords(cleanName(to), me.dic), toLang = findLang(toName, "", me.lang);
      const voice = words[toLang] && canRead(toLang) ? toLang : me.lang;
      if (toName) item.parts.unshift({ say: words[voice].sayTo.replace("{name}", () => toName), lang: voice });
    }
    if (me.name && name) item.parts.unshift({ say: (words[nameVoice] || words.en).sayName.replace("{name}", () => name), lang: nameVoice });
  } else {
    item.say = me.lang;
    if (!me[item.kind]) why = "off";
    const key = { gift: item.count > 1 ? "sayGift" : "sayGift1", follow: "sayFollow", join: "sayJoin" }[item.kind];
    const gift = useWords(item.gift || "", me.dic);
    item.show = t({ gift: "didGift", follow: "didFollow", join: "didJoin" }[item.kind], { gift: item.gift, n: item.count });
    if (hasNg(name, ngList())) why = "whyNg";
    // 画面の言葉の声では読めない名前は、その言葉の声で先に読む
    const split = me.lang !== "ja" && nameVoice !== "en" && nameVoice !== me.lang;
    item.parts = [{ say: t(key, { name: split ? "" : name, gift, n: item.count }).trim(), lang: me.lang, show: true }];
    if (split) item.parts.unshift({ say: name, lang: nameVoice });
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

// ---------- コメントの一覧 ----------
const hue = (text) => Array.from(text).reduce((n, c) => (n * 31 + c.codePointAt(0)) % 360, 7);

function face(user) {
  const box = make("span", "face", Array.from(cleanName(user.name) || "?")[0].toUpperCase());
  box.style.setProperty("--hue", hue(user.id || user.name));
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

function addRow(item, why) {
  const feed = $("feed"), row = make("div", "item");
  const who = make("p", "who"), text = make("p", "text", item.show), body = make("div", "body");
  who.append(make("span", "", item.user.name));
  const tags = [item.first && ["first", "first"], item.kind === "chat" && isAsk(item.show) && ["ask", "ask"], item.kind === "gift" && ["gift", "giftTag"]].filter(Boolean);
  tags.forEach(([name, w]) => {
    const tag = make("span", `tag ${name}`, t(w));
    tag.dataset.w = w;
    who.append(tag);
    row.classList.add(name);
  });
  who.append(make("time", "", hour(item.time)));
  text.lang = htmlLang(item.say);
  if (item.kind !== "chat") {
    row.classList.add("event");
    text.insertAdjacentHTML("afterbegin", icons[item.kind]);
  }
  body.append(who, text);
  row.append(face(item.user), body);
  if (item.kind === "chat") {
    const pin = iconButton("pin", t("pin"), () => pinItem(item));
    pin.dataset.name = "pin";
    pin.classList.add("pin");
    pin.setAttribute("aria-pressed", "false");
    row.append(pin);
  }
  if (why !== "whyOther" && why !== "whyNone") {
    const b = iconButton("again", t("reread"), () => readAgain(item));
    b.dataset.name = "reread";
    row.append(b);
  }
  row.oncontextmenu = () => addMute(item.user);
  item.row = row;
  if (why) dropRow(item, why);
  // 新しいものを上に出す
  feed.prepend(row);
  while (feed.children.length > 300) feed.lastChild.remove();
  showTabs();
}

function dropRow(item, why) {
  if (!item.row || item.row.classList.contains("drop")) return;
  item.row.classList.add("drop");
  const tag = make("span", "why", t(why));
  tag.dataset.w = why;
  item.row.querySelector(".who").append(tag);
}
const dropped = (item) => dropRow(item, "whyFull");

function showTabs() {
  const box = $("tabs");
  box.textContent = "";
  for (const [name, w] of [["all", "tabAll"], ["ask", "ask"], ["first", "first"], ["gift", "giftTag"]]) {
    const n = name === "all" ? 0 : $("feed").getElementsByClassName(`item ${name}`).length;
    const b = make("button", "", t(w) + (n ? ` ${n}` : ""));
    b.setAttribute("aria-pressed", tab === name);
    b.onclick = () => { tab = $("feed").dataset.tab = name; showTabs(); };
    box.append(b);
  }
}

// ---------- いま読んでいる・次に読む ----------
function lightUp(item, n) {
  if (talk.now !== item) return;
  const letters = Array.from(item.show), to = Math.round(Math.min(1, n) * letters.length);
  const [a, b] = $("nowBox").querySelectorAll(".big span");
  if (!a) return;
  a.textContent = letters.slice(0, to).join("");
  b.textContent = letters.slice(to).join("");
  sendMini(to);
}

let shown = null;
function showTalk() {
  const now = talk.now, box = $("nowBox");
  if (now !== shown || !now) {
    shown = now;
    box.textContent = "";
    if (now) {
      const right = make("div", ""), big = make("p", "big");
      big.lang = htmlLang(now.say);
      big.append(make("span", ""), make("span", "", now.show));
      right.append(make("p", "soft", now.user.name), big);
      box.append(face(now.user), right);
      const voice = voiceOf(now.say);
      $("nowVoice").textContent = voice ? `${langName(now.say)}　${shortName(voice)}` : langName(now.say);
    } else {
      box.append(make("p", "idle", t(talk.paused ? "paused" : "noNow")));
      $("nowVoice").textContent = "";
    }
    all("#feed .now").forEach((e) => e.classList.remove("now"));
    now?.row?.classList.add("now");
    sendMini(0);
  }
  $("nowMute").hidden = !now;
  $("pause").innerHTML = `<i>${icons[talk.paused ? "play" : "pause"]}</i>`;
  $("pause").append(t(talk.paused ? "resume" : "pause"));

  const list = $("queue");
  list.textContent = "";
  $("clear").hidden = !talk.list.length;
  if (!talk.list.length) return list.append(make("p", "none", t("noQueue")));
  talk.list.forEach((item) => {
    const row = make("div", "line"), main = make("div", "main"), p = make("p", "one", item.show);
    p.lang = htmlLang(item.say);
    main.append(p);
    row.append(face(item.user), main, iconButton("close", t("drop"), () => dropTalk(item)));
    list.append(row);
  });
}

function langName(lang) {
  if (words.ja[lang] && ["ja", "en", "zh"].includes(lang)) return t(lang);
  try { return new Intl.DisplayNames([htmlLang(me.lang)], { type: "language" }).of(lang); } catch { return lang; }
}

// ミニ窓に、今のことを送る
let miniOpen = false;
function sendMini(to) {
  if (!miniOpen) return;
  const now = talk.now;
  mac.sendMini({
    look: root.dataset.look, paused: talk.paused, wait: talk.list.length,
    words: { pause: t(talk.paused ? "resume" : "pause"), skip: t("skip"), close: t("close"), idle: t(talk.paused ? "paused" : "noNow") },
    now: now && { id: now.user.id || now.user.name, name: now.user.name, pic: now.user.pic, hue: hue(now.user.id || now.user.name), face: Array.from(cleanName(now.user.name) || "?")[0], text: now.show, lang: htmlLang(now.say), to }
  });
}
$("mini").onclick = () => mac.mini(!miniOpen);
mac.onMiniOpen((yes) => {
  miniOpen = yes;
  $("mini").setAttribute("aria-pressed", yes);
  sendMini(0);
});

// ---------- あとで答える ----------
function pinItem(item) {
  const has = me.later.find((l) => l.key === item.pinKey);
  if (has) me.later = me.later.filter((l) => l !== has);
  else {
    item.pinKey = `${item.time}-${item.user.id}`;
    me.later.push({ key: item.pinKey, id: item.user.id, name: item.user.name, text: item.show, lang: item.say });
    if (me.later.length > 50) me.later.shift();
  }
  item.row.querySelector(".pin").setAttribute("aria-pressed", !has);
  item.row.dataset.pin = has ? "" : item.pinKey;
  save();
  showLater();
}
function showLater() {
  const box = $("later");
  box.textContent = "";
  $("laterCount").textContent = me.later.length ? t("count", { n: me.later.length }) : "";
  if (!me.later.length) return box.append(make("p", "none", t("noLater")));
  me.later.forEach((l) => {
    const row = make("div", "line"), main = make("div", "main"), p = make("p", "", l.text);
    p.lang = htmlLang(l.lang);
    main.append(make("p", "soft one", l.name), p);
    const done = iconButton("check", t("answered"), () => {
      me.later = me.later.filter((x) => x !== l);
      all("#feed .item").forEach((r) => r.dataset.pin === l.key && r.querySelector(".pin").setAttribute("aria-pressed", "false"));
      save();
      showLater();
    });
    done.classList.add("round");
    row.append(done, main);
    box.append(row);
  });
}

// ---------- ボタン ----------
$("pause").onclick = pause;
$("skip").onclick = skip;
$("clear").onclick = clearTalk;
$("nowMute").onclick = () => talk.now && addMute(talk.now.user);
mac.onMenu((name) => ({ pause, skip, clear: clearTalk })[name]?.());

const samples = [
  ["りんご", "初見です、よろしくお願いします！", "ja"],
  ["Emma", "I love this stream, hello from Canada!", "en"],
  ["小明", "主播晚上好，今天玩什么游戏？", "zh"],
  ["そら", "@りんご いらっしゃいwww", "ja"]
];
function test() {
  const now = Date.now();
  samples.forEach(([name, text, lang], i) => take({ kind: "chat", id: "", user: { id: `sample${i}-${now}`, name, pic: "" }, text, lang }));
  take({ kind: "gift", id: "", user: { id: `sample9-${now}`, name: "みかん", pic: "" }, gift: "Rose", count: 5, dia: 0 });
}
$("test").onclick = test;
$("edit").onclick = () => editPanels(!document.body.classList.contains("editing"));

// ---------- 下の列 ----------
function showKinds() {
  all("#kinds button").forEach((b) => b.remove());
  for (const name of ["chat", "name", "gift", "follow", "join"]) {
    const b = make("button", "", t(name));
    b.setAttribute("aria-pressed", me[name]);
    b.onclick = () => { me[name] = !me[name]; save(); showKinds(); };
    $("kinds").append(b);
  }
}
function showSpeeds() {
  all("#speeds label").forEach((e) => e.remove());
  for (const lang of ["ja", "en", "zh"]) {
    const box = make("label", "", t(lang)), bar = make("input", ""), out = make("output", "");
    Object.assign(bar, { type: "range", min: 0.6, max: 2, step: 0.1, value: me.speeds[lang] });
    bar.setAttribute("aria-label", t("speedOf", { name: t(lang) }));
    box.append(bar, out);
    bar.oninput = () => { me.speeds[lang] = Number(bar.value); showRange(bar); save(); };
    showRange(bar);
    $("speeds").append(box);
  }
}
function showRange(e) {
  e.style.setProperty("--p", `${((e.value - e.min) / (e.max - e.min)) * 100}%`);
  const out = e.parentElement?.querySelector("output");
  if (out) out.textContent = e.max > 5 ? e.value : Number(e.value).toFixed(1);
}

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
  if (e.key !== "Escape" || $("keyBox").open) return;
  if ($("panel").classList.contains("open")) openPanel(false);
  else if (document.body.classList.contains("editing")) editPanels(false);
});

// 3つくらいから1つ選ぶボタン
function showPicks() {
  all("[data-pick] button").forEach((b) => b.setAttribute("aria-pressed", me[b.parentElement.dataset.pick] === b.dataset.value));
}
all("[data-pick] button").forEach((b) => (b.onclick = () => {
  const name = b.parentElement.dataset.pick;
  me[name] = b.dataset.value;
  save();
  if (name === "lang") showWords();
  if (name === "look") showLook();
  showPicks();
}));

function showVoices() {
  const box = $("voices");
  box.textContent = "";
  for (const lang of ["ja", "en", "zh"]) {
    const row = make("div", "row"), list = voicesOf(lang);
    row.append(make("span", "", t(lang)));
    if (!list.length) row.append(make("span", "soft", t("noVoice")));
    else {
      const pick = make("select", "");
      pick.setAttribute("aria-label", t(lang));
      list.forEach((v) => pick.append(new Option(shortName(v) + (lang === "ja" ? "" : ` (${v.lang.split(/[-_]/)[1]})`), v.voiceURI)));
      pick.value = voiceOf(lang).voiceURI;
      pick.onchange = () => { me.voices[lang] = pick.value; save(); };
      const play = iconButton("play", `${t(lang)}: ${t("play")}`, () => { if (!talk.now) { speechSynthesis.cancel(); speak(words[lang].hello, lang); } });
      row.append(pick, play);
    }
    box.append(row);
  }
}
speechSynthesis.onvoiceschanged = showVoices;

function showSettings() {
  $("user").value = me.user;
  $("volume").value = me.volume;
  $("ng").value = me.ng;
  $("memo").value = me.memo;
  $("goalSet").value = me.goal;
  all("[data-num]").forEach((e) => (e.value = me[e.dataset.num]));
  all("[data-on]").forEach((e) => (e.checked = me[e.dataset.on]));
  all("input[type=range]").forEach(showRange);
}
$("volume").oninput = (e) => { me.volume = Number(e.target.value); showRange(e.target); save(); };
$("ng").oninput = (e) => { me.ng = e.target.value; save(); };
$("memo").oninput = (e) => { me.memo = e.target.value; save(); };
$("goalSet").oninput = (e) => { if (e.target.value && e.target.checkValidity()) { me.goal = Number(e.target.value); save(); showGoal(); } };
all("[data-num]").forEach((e) => {
  e.oninput = () => {
    if (e.type === "range") showRange(e);
    if (e.value && e.checkValidity()) { me[e.dataset.num] = Number(e.value); save(); }
    if (["blur", "thick"].includes(e.dataset.num)) showLook();
  };
  e.onchange = () => (e.value = me[e.dataset.num]);
});
all("[data-on]").forEach((e) => (e.onchange = async () => {
  me[e.dataset.on] = e.checked;
  if (e.dataset.on === "top") mac.top(e.checked);
  if (e.dataset.on === "keys") $("keysNote").textContent = t((await mac.keys(e.checked)) ? "keysHow" : "keysBad");
  save();
}));

function addMute(user) {
  if (!user.id || me.muted.some((m) => m.id === user.id)) return;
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
  if (!me.muted.length) return box.append(make("p", "row soft", t("noMuted")));
  me.muted.forEach((m) => {
    const row = make("div", "row"), b = make("button", "small", t("unmute"));
    b.onclick = () => { me.muted = me.muted.filter((x) => x !== m); save(); showMuted(); };
    row.append(make("span", "", m.name || m.id), b);
    box.append(row);
  });
}

// 読み方の辞書
$("dicForm").onsubmit = (e) => {
  e.preventDefault();
  const from = $("dicFrom").value.trim(), to = $("dicTo").value.trim();
  if (!from || !to) return (from ? $("dicTo") : $("dicFrom")).focus();
  me.dic = [{ from, to }, ...me.dic.filter((d) => d.from !== from)].slice(0, 300);
  $("dicFrom").value = $("dicTo").value = "";
  $("dicFrom").focus();
  save();
  showDic();
};
function showDic() {
  const box = $("dicList");
  box.textContent = "";
  me.dic.forEach((d) => {
    const row = make("div", "row");
    row.append(make("span", "", d.from), make("span", "soft", d.to), iconButton("close", t("dicDel", { name: d.from }), () => { me.dic = me.dic.filter((x) => x !== d); save(); showDic(); }));
    box.append(row);
  });
}

// ---------- 背景の画像 ----------
async function changeBack(file) {
  if (!file) return;
  const ok = await pickBack(file);
  showBackBox();
  if (ok) return;
  $("backNote").textContent = t("backBad");
  $("backNote").className = "note bad";
  openPanel(true);
}
function showBackBox() {
  $("backShow").style.backgroundImage = $("back").style.backgroundImage;
  $("backPick").textContent = t(backInfo ? "backChange" : "backPick");
  $("backClear").hidden = !backInfo;
  $("backNote").textContent = t("backHint");
  $("backNote").className = "note";
  all("[data-num=blur], [data-num=thick]").forEach((e) => (e.closest(".row").hidden = !backInfo));
}
$("backPick").onclick = () => $("backFile").click();
$("backFile").onchange = (e) => { changeBack(e.target.files[0]); e.target.value = ""; };
$("backClear").onclick = () => { clearBack(); showBackBox(); };
// 画像を窓にドラッグしても変えられる
const hasFile = (e) => e.dataTransfer?.types.includes("Files");
addEventListener("dragover", (e) => { if (hasFile(e)) { e.preventDefault(); document.body.classList.add("dropping"); } });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.body.classList.remove("dropping"); });
addEventListener("drop", (e) => {
  document.body.classList.remove("dropping");
  if (!hasFile(e)) return;
  e.preventDefault();
  changeBack(e.dataTransfer.files[0]);
});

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
  mac.save("settings", me);
  $("keyBox").close();
  $("keyOpen").textContent = t("keyChange");
  if (me.user && !busy()) mac.start(me.user, me.key);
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
  const old = await mac.load("settings");
  // 1.0.0の設定では、速さが1つだけだった
  if (old.speed && !old.speeds) old.speeds = { ja: old.speed, en: old.speed, zh: old.speed };
  delete old.speed;
  Object.assign(me, old);
  // 知らないパネルや、二重のパネルがあっても困らないようにする
  const used = new Set();
  me.panels = [0, 1, 2].map((i) => (me.panels[i] || []).filter((n) => allPanels.includes(n) && !used.has(n) && used.add(n)));
  if (!used.has("chat")) me.panels[0].unshift("chat");
  people = await mac.load("people");
  version = await mac.version();
  await loadBack();
  showSettings();
  showWords();
  showBackBox();
  showNums();
  if (me.top) mac.top(true);
  if (me.keys) mac.keys(true);
  setTimeout(check, 3000);
  setInterval(check, 3 * 60 * 60 * 1000);
})();
