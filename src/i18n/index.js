import { en } from './en.js';
import { th } from './th.js';

const dictionaries = { th, en };
const STORAGE_KEY = 'lang';
const listeners = [];

const stored = (() => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
})();
let lang = stored in dictionaries ? stored : 'th';
document.documentElement.lang = lang;

export const getLang = () => lang;

export function t(key, vars = {}) {
  const text = dictionaries[lang][key] ?? en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
}

export function setLang(next) {
  if (!(next in dictionaries) || next === lang) return;
  lang = next;
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((fn) => fn(lang));
}

export const onLangChange = (fn) => listeners.push(fn);

// Updates static markup marked with data-i18n (text), data-i18n-label (aria-label) and data-i18n-title (title).
export function translateDocument(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-label]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
  root.querySelectorAll('[data-i18n-title]').forEach((el) => el.setAttribute('title', t(el.dataset.i18nTitle)));
}
