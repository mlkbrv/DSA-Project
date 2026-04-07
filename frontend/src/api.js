const prefix = import.meta.env.VITE_API_URL || "";

function formatDetail(detail) {
  if (detail == null) return "Request failed";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((x) => x.msg || JSON.stringify(x)).join("; ");
  }
  if (typeof detail === "object" && detail.message) return detail.message;
  try {
    return JSON.stringify(detail);
  } catch {
    return String(detail);
  }
}

async function jsonFetch(path, options) {
  const res = await fetch(`${prefix}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(text || res.statusText);
  }
  if (!res.ok) {
    throw new Error(formatDetail(data?.detail));
  }
  return data;
}

export function getTree() {
  return jsonFetch("/api/tree");
}

export function getMorseTable() {
  return jsonFetch("/api/morse-table");
}

export function encodeText(text) {
  return jsonFetch("/api/encode", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export function decodeMorse(morse) {
  return jsonFetch("/api/decode", {
    method: "POST",
    body: JSON.stringify({ morse }),
  });
}

export function compareText(text) {
  return jsonFetch("/api/compare", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}
