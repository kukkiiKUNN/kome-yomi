// コメントの言語を見分けて、読みやすい文にするところ

// 中国の簡体字・中国語でよく使う字と、日本でしか使わない字
const zhOnly = /[们这吗呢吧啊哈哦呀嘛你她谁怎么说话时间东车马鸟鱼见买卖听写读长门问开关对难爱欢乐图书学习动电脑网线红绿颜钱银铁飞机场经过还进远运达边让认识谢请给个从众优价样觉点热无业产亲们为乌视频评论关注赞搞哪啥咱您俩妈爸爷奶几岁单双龙鲜饭饮馆剧战枪杀伤厉]/;
const zhTrad = /[們這嗎妳誰麼說話對還進過讓認識謝請給從樣覺點個為讚歡樂]/;
const jaOnly = /[々〆ヶ円図売読込働峠畑辻榊凪圧広拡黒歩実気毎発変帰単経済対応様]/;

// 英語と同じ文字を使う、ほかの言語
const latin = ["es", "fr", "de", "pt", "it", "id", "ms", "vi", "tr", "pl", "nl", "sv", "da", "nb", "fi", "ro", "cs", "hu", "sk", "hr", "ca"];
// どの国でも使う短い言葉は、英語のままにする
const world = /^(gg|ggs|lol|lmao|omg|wtf|ez|gl|hf|ns|wp|ok|hi|hey|hello|pro|nice|good|cool|wow|no|bro)[\s!.]*$/i;
const letters = [[/\p{Script=Hangul}/u, "ko"], [/\p{Script=Thai}/u, "th"], [/\p{Script=Arabic}/u, "ar"], [/\p{Script=Hebrew}/u, "he"], [/\p{Script=Devanagari}/u, "hi"], [/\p{Script=Greek}/u, "el"]];

// "ja" "en" "zh" か、ほかの言語なら "es" "ko" など。読めないものは ""
function findLang(text, hint, main) {
  if (/[\u3041-\u3096\u30a1-\u30fa]/.test(text)) return "ja";
  const tip = (hint || "").toLowerCase().slice(0, 2);
  if (/[\u3400-\u9fff]/.test(text)) {
    if (tip === "ja" || tip === "zh") return tip;
    if (zhOnly.test(text) || zhTrad.test(text)) return "zh";
    if (jaOnly.test(text)) return "ja";
    return main === "zh" ? "zh" : "ja";
  }
  for (const [look, lang] of letters) if (look.test(text)) return lang;
  if (/\p{Script=Cyrillic}/u.test(text)) return tip === "uk" ? "uk" : "ru";
  // wwwや888だけのときは、アプリの言葉で読む
  if (/^[\sw]+$/i.test(text) && main === "ja") return "ja";
  if (/[a-z\u00c0-\u024f]/i.test(text)) return latin.includes(tip) && !world.test(text) ? tip : "en";
  return /[0-9０-９]/.test(text) ? main : "";
}

// 絵文字・スタンプ・URLを消して、のばしすぎをちぢめる
function cleanText(text) {
  return text
    .replace(/https?:\/\/\S+|www\.\S+\.\S+/gi, " ")
    .replace(/\[[a-z_ ]+\]/gi, " ")
    .replace(/\d\ufe0f?\u20e3/g, " ")
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1f1e6}-\u{1f1ff}\u200d\ufe0f]/gu, " ")
    .replace(/(.)\1{4,}/gu, "$1$1$1")
    .replace(/\s+/g, " ")
    .trim();
}

// 「@名前 本文」を、名前と本文に分ける
function cutReply(text) {
  const got = text.match(/^\s*@(\S+)\s+(\S[\s\S]*)$/);
  return got ? { to: got[1], text: got[2] } : { to: "", text };
}

// 読み方の辞書を使う。list は [{ from, to }]
function useWords(text, list) {
  for (const { from, to } of list) {
    if (!from) continue;
    const word = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // 英数字の言葉は、ほかの単語の一部のときは変えない（ns と answer など）
    const edge = /^[\w]+$/.test(from);
    text = text.replace(new RegExp(edge ? `(?<![a-z0-9])${word}(?![a-z0-9])` : word, "gi"), () => to);
  }
  return text;
}

// その言語らしい読み方にする
function sayText(text, lang) {
  if (lang === "ja") {
    return text
      .replace(/(^|[^a-zA-Zａ-ｚＡ-Ｚ])[wWｗＷ]+(?![a-zA-Z])/g, "$1、わら")
      .replace(/([^0-9])?(8{3,}|８{3,})(?![0-9])/g, "$1、ぱちぱちぱち")
      .replace(/^、/, "");
  }
  return text;
}

// 名前のかざりを取る
function cleanName(name) {
  return cleanText(name).replace(/[^\p{L}\p{N}\s・ー'’.-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 20);
}

function hasNg(text, list) {
  const small = text.normalize("NFKC").toLowerCase();
  return list.some((w) => w.trim() && small.includes(w.trim().normalize("NFKC").toLowerCase()));
}

const isAsk = (text) => /[?？]|教えて|おしえて|什么|怎么|吗/.test(text);

if (typeof module !== "undefined") module.exports = { findLang, cleanText, cutReply, useWords, sayText, cleanName, hasNg, isAsk };
