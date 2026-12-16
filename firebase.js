/* ============================================================================
   firebase.js — облачное хранилище (Firebase Firestore, модульный SDK v10+)
   ----------------------------------------------------------------------------
   КАК ПОДКЛЮЧИТЬ ОБЛАКО (3 шага):
   1. Откройте https://console.firebase.google.com → «Добавить проект».
   2. Build → Firestore Database → «Создать базу данных».
      Для фан-симулятора подойдут открытые правила (данные не конфиденциальны):
        rules_version = '2';
        service cloud.firestore {
          match /databases/{database}/documents {
            match /{document=**} { allow read, write: if true; }
          }
        }
   3. Project settings → «Ваши приложения» → Web (</>) → скопируйте объект
      firebaseConfig и вставьте значения в FIREBASE_CONFIG ниже.

   После перезагрузки бейдж сменится на «Облако Firestore»: локальные данные
   автоматически мигрируют в облако, а дальше все изменения транслируются
   через onSnapshot на все устройства в реальном времени.

   Пока конфиг пуст ИЛИ сеть недоступна — автоматический fallback на
   localStorage («Локальный режим»): сайт полностью работоспособен,
   вкладки синхронизируются через storage-события.
   Коллеции: users, banners, items, pulls, transactions, gifts.
   ============================================================================ */

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDO8kr20dwzg7teNZD5_xZi-DOi3Gxj_yI",            // ← ВСТАВЬТЕ СВОЙ firebaseConfig СЮДА
  authDomain: "regina-76ee8.firebaseapp.com",        //   например: "my-wish-sim.firebaseapp.com"
  projectId: "regina-76ee8",         //   например: "my-wish-sim"
  storageBucket: "regina-76ee8.firebasestorage.app",
  messagingSenderId: "740802909129",
  appId: "1:740802909129:web:8346380c2d1eafb6794e18"
};

window.DB = (function () {
  const COLS = ['users', 'banners', 'items', 'pulls', 'transactions', 'gifts'];
  const LS = 'gs_db_v1', MIR = 'gs_db_mirror_v1';
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  let mode = 'local', fdb = null, fsm = null, unsubs = [], subs = [];
  let cache = blank(), ready = false, scheduled = false, fell = false, mirrorT = 0;

  function blank() { const o = {}; for (const c of COLS) o[c] = []; return o; }
  function read(key) {
    try {
      const raw = localStorage.getItem(key); if (!raw) return null;
      const d = JSON.parse(raw);
      for (const c of COLS) if (!Array.isArray(d[c])) d[c] = [];
      return d;
    } catch (e) { return null; }
  }
  function write() {
    const key = mode === 'cloud' ? MIR : LS;
    try {
      localStorage.setItem(key, JSON.stringify(cache));
    } catch (e) {
      // Квота: в облачном режиме зеркалим облегчённую копию без картинок
      if (mode === 'cloud') {
        try {
          const light = JSON.parse(JSON.stringify(cache));
          const strip = o => { if (o && typeof o.image === 'string' && o.image.startsWith('data:')) o.image = ''; };
          light.items.forEach(strip);
          light.banners.forEach(strip);
          light.users.forEach(u => { if (typeof u.avatar === 'string' && u.avatar.startsWith('data:')) u.avatar = ''; });
          localStorage.setItem(key, JSON.stringify(light));
          return;
        } catch (e2) { /* всё равно не влезло — пропускаем */ }
      }
      if (api.onwarn) api.onwarn('Локальная резервная копия не обновлена: хранилище браузера переполнено. Облако работает нормально.');
    }
  }
  function mirror() { if (mirrorT) return; mirrorT = setTimeout(() => { mirrorT = 0; write(); }, 800); }
  function emit() {
    if (scheduled) return; scheduled = true;
    setTimeout(() => {
      scheduled = false;
      const snap = {}; for (const c of COLS) snap[c] = cache[c].slice();
      for (const f of subs) { try { f(snap, mode); } catch (e) { console.warn(e); } }
    }, 0);
  }
  function clean(o) { return JSON.parse(JSON.stringify(o)); } // Firestore не принимает undefined

  async function cloud() {
    const [am, fm] = await Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-firestore.js')
    ]);
    if (fell) throw new Error('timeout');
    const app = am.initializeApp(FIREBASE_CONFIG);
    fdb = fm.getFirestore(app); fsm = fm;
    let got = 0;
    await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('Firestore timeout')), 3300);
      for (const c of COLS) {
        const u = fm.onSnapshot(fm.collection(fdb, c), snap => {
          if (fell) return;
          cache[c] = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
          got++;
          if (got >= COLS.length) { clearTimeout(to); resolve(); }
          if (ready) { mirror(); emit(); }
        }, err => { clearTimeout(to); reject(err); });
        unsubs.push(u);
      }
    });
    if (fell) throw new Error('timeout');
    mode = 'cloud';
  }

  function local() {
    unsubs.forEach(u => { try { u(); } catch (e) {} });
    unsubs = []; fdb = null; fsm = null;
    cache = read(MIR) || read(LS) || blank();
    mode = 'local';
    window.addEventListener('storage', e => {
      if (e.key === LS) { const d = read(LS); if (d) { cache = d; emit(); } }
    });
  }

  const api = {
    onwarn: null,
    getMode() { return mode; },
    subscribe(f) { subs.push(f); if (ready) emit(); },
    async init() {
      const filled = FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId;
      if (filled && navigator.onLine !== false) {
        try {
          await Promise.race([
            cloud(),
            new Promise((_, rej) => setTimeout(() => { fell = true; rej(new Error('timeout')); }, 3500))
          ]);
        } catch (e) {
          fell = true;
          console.warn('Firestore недоступен — локальный режим:', e && e.message);
          local();
        }
      } else local();
      if (mode === 'local') write();
      ready = true; emit();
      return mode;
    },
    upsert(c, obj) {
      const i = cache[c].findIndex(x => x.id === obj.id);
      if (i >= 0) cache[c][i] = obj; else cache[c].push(obj);
      if (mode === 'cloud') {
        mirror();
        if (fsm && fdb) fsm.setDoc(fsm.doc(fdb, c, String(obj.id)), clean(obj))
          .catch(e => api.onwarn && api.onwarn('Ошибка записи в облако: ' + e.message));
      } else write();
      emit();
    },
    addMany(c, arr) {
      if (!arr || !arr.length) return;
      const ids = new Set(cache[c].map(x => x.id));
      cache[c].push(...arr.filter(x => !ids.has(x.id)));
      if (mode === 'cloud') {
        mirror();
        if (fsm && fdb) {
          for (let i = 0; i < arr.length; i += 400) {
            const b = fsm.writeBatch(fdb);
            arr.slice(i, i + 400).forEach(o => b.set(fsm.doc(fdb, c, String(o.id)), clean(o)));
            b.commit().catch(() => api.onwarn && api.onwarn('Ошибка пакетной записи в облако'));
          }
        }
      } else write();
      emit();
    },
    remove(c, id) {
      cache[c] = cache[c].filter(x => x.id !== id);
      if (mode === 'cloud') {
        mirror();
        if (fsm && fdb) fsm.deleteDoc(fsm.doc(fdb, c, String(id))).catch(() => {});
      } else write();
      emit();
    },
    importAll(data) { // миграция localStorage → Firestore при первом подключении конфига
      for (const c of COLS) {
        const have = new Set(cache[c].map(x => x.id));
        const add = (data[c] || []).filter(x => x && x.id && !have.has(x.id));
        if (add.length) this.addMany(c, add);
      }
    },
    getLocalBackup() { return read(LS); }
  };
  return api;
})();