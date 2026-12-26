// Contact form. Saves each message in the D1 database bound as DB; every other request is a static file.
// Table: CREATE TABLE messages (id INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL);
const say = (status, title, text) => new Response(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><link rel="stylesheet" href="/page.css"><main class="narrow"><h1>${title}</h1><p class="lead">${text}</p></main></html>`, { status, headers: { "content-type": "text/html; charset=utf-8" } });

export function check(form) {
  const text = name => String(form.get(name) ?? "").trim();
  const name = text("name"), email = text("email"), message = text("message");
  if (text("leave_empty")) return { error: "Please leave the hidden box empty." };
  if (!name || name.length > 100) return { error: "Please give a name of up to 100 characters." };
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email address doesn’t look right." };
  if (message.length < 10 || message.length > 4000) return { error: "Please write a message of 10 to 4,000 characters." };
  return { name, email, message };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/contact") return env.ASSETS.fetch(request);
    if (request.method !== "POST") return Response.redirect(url.origin + "/contact", 303);
    if (request.headers.get("origin") !== url.origin) return say(403, "Not sent", "Please send your message from our contact page.");
    if (!(Number(request.headers.get("content-length")) <= 50000)) return say(413, "Not sent", "That message is too long.");
    let form;
    try { form = await request.formData(); } catch { return say(400, "Not sent", "We couldn’t read that message. Please go back and try again."); }
    const m = check(form);
    if (m.error) return say(400, "Not sent yet", m.error + " Go back in your browser and your words should still be there.");
    try {
      // shortcut: one limit of 30 messages an hour for everybody, add Cloudflare Turnstile if spam uses it up
      const saved = await env.DB.prepare("INSERT INTO messages (name, email, message) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM messages WHERE at > datetime('now', '-1 hour')) < 30").bind(m.name, m.email, m.message).run();
      if (!saved.meta.changes) return say(429, "Not sent", "We’re getting too many messages right now. Please try again in an hour.");
    } catch (e) {
      console.error(e);
      return say(500, "Not sent", "Something broke on our side and your message wasn’t saved. Please go back and try again.");
    }
    return Response.redirect(url.origin + "/thanks", 303);
  },
};
