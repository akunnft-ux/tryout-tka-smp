const DB_URL = "https://inyqaxvstsvaizchnzen.supabase.co/rest/v1/hasil";
const DB_KEY = "sb_publishable_K8ELxpheqN5oLPwYfOZ_wQ_evImA_yv"; // publishable: aman di browser (RLS insert-only)
const QUOTA = { "Bilangan": 6, "Aljabar": 7, "Geometri dan Pengukuran": 7, "Data dan Peluang": 5 };
const KEY = "tka-smp-v1";
const app = document.getElementById("app");
let S = null; // {nama, qs:[{i,o}], ans:[], at, done}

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
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
const show = (...n) => { app.replaceChildren(...n); window.scrollTo(0, 0); };

function start(nama) {
  const picked = Object.entries(QUOTA).flatMap(([elm, n]) =>
    shuffle(BANK.map((q, i) => i).filter(i => BANK[i][0] === elm)).slice(0, n));
  S = {
    nama,
    qs: shuffle(picked).map(i => ({ i, o: shuffle(BANK[i][3].map((_, k) => k)) })),
    ans: picked.map(() => []),
    at: 0, done: false
  };
  store.save();
  quiz();
}

function home() {
  const input = el("input", { type: "text", id: "nama", maxLength: 60, autocomplete: "name", placeholder: "Contoh: Sinta Lestari" });
  const btn = el("button", { className: "p", disabled: true, textContent: "Mulai" });
  input.oninput = () => btn.disabled = !input.value.trim();
  const go = () => input.value.trim() && start(input.value.trim());
  btn.onclick = go;
  input.onkeydown = e => { if (e.key === "Enter") go(); };
  show(
    el("h1", { textContent: "Tryout TKA Matematika SMP" }),
    el("p", { textContent: "25 soal acak: bilangan, aljabar, geometri dan pengukuran, serta data dan peluang. Bentuk soal pilihan ganda, pilihan ganda kompleks, dan Benar/Salah." }),
    el("label", { htmlFor: "nama", textContent: "Nama kamu" }), input, btn
  );
}

// ans[n]: tipe s/MCMA = daftar indeks opsi; tipe k = array 1/0 per pernyataan
const filled = n => BANK[S.qs[n].i][1] === "k"
  ? BANK[S.qs[n].i][3].every((_, k) => S.ans[n][k] != null)
  : S.ans[n].length > 0;

function quiz(keepScroll) {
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

  // konfirmasi buatan sendiri (tanpa dialog browser)
  const warn = el("p", { role: "alert" });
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

  app.replaceChildren(
    el("p", { textContent: `${S.nama}, soal ${n + 1} dari ${S.qs.length} (${elm})` }),
    el("h2", { textContent: text }),
    el("p", { textContent: hint }),
    ...body,
    el("div", { className: "nav" },
      el("button", { textContent: "Sebelumnya", disabled: n === 0, onclick: () => move(-1) }),
      last ? el("span") : el("button", { className: "p", textContent: "Berikutnya", onclick: () => move(1) })),
    grid, warn, end
  );
  window.scrollTo(0, keepScroll ? y : 0);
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

function finish() {
  S.done = true;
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
  show(
    el("h1", { textContent: `Nilai ${S.nama}` }),
    el("div", { className: "score", textContent: benar * 4 }),
    el("p", { textContent: `${benar} benar, ${S.qs.length - benar} salah atau kosong.` }),
    el("button", { className: "p", textContent: "Kerjakan lagi", onclick: () => { const nama = S.nama; store.clear(); start(nama); } }),
    " ",
    el("button", { textContent: "Ganti nama", onclick: () => { store.clear(); S = null; home(); } }),
    ...S.qs.map((q, n) => {
      const ok = isCorrect(n);
      return el("section", { className: ok ? "rev" : "rev x" },
        el("h2", { textContent: `${n + 1}. ${ok ? "Benar" : "Salah"}` }),
        el("p", { textContent: BANK[q.i][2] }),
        el("p", { textContent: "Jawabanmu: " + answerText(n) }),
        el("p", { textContent: "Kunci: " + answerText(n, true) }),
        el("p", { textContent: "Pembahasan: " + BANK[q.i][4] }));
    })
  );
}

const saved = store.load();
if (saved && saved.qs?.length === 25 && saved.qs.every(q => BANK[q.i])) {
  S = saved;
  if (S.done) { result(); send(); } else quiz();
} else home();
