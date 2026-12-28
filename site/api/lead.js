// Saves a website enquiry to the shared CRM (Nyvolz lead service).
const SOURCE = "newshipped.com";
const FIELDS = [];
const HOSTS = ["newshipped.com", "www.newshipped.com"];

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "POST only" });
  }
  const origin = String(req.headers.origin || "");
  if (origin && !HOSTS.some((h) => origin === `https://${h}`) && !origin.endsWith(".vercel.app")) {
    return res.status(403).json({ error: "Not allowed" });
  }
  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (body.website) return res.status(200).json({ ok: true }); // honeypot

  const email = String(body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return res.status(400).json({ error: "Valid email required" });
  }
  // The CRM keeps tags of up to 100 characters, ten at most, so long answers are split.
  const tags = [];
  for (const field of FIELDS) {
    const text = String(body[field] || "").replace(/\s+/g, " ").trim().slice(0, 240);
    for (let i = 0; i < text.length && tags.length < 9; i += 80) tags.push(`${field}: ${text.slice(i, i + 80)}`);
  }
  const lead = { email, source: SOURCE, tags };
  const name = String(body.name || "").trim().slice(0, 200);
  if (name) lead.name = name;
  try {
    const r = await fetch("https://api.nyvolz.com/api/v1/public/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return res.status(502).json({ error: "Not saved" });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ error: "Not saved" });
  }
}
