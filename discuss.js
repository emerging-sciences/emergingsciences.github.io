// Emerging Sciences — Study Discussion (students ask with photo / text / voice, others answer)
// Uses the SAME Firebase project, Google sign-in and ADMIN_UIDS as comments.js. Free Spark plan.
import { auth, db, ADMIN_UIDS } from "./comments.js";
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, doc, query, orderBy, limit, startAfter, getDocs, getDoc, setDoc, updateDoc, deleteDoc,
  writeBatch, serverTimestamp, arrayUnion, arrayRemove, getCountFromServer }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const EXAMS = ["IIT JAM", "CUET PG", "TIFR", "GATE", "CSIR NET", "Other"];
const MAXT = 1000;          // max characters in a question / answer
const PAGE = 15;            // questions per page
const HIDE_AT = 3;          // a post reported by this many different people is hidden
const GAP = 20000;          // 20 s between posts (rules enforce the same on the server)
const IMG_LIM = 200000;     // ~150 KB image after compression (rules allow up to 230000)
const LINK_RE = /(http|www\.|t\.me|bit\.ly|\.com|\.xyz)/i;

const $ = (s) => document.querySelector(s);
let me = null, isOwner = false;
let items = [], lastDoc = null, more = false, loading = true;
let filter = "All", onlyUnsolved = false;
const open = new Set(), threads = new Map(), comps = new Map();
let lastPostAt = 0;

/* ---------- tiny helpers ---------- */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
  return e;
}
let toastT = null;
function toast(msg) {
  let t = $("#ds-toast");
  if (!t) { t = h("div", { id: "ds-toast", class: "ds-toast" }); document.body.append(t); }
  t.textContent = msg; t.style.display = "block";
  clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = "none"; }, 4200);
}
function ms(ts) { return ts && ts.toMillis ? ts.toMillis() : Date.now(); }
function ago(ts) {
  const s = Math.max(0, (Date.now() - ms(ts)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + " min ago";
  if (s < 86400) return Math.floor(s / 3600) + " h ago";
  if (s < 86400 * 30) return Math.floor(s / 86400) + " d ago";
  return new Date(ms(ts)).toLocaleDateString();
}
const isImg = (s) => typeof s === "string" && s.indexOf("data:image/") === 0;
const owner = (uid) => ADMIN_UIDS.indexOf(uid) !== -1;
const reports = (x) => (x.reportedBy || []).length;

/* ---------- math (KaTeX loads only if a post contains $...$) ---------- */
let katexP = null;
function loadKatex() {
  if (katexP) return katexP;
  const base = "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/";
  katexP = new Promise((res) => {
    const l = h("link", { rel: "stylesheet", href: base + "katex.min.css" }); document.head.append(l);
    const s = h("script", { src: base + "katex.min.js" });
    s.onload = () => { const a = h("script", { src: base + "contrib/auto-render.min.js" }); a.onload = () => res(true); a.onerror = () => res(false); document.head.append(a); };
    s.onerror = () => res(false); document.head.append(s);
  });
  return katexP;
}
async function typeset(node) {
  if (!/\$|\\\(/.test(node.textContent || "")) return;
  if (await loadKatex() && window.renderMathInElement) {
    try { window.renderMathInElement(node, { throwOnError: false, delimiters: [
      { left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }, { left: "\\(", right: "\\)", display: false }] }); } catch (e) {}
  }
}

/* ---------- photo: shrink on the phone before upload ---------- */
async function compress(file) {
  if (!/^image\//.test(file.type)) throw new Error("Please choose an image file.");
  let src, w, hh;
  try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); w = src.width; hh = src.height; }
  catch (e) {
    src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Could not read this image.")); i.src = URL.createObjectURL(file); });
    w = src.naturalWidth; hh = src.naturalHeight;
  }
  let max = 1100, q = 0.7;
  for (let i = 0; i < 10; i++) {
    const k = Math.min(1, max / Math.max(w, hh));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k));
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/jpeg", q);
    if (url.length <= IMG_LIM) return url;
    if (q > 0.45) q -= 0.08; else max = Math.round(max * 0.8);
  }
  throw new Error("This photo is too big. Try a smaller or closer photo.");
}

/* ---------- voice typing (browser built-in, nothing is recorded or stored) ---------- */
function voice(btn, ta, langSel) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { btn.style.display = "none"; langSel.style.display = "none"; return; }
  let rec = null, on = false;
  btn.addEventListener("click", () => {
    if (on) { try { rec.stop(); } catch (e) {} return; }
    rec = new SR(); rec.lang = langSel.value; rec.interimResults = true; rec.continuous = true;
    const base = ta.value + (ta.value && !/\s$/.test(ta.value) ? " " : "");
    rec.onresult = (e) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; ta.value = (base + t).slice(0, MAXT); ta.dispatchEvent(new Event("input")); };
    rec.onerror = (e) => { toast(e.error === "not-allowed" ? "Please allow the microphone to use voice typing." : "Voice typing stopped."); };
    rec.onend = () => { on = false; btn.classList.remove("rec"); btn.textContent = "🎤 Voice"; };
    try { rec.start(); on = true; btn.classList.add("rec"); btn.textContent = "⏹ Stop"; } catch (e) { toast("Voice typing could not start."); }
  });
}

/* ---------- composer (used for questions and for answers) ---------- */
function composer(o) {
  const st = { img: "", busy: false };
  const ta = h("textarea", { rows: o.meta ? 4 : 3, maxlength: MAXT, placeholder: o.placeholder });
  const cnt = h("span", { class: "ds-cnt", text: "0/" + MAXT });
  ta.addEventListener("input", () => { cnt.textContent = ta.value.length + "/" + MAXT; });
  const file = h("input", { type: "file", accept: "image/*", hidden: true });
  const prev = h("div", { class: "ds-prev" });
  const showPrev = () => {
    prev.replaceChildren(); if (!st.img) return;
    prev.append(h("img", { src: st.img, class: "ds-pimg", alt: "preview" }),
      h("button", { type: "button", class: "ds-btn sm", text: "✕ Remove", onclick: () => { st.img = ""; showPrev(); } }),
      h("small", { text: " " + Math.round(st.img.length * 0.75 / 1024) + " KB" }));
  };
  const photo = h("button", { type: "button", class: "ds-btn", text: "📷 Photo", onclick: () => file.click() });
  file.addEventListener("change", async () => {
    const f = file.files[0]; file.value = ""; if (!f) return;
    photo.disabled = true;
    try { st.img = await compress(f); showPrev(); } catch (e) { toast(e.message); } finally { photo.disabled = false; }
  });
  const lang = h("select", { class: "ds-sel sm", title: "Voice language" },
    h("option", { value: "hi-IN", text: "हिन्दी" }), h("option", { value: "en-IN", text: "English" }));
  const mic = h("button", { type: "button", class: "ds-btn", text: "🎤 Voice" });
  voice(mic, ta, lang);
  let exam, topic;
  const meta = o.meta ? h("div", { class: "ds-meta" },
    (exam = h("select", { class: "ds-sel" }, EXAMS.map((x) => h("option", { value: x, text: x })))),
    (topic = h("input", { type: "text", maxlength: 60, placeholder: "Topic (optional) e.g. Real Analysis", class: "ds-in" }))) : null;
  const send = h("button", { type: "button", class: "ds-btn pri", text: o.label });
  send.addEventListener("click", async () => {
    if (st.busy) return;
    const text = ta.value.trim();
    if (!text && !st.img) return toast("Write something or add a photo first.");
    if (LINK_RE.test(text) || (topic && LINK_RE.test(topic.value))) return toast("Links are not allowed here. Please type the question itself.");
    const wait = GAP - (Date.now() - lastPostAt);
    if (wait > 0) return toast("Please wait " + Math.ceil(wait / 1000) + " seconds before the next post.");
    st.busy = true; send.disabled = true; send.textContent = "Posting…";
    try {
      await o.onSubmit({ text, image: st.img, exam: exam ? exam.value : "", topic: topic ? topic.value.trim() : "" });
      lastPostAt = Date.now(); ta.value = ""; cnt.textContent = "0/" + MAXT; st.img = ""; showPrev(); if (topic) topic.value = "";
    } catch (e) {
      toast(e && e.code === "permission-denied"
        ? "Could not post. Wait 20 seconds between posts, avoid links, keep the photo small. If this keeps happening you may have been blocked."
        : "Could not post. Check your internet and try again.");
    } finally { st.busy = false; send.disabled = false; send.textContent = o.label; }
  });
  return h("div", { class: "ds-comp" }, meta, ta,
    h("div", { class: "ds-row" }, cnt, h("span", { class: "ds-tip", text: "Math: type $x^2+1$" })),
    prev, file,
    h("div", { class: "ds-row wrap" }, photo, mic, lang, h("span", { class: "grow" }), send));
}

/* ---------- Firestore actions ---------- */
function author() { return { uid: me.uid, name: (me.displayName || "Student").slice(0, 60), photo: (me.photoURL || "").slice(0, 400) }; }

async function postQuestion(d) {
  const qref = doc(collection(db, "discussQ"));
  const b = writeBatch(db);
  b.set(doc(db, "discussUsers", me.uid), { last: serverTimestamp() });
  b.set(qref, Object.assign(author(), { text: d.text, image: d.image || "", exam: d.exam || "Other", topic: d.topic || "",
    ts: serverTimestamp(), solved: false, best: "", hidden: false, reportedBy: [] }));
  await b.commit();
  await loadMore(true);
  toast("Question posted ✔");
}
async function postAnswer(qid, d) {
  const q = items.find((x) => x.id === qid) || { id: qid };
  const aref = doc(collection(db, "discussQ", q.id, "answers"));
  const b = writeBatch(db);
  b.set(doc(db, "discussUsers", me.uid), { last: serverTimestamp() });
  b.set(aref, Object.assign(author(), { text: d.text, image: d.image || "", ts: serverTimestamp(), likedBy: [], reportedBy: [] }));
  await b.commit();
  await loadThread(q.id);
  q._n = (threads.get(q.id) || []).length;
  render();
}
async function loadThread(id) {
  const snap = await getDocs(query(collection(db, "discussQ", id, "answers"), orderBy("ts", "asc"), limit(100)));
  threads.set(id, snap.docs.map((d) => Object.assign({ id: d.id }, d.data())));
}
async function loadMore(reset) {
  if (reset) { items = []; lastDoc = null; more = false; }
  loading = true; render();
  try {
    const qs = [orderBy("ts", "desc"), limit(PAGE)];
    if (lastDoc) qs.push(startAfter(lastDoc));
    const snap = await getDocs(query(collection(db, "discussQ"), ...qs));
    snap.docs.forEach((d) => items.push(Object.assign({ id: d.id }, d.data())));
    if (snap.docs.length) lastDoc = snap.docs[snap.docs.length - 1];
    more = snap.docs.length === PAGE;
  } catch (e) { toast("Could not load questions. Check your internet."); }
  loading = false; render();
}
const needLogin = () => { if (!me) { toast("Please sign in with Google first."); return true; } return false; };

async function report(ref, x) {
  if (needLogin()) return;
  if ((x.reportedBy || []).indexOf(me.uid) !== -1) return toast("You already reported this.");
  try { await updateDoc(ref, { reportedBy: arrayUnion(me.uid) }); x.reportedBy = (x.reportedBy || []).concat(me.uid); toast("Thanks, reported."); render(); }
  catch (e) { toast("Could not report right now."); }
}
async function delQuestion(q) {
  if (!confirm("Delete this question and all its answers?")) return;
  try {
    const snap = await getDocs(query(collection(db, "discussQ", q.id, "answers"), limit(400)));
    for (const d of snap.docs) await deleteDoc(d.ref);
    await deleteDoc(doc(db, "discussQ", q.id));
    items = items.filter((x) => x.id !== q.id); threads.delete(q.id); render(); toast("Deleted.");
  } catch (e) { toast("Could not delete."); }
}
async function delAnswer(q, a) {
  if (!confirm("Delete this answer?")) return;
  try {
    await deleteDoc(doc(db, "discussQ", q.id, "answers", a.id));
    if (q.best === a.id && (isOwner || q.uid === me.uid)) { await updateDoc(doc(db, "discussQ", q.id), { solved: false, best: "" }); q.solved = false; q.best = ""; }
    await loadThread(q.id); q._n = threads.get(q.id).length; render();
  } catch (e) { toast("Could not delete."); }
}
async function markBest(q, a) {
  const on = q.best !== a.id;
  try { await updateDoc(doc(db, "discussQ", q.id), { solved: on, best: on ? a.id : "" }); q.solved = on; q.best = on ? a.id : ""; render(); }
  catch (e) { toast("Could not update."); }
}
async function like(q, a) {
  if (needLogin()) return;
  const ref = doc(db, "discussQ", q.id, "answers", a.id), had = (a.likedBy || []).indexOf(me.uid) !== -1;
  try {
    await updateDoc(ref, { likedBy: had ? arrayRemove(me.uid) : arrayUnion(me.uid) });
    a.likedBy = had ? a.likedBy.filter((u) => u !== me.uid) : (a.likedBy || []).concat(me.uid); render();
  } catch (e) { toast("Could not update."); }
}
async function hideQ(q) {
  try { await updateDoc(doc(db, "discussQ", q.id), { hidden: !q.hidden }); q.hidden = !q.hidden; render(); } catch (e) { toast("Could not update."); }
}
async function ban(uid, name) {
  if (!confirm("Block " + (name || "this user") + " from posting? (Undo: delete their document in Firestore > discussBans.)")) return;
  try { await setDoc(doc(db, "discussBans", uid), { by: me.uid, ts: serverTimestamp() }); toast("User blocked."); } catch (e) { toast("Could not block."); }
}

/* ---------- drawing ---------- */
function avatar(x) {
  return x.photo ? h("img", { class: "ds-av", src: x.photo, alt: "", referrerpolicy: "no-referrer" })
    : h("div", { class: "ds-av", text: ((x.name || "S")[0] || "S").toUpperCase() });
}
function who(x) {
  return h("span", { class: "ds-name" }, x.name || "Student", owner(x.uid) ? h("span", { class: "ds-owner", text: "✔ Owner" }) : null);
}
function zoom(src) { const lb = $("#ds-lb"); lb.querySelector("img").src = src; lb.style.display = "flex"; }

function aCard(q, a) {
  const best = q.best === a.id, liked = me && (a.likedBy || []).indexOf(me.uid) !== -1;
  const aref = doc(db, "discussQ", q.id, "answers", a.id);
  const canDel = me && (isOwner || a.uid === me.uid || q.uid === me.uid);
  const canBest = me && (isOwner || q.uid === me.uid);
  const reported = reports(a) >= HIDE_AT;
  return h("div", { class: "ds-ans" + (best ? " best" : "") },
    h("div", { class: "ds-head" }, avatar(a), h("div", null, who(a), h("div", { class: "ds-sub", text: ago(a.ts) })),
      best ? h("span", { class: "ds-solved", text: "✔ Best answer" }) : null,
      isOwner && reported ? h("span", { class: "ds-flag", text: "Reported" }) : null),
    a.text ? h("div", { class: "ds-txt", text: a.text }) : null,
    isImg(a.image) ? h("img", { class: "ds-img", src: a.image, alt: "answer photo", onclick: () => zoom(a.image) }) : null,
    h("div", { class: "ds-acts" },
      h("button", { class: "ds-link" + (liked ? " on" : ""), text: "👍 Helpful " + (a.likedBy || []).length, onclick: () => like(q, a) }),
      canBest ? h("button", { class: "ds-link", text: best ? "Unmark best" : "✔ Mark best answer", onclick: () => markBest(q, a) }) : null,
      h("button", { class: "ds-link", text: "⚑ Report", onclick: () => report(aref, a) }),
      canDel ? h("button", { class: "ds-link", text: "Delete", onclick: () => delAnswer(q, a) }) : null,
      isOwner && a.uid !== me.uid ? h("button", { class: "ds-link", text: "Block user", onclick: () => ban(a.uid, a.name) }) : null));
}

function thread(q) {
  const box = h("div", { class: "ds-thread" });
  const list = threads.get(q.id);
  if (!list) { box.append(h("div", { class: "ds-sub", text: "Loading answers…" })); return box; }
  const sorted = list.slice().sort((x, y) => (y.id === q.best) - (x.id === q.best));
  const vis = sorted.filter((a) => isOwner || reports(a) < HIDE_AT);
  if (!vis.length) box.append(h("div", { class: "ds-sub", text: "No answers yet. Can you help?" }));
  vis.forEach((a) => box.append(aCard(q, a)));
  if (me) {
    let c = comps.get(q.id);
    if (!c) { c = composer({ placeholder: "Write your answer or hint…", label: "Post answer", onSubmit: (d) => postAnswer(q.id, d) }); comps.set(q.id, c); }
    box.append(c);
  }
  else box.append(h("div", { class: "ds-sub", text: "Sign in with Google to answer." }));
  return box;
}

function qCard(q) {
  const ref = doc(db, "discussQ", q.id);
  const isOpen = open.has(q.id);
  const canDel = me && (isOwner || q.uid === me.uid);
  const card = h("div", { class: "ds-card" + (q.hidden ? " hid" : "") },
    h("div", { class: "ds-head" }, avatar(q), h("div", null, who(q), h("div", { class: "ds-sub", text: ago(q.ts) })),
      q.solved ? h("span", { class: "ds-solved", text: "✔ Solved" }) : null,
      isOwner && q.hidden ? h("span", { class: "ds-flag", text: "Hidden" }) : (isOwner && reports(q) >= HIDE_AT ? h("span", { class: "ds-flag", text: "Reported" }) : null)),
    h("div", { class: "ds-tags" }, h("span", { class: "ds-chip sm", text: q.exam || "Other" }), q.topic ? h("span", { class: "ds-chip sm ghost", text: q.topic }) : null),
    q.text ? h("div", { class: "ds-txt", text: q.text }) : null,
    isImg(q.image) ? h("img", { class: "ds-img", src: q.image, alt: "question photo", onclick: () => zoom(q.image) }) : null,
    h("div", { class: "ds-acts" },
      h("button", { class: "ds-btn sm", "data-qn": q.id, text: "💬 " + (isOpen ? "Hide answers" : "Answers" + (q._n != null ? " (" + q._n + ")" : "")),
        onclick: async () => { if (isOpen) { open.delete(q.id); render(); } else { open.add(q.id); render(); if (!threads.has(q.id)) { try { await loadThread(q.id); q._n = threads.get(q.id).length; } catch (e) { toast("Could not load answers."); open.delete(q.id); } render(); } } } }),
      h("button", { class: "ds-link", text: "🔗 Copy link", onclick: () => { const u = location.origin + location.pathname + "#q=" + q.id; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast("Link copied"), () => toast(u)); } }),
      h("button", { class: "ds-link", text: "⚑ Report", onclick: () => report(ref, q) }),
      canDel ? h("button", { class: "ds-link", text: "Delete", onclick: () => delQuestion(q) }) : null,
      isOwner ? h("button", { class: "ds-link", text: q.hidden ? "Unhide" : "Hide", onclick: () => hideQ(q) }) : null,
      isOwner && q.uid !== me.uid ? h("button", { class: "ds-link", text: "Block user", onclick: () => ban(q.uid, q.name) }) : null),
    isOpen ? thread(q) : null);
  return card;
}

const visible = (q) => (isOwner || (!q.hidden && reports(q) < HIDE_AT)) && (filter === "All" || q.exam === filter) && (!onlyUnsolved || !q.solved);

let countRun = 0;
async function fillCounts(vis) {
  const run = ++countRun;
  for (const q of vis) {
    if (run !== countRun) return;
    if (q._n != null) continue;
    try {
      const s = await getCountFromServer(collection(db, "discussQ", q.id, "answers"));
      q._n = s.data().count;
      const b = document.querySelector('[data-qn="' + q.id + '"]');
      if (b && !open.has(q.id)) b.textContent = "💬 Answers (" + q._n + ")";
    } catch (e) { return; }
  }
}
function render() {
  const box = $("#ds-list"); if (!box) return;
  box.replaceChildren();
  const vis = items.filter(visible);
  if (!vis.length) box.append(h("div", { class: "ds-empty", text: loading ? "Loading…" : "No questions here yet. Be the first to ask!" }));
  vis.forEach((q) => box.append(qCard(q)));
  $("#ds-more").style.display = more && !loading ? "block" : "none";
  typeset(box); fillCounts(vis);
}

/* ---------- page shell ---------- */
function drawMe() {
  const bar = $("#ds-me"); bar.replaceChildren();
  if (!me) {
    bar.append(h("span", { class: "ds-sub", text: "Anyone can read. Sign in with Google to ask or answer." }),
      h("button", { class: "ds-btn pri", text: "Sign in with Google", onclick: () => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => toast(e && e.code === "auth/popup-closed-by-user" ? "Sign-in cancelled." : "Sign-in failed. If you opened this inside another app, open it in Chrome.")) }));
  } else {
    bar.append(avatar({ photo: me.photoURL, name: me.displayName }), h("span", { class: "ds-name", text: me.displayName || "Student" }));
    if (isOwner) bar.append(h("span", { class: "ds-owner", text: "✔ Owner" }));
    bar.append(h("span", { class: "grow" }), h("button", { class: "ds-btn sm", text: "Sign out", onclick: () => signOut(auth) }));
  }
  const qb = $("#ds-ask"); qb.replaceChildren();
  qb.append(me ? composer({ meta: true, placeholder: "Type your question, or use 📷 Photo / 🎤 Voice…", label: "Post question", onSubmit: postQuestion })
    : h("div", { class: "ds-sub", text: "Sign in above to post a question with photo, text or voice." }));
}
function drawFilters() {
  const f = $("#ds-filters"); f.replaceChildren();
  ["All"].concat(EXAMS).forEach((x) => f.append(h("button", { class: "ds-chip" + (filter === x ? " on" : ""), text: x, onclick: () => { filter = x; drawFilters(); render(); } })));
  f.append(h("button", { class: "ds-chip" + (onlyUnsolved ? " on" : ""), text: "Unsolved only", onclick: () => { onlyUnsolved = !onlyUnsolved; drawFilters(); render(); } }));
}
async function openFromHash() {
  const m = /^#q=([A-Za-z0-9]+)$/.exec(location.hash); if (!m) return;
  try {
    let q = items.find((x) => x.id === m[1]);
    if (!q) { const s = await getDoc(doc(db, "discussQ", m[1])); if (!s.exists()) return toast("This question was removed."); q = Object.assign({ id: s.id }, s.data()); items.unshift(q); }
    open.add(q.id); await loadThread(q.id); q._n = threads.get(q.id).length; render();
    setTimeout(() => { const b = document.querySelector('[data-qn="' + q.id + '"]'); if (b) b.scrollIntoView({ block: "center" }); }, 50);
  } catch (e) {}
}
async function start() {
  $("#ds-lb").addEventListener("click", () => { $("#ds-lb").style.display = "none"; });
  $("#ds-more").addEventListener("click", () => loadMore(false));
  drawFilters(); drawMe();
  onAuthStateChanged(auth, (u) => { me = u || null; isOwner = !!u && owner(u.uid); comps.clear(); drawMe(); render(); });
  await loadMore(true);
  openFromHash();
}
start();
