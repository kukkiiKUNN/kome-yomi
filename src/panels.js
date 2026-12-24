// パネルの並べ替えと、グラフ・ギフト・よく来る人・目標
const allPanels = ["chat", "now", "queue", "later", "graph", "gift", "people", "goal", "memo"];
const panelOf = (name) => document.querySelector(`[data-panel=${name}]`);

// この配信の記録
const today = { id: "", start: 0, people: 0, top: 0, likes: 0, follows: 0, dia: 0, followers: null, points: [], gifts: new Map() };
let people = {}; // これまでに来た人 { id: { name, count, last } }

// ---------- 並べる ----------
function putPanels() {
  const cols = [...document.querySelectorAll(".col")];
  me.panels.forEach((names, i) => names.forEach((n) => cols[i].append(panelOf(n))));
  allPanels.filter((n) => !me.panels.flat().includes(n)).forEach((n) => $("store").append(panelOf(n)));
  showTray();
}

function showTray() {
  const rest = allPanels.filter((n) => !me.panels.flat().includes(n));
  $("trayList").textContent = "";
  if (!rest.length) $("trayList").append(make("span", "", t("trayAll")));
  rest.forEach((n) => {
    const b = make("button", "btn");
    b.innerHTML = `<i>${icons.plus}</i>`;
    b.append(t("p_" + n));
    b.onclick = () => {
      // コメントは広く使いたいので、それ以外の列のうち空いているほうに足す
      const free = me.panels.filter((c) => !c.includes("chat"));
      free.reduce((a, c) => (c.length <= a.length ? c : a)).push(n);
      save();
      putPanels();
      editPanels(true);
    };
    $("trayList").append(b);
  });
}

function editPanels(yes) {
  document.body.classList.toggle("editing", yes);
  $("tray").hidden = !yes;
  $("edit").setAttribute("aria-pressed", yes);
  $("edit").textContent = t(yes ? "done" : "edit");
  document.querySelectorAll(".off").forEach((e) => e.remove());
  allPanels.forEach((n) => {
    const p = panelOf(n);
    p.draggable = yes;
    if (!yes || n === "chat") return;
    const b = make("button", "off");
    b.innerHTML = icons.close;
    b.title = t("hide", { name: t("p_" + n) });
    b.setAttribute("aria-label", b.title);
    b.onclick = () => {
      me.panels = me.panels.map((c) => c.filter((x) => x !== n));
      save();
      putPanels();
    };
    p.querySelector("header").append(b);
  });
}

let moving = null;
document.addEventListener("dragstart", (e) => {
  moving = document.body.classList.contains("editing") ? e.target.closest?.("[data-panel]") : null;
  if (!moving) return;
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", moving.dataset.panel);
  setTimeout(() => moving?.classList.add("moving"));
});
document.addEventListener("dragover", (e) => {
  const col = moving && e.target.closest?.(".col");
  if (!col) return;
  e.preventDefault();
  // マウスより下にある、最初のパネルの前に入れる
  const next = [...col.children].find((p) => p !== moving && e.clientY < p.getBoundingClientRect().top + p.offsetHeight / 2);
  if (moving.nextElementSibling !== (next || null) || moving.parentElement !== col) col.insertBefore(moving, next || null);
});
document.addEventListener("dragend", () => {
  if (!moving) return;
  moving.classList.remove("moving");
  moving = null;
  me.panels = [...document.querySelectorAll(".col")].map((c) => [...c.children].map((p) => p.dataset.panel));
  save();
});

// ---------- 上の数字 ----------
const num = (n) => Number(n).toLocaleString("en-US");
function showNums() {
  $("nPeople").textContent = num(today.people);
  $("nLike").textContent = num(today.likes);
  $("nFollow").textContent = (today.follows ? "+" : "") + num(today.follows);
  $("nDia").textContent = num(today.dia);
}
function showClock() {
  const s = today.start && state === "live" ? Math.max(0, Math.floor((Date.now() - today.start) / 1000)) : showClock.old || 0;
  showClock.old = s;
  $("nTime").textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
setInterval(showClock, 1000);

function newStream(item) {
  if (item.id && item.id === today.id) return; // つなぎ直しただけ
  Object.assign(today, { id: item.id, start: item.start, people: 0, top: 0, likes: 0, follows: 0, dia: 0, followers: item.followers, points: [], gifts: new Map() });
  showClock.old = 0;
  showNums();
  showGraph();
  showGifts();
  showGoal();
}

// ---------- 視聴者数のグラフ ----------
function addPeople(n) {
  today.people = n;
  today.top = Math.max(today.top, n);
  const last = today.points.at(-1), now = Date.now();
  // 10秒に1つだけ残す。長くなったら半分に間引く
  if (!last || now - last.time > 10000) today.points.push({ time: now, n });
  else last.n = n;
  if (today.points.length > 720) today.points = today.points.filter((p, i) => i % 2);
  showNums();
  showGraph();
}

const hour = (time) => new Date(time).toLocaleTimeString("ja-JP", { hour: "numeric", minute: "2-digit" });
function showGraph() {
  const box = $("graph"), list = today.points;
  $("graphTop").textContent = list.length ? t("top", { n: num(today.top) }) : "";
  if (!list.length) return (box.innerHTML = "") || box.append(make("p", "none", t("noGraph")));
  const first = list[0].time, long = Math.max(1, list.at(-1).time - first), high = Math.max(4, today.top) * 1.1;
  const x = (p) => (list.length === 1 ? 340 : ((p.time - first) / long) * 340).toFixed(1);
  const y = (p) => (110 - (p.n / high) * 106).toFixed(1);
  const path = (list.length === 1 ? `M0 ${y(list[0])} ` : "M") + list.map((p) => `${x(p)} ${y(p)}`).join(" L").replace(/^/, list.length === 1 ? "L" : "");
  box.innerHTML = `<svg viewBox="0 0 340 112" preserveAspectRatio="none" role="img"><path class="grid" d="M0 110.500H340M0 57H340M0 4H340"/><path class="area" d="${path} L340 110 L0 110Z"/><path class="path" d="${path}"/></svg><div class="ends soft"><span></span><span></span></div>`;
  box.querySelector("svg").setAttribute("aria-label", `${t("p_graph")} ${num(today.people)}, ${$("graphTop").textContent}`);
  const [a, b] = box.querySelectorAll(".ends span");
  a.textContent = hour(first);
  b.textContent = long > 60000 ? hour(list.at(-1).time) : "";
}
// マウスを合わせたところの人数を出す
$("graph").onmousemove = (e) => {
  const svg = $("graph").querySelector("svg"), list = today.points;
  if (!svg || list.length < 2) return;
  const r = svg.getBoundingClientRect(), long = list.at(-1).time - list[0].time;
  const time = list[0].time + ((e.clientX - r.left) / r.width) * long;
  const p = list.reduce((a, c) => (Math.abs(c.time - time) < Math.abs(a.time - time) ? c : a));
  let spot = $("graph").querySelector(".spot");
  if (!spot) $("graph").append((spot = make("i", "spot")));
  spot.style.left = `${svg.parentElement.clientLeft + 16 + ((p.time - list[0].time) / long) * r.width}px`;
  spot.style.top = `${((110 - (p.n / (Math.max(4, today.top) * 1.1)) * 106) / 112) * r.height}px`;
  $("graphTop").textContent = `${hour(p.time)}　${t("count", { n: num(p.n) })}`.replace(/件|条/, "人");
};
$("graph").onmouseleave = () => showGraph();

// ---------- ギフト ----------
function addGift(item) {
  const g = today.gifts.get(item.user.id) || { user: item.user, dia: 0, list: {} };
  g.dia += item.dia;
  g.list[item.gift] = (g.list[item.gift] || 0) + item.count;
  today.gifts.set(item.user.id, g);
  today.dia += item.dia;
  showNums();
  showGifts();
}
function showGifts() {
  const box = $("gifts"), list = [...today.gifts.values()].sort((a, b) => b.dia - a.dia).slice(0, 10);
  box.textContent = "";
  $("giftSum").textContent = list.length ? t("sum", { n: num(today.dia) }) : "";
  if (!list.length) return box.append(make("p", "none", t("noGift")));
  list.forEach((g) => {
    const best = Object.entries(g.list).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name, n]) => `${name} ×${n}`).join("  ");
    box.append(rowOf(g.user, g.user.name, best, make("span", "dia", num(g.dia))));
  });
}

// 顔・名前・説明・右のもの、が並ぶ1行
function rowOf(user, name, note, ...right) {
  const row = make("div", "line"), main = make("div", "main");
  main.append(make("p", "name one", name));
  if (note) main.append(make("p", "soft one", note));
  row.append(face(user), main, ...right);
  return row;
}

// ---------- よく来る人 ----------
let peopleTimer = null;
// 来た人を数える。初めての人なら true
function meet(user, fan) {
  if (!user.id || !today.id) return false;
  const old = people[user.id];
  if (old?.last === today.id) return old.count === 1 && !old.fan;
  people[user.id] = { name: user.name, count: (old?.count || 0) + 1, last: today.id, fan: !!(old?.fan || fan), time: Date.now() };
  clearTimeout(peopleTimer);
  peopleTimer = setTimeout(() => {
    // 多くなりすぎたら、しばらく来ていない人から消す
    const list = Object.entries(people);
    if (list.length > 5000) people = Object.fromEntries(list.sort((a, b) => b[1].time - a[1].time).slice(0, 4000));
    mac.save("people", people);
    showPeople();
  }, 1000);
  return !old && !fan;
}
function showPeople() {
  const box = $("people");
  const list = Object.entries(people).sort((a, b) => b[1].count - a[1].count || b[1].time - a[1].time).slice(0, 20);
  box.textContent = "";
  if (!list.length) return box.append(make("p", "none", t("noPeople")));
  list.forEach(([id, p]) => box.append(rowOf({ id, name: p.name, pic: "" }, p.name, "", make("span", "soft", t("times", { n: p.count })))));
}

// ---------- 目標 ----------
function showGoal() {
  const has = today.followers !== null, now = (today.followers || 0) + today.follows, left = Math.max(0, me.goal - now);
  $("goalNow").textContent = has ? num(now) : "–";
  $("goalLeft").textContent = !has ? t("goalNone") : left ? t("goalLeft", { n: num(left) }) : t("goalDone");
  $("goalBar").firstElementChild.style.width = has ? `${Math.min(100, (now / me.goal) * 100)}%` : 0;
}
