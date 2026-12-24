// 背景の画像と、どんな画像でも文字が読めるようにするところ
let backInfo = null; // 画像に使われている色の一覧
let backLight = 0; // 画像全体の明るさ（0〜1）
let safeThick = 1; // 文字が必ず読める、いちばんうすい濃さ

// 明るさ（0〜1）と、2つの色の読みやすさ（4.5以上なら読める）
const part = (n) => ((n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
const bright = ([r, g, b]) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const mix = (a, b, n) => a.map((c, i) => c * n + b[i] * (1 - n));

// style.css の色を [赤, 緑, 青] で取り出す
function cssColor(name) {
  const hex = getComputedStyle(root).getPropertyValue(name).trim().slice(1);
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// この見た目のとき、画像のどこでも文字が読める濃さをさがす
function findThick(look) {
  root.dataset.look = look;
  const panel = cssColor("--panel");
  const inks = ["--ink", "--soft", "--blue", "--pink"].map((n) => [bright(cssColor(n)), 4.8]);
  inks.push([bright(cssColor("--dim")), 3.2]); // 大きい太字なので少しゆるい
  const ok = (n) => backInfo.every((c) => {
    const under = bright(mix(panel, c, n));
    return inks.every(([ink, need]) => contrast(ink, under) >= need);
  });
  let n = 0.5;
  while (n < 1 && !ok(n)) n += 0.01;
  return Math.min(1, n);
}

function showLook() {
  const has = !!backInfo;
  let look = me.look;
  if (has) {
    const thick = { dark: findThick("dark"), light: findThick("light") };
    // 自動のときは、画像がよく見えるほう。同じくらいなら、画像の明るさに合わせる
    if (look === "auto") look = Math.abs(thick.light - thick.dark) < 0.1 ? (backLight > 0.3 ? "light" : "dark") : thick.light < thick.dark ? "light" : "dark";
    safeThick = thick[look];
  } else {
    if (look === "auto") look = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    safeThick = 1;
  }
  root.dataset.look = look;
  root.dataset.back = has ? "yes" : "no";
  root.style.setProperty("--thick", has ? (safeThick + (1 - safeThick) * me.thick).toFixed(3) : 1);
  root.style.setProperty("--blur", `${me.blur}px`);
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", showLook);

// 画像を小さくして、使われている色を全部集める（にた色は1つにまとめる）
function lookAt(img) {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = Math.min(400, Math.max(1, Math.round((96 * img.naturalHeight) / img.naturalWidth)));
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, c.width, c.height);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const all = new Map();
  backLight = 0;
  for (let i = 0; i < data.length; i += 4) {
    backLight += bright([data[i], data[i + 1], data[i + 2]]) / (data.length / 4);
    all.set((data[i] >> 3) * 1024 + (data[i + 1] >> 3) * 32 + (data[i + 2] >> 3), [data[i], data[i + 1], data[i + 2]]);
  }
  return [...all.values()];
}

async function openImage(blob) {
  const img = new Image();
  img.src = URL.createObjectURL(blob);
  await img.decode();
  return img;
}

// 選んだ画像を、ちょうどいい大きさにして保存する
async function pickBack(file) {
  let img;
  try {
    img = await openImage(file);
  } catch {
    const data = await mac.readPhoto(file).catch(() => null);
    if (!data?.length) return false;
    img = await openImage(new Blob([data])).catch(() => null);
    if (!img) return false;
  }
  const n = Math.min(1, 2560 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * n));
  c.height = Math.max(1, Math.round(img.naturalHeight * n));
  const g = c.getContext("2d");
  g.fillStyle = "#808080"; // すけている画像の下地
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.9));
  mac.saveBack(new Uint8Array(await blob.arrayBuffer()));
  await showBack(blob);
  return true;
}

let backUrl = "";
async function showBack(blob) {
  const img = await openImage(blob);
  backInfo = lookAt(img);
  $("back").style.backgroundImage = `url("${img.src}")`;
  URL.revokeObjectURL(backUrl);
  backUrl = img.src;
  showLook();
}

function clearBack() {
  mac.saveBack(null);
  backInfo = null;
  $("back").style.backgroundImage = "";
  URL.revokeObjectURL(backUrl);
  backUrl = "";
  showLook();
}

async function loadBack() {
  const data = await mac.loadBack();
  if (data?.length) await showBack(new Blob([data], { type: "image/jpeg" })).catch(() => {});
  showLook();
}
