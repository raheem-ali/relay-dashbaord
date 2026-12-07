/* In-browser demo backend. It mirrors the Laravel API (same paths, rules and errors) and keeps data in localStorage,
   so the dashboard works before the real backend is deployed. Set NEXT_PUBLIC_API_URL to switch to Laravel. */
import { ApiError } from "./errors";
import { NETWORKS } from "./constants";

const KEY = "relay.demo.v2";
const PLANS: Record<string, { name: string; price: number; ws: number; seats: number; ai: number }> = {
  solo: { name: "Solo", price: 19, ws: 1, seats: 1, ai: 100 }, starter: { name: "Starter", price: 79, ws: 5, seats: 3, ai: 500 },
  growth: { name: "Growth", price: 199, ws: 15, seats: 10, ai: 2000 }, scale: { name: "Scale", price: 499, ws: 50, seats: 30, ai: 8000 },
};
type U = { id: number; accountId: number; name: string; email: string; password: string; role: "owner" | "manager" | "editor" };
type A = { id: number; name: string; type: "agency" | "solo"; plan: string };
type W = { id: number; accountId: number; name: string; portal: string; needApproval: boolean; brand: { tone: string; offer: string; audience: string; hashtags: string[]; banned: string[] } };
type P = { id: number; wsId: number; byId: number | null; text: string; networks: string[]; at: number | null; status: string; metrics: { reach: number; likes: number } | null; note: string | null };
type M = { id: number; wsId: number; network: string; who: string; text: string; reply: string; at: number };
type L = { id: number; accountId: number; userId: number | null; action: string; at: number };
interface DB { n: number; users: U[]; accounts: A[]; workspaces: W[]; posts: P[]; messages: M[]; logs: L[]; usage: Record<string, number> }

const H = 3600_000, D = 86_400_000;
const rnd = (n: number) => Math.floor(Math.random() * n);
const code = () => Array.from({ length: 24 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[rnd(36)]).join("");
const month = (a: number) => `${a}:${new Date().toISOString().slice(0, 7)}`;
const at = (days: number, hour: number) => { const x = new Date(Date.now() + days * D); x.setHours(hour, 0, 0, 0); return x.getTime(); };

function seed(): DB {
  const db: DB = { n: 100, users: [], accounts: [{ id: 1, name: "Northwind Agency", type: "agency", plan: "starter" }], workspaces: [], posts: [], messages: [], logs: [], usage: { [month(1)]: 37 } };
  db.users = [
    { id: 1, accountId: 1, name: "Dana Owner", email: "owner@relay.test", password: "password", role: "owner" },
    { id: 2, accountId: 1, name: "Karim Manager", email: "manager@relay.test", password: "password", role: "manager" },
    { id: 3, accountId: 1, name: "Lee Editor", email: "editor@relay.test", password: "password", role: "editor" },
  ];
  const clients: [string, W["brand"]][] = [
    ["Bloom Florist", { tone: "friendly", offer: "Free delivery in town", audience: "Local gift buyers", hashtags: ["flowers", "spring"], banned: ["cheap", "guaranteed"] }],
    ["Fika Coffee", { tone: "friendly", offer: "Second cup half price after 3pm", audience: "Remote workers and students", hashtags: ["coffee", "fika"], banned: ["best coffee in town"] }],
    ["Leaf & Lane", { tone: "professional", offer: "Free repotting this month", audience: "First-time plant owners", hashtags: ["houseplants"], banned: ["miracle"] }],
  ];
  const nets = [["Instagram", "Facebook"], ["LinkedIn"], ["X", "Instagram"], ["TikTok"]];
  clients.forEach(([name, brand], i) => {
    const wsId = i + 1; let id = wsId * 100;
    db.workspaces.push({ id: wsId, accountId: 1, name, portal: code(), needApproval: true, brand });
    for (let d = 6; d >= 1; d--) db.posts.push({ id: id++, wsId, byId: 3, text: `${["Fresh arrivals are in", "A peek behind the counter", "Meet the team", "Weekend plans sorted", "Customer favourite of the week", "Little details we love"][d - 1]} at ${name}. ${brand.offer}.`, networks: nets[d % 4], at: at(-d, 10), status: "published", metrics: { reach: 600 + d * 210 + rnd(300) + name.length * 12, likes: 24 + d * 17 + rnd(40) }, note: null });
    [[1, 9, 2], [2, 12, 2], [3, 17, 1]].forEach(([d, h, by]) => db.posts.push({ id: id++, wsId, byId: by, text: `Coming up at ${name}: ${brand.offer}. Tell a friend!`, networks: nets[d % 4], at: at(d, h), status: "scheduled", metrics: null, note: null }));
    db.posts.push({ id: id++, wsId, byId: 3, text: `New this week at ${name}. Tell us what you think!`, networks: ["Instagram"], at: at(2, 15), status: "pending", metrics: null, note: null });
    db.posts.push({ id: id++, wsId, byId: 3, text: "Draft idea: a behind the scenes photo.", networks: ["Facebook"], at: null, status: "draft", metrics: null, note: null });
    db.posts.push({ id: id++, wsId, byId: 3, text: "Everything must go! Cheap prices!", networks: ["X"], at: at(1, 8), status: "rejected", metrics: null, note: "Off brand: remove the banned word." });
    db.messages.push({ id: wsId * 100 + 1, wsId, network: "Instagram", who: "Amal", text: "Do you deliver on Sundays?", reply: "", at: Date.now() - 3 * H });
    db.messages.push({ id: wsId * 100 + 2, wsId, network: "Facebook", who: "Joe", text: "Is the current offer still on?", reply: "", at: Date.now() - 1 * H });
    db.messages.push({ id: wsId * 100 + 3, wsId, network: "X", who: "Sam", text: "Thanks, it arrived!", reply: "Glad to hear it, Sam!", at: Date.now() - D });
  });
  [[1, "Created the account"], [1, "Invited Karim Manager as manager"], [1, "Invited Lee Editor as editor"], [2, "Updated the brand brain of Bloom Florist"], [3, "Queued a post (pending) for Fika Coffee"]].forEach(([u, a], i) => db.logs.push({ id: i + 1, accountId: 1, userId: u as number, action: a as string, at: Date.now() - (120 - i * 20) * 60000 }));
  return db;
}

function load(): DB {
  if (typeof window === "undefined") return seed();
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* ignore */ }
  const db = seed(); localStorage.setItem(KEY, JSON.stringify(db)); return db;
}
const save = (db: DB) => localStorage.setItem(KEY, JSON.stringify(db));
export const resetDemo = () => { localStorage.removeItem(KEY); localStorage.removeItem("relay.token"); localStorage.removeItem("relay.ws"); };

const err = (s: number, m: string): never => { throw new ApiError(s, m); };
const log = (db: DB, accountId: number, userId: number | null, action: string) => { db.logs.push({ id: ++db.n, accountId, userId, action, at: Date.now() }); };
const tokenFor = (u: U) => btoa(JSON.stringify({ id: u.id }));

function check(text: string, networks: string[], banned: string[]) {
  for (const n of networks) {
    if (!(n in NETWORKS)) err(400, `Unsupported network: ${n}`);
    if (text.length > NETWORKS[n]) err(400, `Too long for ${n} (limit ${NETWORKS[n]} characters)`);
  }
  const lower = text.toLowerCase();
  for (const w of banned) { const x = w.trim(); if (x && lower.includes(x.toLowerCase())) err(400, `Banned word: "${x}"`); }
}
const toPost = (db: DB, p: P) => ({ id: p.id, text: p.text, networks: p.networks, at: p.at, status: p.status, by: db.users.find((u) => u.id === p.byId)?.name ?? null, metrics: p.metrics, note: p.note });
const toWs = (w: W) => ({ id: w.id, name: w.name, portal: w.portal, needApproval: w.needApproval });
const list = (v: unknown): string[] => (Array.isArray(v) ? v : String(v ?? "").split(/[,\n]+/)).map((x) => String(x).trim()).filter(Boolean);

// AI drafting (same templates as the Laravel TemplateAiDriver)
const OPEN: Record<string, string[]> = { friendly: ["Hey there!", "Good news:", "Big smiles today:"], professional: ["Announcement:", "We are pleased to share:", "Update:"], bold: ["Stop scrolling.", "Here it is.", "No excuses:"] };
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function caption(b: W["brand"], idea: string, network: string) {
  const opens = OPEN[b.tone] ?? OPEN.friendly; const parts = [opens[hash(idea) % opens.length], idea.trim().replace(/\.$/, "") + "."];
  if (b.offer) parts.push(`Right now: ${b.offer.replace(/\.$/, "")}.`);
  let text = parts.join(" "); const max = network === "X" ? 2 : network === "LinkedIn" ? 3 : 5;
  const tags = b.hashtags.map((h) => "#" + h.replace(/^#/, "")).slice(0, max); if (tags.length) text += " " + tags.join(" ");
  const lim = NETWORKS[network] ?? 280; return text.length > lim ? text.slice(0, lim - 1).trimEnd() + "…" : text;
}
function reply(b: W["brand"], text: string, who: string) {
  const t = text.toLowerCase(); const has = (...n: string[]) => n.some((x) => t.includes(x)); const offer = b.offer ? ` ${b.offer.replace(/\.$/, "")}.` : ""; const w = who.trim() || "there";
  if (has("deliver", "ship", "arriv", "when")) return `Hi ${w}, thanks for asking! We deliver and will confirm the time once you order.${offer}`;
  if (has("price", "cost", "offer", "discount", "much")) return `Hi ${w}, great question.${offer} Message us the details and we will send an exact price.`;
  if (has("problem", "broken", "late", "wrong", "refund", "bad")) return `Hi ${w}, we are sorry about that. Please send us your order details and a person will fix it today.`;
  return `Hi ${w}, thank you for your message! We will get back to you shortly.${offer}`;
}
function plan(b: W["brand"]) {
  const a = b.audience || "your customers";
  return [["Monday", "Behind the scenes", `Show how things are made for ${a}.`], ["Tuesday", "Customer story", `Share a real result from ${a}.`], ["Wednesday", "Tip or how-to", `One practical tip ${a} can use today.`], ["Thursday", "Product spotlight", "Feature one item in detail."], ["Friday", "Offer reminder", `Remind people: ${b.offer || "this week’s offer"}`], ["Saturday", "Community", "Ask a question and reply to every answer."], ["Sunday", "Week ahead", "Preview what is coming next week."]].map(([day, theme, idea]) => ({ day, theme, idea }));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function demoApi(method: string, rawPath: string, body: unknown, token: string | null): Promise<unknown> {
  await sleep(120 + rnd(160));
  const db = load(); const b = (body ?? {}) as Record<string, any>; const path = rawPath.split("?")[0];
  // The scheduler: publish due posts.
  db.posts.forEach((p) => { if (p.status === "scheduled" && p.at && p.at <= Date.now()) { p.status = "published"; p.metrics = { reach: 300 + rnd(5700), likes: 12 + rnd(470) }; } });
  const m = (re: RegExp) => path.match(re);
  let r: RegExpMatchArray | null;

  // ---- public ----
  if (method === "POST" && path === "/register") {
    const email = String(b.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) err(400, "Enter a valid email address.");
    if (String(b.password ?? "").length < 8) err(400, "Use a password of 8 or more characters.");
    if (!String(b.name ?? "").trim()) err(400, "Enter your name.");
    if (db.users.some((u) => u.email === email)) err(409, "This email is already registered");
    const type = b.type === "solo" ? "solo" : "agency"; const company = String(b.company ?? "").trim() || String(b.name).trim();
    const acc: A = { id: ++db.n, name: company, type, plan: type === "solo" ? "solo" : "starter" }; db.accounts.push(acc);
    const u: U = { id: ++db.n, accountId: acc.id, name: String(b.name).trim(), email, password: b.password, role: "owner" }; db.users.push(u);
    const w: W = { id: ++db.n, accountId: acc.id, name: company, portal: code(), needApproval: true, brand: { tone: "friendly", offer: "", audience: "", hashtags: [], banned: [] } }; db.workspaces.push(w);
    db.posts.push({ id: ++db.n, wsId: w.id, byId: u.id, text: "Welcome to our new page. Follow along for news and offers.", networks: ["Instagram", "Facebook"], at: at(1, 9), status: "scheduled", metrics: null, note: null }, { id: ++db.n, wsId: w.id, byId: u.id, text: "Behind the scenes this week. Tell us what you want to see next.", networks: ["LinkedIn"], at: at(2, 11), status: "pending", metrics: null, note: null });
    db.messages.push({ id: ++db.n, wsId: w.id, network: "Instagram", who: "Amal", text: "Do you deliver on Sundays?", reply: "", at: Date.now() - 3 * H });
    log(db, acc.id, u.id, "Created the account"); save(db); return { token: tokenFor(u) };
  }
  if (method === "POST" && path === "/login") {
    const u = db.users.find((x) => x.email === String(b.email ?? "").trim().toLowerCase());
    if (!u || u.password !== b.password) err(401, "Wrong email or password"); return { token: tokenFor(u!) };
  }
  if (method === "GET" && (r = m(/^\/portal\/([\w-]+)$/))) {
    const w = db.workspaces.find((x) => x.portal === r![1]) ?? err(404, "Not found");
    return { name: w.name, posts: db.posts.filter((p) => p.wsId === w.id && p.status === "pending").sort((a, c) => (a.at ?? 0) - (c.at ?? 0)).map((p) => toPost(db, p)) };
  }
  if (method === "POST" && (r = m(/^\/portal\/([\w-]+)\/(\d+)$/))) {
    const w = db.workspaces.find((x) => x.portal === r![1]) ?? err(404, "Not found");
    const p = db.posts.find((x) => x.id === +r![2] && x.wsId === w.id && x.status === "pending") ?? err(404, "Not found");
    p.status = b.approve ? "scheduled" : "rejected"; p.note = b.approve ? null : String(b.note ?? "") || null;
    log(db, w.accountId, null, `${b.approve ? "Approved" : "Rejected"} a post for ${w.name} from the client link`); save(db); return { ok: true };
  }

  // ---- signed in ----
  let uid = 0; try { uid = JSON.parse(atob(token ?? "")).id; } catch { /* ignore */ }
  const user = db.users.find((x) => x.id === uid) ?? err(401, "Please sign in again");
  const acc = db.accounts.find((a) => a.id === user.accountId)!; const plan_ = PLANS[acc.plan];
  const need = (...roles: string[]) => { if (!roles.includes(user.role)) err(403, "Your role cannot do this"); };
  const ws = (id: string | number) => db.workspaces.find((w) => w.id === +id && w.accountId === acc.id) ?? err(404, "Not found");
  const post = (id: string) => { const p = db.posts.find((x) => x.id === +id); const w = p && db.workspaces.find((x) => x.id === p.wsId && x.accountId === acc.id); return p && w ? { p, w } : err(404, "Not found"); };
  const credit = () => { const k = month(acc.id); if ((db.usage[k] ?? 0) >= plan_.ai) err(402, "AI credits used up for this month. Upgrade your plan."); db.usage[k] = (db.usage[k] ?? 0) + 1; return db.usage[k]; };

  if (method === "GET" && path === "/me") {
    const queue = db.posts.filter((p) => ["scheduled", "pending"].includes(p.status) && db.workspaces.find((w) => w.id === p.wsId)?.accountId === acc.id).length;
    return { user: { id: user.id, name: user.name, email: user.email }, role: user.role, account: { id: acc.id, name: acc.name, type: acc.type }, plan: { key: acc.plan, ...plan_ }, plans: Object.entries(PLANS).map(([key, p]) => ({ key, ...p })), aiUsed: db.usage[month(acc.id)] ?? 0, usage: { workspaces: db.workspaces.filter((w) => w.accountId === acc.id).length, seats: db.users.filter((u) => u.accountId === acc.id).length, queue, queueLimit: 500 }, workspaces: db.workspaces.filter((w) => w.accountId === acc.id).map(toWs) };
  }
  if (method === "POST" && path === "/logout") return { ok: true };
  if (method === "POST" && path === "/account/password") {
    if (b.current !== user.password) err(400, "Your current password is not correct"); if (String(b.password ?? "").length < 8) err(400, "Use a password of 8 or more characters.");
    user.password = b.password; log(db, acc.id, user.id, "Changed their password"); save(db); return { ok: true };
  }
  if (method === "POST" && path === "/account/plan") {
    need("owner"); const np = PLANS[b.plan]; if (!np) err(400, "Unknown plan");
    if (db.workspaces.filter((w) => w.accountId === acc.id).length > np.ws || db.users.filter((u) => u.accountId === acc.id).length > np.seats) err(400, "Remove extra workspaces or members before downgrading.");
    acc.plan = b.plan; log(db, acc.id, user.id, `Changed plan to ${np.name}`); save(db); return { ok: true, note: "Plan changed. Billing is not connected yet, so nothing was charged." };
  }
  if (method === "GET" && path === "/team") return db.users.filter((u) => u.accountId === acc.id).map(({ id, name, email, role }) => ({ id, name, email, role }));
  if (method === "POST" && path === "/team") {
    need("owner"); if (db.users.filter((u) => u.accountId === acc.id).length >= plan_.seats) err(402, "Seat limit reached. Upgrade your plan.");
    const email = String(b.email ?? "").trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !String(b.name ?? "").trim()) err(400, "Enter a name and a valid email.");
    if (!["manager", "editor"].includes(b.role)) err(400, "Choose manager or editor."); if (db.users.some((u) => u.email === email)) err(409, "This email is already registered");
    const temp = code().slice(0, 10); db.users.push({ id: ++db.n, accountId: acc.id, name: String(b.name).trim(), email, password: temp, role: b.role });
    log(db, acc.id, user.id, `Invited ${String(b.name).trim()} as ${b.role}`); save(db); return { tempPassword: temp };
  }
  if (method === "DELETE" && (r = m(/^\/team\/(\d+)$/))) {
    need("owner"); const t = db.users.find((u) => u.id === +r![1] && u.accountId === acc.id) ?? err(404, "Not found"); if (t.id === user.id) err(400, "You cannot remove yourself");
    db.users = db.users.filter((u) => u.id !== t.id); log(db, acc.id, user.id, `Removed ${t.name} from the team`); save(db); return { ok: true };
  }
  if (method === "GET" && path === "/audit") { need("owner", "manager"); return db.logs.filter((l) => l.accountId === acc.id).sort((a, c) => c.id - a.id).slice(0, 100).map((l) => ({ id: l.id, user: db.users.find((u) => u.id === l.userId)?.name ?? "Client", action: l.action, at: l.at })); }
  if (method === "POST" && path === "/workspaces") {
    need("owner", "manager"); if (db.workspaces.filter((w) => w.accountId === acc.id).length >= plan_.ws) err(402, "Workspace limit reached. Upgrade your plan.");
    if (!String(b.name ?? "").trim()) err(400, "Enter a client name.");
    const w: W = { id: ++db.n, accountId: acc.id, name: String(b.name).trim(), portal: code(), needApproval: true, brand: { tone: "friendly", offer: "", audience: "", hashtags: [], banned: [] } };
    db.workspaces.push(w); log(db, acc.id, user.id, `Added client workspace ${w.name}`); save(db); return { id: w.id };
  }
  if ((r = m(/^\/ws\/(\d+)\/brand$/))) {
    const w = ws(r[1]);
    if (method === "GET") return { ...w.brand, needApproval: w.needApproval };
    if (method === "PUT") { need("owner", "manager"); w.brand = { tone: ["friendly", "professional", "bold"].includes(b.tone) ? b.tone : "friendly", offer: String(b.offer ?? "").trim(), audience: String(b.audience ?? "").trim(), hashtags: list(b.hashtags), banned: list(b.banned) }; if (typeof b.needApproval === "boolean") w.needApproval = b.needApproval; log(db, acc.id, user.id, `Updated the brand brain of ${w.name}`); save(db); return { ok: true }; }
  }
  if ((r = m(/^\/ws\/(\d+)\/posts$/))) {
    const w = ws(r[1]);
    if (method === "GET") return db.posts.filter((p) => p.wsId === w.id).sort((a, c) => (a.at ?? Infinity) - (c.at ?? Infinity)).map((p) => toPost(db, p));
    if (method === "POST") {
      const text = String(b.text ?? "").trim(); const networks: string[] = Array.isArray(b.networks) ? b.networks : []; const draft = !!b.draft;
      if (!text || !networks.length) err(400, "Write some text and choose a network."); if (!draft && !b.at) err(400, "Choose a time to publish");
      check(text, networks, w.brand.banned);
      if (!draft && db.posts.filter((p) => ["scheduled", "pending"].includes(p.status) && db.workspaces.find((x) => x.id === p.wsId)?.accountId === acc.id).length >= 500) err(402, "Queue limit reached");
      const status = draft ? "draft" : w.needApproval && user.role === "editor" ? "pending" : "scheduled";
      const p: P = { id: ++db.n, wsId: w.id, byId: user.id, text, networks, at: b.at ?? null, status, metrics: null, note: null }; db.posts.push(p);
      log(db, acc.id, user.id, `${status === "draft" ? "Saved a draft" : `Queued a post (${status})`} for ${w.name}`); save(db); return { id: p.id, status };
    }
  }
  if (method === "POST" && (r = m(/^\/posts\/(\d+)\/decide$/))) {
    need("owner", "manager"); const { p, w } = post(r[1]); if (p.status !== "pending") err(409, "Only pending posts can be approved or rejected");
    p.status = b.approve ? "scheduled" : "rejected"; p.note = b.approve ? null : String(b.note ?? "") || null;
    log(db, acc.id, user.id, `${b.approve ? "Approved" : "Rejected"} a post for ${w.name}`); save(db); return { ok: true };
  }
  if (method === "DELETE" && (r = m(/^\/posts\/(\d+)$/))) { need("owner", "manager"); const { p, w } = post(r[1]); db.posts = db.posts.filter((x) => x.id !== p.id); log(db, acc.id, user.id, `Deleted a post for ${w.name}`); save(db); return { ok: true }; }
  if ((r = m(/^\/ws\/(\d+)\/inbox$/)) && method === "GET") { const w = ws(r[1]); return db.messages.filter((x) => x.wsId === w.id).sort((a, c) => c.at - a.at); }
  if (method === "POST" && (r = m(/^\/ws\/(\d+)\/inbox\/simulate$/))) {
    const w = ws(r[1]); const names = ["Amal", "Joe", "Sam", "Priya", "Leo", "Mina"]; const texts = ["Do you deliver on Sundays?", "How much is the current offer?", "My order arrived late, what can you do?", "Love this! Where can I buy it?", "Can I change my booking to Friday?"];
    db.messages.push({ id: ++db.n, wsId: w.id, network: Object.keys(NETWORKS)[rnd(5)], who: names[rnd(6)], text: texts[rnd(5)], reply: "", at: Date.now() }); save(db); return { ok: true };
  }
  if (method === "POST" && (r = m(/^\/messages\/(\d+)\/reply$/))) {
    const msg = db.messages.find((x) => x.id === +r![1]); const w = msg && db.workspaces.find((x) => x.id === msg.wsId && x.accountId === acc.id); if (!msg || !w) err(404, "Not found");
    if (!String(b.text ?? "").trim()) err(400, "Write a reply first."); msg!.reply = String(b.text).trim(); log(db, acc.id, user.id, `Replied to ${msg!.who} for ${w!.name}`); save(db); return { ok: true };
  }
  if (method === "POST" && path.startsWith("/ai/")) {
    const w = ws(b.ws); const used = credit(); save(db);
    if (path === "/ai/caption") return { result: caption(w.brand, String(b.idea ?? ""), b.network ?? "Instagram"), aiUsed: used };
    if (path === "/ai/reply") return { result: reply(w.brand, String(b.text ?? ""), String(b.who ?? "")), aiUsed: used };
    if (path === "/ai/plan") return { result: plan(w.brand), aiUsed: used };
    if (path === "/ai/seo") { const t = String(b.idea ?? "your service"); return { result: { title: `${t[0].toUpperCase()}${t.slice(1)}: a practical guide`, outline: ["Why it matters", "What to look for", "Step-by-step", "Common mistakes", "Next steps"], keywords: [t.toLowerCase(), `${t.toLowerCase()} near me`, `best ${t.toLowerCase()}`] }, aiUsed: used }; }
  }
  if (method === "GET" && (r = m(/^\/ws\/(\d+)\/report$/))) {
    need("owner", "manager"); const w = ws(r[1]); const ps = db.posts.filter((p) => p.wsId === w.id); const pub = ps.filter((p) => p.status === "published"); const ms = db.messages.filter((x) => x.wsId === w.id);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * D); const key = d.toDateString(); const set = pub.filter((p) => p.at && new Date(p.at).toDateString() === key); return { date: d.toISOString().slice(0, 10), published: set.length, reach: set.reduce((s, p) => s + (p.metrics?.reach ?? 0), 0) }; });
    return { published: pub.length, scheduled: ps.filter((p) => p.status === "scheduled").length, pending: ps.filter((p) => p.status === "pending").length, reach: pub.reduce((s, p) => s + (p.metrics?.reach ?? 0), 0), likes: pub.reduce((s, p) => s + (p.metrics?.likes ?? 0), 0), messages: ms.length, replied: ms.filter((x) => x.reply).length, days };
  }
  return err(404, "Not found");
}
