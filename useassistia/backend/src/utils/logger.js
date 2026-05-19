const redact = (value) => {
  if (!value) return value;
  return JSON.parse(
    JSON.stringify(value).replace(/(token|secret|key|authorization)"\s*:\s*"[^"]+"/gi, '$1":"[redacted]"')
  );
};

export const logger = {
  info(message, meta = {}) {
    console.info(JSON.stringify({ level: "info", message, meta: redact(meta), ts: new Date().toISOString() }));
  },
  warn(message, meta = {}) {
    console.warn(JSON.stringify({ level: "warn", message, meta: redact(meta), ts: new Date().toISOString() }));
  },
  error(message, meta = {}) {
    console.error(JSON.stringify({ level: "error", message, meta: redact(meta), ts: new Date().toISOString() }));
  }
};
