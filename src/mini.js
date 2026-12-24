// ミニ窓：今読んでいるコメントを1行で出す
const $ = (id) => document.getElementById(id);
const [read, rest] = document.querySelectorAll("#text span");
let who = "";

$("skip").innerHTML = icons.skip;
$("close").innerHTML = icons.close;
$("pause").onclick = () => mac.press("pause");
$("skip").onclick = () => mac.press("skip");
$("close").onclick = () => mac.mini(false);
$("pic").onerror = () => ($("pic").hidden = true);

mac.onMini(({ look, paused, words, now }) => {
  document.documentElement.dataset.look = look;
  document.body.className = now ? "" : "idle";
  $("pause").innerHTML = icons[paused ? "play" : "pause"];
  for (const name of ["pause", "skip", "close"]) {
    $(name).title = words[name];
    $(name).setAttribute("aria-label", words[name]);
  }
  $("face").hidden = !now;
  $("name").textContent = now?.name || "";
  const letters = Array.from(now ? now.text : "");
  $("text").lang = now?.lang || "";
  read.textContent = now ? letters.slice(0, now.to).join("") : words.idle;
  rest.textContent = letters.slice(now?.to || 0).join("");
  // 長いコメントは、読んでいるところが見えるように動かす
  $("text").scrollLeft = Math.max(0, read.offsetWidth - $("text").clientWidth * 0.6);
  if (!now || now.id === who) return;
  who = now.id;
  $("face").style.setProperty("--hue", now.hue);
  $("face").firstChild.nodeType === 3 && $("face").firstChild.remove();
  $("face").prepend(now.face);
  $("pic").hidden = !now.pic;
  if (now.pic) $("pic").src = now.pic;
});
