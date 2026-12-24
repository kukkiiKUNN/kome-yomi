// コメントの言語を見分けて、読みやすい文にするところ

// 中国の簡体字・中国語でよく使う字と、日本でしか使わない字
const zhOnly = /[们这吗呢吧啊哈哦呀嘛你她谁怎么说话时间东车马鸟鱼见买卖听写读长门问开关对难爱欢乐图书学习动电脑网线红绿颜钱银铁飞机场经过还进远运达边让认识谢请给个从众优价样觉点热无业产亲们为乌视频评论关注赞搞哪啥咱您俩妈爸爷奶几岁单双龙鲜饭饮馆剧战枪杀伤厉]/;
const zhTrad = /[們這嗎妳誰麼說話對還進過讓認識謝請給從樣覺點個為讚歡樂]/;
const jaOnly = /[々〆ヶ円図売読込働峠畑辻榊凪圧広拡黒歩実気毎発変帰単経済対応様]/;

function findLang(text, hint, main) {
  if (/[\u3041-\u3096\u30a1-\u30fa]/.test(text)) return "ja";
  const tip = (hint || "").toLowerCase().slice(0, 2);
  if (/[\u3400-\u9fff]/.test(text)) {
    if (tip === "ja" || tip === "zh") return tip;
    if (zhOnly.test(text) || zhTrad.test(text)) return "zh";
    if (jaOnly.test(text)) return "ja";
    return main === "zh" ? "zh" : "ja";
  }
  // ハングル、キリル文字、タイ文字、アラビア文字など
  if (/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text)) return "";
  // wwwや888だけのときは、アプリの言葉で読む
  if (/^[\sw]+$/i.test(text) && main === "ja") return "ja";
  if (/[a-z\u00c0-\u024f]/i.test(text)) return "en";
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

if (typeof module !== "undefined") module.exports = { findLang, cleanText, sayText, cleanName, hasNg };
