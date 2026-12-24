// 言語の見分けと、文のそうじのテスト（node test.js）
const c = require("./src/clean");
const live = require("./live");
let bad = 0;
function check(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { bad++; console.log("NG", name, "→", got, "ほしい:", want); }
}
const lang = (text, hint = "", main = "ja") => c.findLang(text, hint, main);
check("かな", lang("初見です"), "ja");
check("漢字だけ日本語", lang("最高", "ja"), "ja");
check("漢字だけ中国語", lang("最高", "zh"), "zh");
check("漢字だけヒントなし", lang("最高"), "ja");
check("漢字だけ・中国語画面", lang("最高", "", "zh"), "zh");
check("簡体字", lang("主播你好"), "zh");
check("簡体字・まちがったヒント", lang("这个游戏真好玩", "en"), "zh");
check("繁体字", lang("你好漂亮", "", "ja"), "zh");
check("英語", lang("nice play", "es"), "en");
check("www", lang("www"), "ja");
check("www英語画面", lang("www", "", "en"), "en");
check("888", lang("8888"), "ja");
check("韓国語", lang("안녕하세요", "ko"), "");
check("ロシア語", lang("привет"), "");
check("日本語と英語まじり", lang("APEXやろう"), "ja");
check("絵文字を消す", c.cleanText("かわいい😍🎉👨‍👩‍👧 ❤️"), "かわいい");
check("スタンプを消す", c.cleanText("[laughcry][heart]"), "");
check("URLを消す", c.cleanText("見て https://example.com/a?b=1 これ"), "見て これ");
check("のばしすぎ", c.cleanText("あああああああああ"), "あああ");
check("数字は残す", c.cleanText("10連 1位 #5"), "10連 1位 #5");
check("草", c.sayText("うまいwww", "ja"), "うまい、わら");
check("wだけ", c.sayText("www", "ja"), "わら");
check("英単語のwは残す", c.sayText("wow すごい", "ja"), "wow すごい");
check("switchのwは残す", c.sayText("switchやる？", "ja"), "switchやる？");
check("888読み", c.sayText("888", "ja"), "ぱちぱちぱち");
check("数字の中の888は残す", c.sayText("28880円", "ja"), "28880円");
check("名前のかざり", c.cleanName("★りんご★🍎"), "りんご");
check("NG", c.hasNg("おまえＢＡＫＡか", ["baka"]), true);
check("NGの空行", c.hasNg("やあ", ["", " "]), false);
check("名前", live.cleanName("https://www.tiktok.com/@cookie.kun/live?lang=ja"), "cookie.kun");
check("名前@", live.cleanName(" @cookie "), "cookie");
const user = { uniqueId: "a1", nickname: "りんご", profilePicture: { url: ["https://x/y.jpg"] } };
const who = { id: "a1", name: "りんご", pic: "https://x/y.jpg" };
check("コメント", live.read("WebcastChatMessage", { common: { msgId: "9" }, user, comment: "やあ", contentLanguage: "ja" }), { kind: "chat", id: "9", user: who, text: "やあ", lang: "ja" });
check("ギフト連打中", live.read("WebcastGiftMessage", { user, giftDetails: { giftType: 1, giftName: "Rose" }, repeatCount: 3, repeatEnd: 0 }), null);
check("ギフト連打おわり", live.read("WebcastGiftMessage", { user, giftDetails: { giftType: 1, giftName: "Rose" }, repeatCount: 5, repeatEnd: 1 }).count, 5);
check("フォロー", live.read("WebcastSocialMessage", { user, action: "1" }).kind, "follow");
check("シェアは出さない", live.read("WebcastSocialMessage", { user, action: "3" }), null);
console.log(bad ? `${bad}個だめ` : "全部OK");
process.exit(bad ? 1 : 0);
