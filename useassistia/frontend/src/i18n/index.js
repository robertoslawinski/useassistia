import ptBR from "./pt-BR.json";
import en from "./en.json";

const dictionaries = { "pt-BR": ptBR, en };

export const getInitialLanguage = () => localStorage.getItem("useassistia:language") || "pt-BR";

export const t = (key, params = {}) => {
  const language = getInitialLanguage();
  const value = dictionaries[language]?.[key] || dictionaries["pt-BR"][key] || key;
  return Object.entries(params).reduce((text, [name, replacement]) => text.replace(`{${name}}`, replacement), value);
};

export const setLanguage = (language) => {
  localStorage.setItem("useassistia:language", language);
  window.dispatchEvent(new Event("useassistia:language"));
};
