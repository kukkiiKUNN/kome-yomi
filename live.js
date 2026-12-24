// TikTokの配信につないで、コメントなどを受け取るところ
const server = "wss://ws.eulerstream.com";

const stopCodes = { 4005: "end", 4400: "badName", 4401: "badKey", 4403: "badKey" };

let ws = null;
let timer = null;
let on = false;
let retry = 0;
let waits = 0;

// 「@名前」でも配信のURLでも、名前だけにする
function cleanName(text) {
  return text.trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, "").replace(/^@/, "").split(/[/?#]/)[0];
}

function person(user) {
  if (!user) return { id: "", name: "", pic: "" };
  return {
    id: user.uniqueId || user.userId || "",
    name: user.nickname || user.uniqueId || "",
    pic: user.profilePicture?.url?.[0] || ""
  };
}

// 届いたデータを、アプリで使う形にする。いらないものは null
function read(type, d) {
  const id = d.common?.msgId || "";
  if (type === "roomInfo") {
    const start = Number(d.roomInfo?.startTime) || 0;
    return { kind: "room", id: String(d.roomInfo?.id || ""), name: d.user?.nickname || "", start: start * 1000, followers: d.user?.followers ?? null };
  }
  if (type === "WebcastRoomUserSeqMessage") return { kind: "people", count: d.viewerCount ?? 0 };
  if (type === "WebcastLikeMessage") return { kind: "like", total: d.totalLikeCount || 0 };
  if (type === "WebcastChatMessage") return { kind: "chat", id, user: person(d.user), text: d.comment || d.content || "", lang: d.contentLanguage || "", fan: !!(d.userIdentity?.isFollowerOfAnchor || d.userIdentity?.isMutualFollowingWithAnchor) };
  if (type === "WebcastMemberMessage") return { kind: "join", id, user: person(d.user) };
  if (type === "WebcastSocialMessage") {
    const label = d.common?.displayText?.displayType || "";
    if (label.includes("follow") || String(d.action) === "1") return { kind: "follow", id, user: person(d.user) };
    return null;
  }
  if (type === "WebcastGiftMessage") {
    const gift = d.giftDetails || d.gift || {};
    // 連打できるギフトは、連打が終わったときに1回だけ知らせる
    if (gift.giftType === 1 && !d.repeatEnd) return null;
    return { kind: "gift", id, user: person(d.user), gift: gift.giftName || gift.name || "", count: d.repeatCount || 1, dia: (gift.diamondCount || 0) * (d.repeatCount || 1) };
  }
  return null;
}

function start(text, key, send) {
  stop();
  const name = cleanName(text);
  if (!name) return send({ kind: "state", state: "badName" });
  if (!key.trim()) return send({ kind: "state", state: "badKey" });
  on = true;
  retry = 0;
  waits = 0;
  connect(name, key.trim(), send);
}

function connect(name, key, send) {
  send({ kind: "state", state: retry ? "again" : waits ? "waiting" : "connecting" });
  const me = new WebSocket(`${server}?uniqueId=${encodeURIComponent(name)}&apiKey=${encodeURIComponent(key)}`);
  ws = me;

  me.onmessage = (e) => {
    if (ws !== me || typeof e.data !== "string") return;
    let list = [];
    try { list = JSON.parse(e.data).messages || []; } catch { return; }
    for (const m of list) {
      const item = read(m.type, m.data || {});
      if (!item) continue;
      if (item.kind === "room") {
        retry = 0;
        waits = 0;
        send({ kind: "state", state: "live" });
      }
      send(item);
    }
  };
  me.onerror = () => {};
  me.onclose = (e) => {
    if (ws !== me || !on) return;
    if (stopCodes[e.code]) {
      on = false;
      return send({ kind: "state", state: stopCodes[e.code] });
    }
    // まだ配信していないときは、1分ごとに見に行く（2時間まで）
    if (e.code === 4404) {
      retry = 0;
      if (++waits > 120) {
        on = false;
        return send({ kind: "state", state: "off" });
      }
      send({ kind: "state", state: "waiting" });
      timer = setTimeout(() => connect(name, key, send), 60000);
      return;
    }
    // 切れたときは、少しずつ間をあけてつなぎ直す
    if (++retry > 8) {
      on = false;
      return send({ kind: "state", state: e.code === 4429 ? "tooMany" : "lost" });
    }
    send({ kind: "state", state: "again" });
    timer = setTimeout(() => connect(name, key, send), Math.min(30, 2 ** retry) * 1000);
  };
}

function stop() {
  on = false;
  clearTimeout(timer);
  const old = ws;
  ws = null;
  if (old) old.close();
}

module.exports = { start, stop, read, cleanName };
