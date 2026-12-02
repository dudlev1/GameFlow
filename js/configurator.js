const $ = id => document.getElementById(id);
$('topbarTitle').innerHTML = 'Редактор: <b>Апгрейдер скинов</b>';
$('preview').src = 'templates/upgrader/index.html';
$('playBtn').onclick = () => window.open('templates/upgrader/index.html', '_blank');

const PALETTES = [
    { name: 'Апельсин', accent: '#ffb020', accent2: '#7b5cff', bg1: '#0b0e17', bg2: '#141a2b', glow: '#ffb020' },
    { name: 'Кибер', accent: '#00e0ff', accent2: '#7b5cff', bg1: '#070b16', bg2: '#0e1830', glow: '#00e0ff' },
    { name: 'Кислота', accent: '#7CFF4F', accent2: '#00b894', bg1: '#0a120c', bg2: '#12241a', glow: '#7CFF4F' },
    { name: 'Огонь', accent: '#ff4d4d', accent2: '#ff8a3d', bg1: '#140b0b', bg2: '#2a1414', glow: '#ff4d4d' },
    { name: 'Неон-роза', accent: '#ff4dd2', accent2: '#7b5cff', bg1: '#120b16', bg2: '#221030', glow: '#ff4dd2' },
];
const GRIDS = [['2x2', '2×2'], ['3x3', '3×3'], ['4x4', '4×4'], ['5x5', '5×5'], ['6x6', '6×6']];
const CHIPS = [['theme', '🎨 Тема'], ['texts', '✏️ Тексты'], ['gauge', '🎡 Зона апгрейда'], ['controls', '🔘 Кнопка'],
['inventory', '🎒 Инвентарь'], ['shop', '🛒 Магазин'], ['targets', '🎯 Цели'], ['header', '🧭 Шапка'],
['profile', '👤 Профиль'], ['feed', '🔥 Лента'], ['stats', '📊 Статистика'], ['sound', '🔊 Звук']];
const CHIP_NAMES = {
    theme: 'Тема', texts: 'Тексты', gauge: 'Зона апгрейда', controls: 'Кнопка',
    inventory: 'Инвентарь', shop: 'Магазин', targets: 'Цели', header: 'Шапка', profile: 'Профиль',
    feed: 'Живая лента', stats: 'Статистика', sound: 'Звук'
};
const TEXTS = [['logoText', 'Название сайта'], ['pageTitle', 'Заголовок страницы'],
['tabInv', 'Вкладка «Инвентарь»'], ['tabShop', 'Вкладка «Магазин»'], ['tabTgt', 'Правая панель'],
['tabFeed', 'Заголовок ленты'], ['stakeLabel', 'Подпись ставки'], ['btnText', 'Текст кнопки'],
['depText', 'Кнопка «Пополнить»'], ['emptyText', 'Текст пустого инвентаря'],
['st1', 'Статистика 1'], ['st2', 'Статистика 2'], ['st3', 'Статистика 3']];

const DEFAULT = {
    logoText: 'SKINUP', pageTitle: 'АПГРЕЙД СКИНОВ',
    tabInv: '🎒 Инвентарь', tabShop: '🛒 Магазин', tabTgt: '🎯 Цель апгрейда', tabFeed: '🔥 Живая лента апгрейдов',
    stakeLabel: 'Ставка', btnText: '▲ Апгрейдить', depText: 'Пополнить',
    emptyText: 'Инвентарь пуст', st1: 'онлайн', st2: 'апгрейдов', st3: 'призов',
    accent: '#ffb020', accent2: '#7b5cff', bg1: '#0b0e17', bg2: '#141a2b',
    radius: 14, glowColor: '#ffb020', cardGlow: 14,
    gauge: { type: 'circle', anim: 'arrow', size: 230, thick: 30, glow: 24 },
    inv: { grid: '3x3' }, shop: { grid: '3x3' }, tgt: { grid: '3x3' },
    controls: { quick: false, sound: true }, feed: { show: true },
    sound: { win: '', lose: '', spin: '' },
    soundMeta: {},
    stats: { show: true }, profile: { show: true },
    btn: { radius: 12, glow: 30, bright: 100 },
    transforms: {}
};
let cfg = JSON.parse(JSON.stringify(DEFAULT));

// черновик настроек между сессиями
const DRAFT_KEY = 'gf_cfg_draft';
try {
    const d = localStorage.getItem(DRAFT_KEY);
    if (d) cfg = Object.assign(JSON.parse(JSON.stringify(DEFAULT)), JSON.parse(d));
} catch (e) { }
function saveDraft() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(cfg)) } catch (e) { } }

let doc = null, ready = false, selected = null;

// ===== встроенный проигрыватель редактора (для кнопки «▶») =====
let eAC = null;
function editorTone(f, d, type, g) {
    if (!eAC) eAC = new (window.AudioContext || window.webkitAudioContext)();
    if (eAC.state === 'suspended') eAC.resume();
    const t = eAC.currentTime;
    const o = eAC.createOscillator(), v = eAC.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    v.gain.setValueAtTime(g || .08, t); v.gain.exponentialRampToValueAtTime(.0001, t + (d || .1));
    o.connect(v); v.connect(eAC.destination); o.start(t); o.stop(t + (d || .1));
}
const editorSfx = {
    spin() { editorTone(180, .3, 'sawtooth', .07) },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => editorTone(f, .2, 'triangle', .09), i * 90)) },
    lose() { editorTone(180, .35, 'sawtooth', .07) }
};

$('chips').innerHTML = CHIPS.map(([k, l]) => `<button data-edit="${k}">${l}</button>`).join('');

function initPreview() {
    const nd = $('preview').contentDocument;
    if (!nd || !nd.body) return false;
    if (ready && doc === nd) return true; // уже инициализирован — не навешиваем обработчики второй раз
    doc = nd;
    try { applyAll(); } catch (e) { console.error('applyAll:', e); }
    wireClicks();
    ready = true;
    return true;
}
$('preview').addEventListener('load', () => initPreview());
const iv = setInterval(() => { if (ready) clearInterval(iv); else initPreview() }, 400);

function applyAll() {
    if (!ready) return;
    try {
        const r = doc.documentElement.style;
        r.setProperty('--accent', cfg.accent); r.setProperty('--accent2', cfg.accent2);
        r.setProperty('--bg1', cfg.bg1); r.setProperty('--bg2', cfg.bg2);
        r.setProperty('--radius', cfg.radius + 'px');
        r.setProperty('--glow-color', cfg.glowColor);
        r.setProperty('--card-glow', cfg.cardGlow + 'px');
        r.setProperty('--gauge-size', cfg.gauge.size + 'px');
        r.setProperty('--gauge-thick', cfg.gauge.thick + 'px');
        r.setProperty('--gauge-glow', cfg.gauge.glow + 'px');
        r.setProperty('--btn-radius', cfg.btn.radius + 'px');
        r.setProperty('--btn-glow', cfg.btn.glow + 'px');
        r.setProperty('--btn-bright', ((cfg.btn && cfg.btn.bright) || 100) / 100);
        r.setProperty('--inv-c', parseInt(cfg.inv.grid));
        r.setProperty('--shop-c', parseInt(cfg.shop.grid));
        r.setProperty('--tgt-c', parseInt(cfg.tgt.grid));
        doc.body.className = 'mode-' + cfg.gauge.type + ' anim-' + cfg.gauge.anim + ' inv-glow tgt-glow'
            + (cfg.controls.quick ? ' fast' : '') + (cfg.controls.sound ? '' : ' snd-off');
        TEXTS.forEach(([k]) => { const el = doc.getElementById(k); if (el) el.textContent = cfg[k] });
        const sb = doc.getElementById('statsBar'); if (sb) sb.style.display = cfg.stats.show ? 'flex' : 'none';
        const av = doc.getElementById('avatarBtn'); if (av) av.style.display = cfg.profile.show ? 'flex' : 'none';
        const feed = doc.querySelector('[data-edit="feed"]');
        if (feed) feed.style.display = cfg.feed.show ? 'block' : 'none';
        doc.title = cfg.logoText;
        doc.querySelectorAll('[data-edit]').forEach(el => {
            const t = cfg.transforms[el.dataset.edit] || {};
            el.style.transform = `translate(${t.dx || 0}px,${t.dy || 0}px)`;
            el.style.width = t.w ? t.w + 'px' : '';
            el.style.height = t.h ? t.h + 'px' : '';
        });
        if (doc.defaultView.CustomSound) doc.defaultView.CustomSound.set(cfg.sound);
        if (doc.defaultView.syncSndState) doc.defaultView.syncSndState();
        saveDraft();
    } catch (e) { console.error('applyAll:', e); }
}
function wireClicks() {
    doc.querySelectorAll('[data-edit]').forEach(el => {
        el.addEventListener('click', e => { e.stopPropagation(); select(el.dataset.edit, el) });
    });
    doc.body.addEventListener('click', () => deselect());
}

$('chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    select(b.dataset.edit, doc ? doc.querySelector(`[data-edit="${b.dataset.edit}"]`) : null);
});

function select(type, el) {
    if (!ready) { alert('Предпросмотр ещё загружается — подождите секунду'); return }
    selected = { type, el };
    document.querySelectorAll('.chips button').forEach(b => b.classList.toggle('on', b.dataset.edit === type));
    buildPanel(type); $('panel').classList.add('open');
}
function deselect() {
    selected = null;
    document.querySelectorAll('.chips button').forEach(b => b.classList.remove('on'));
    $('panel').classList.remove('open');
}
$('closePanel').onclick = deselect;

function buildPanel(type) {
    const B = $('panelBody'); B.innerHTML = '';
    $('panelTitle').textContent = CHIP_NAMES[type] || 'Настройки';
    if (cfg.transforms[type]) {
        const rb = document.createElement('button'); rb.className = 'reset-btn';
        rb.textContent = '↺ Сбросить положение и размер';
        rb.onclick = () => { delete cfg.transforms[type]; applyAll() };
        B.appendChild(rb);
    }
    const sec = t => { const d = document.createElement('div'); d.className = 'sec'; d.textContent = t; B.appendChild(d) };
    const row = (label, ctrl) => {
        const d = document.createElement('div'); d.className = 'row';
        const l = document.createElement('span'); l.className = 'lbl'; l.textContent = label; d.append(l, ctrl); B.appendChild(d)
    };
    const range = (label, min, max, val, step, on) => {
        const w = document.createElement('div'); w.className = 'rwrap';
        const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step || 1; i.value = val;
        const v = document.createElement('span'); v.className = 'rval'; v.textContent = val;
        i.oninput = e => { on(+e.target.value); v.textContent = e.target.value; applyAll() };
        w.append(i, v); row(label, w)
    };
    const color = (label, val, on) => {
        const i = document.createElement('input'); i.type = 'color'; i.value = val;
        i.oninput = e => { on(e.target.value); applyAll() }; row(label, i)
    };
    const toggle = (label, val, on) => {
        const l = document.createElement('label'); l.className = 'switch';
        const i = document.createElement('input'); i.type = 'checkbox'; i.checked = val;
        i.onchange = e => { on(e.target.checked); applyAll() };
        const s = document.createElement('i'); l.append(i, s); row(label, l)
    };
    const hint = t => { const d = document.createElement('div'); d.className = 'hint'; d.textContent = t; B.appendChild(d) };
    const text = (label, val, on) => {
        const i = document.createElement('input'); i.type = 'text'; i.value = val;
        i.oninput = e => { on(e.target.value); applyAll() }; row(label, i)
    };
    const chooser = (label, options, val, on) => {
        const s = document.createElement('select');
        options.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o) });
        s.value = val; s.onchange = e => { on(e.target.value); applyAll() }; row(label, s)
    };

    // ползунки размеров выбранного блока
    if (type === 'gauge') {
        // у зоны апгрейда размер = размер колеса
        range('Размер колеса, px', 180, 420, cfg.gauge.size, 1, v => {
            cfg.gauge.size = v;
            delete cfg.transforms.gauge; // ползунок главнее старых размеров
            applyAll();
        });
    } else {
        const el = ready ? doc.querySelector(`[data-edit="${type}"]`) : null;
        const cur = cfg.transforms[type] || {};
        const bw = cur.w || (el ? el.offsetWidth : 0) || 300;
        const bh = cur.h || (el ? el.offsetHeight : 0) || 200;
        range('Ширина, px', 60, 1400, bw, 1, v => { (cfg.transforms[type] = cfg.transforms[type] || {}).w = v; applyAll() });
        range('Высота, px', 40, 900, bh, 1, v => { (cfg.transforms[type] = cfg.transforms[type] || {}).h = v; applyAll() });
    }

    if (type === 'theme') {
        sec('Готовые палитры');
        const sw = document.createElement('div'); sw.className = 'swatches';
        PALETTES.forEach(p => {
            const d = document.createElement('div'); d.className = 'sw';
            d.style.background = `linear-gradient(135deg,${p.accent},${p.accent2})`; d.title = p.name;
            if (cfg.accent === p.accent) d.classList.add('on');
            d.onclick = () => { Object.assign(cfg, { accent: p.accent, accent2: p.accent2, bg1: p.bg1, bg2: p.bg2, glowColor: p.glow }); applyAll(); buildPanel(type) };
            sw.appendChild(d)
        });
        B.appendChild(sw);
        sec('Цвета');
        color('Основной', cfg.accent, v => cfg.accent = v);
        color('Второй', cfg.accent2, v => cfg.accent2 = v);
        color('Фон 1', cfg.bg1, v => cfg.bg1 = v);
        color('Фон 2', cfg.bg2, v => cfg.bg2 = v);
        sec('Оформление');
        range('Скругление углов', 4, 28, cfg.radius, 1, v => cfg.radius = v);
        color('Цвет подсветки', cfg.glowColor, v => cfg.glowColor = v);
        range('Свечение карточек', 0, 40, cfg.cardGlow, 1, v => cfg.cardGlow = v);
    }
    if (type === 'texts') {
        sec('Надписи');
        TEXTS.forEach(([k, l]) => text(l, cfg[k], v => cfg[k] = v));
        hint('Все надписи сайта меняются на любые свои.');
    }
    if (type === 'gauge') {
        sec('Режим');
        chooser('Форма', [['circle', 'Круг со стрелкой'], ['square', 'Квадрат с шариком']], cfg.gauge.type, v => { cfg.gauge.type = v; buildPanel(type) });
        if (cfg.gauge.type === 'circle')
            chooser('Анимация', [['arrow', 'Крутится стрелка'], ['spin', 'Крутится зона']], cfg.gauge.anim, v => cfg.gauge.anim = v);
        sec('Вид дуги');
        range('Толщина дуги, px', 10, 70, cfg.gauge.thick, 1, v => cfg.gauge.thick = v);
        sec('Свечение');
        range('Сила подсветки, px', 0, 60, cfg.gauge.glow, 1, v => cfg.gauge.glow = v);
    }
    if (type === 'inventory') { sec('Сетка ячеек'); chooser('Ячейки', GRIDS, cfg.inv.grid, v => cfg.inv.grid = v) }
    if (type === 'shop') { sec('Сетка ячеек'); chooser('Ячейки', GRIDS, cfg.shop.grid, v => cfg.shop.grid = v); hint('Два поиска по цене: «от» и «до».') }
    if (type === 'targets') { sec('Сетка ячеек'); chooser('Ячейки', GRIDS, cfg.tgt.grid, v => cfg.tgt.grid = v) }
    if (type === 'controls') {
        sec('Кнопка');
        text('Текст', cfg.btnText, v => cfg.btnText = v);
        range('Скругление, px', 0, 26, cfg.btn.radius, 1, v => cfg.btn.radius = v);
        range('Свечение, px', 0, 60, cfg.btn.glow, 1, v => cfg.btn.glow = v);
        range('Яркость, %', 40, 160, cfg.btn.bright, 5, v => cfg.btn.bright = v);
        sec('Игровые опции');
        toggle('Кнопка «Быстро»', cfg.controls.quick, v => cfg.controls.quick = v);
        toggle('Звук включён', cfg.controls.sound, v => cfg.controls.sound = v);
    }
    if (type === 'feed') {
        sec('Живая лента');
        toggle('Показывать ленту', cfg.feed.show, v => cfg.feed.show = v);
        hint('Лента чужих апгрейдов обновляется каждые 6 секунд.');
    }
    if (type === 'header') { sec('Бренд'); text('Название сайта', cfg.logoText, v => cfg.logoText = v) }
    if (type === 'profile') { sec('Профиль'); toggle('Показывать аватар', cfg.profile.show, v => cfg.profile.show = v) }
    if (type === 'stats') {
        sec('Нижняя панель');
        toggle('Показывать статистику', cfg.stats.show, v => cfg.stats.show = v);
        text('Подпись 1', cfg.st1, v => cfg.st1 = v);
        text('Подпись 2', cfg.st2, v => cfg.st2 = v);
        text('Подпись 3', cfg.st3, v => cfg.st3 = v);
    }
    if (type === 'sound') {
        sec('Кастомные звуки');
        hint('Перетащите mp3/ogg прямо в поле, выберите файл 📁 или вставьте ссылку. Пустое поле — встроенный звук шаблона.');
        const playKey = key => {
            const v = cfg.sound[key] || '';
            if (v) {
                let url = v;
                if (!/^(https?:|data:|\/)/.test(url)) url = 'templates/upgrader/' + url;
                if (!playKey._t) playKey._t = {};
                if (!playKey._t[key] || playKey._t[key].src !== url) playKey._t[key] = new Audio(url);
                try { playKey._t[key].currentTime = 0 } catch (e) { }
                playKey._t[key].play().catch(() => alert('Не удалось воспроизвести. Проверьте файл или ссылку.'));
            } else {
                editorSfx[key]();
            }
        };
        const readFile = (file, key, input) => {
            if (!file) return;
            if (!/^audio\//.test(file.type)) { alert('Это не аудиофайл. Нужен mp3, ogg или wav.'); return; }
            const r = new FileReader();
            r.onload = () => {
                cfg.soundMeta = cfg.soundMeta || {};
                cfg.sound[key] = r.result;
                cfg.soundMeta[key] = file.name;
                input.value = file.name;
                applyAll(); saveDraft();
            };
            r.readAsDataURL(file);
        };
        const soundRow = (key, label) => {
            const wrap = document.createElement('div'); wrap.className = 'row';
            const l = document.createElement('span'); l.className = 'lbl'; l.textContent = label;
            const line = document.createElement('div'); line.className = 'snd-line';
            const i = document.createElement('input'); i.type = 'text';
            i.placeholder = 'файл, путь или ссылка';
            i.value = (cfg.soundMeta && cfg.soundMeta[key] && (cfg.sound[key] || '').startsWith('data:'))
                ? cfg.soundMeta[key] : (cfg.sound[key] || '');
            i.oninput = e => {
                cfg.sound[key] = e.target.value.trim();
                if (cfg.soundMeta) delete cfg.soundMeta[key];
                applyAll();
            };
            i.addEventListener('dragover', e => { e.preventDefault(); i.classList.add('drop') });
            i.addEventListener('dragleave', () => i.classList.remove('drop'));
            i.addEventListener('drop', e => {
                e.preventDefault(); i.classList.remove('drop');
                readFile(e.dataTransfer.files[0], key, i);
            });
            const pick = document.createElement('button'); pick.type = 'button';
            pick.className = 'snd-test'; pick.textContent = '📁'; pick.title = 'Выбрать файл';
            pick.onclick = () => {
                const f = document.createElement('input'); f.type = 'file'; f.accept = 'audio/*';
                f.onchange = () => readFile(f.files[0], key, i);
                f.click();
            };
            const b = document.createElement('button'); b.type = 'button';
            b.className = 'snd-test'; b.textContent = '▶'; b.title = 'Прослушать';
            b.onclick = () => playKey(key);
            line.append(i, pick, b);
            wrap.append(l, line); B.appendChild(wrap);
        };
        soundRow('spin', 'Прокрут колеса');
        soundRow('win', 'Выигрыш');
        soundRow('lose', 'Проигрыш');
    }
}
$('dlBtn').onclick = () => {
    const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'config.json'; a.click();
    URL.revokeObjectURL(a.href);
};
$('buyBtn').onclick = () => alert('Здесь будет оплата через ЮKassa — подключим на следующем шаге.');
