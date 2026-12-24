// どこでも使う、短い道具
const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const all = (q) => document.querySelectorAll(q);

function make(tag, name, text) {
  const e = document.createElement(tag);
  e.className = name;
  if (text !== undefined) e.textContent = text;
  return e;
}
