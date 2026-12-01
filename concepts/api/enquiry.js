// Sends branded emails for sheilahayo.com: a notification to Sheilah and a thank-you to the visitor.
// Needs the RESEND_API_KEY environment variable in Vercel. Without it this returns 503 and the
// site falls back to Web3Forms, so the form never stops working.

const TO = "me@sheilahayo.com";
const FROM_SITE = "Sheilah Ayo Website <hello@sheilahayo.com>";
const FROM_SHEILAH = "Sheilah Ayo <hello@sheilahayo.com>";
const IMG = "https://www.sheilahayo.com/img/email";
const TYPES = ["Collaboration", "Business", "Ayo Luxury Scents", "Networking"];
const ALLOWED = /^https:\/\/((www\.)?sheilahayo\.com|temifusika-concepts\.vercel\.app)$/;
const hits = new Map(); // per-instance rate limit

const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nl = (s) => esc(s).replace(/\r?\n/g, "<br>");

function toText(html) {
  return html.replace(/<head[\s\S]*?<\/head>/i, "").replace(/<div style="display:none[\s\S]*?<\/div>/i, "")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (m, href, t) => { const label = t.replace(/<[^>]+>/g, "").trim(); return href.startsWith("mailto:") || label === href.replace(/^https?:\/\//, "") ? label : `${label} (${href})`; })
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|tr|h1|table)>/gi, "\n").replace(/<img[^>]*>/gi, "").replace(/<[^>]+>/g, "")
    .replace(/&rarr;/g, "→").replace(/&nbsp;/g, " ").replace(/&middot;|·/g, "·").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter((l, i, arr) => l || (arr[i - 1] || "")).join("\n").trim();
}

function shell({ banner, preheader, body }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;1,400&family=Manrope:wght@400;600;700&display=swap" rel="stylesheet">
<title>Sheilah Ayo</title></head>
<body style="margin:0;padding:0;background:#02070d;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#02070d" style="background:#02070d;"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#051320;border-radius:20px;overflow:hidden;border:1px solid #12324a;">
<tr><td><img src="${IMG}/${banner}.jpg" width="600" alt="Sheilah Ayo" style="display:block;width:100%;height:auto;border:0;"></td></tr>
<tr><td height="3" style="height:3px;line-height:3px;font-size:0;background:#ff6a3d;background-image:linear-gradient(90deg,#ff6a3d,#ff9f78,#ffd2bd,#9fdcec);">&nbsp;</td></tr>
<tr><td style="padding:34px 36px 10px;font-family:Manrope,Helvetica,Arial,sans-serif;color:#eef6f9;">${body}</td></tr>
<tr><td style="padding:26px 36px 34px;font-family:Manrope,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:1px solid #16364d;padding-top:20px;font-size:12px;line-height:1.7;color:#7f9aab;">
  <span style="font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;color:#eef6f9;">Sheilah <i style="color:#ff8f5c;">Ayo</i></span><br>
  Entrepreneur · Founder, Ayo Luxury Scents · Kampala, Uganda<br>
  <a href="https://www.sheilahayo.com" style="color:#9fdcec;text-decoration:none;">sheilahayo.com</a> &nbsp;·&nbsp; <a href="https://www.instagram.com/sheilah_ayo/" style="color:#9fdcec;text-decoration:none;">@sheilah_ayo</a> &nbsp;·&nbsp; <a href="mailto:me@sheilahayo.com" style="color:#9fdcec;text-decoration:none;">me@sheilahayo.com</a>
  </td></tr></table>
</td></tr>
</table></td></tr></table></body></html>`;
}

const h1 = (t, em) => `<h1 style="margin:0 0 6px;font-family:'Cormorant Garamond',Georgia,serif;font-weight:400;font-size:34px;line-height:1.1;color:#eef6f9;">${t}${em ? ` <i style="color:#ff8f5c;">${em}</i>` : ""}</h1>`;
const pill = (t) => `<span style="display:inline-block;padding:6px 14px;border-radius:999px;background:#2a160f;border:1px solid #ff6a3d;color:#ffb38a;font-size:12px;font-weight:700;letter-spacing:.5px;">${esc(t)}</span>`;
const row = (label, value) => `<tr><td style="padding:10px 0;border-bottom:1px solid #12324a;"><div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#62cee4;margin-bottom:4px;">${label}</div><div style="font-size:16px;color:#eef6f9;">${value}</div></td></tr>`;
const button = (href, text) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px;"><tr><td bgcolor="#ff6a3d" style="border-radius:999px;background:#ff6a3d;background-image:linear-gradient(135deg,#ff9a6a,#ff5a2e);"><a href="${href}" style="display:inline-block;padding:14px 28px;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${text}</a></td></tr></table>`;

function enquiryEmails({ name, email, type, message }) {
  const first = name.split(/\s+/)[0];
  const replyHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Re: your " + type + " enquiry")}`;
  const toSheilah = {
    from: FROM_SITE, to: [TO], reply_to: email,
    subject: `New ${type} enquiry from ${name}`,
    html: shell({ banner: "banner-enquiry", preheader: `${name} sent a ${type} enquiry through sheilahayo.com`, body:
      `${pill(type)}<div style="height:14px"></div>${h1("A new enquiry from", esc(first))}
      <p style="margin:0 0 18px;font-size:14px;color:#9fb6c4;">Sent through the contact form on sheilahayo.com.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${row("Name", esc(name))}${row("Email", `<a href="mailto:${esc(email)}" style="color:#9fdcec;text-decoration:none;">${esc(email)}</a>`)}${row("Enquiry type", esc(type))}</table>
      <div style="margin-top:22px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#62cee4;">Message</div>
      <div style="margin-top:8px;padding:20px 22px;border-radius:14px;background:#0b2336;border-left:3px solid #ff6a3d;font-size:15px;line-height:1.7;color:#eef6f9;">${nl(message)}</div>
      ${button(replyHref, `Reply to ${esc(first)} &rarr;`)}
      <p style="margin:6px 0 0;font-size:12px;color:#7f9aab;">Or simply hit reply. It goes straight to ${esc(email)}.</p>` }),
  };
  const toVisitor = {
    from: FROM_SHEILAH, to: [email], reply_to: TO,
    subject: `Thank you for your enquiry, ${first}`,
    html: shell({ banner: "banner-thanks", preheader: "Your enquiry has been received.", body:
      `${h1("Thank you,", esc(first) + ".")}
      <p style="margin:14px 0 0;font-size:15px;line-height:1.75;color:#c9dbe5;">Your <b style="color:#ffb38a;">${esc(type.toLowerCase())}</b> enquiry has arrived safely. Sheilah reads every message personally and will get back to you by email as soon as she can.</p>
      <p style="margin:14px 0 0;font-size:15px;line-height:1.75;color:#c9dbe5;">In the meantime, you can follow along on Instagram or have a look around the site.</p>
      ${button("https://www.instagram.com/sheilah_ayo/", "Follow @sheilah_ayo &rarr;")}
      <p style="margin:18px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:22px;color:#ffd2bd;">Warm regards,<br>Sheilah</p>` }),
  };
  return [toSheilah, toVisitor];
}

function waitlistEmails({ email }) {
  const toSheilah = {
    from: FROM_SITE, to: [TO], reply_to: email,
    subject: `New Ayo Luxury Scents waitlist sign-up`,
    html: shell({ banner: "banner-scents", preheader: `${email} joined the Ayo Luxury Scents waitlist`, body:
      `${pill("Ayo Luxury Scents")}<div style="height:14px"></div>${h1("Someone joined", "the waitlist")}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">${row("Email", `<a href="mailto:${esc(email)}" style="color:#9fdcec;text-decoration:none;">${esc(email)}</a>`)}${row("Signed up", new Date().toLocaleString("en-GB", { timeZone: "Africa/Kampala", dateStyle: "medium", timeStyle: "short" }) + " (Kampala)")}</table>` }),
  };
  const toVisitor = {
    from: FROM_SHEILAH, to: [email], reply_to: TO,
    subject: `You're on the Ayo Luxury Scents waitlist`,
    html: shell({ banner: "banner-scents", preheader: "You'll be among the first to know.", body:
      `${h1("You're on", "the list.")}
      <p style="margin:14px 0 0;font-size:15px;line-height:1.75;color:#c9dbe5;">Thank you for joining the <b style="color:#ffb38a;">Ayo Luxury Scents</b> waitlist. Carefully selected fragrances, made accessible, and you'll be among the very first to know when we launch.</p>
      ${button("https://www.sheilahayo.com/#scents", "Discover Ayo Luxury Scents &rarr;")}
      <p style="margin:18px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:22px;color:#ffd2bd;">With love,<br>Sheilah</p>` }),
  };
  return [toSheilah, toVisitor];
}

module.exports = async (req, res) => {
  const origin = req.headers.origin || "";
  if (ALLOWED.test(origin)) { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS"); res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  if (origin && !ALLOWED.test(origin)) return res.status(403).json({ ok: false });
  if (!process.env.RESEND_API_KEY) return res.status(503).json({ ok: false, error: "not configured" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "x";
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (list.length >= 5) return res.status(429).json({ ok: false, error: "Too many messages, please try again later." });
  list.push(now); hits.set(ip, list);

  let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b || {};
  if (b.botcheck) return res.status(200).json({ ok: true }); // silently drop bots
  const email = String(b.email || "").trim().slice(0, 120);
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return res.status(400).json({ ok: false, error: "Please enter a valid email." });

  let emails;
  if (b.kind === "waitlist") emails = waitlistEmails({ email });
  else {
    const name = String(b.name || "").replace(/[\r\n]+/g, " ").trim().slice(0, 60);
    const type = TYPES.includes(b.enquiry_type) ? b.enquiry_type : "Enquiry";
    const message = String(b.message || "").trim().slice(0, 5000);
    if (!name || message.length < 2) return res.status(400).json({ ok: false, error: "Please add your name and a message." });
    emails = enquiryEmails({ name, email, type, message });
  }

  // every email also carries a plain-text version, which spam filters expect
  emails = emails.map((e) => ({ ...e, text: toText(e.html), headers: { "X-Entity-Ref-ID": String(Date.now()) + Math.random().toString(36).slice(2, 8) } }));
  try {
    const r = await fetch("https://api.resend.com/emails/batch", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(emails) });
    if (!r.ok) { console.error("resend", r.status, await r.text()); return res.status(502).json({ ok: false }); }
    return res.status(200).json({ ok: true });
  } catch (e) { console.error(e); return res.status(502).json({ ok: false }); }
};
module.exports._preview = { enquiryEmails, waitlistEmails };
