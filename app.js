const DB_URL = "https://inyqaxvstsvaizchnzen.supabase.co/rest/v1/hasil";
const DB_KEY = "sb_publishable_K8ELxpheqN5oLPwYfOZ_wQ_evImA_yv"; // publishable: aman di browser (RLS insert-only)
const QUOTA = { "Bilangan": 6, "Aljabar": 7, "Geometri dan Pengukuran": 7, "Data dan Peluang": 5 };
const KEY = "tka-smp-v1";
const DURATION_MS = 50 * 60 * 1000;
const app = document.getElementById("app");
let S = null; // {nama, qs:[{i,o}], ans:[], at, done, endAt}
let timerId = null;

const store = {
  save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} },
  load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  clear() { try { localStorage.removeItem(KEY); } catch {} }
};

function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// buat elemen; teks selalu lewat textContent (aman dari injeksi)
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "style" && typeof v === "string") e.style.cssText = v;
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}
const show = (...n) => { app.replaceChildren(...n); window.scrollTo(0, 0); };

function remainingMs() {
  if (!S || !S.endAt) return DURATION_MS;
  return Math.max(0, S.endAt - Date.now());
}
function fmtTime(ms) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function stopTimer() {
  if (timerId) { clearInterval(timerId); timerId = null; }
}
function ensureEndAt() {
  if (S && !S.endAt) { S.endAt = Date.now() + DURATION_MS; store.save(); }
}

function start(nama) {
  stopTimer();
  const picked = Object.entries(QUOTA).flatMap(([elm, n]) =>
    shuffle(BANK.map((q, i) => i).filter(i => BANK[i][0] === elm)).slice(0, n));
  S = {
    nama,
    qs: shuffle(picked).map(i => ({ i, o: shuffle(BANK[i][3].map((_, k) => k)) })),
    ans: picked.map(() => []),
    at: 0, done: false,
    endAt: Date.now() + DURATION_MS
  };
  store.save();
  quiz();
}

function home() {
  stopTimer();
  const input = el("input", { type: "text", id: "nama", maxLength: 60, autocomplete: "name", placeholder: "Contoh: Sinta Lestari" });
  const btn = el("button", { className: "p", disabled: true, textContent: "Mulai Tryout" });
  input.oninput = () => btn.disabled = !input.value.trim();
  const go = () => input.value.trim() && start(input.value.trim());
  btn.onclick = go;
  input.onkeydown = e => { if (e.key === "Enter") go(); };

  const title = el("h1", {});
  title.append("Siap ikut ", el("span", { className: "hl", textContent: "Tryout TKA?" }));

  show(
    el("p", { className: "badge", textContent: "Matematika SMP" }),
    title,
    el("p", { className: "lead", textContent: "25 soal acak dari bilangan, aljabar, geometri & pengukuran, serta data & peluang. Ada pilihan ganda, pilihan ganda kompleks, dan Benar/Salah." }),
    el("p", { className: "muted", style: "margin:-8px 0 18px;font-size:14px;", textContent: "Waktu pengerjaan: 50 menit. Timer berjalan otomatis saat mulai." }),
    el("label", { className: "field-label", htmlFor: "nama", textContent: "Nama kamu" }),
    input,
    el("div", {}, btn)
  );
}

// ans[n]: tipe s/MCMA = daftar indeks opsi; tipe k = array 1/0 per pernyataan
const filled = n => BANK[S.qs[n].i][1] === "k"
  ? BANK[S.qs[n].i][3].every((_, k) => S.ans[n][k] != null)
  : S.ans[n].length > 0;

function quiz(keepScroll) {
  if (!S || S.done) return;
  if (remainingMs() <= 0) { finish(true); return; }
  stopTimer();
  const n = S.at, { i, o } = S.qs[n], [elm, type, text, opts] = BANK[i];
  const y = window.scrollY;
  const pick = () => { store.save(); quiz(true); };
  const hint = type === "s" ? "Pilih satu jawaban." : type === "k" ? "Tentukan Benar atau Salah untuk setiap pernyataan." : "Jawaban benar bisa lebih dari satu.";
  const body = o.map(k => {
    if (type === "k") {
      const radio = (v, label) => el("label", {}, el("input", {
        type: "radio", name: "r" + k, checked: S.ans[n][k] === v,
        onchange: () => { S.ans[n][k] = v; pick(); }
      }), label);
      return el("div", { className: "row" }, el("div", { textContent: opts[k][0] }), radio(1, "Benar"), radio(0, "Salah"));
    }
    return el("label", { className: "opt" }, el("input", {
      type: type === "s" ? "radio" : "checkbox", name: "q", checked: S.ans[n].includes(k),
      onchange: e => {
        S.ans[n] = type === "s" ? [k] : e.target.checked ? [...S.ans[n], k] : S.ans[n].filter(x => x !== k);
        pick();
      }
    }), el("span", { textContent: opts[k] }));
  });
  const grid = el("div", { className: "grid" }, ...S.qs.map((_, m) => el("button", {
    textContent: m + 1,
    className: (filled(m) ? "f " : "") + (m === n ? "now" : ""),
    ariaLabel: `Soal ${m + 1}${filled(m) ? ", terjawab" : ""}`,
    onclick: () => { S.at = m; pick(); window.scrollTo(0, 0); }
  })));
  const move = d => { S.at += d; store.save(); quiz(); };
  const last = n === S.qs.length - 1;
  const doneCount = S.qs.filter((_, m) => filled(m)).length;
  const pct = Math.round((doneCount / S.qs.length) * 100);

  // konfirmasi buatan sendiri (tanpa dialog browser)
  const warn = el("p", { className: "warn", role: "alert" });
  let sure = false;
  const end = el("button", { className: "p", textContent: "Selesai" });
  end.onclick = () => {
    const kosong = S.qs.filter((_, m) => !filled(m)).length;
    if (kosong && !sure) {
      sure = true;
      warn.textContent = `${kosong} soal belum terjawab lengkap. Tekan sekali lagi untuk tetap selesai.`;
      end.textContent = "Ya, selesai";
      return;
    }
    finish();
  };

  const progress = el("div", { className: "progress-wrap" },
    el("div", { className: "progress-label" },
      el("span", { textContent: `Terjawab ${doneCount} dari ${S.qs.length}` }),
      el("span", { textContent: pct + "%" })
    ),
    el("div", { className: "progress-track", role: "progressbar", ariaLabel: "Progres pengerjaan", ariaValueMin: "0", ariaValueMax: "100", ariaValueNow: String(pct) },
      el("div", { className: "progress-bar", style: `width:${pct}%` })
    )
  );

  const timerBadge = el("span", { className: "badge timer-badge", id: "timer" });
  const paintTimer = () => {
    const left = remainingMs();
    timerBadge.textContent = "⏱ " + fmtTime(left);
    timerBadge.className = "badge timer-badge" + (left <= 60000 ? " urgent" : left <= 300000 ? " low" : "");
    return left;
  };
  paintTimer();

  app.replaceChildren(
    el("div", { className: "quiz-meta" },
      el("span", { className: "badge", textContent: `Soal ${n + 1} / ${S.qs.length}` }),
      el("span", { className: "badge alt", textContent: elm }),
      timerBadge,
      progress
    ),
    el("p", { className: "muted", style: "margin:-4px 0 10px;font-size:14px;font-weight:600;", textContent: `Peserta: ${S.nama}` }),
    el("h2", { className: "question-text", textContent: text }),
    el("p", { className: "hint", textContent: hint }),
    ...body,
    el("div", { className: "nav" },
      el("button", { textContent: "← Sebelumnya", disabled: n === 0, onclick: () => move(-1) }),
      last ? el("span", { className: "spacer" }) : el("button", { className: "p", textContent: "Berikutnya →", onclick: () => move(1) })
    ),
    el("div", { className: "nav-card" },
      el("p", { className: "nav-card-title", textContent: "Nomor soal" }),
      grid
    ),
    warn,
    el("div", { className: "actions-end" }, end)
  );
  window.scrollTo(0, keepScroll ? y : 0);

  timerId = setInterval(() => {
    const left = paintTimer();
    if (left <= 0) {
      stopTimer();
      if (S && !S.done) finish(true);
    }
  }, 1000);
}

function isCorrect(n) {
  const [, type, , opts] = BANK[S.qs[n].i], a = S.ans[n];
  if (type === "k") return opts.every((p, k) => a[k] === p[1]);
  const need = type === "s" ? 1 : type;
  return a.length === need && a.every(k => k < need);
}
const benarCount = () => S.qs.filter((_, n) => isCorrect(n)).length;

function answerText(n, key) {
  const [, type, , opts] = BANK[S.qs[n].i], o = S.qs[n].o;
  if (type === "k") return o.map(k => {
    const v = key ? opts[k][1] : S.ans[n][k];
    return `${opts[k][0]}: ${v == null ? "kosong" : v ? "Benar" : "Salah"}`;
  }).join("; ");
  const chosen = o.filter(k => key ? k < (type === "s" ? 1 : type) : S.ans[n].includes(k));
  return chosen.map(k => opts[k]).join("; ") || "kosong";
}

function finish(auto) {
  if (!S || S.done) return;
  stopTimer();
  S.done = true;
  S.autoFinished = !!auto;
  store.save();
  result();
  send();
}

// kirim sekali, di belakang layar; hasil tetap tampil walau jaringan gagal
async function send() {
  if (S.sent) return;
  const session = S, benar = benarCount();
  session.sent = true; store.save();
  try {
    const r = await fetch(DB_URL, {
      method: "POST",
      headers: { apikey: DB_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ nama: session.nama, benar, nilai: benar * 4 }),
      keepalive: true
    });
    if (!r.ok) throw new Error(r.status);
  } catch (e) {
    console.warn("Gagal menyimpan nilai:", e);
    session.sent = false;
    if (S === session) store.save();
  }
}

function result() {
  const benar = benarCount();
  const salah = S.qs.length - benar;
  const nilai = benar * 4;
  show(
    el("div", { className: "result-hero" },
      el("div", { className: "score-box" },
        el("div", { className: "score-label", textContent: "Nilai kamu" }),
        el("div", { className: "score", textContent: nilai }),
        el("div", { className: "score-sub", textContent: "dari 100" })
      ),
      el("div", { className: "result-info" },
        el("h1", { textContent: `Hasil ${S.nama}` }),
        el("p", { className: "muted", style: "margin:0;", textContent: S.autoFinished ? "Waktu habis. Jawaban kamu otomatis dikumpulkan." : "Tryout TKA Matematika SMP selesai. Lihat pembahasan di bawah untuk belajar dari setiap soal." }),
        el("div", { className: "result-stats" },
          el("span", { className: "stat ok", textContent: `✓ ${benar} benar` }),
          el("span", { className: "stat no", textContent: `✕ ${salah} salah/kosong` })
        ),
        el("div", { className: "result-actions" },
          el("button", { className: "p", textContent: "Kerjakan lagi", onclick: () => { const nama = S.nama; store.clear(); start(nama); } }),
          el("button", { textContent: "Ganti nama", onclick: () => { store.clear(); S = null; home(); } })
        )
      )
    ),
    el("h2", { className: "review-title", textContent: "Pembahasan soal" }),
    ...S.qs.map((q, n) => {
      const ok = isCorrect(n);
      const sec = el("section", { className: ok ? "rev" : "rev x" },
        el("h2", { textContent: `${n + 1}. ${ok ? "Benar" : "Salah"}` }),
      );
      const soalP = el("p", {}); soalP.append(el("span", { className: "k", textContent: "Soal: " }), document.createTextNode(BANK[q.i][2]));
      const kamuP = el("p", {}); kamuP.append(el("span", { className: "k", textContent: "Jawabanmu: " }), el("span", { className: ok ? "ans-ok" : "ans-no", textContent: answerText(n) }));
      const kunciP = el("p", {}); kunciP.append(el("span", { className: "k", textContent: "Kunci: " }), document.createTextNode(answerText(n, true)));
      const bahasP = el("p", {}); bahasP.append(el("span", { className: "k", textContent: "Pembahasan: " }), document.createTextNode(BANK[q.i][4]));
      sec.append(soalP, kamuP, kunciP, bahasP);
      return sec;
    })
  );
}

// sesi tersimpan hanya dipakai jika cocok dengan bank soal saat ini
// (sesi dari versi soal lama bisa membuat soal tertentu error: nomor tidak bisa dibuka, Selesai tidak merespons)
function validSession(s) {
  if (!s || typeof s.nama !== "string" || !Array.isArray(s.qs) || s.qs.length !== 25) return false;
  if (!Array.isArray(s.ans) || s.ans.length !== 25 || !Number.isInteger(s.at) || s.at < 0 || s.at >= 25) return false;
  const seen = new Set();
  return s.qs.every((q, n) => {
    const b = q && BANK[q.i];
    if (!b || seen.has(q.i)) return false;
    seen.add(q.i);
    const len = b[3].length, a = s.ans[n];
    if (!Array.isArray(q.o) || q.o.length !== len || ![...q.o].sort((x, y) => x - y).every((v, k) => v === k)) return false;
    if (!Array.isArray(a)) return false;
    return b[1] === "k" ? a.length <= len && a.every(v => v == null || v === 0 || v === 1)
                        : a.every(k => Number.isInteger(k) && k >= 0 && k < len);
  });
}

const saved = store.load();
if (validSession(saved)) {
  S = saved;
  ensureEndAt();
  if (S.done) { result(); send(); }
  else if (remainingMs() <= 0) { finish(true); }
  else { quiz(); }
} else { store.clear(); home(); }
