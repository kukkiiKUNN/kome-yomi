// 画面と読み上げの言葉（日本語・英語・中国語）
const words = {
  ja: {
    update: "アップデート", check: "確認する", checking: "確認中", latest: "最新です", ready: "{v}に更新", readyNote: "変わった{n}ファイル（{s}）だけ取りました", dmg: "新しい版を入手", updateBad: "確認できませんでした", version: "バージョン {v}",
    language: "表示する言葉", settings: "設定",
    user: "配信者のユーザー名", go: "つなぐ", stop: "切る", close: "閉じる", ok: "保存",
    idle: "つないでいません", connecting: "つないでいます", waiting: "配信が始まるのを待っています", live: "配信中", again: "つなぎ直しています",
    end: "配信が終わりました", off: "配信が始まらなかったので止めました", badName: "ユーザー名を確認してください", badKey: "APIキーが違います。設定で確認してください",
    lost: "つながりませんでした。ネットを確認してもう一度つないでください", tooMany: "つなぎすぎで止められました。少し待ってからつないでください",
    people: "{n}人が視聴中",
    empty: "コメントが届くと、\nここに大きく出して読み上げます", paused: "一時停止中", next: "待ち {n}件",
    pause: "一時停止", resume: "再開", skip: "とばす", clear: "待ちを消す", test: "ためしに読む",
    noList: "まだコメントはありません",
    voice: "声", volume: "音量", speed: "速さ", high: "高さ", hurry: "たまったら早口にする", play: "声を聞く", noVoice: "このMacに声がありません",
    what: "読むもの", chat: "コメント", name: "コメントした人の名前", gift: "ギフト", follow: "フォロー", join: "入室",
    skipTitle: "読まないもの", ng: "NGワード（1行に1つ）", same: "同じ人の連投", long: "長いコメントは", longEnd: "文字まで読む", max: "待ちが", maxEnd: "件をこえたら古い順にとばす",
    muted: "読まない人", mute: "この人を読まない", unmute: "また読む", noMuted: "コメント一覧から選べます",
    other: "その他", top: "いつも手前に表示", key: "APIキー", keySet: "設定する", keyChange: "変更する",
    ja: "日本語", en: "英語", zh: "中国語",
    keyTitle: "はじめに無料のAPIキーを入れてください", keyWhy: "TikTokの配信のコメントは、Euler Streamというサービスを通して届きます。無料プランのキーで使えます。",
    key1: "Euler Streamを開いて、無料のアカウントを作る", key2: "ダッシュボードでAPIキーを作ってコピーする", key3: "下に貼り付けて保存する", keyOpen: "Euler Streamを開く", keyHint: "APIキーを貼り付け", keySafe: "キーはこのMacの中だけに保存します。", keyEmpty: "APIキーを貼り付けてください",
    whyNg: "NGワード", whySame: "連投", whyMute: "読まない人", whyOther: "読めない文字", whyFull: "待ちすぎ",
    didFollow: "フォローしました", didJoin: "入室しました", didGift: "{gift} ×{n}",
    sayName: "{name}さん", sayFollow: "{name}さんがフォローしました", sayJoin: "{name}さんが来ました", sayGift: "{name}さんから、{gift}が{n}個", sayGift1: "{name}さんから、{gift}",
    cut: "、以下略", hello: "こんにちは。コメントをこの声で読み上げます。"
  },
  en: {
    update: "Updates", check: "Check", checking: "Checking", latest: "Up to date", ready: "Update to {v}", readyNote: "Downloaded only the {n} changed files ({s})", dmg: "Get the new version", updateBad: "Couldn't check", version: "Version {v}",
    language: "App language", settings: "Settings",
    user: "Streamer's username", go: "Connect", stop: "Disconnect", close: "Close", ok: "Save",
    idle: "Not connected", connecting: "Connecting", waiting: "Waiting for the stream to start", live: "Live", again: "Reconnecting",
    end: "The stream has ended", off: "Stopped because the stream didn't start", badName: "Check the username", badKey: "That API key isn't valid. Check it in settings",
    lost: "Couldn't connect. Check your internet and connect again", tooMany: "Too many connections. Wait a little, then connect again",
    people: "{n} watching",
    empty: "Comments appear here\nas they're read aloud", paused: "Paused", next: "{n} waiting",
    pause: "Pause", resume: "Resume", skip: "Skip", clear: "Clear queue", test: "Try it",
    noList: "No comments yet",
    voice: "Voices", volume: "Volume", speed: "Speed", high: "Pitch", hurry: "Speed up when comments pile up", play: "Hear this voice", noVoice: "No voice on this Mac",
    what: "Read aloud", chat: "Comments", name: "Commenter's name", gift: "Gifts", follow: "Follows", join: "Joins",
    skipTitle: "Don't read", ng: "Blocked words (one per line)", same: "Repeats from the same person", long: "Read up to", longEnd: "characters", max: "When over", maxEnd: "are waiting, skip the oldest",
    muted: "Muted people", mute: "Mute this person", unmute: "Unmute", noMuted: "Pick them from the comment list",
    other: "Other", top: "Keep on top of other windows", key: "API key", keySet: "Set up", keyChange: "Change",
    ja: "Japanese", en: "English", zh: "Chinese",
    keyTitle: "Add a free API key to get started", keyWhy: "TikTok LIVE comments arrive through a service called Euler Stream. A key from its free plan is enough.",
    key1: "Open Euler Stream and create a free account", key2: "Create an API key in the dashboard and copy it", key3: "Paste it below and save", keyOpen: "Open Euler Stream", keyHint: "Paste your API key", keySafe: "The key is stored only on this Mac.", keyEmpty: "Paste your API key first",
    whyNg: "Blocked word", whySame: "Repeat", whyMute: "Muted", whyOther: "Can't be read", whyFull: "Queue full",
    didFollow: "followed", didJoin: "joined", didGift: "{gift} ×{n}",
    sayName: "{name}", sayFollow: "{name} followed", sayJoin: "{name} joined", sayGift: "{name} sent {n} {gift}", sayGift1: "{name} sent {gift}",
    cut: ", and so on", hello: "Hello. I'll read your comments in this voice."
  },
  zh: {
    update: "更新", check: "检查", checking: "正在检查", latest: "已是最新", ready: "更新到{v}", readyNote: "只下载了有变化的{n}个文件（{s}）", dmg: "获取新版本", updateBad: "检查失败", version: "版本 {v}",
    language: "界面语言", settings: "设置",
    user: "主播的用户名", go: "连接", stop: "断开", close: "关闭", ok: "保存",
    idle: "未连接", connecting: "正在连接", waiting: "正在等待开播", live: "直播中", again: "正在重新连接",
    end: "直播已结束", off: "一直没有开播，已停止等待", badName: "请检查用户名", badKey: "API密钥不正确，请在设置中检查",
    lost: "连接失败，请检查网络后重新连接", tooMany: "连接次数过多，请稍等片刻再连接",
    people: "{n}人正在观看",
    empty: "收到评论后，\n会在这里用大字显示并朗读", paused: "已暂停", next: "等待 {n}条",
    pause: "暂停", resume: "继续", skip: "跳过", clear: "清空等待", test: "试读一下",
    noList: "还没有评论",
    voice: "声音", volume: "音量", speed: "语速", high: "音调", hurry: "评论太多时加快语速", play: "试听", noVoice: "这台Mac上没有可用的声音",
    what: "朗读内容", chat: "评论", name: "评论者的名字", gift: "礼物", follow: "关注", join: "进入直播间",
    skipTitle: "不朗读", ng: "屏蔽词（每行一个）", same: "同一个人的重复评论", long: "长评论只读前", longEnd: "个字", max: "等待超过", maxEnd: "条时，跳过最早的",
    muted: "不朗读的人", mute: "不朗读此人", unmute: "恢复朗读", noMuted: "可以在评论列表中选择",
    other: "其他", top: "窗口始终置顶", key: "API密钥", keySet: "设置", keyChange: "更改",
    ja: "日语", en: "英语", zh: "中文",
    keyTitle: "请先添加免费的API密钥", keyWhy: "TikTok直播的评论通过名为Euler Stream的服务接收，使用免费套餐的密钥即可。",
    key1: "打开Euler Stream，注册免费账号", key2: "在控制台创建API密钥并复制", key3: "粘贴到下方并保存", keyOpen: "打开Euler Stream", keyHint: "粘贴API密钥", keySafe: "密钥只保存在这台Mac上。", keyEmpty: "请先粘贴API密钥",
    whyNg: "屏蔽词", whySame: "重复", whyMute: "不朗读的人", whyOther: "无法朗读", whyFull: "等待过多",
    didFollow: "关注了主播", didJoin: "进入了直播间", didGift: "{gift} ×{n}",
    sayName: "{name}", sayFollow: "{name}关注了主播", sayJoin: "{name}来了", sayGift: "{name}送了{n}个{gift}", sayGift1: "{name}送了{gift}",
    cut: "，等等", hello: "你好，我会用这个声音朗读评论。"
  }
};

// {name} などの穴を埋める
function fill(text, data) {
  return text.replace(/\{(\w+)\}/g, (all, k) => data[k] ?? "");
}

if (typeof module !== "undefined") module.exports = { words, fill };
