/* SKINUP — подключение реального каталога скинов CS2 (ByMykel/CSGO-API) */
(function () {
    var API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json';

    // Цены по редкости (совпадают с витриной на главной)
    var PRICES = {
        '#b0c3d9': 50,    // Consumer
        '#5e98d9': 100,   // Industrial
        '#4b69ff': 250,   // Mil-Spec
        '#8847ff': 500,   // Restricted
        '#d32ce6': 1500,  // Classified
        '#eb4b4b': 5000,  // Covert
        '#e4ae39': 10000  // ножи, перчатки
    };

    var PAGE = 24;          // сколько карточек показывать сразу
    var shown = PAGE;

    var shopList = document.getElementById('shopList');
    var cntEl = document.getElementById('shopCnt');
    var fMin = document.getElementById('pMin');
    var fMax = document.getElementById('pMax');
    var fName = document.getElementById('sName');
    var tabShop = document.getElementById('tabShop');

    var DB = [];            // сюда ляжет весь каталог

    function priceOf(color) {
        var c = (color || '#b0c3d9').toLowerCase();
        return PRICES[c] || 250;
    }

    function fmt(n) { return n.toLocaleString('ru-RU'); }

    // Глобальный доступ для твоего script.js:
    // window.SKINS_DB — весь каталог, window.GameSkins.priceOf — цена по редкости,
    // window.GameSkins.onPick — точка интеграции (своего кода вызывать не обязательно)
    window.SKINS_DB = DB;
    window.GameSkins = {
        priceOf: function (skin) { return priceOf(skin.rarity && skin.rarity.color); },
        onPick: null  // если задать функцию — клик по карточке вызовет её
    };

    function filtered() {
        var q = (fName && fName.value ? fName.value : '').trim().toLowerCase();
        var min = fMin && fMin.value ? parseFloat(fMin.value) : 0;
        var max = fMax && fMax.value ? parseFloat(fMax.value) : Infinity;
        if (isNaN(min)) min = 0;
        if (isNaN(max)) max = Infinity;
        return DB.filter(function (s) {
            if (s.price < min || s.price > max) return false;
            if (q && s.name.toLowerCase().indexOf(q) === -1) return false;
            return true;
        });
    }

    function draw() {
        if (!shopList) return;
        var list = filtered();
        shopList.innerHTML = '';

        list.slice(0, shown).forEach(function (s) {
            var color = (s.rarity && s.rarity.color) ? s.rarity.color.toLowerCase() : '#b0c3d9';
            var rarity = (s.rarity && s.rarity.name) ? s.rarity.name : 'Обычный';

            var card = document.createElement('div');
            card.className = 'item shop-item';
            card.style.cssText = 'background:#1a1a1a;border-radius:10px;overflow:hidden;cursor:pointer;transition:transform .2s;';
            card.innerHTML =
                '<div style="position:relative;height:110px;background:#000;display:flex;align-items:center;justify-content:center;">' +
                '<img src="' + s.image + '" alt="' + s.name + '" loading="lazy" style="max-width:90%;max-height:90%;">' +
                '<span style="position:absolute;bottom:6px;left:6px;background:rgba(0,0,0,.7);color:#fff;padding:2px 6px;font-size:.65rem;border-radius:4px;border-left:3px solid ' + color + ';">' + rarity + '</span>' +
                '</div>' +
                '<div style="padding:8px 10px;">' +
                '<div style="color:#fff;font-size:.8rem;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + s.name + '</div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                '<b style="color:#fff;">' + fmt(s.price) + ' \u20BD</b>' +
                '<span style="color:#4CAF50;font-size:.75rem;">Выбрать</span>' +
                '</div>' +
                '</div>';

            card.addEventListener('click', function () {
                var picked = { name: s.name, price: s.price, img: s.image, color: color };
                if (typeof window.GameSkins.onPick === 'function') {
                    window.GameSkins.onPick(picked);
                } else {
                    // Фолбэк: кладём превью в панель цели, чтобы визуально работало
                    var tgt = document.getElementById('tgt');
                    if (tgt) {
                        tgt.innerHTML =
                            '<div style="background:#1a1a1a;border-radius:10px;padding:10px;text-align:center;">' +
                            '<img src="' + picked.img + '" style="max-width:80%;max-height:80%;">' +
                            '<div style="color:#fff;font-size:.8rem;margin-top:6px;">' + picked.name + '</div>' +
                            '<div style="color:#4CAF50;font-weight:bold;">' + fmt(picked.price) + ' \u20BD</div>' +
                            '</div>';
                    }
                }
            });

            card.addEventListener('mouseenter', function () { card.style.transform = 'translateY(-3px)'; });
            card.addEventListener('mouseleave', function () { card.style.transform = ''; });
            shopList.appendChild(card);
        });

        if (cntEl) cntEl.textContent = 'Найдено: ' + list.length +
            (list.length > shown ? ' (показано ' + shown + ', клик по поискe уточняет выдачу)' : '');
    }

    function debounced(fn) {
        var t;
        return function () { clearTimeout(t); t = setTimeout(fn, 200); };
    }

    if (fName) fName.addEventListener('input', debounced(function () { shown = PAGE; draw(); }));
    if (fMin) fMin.addEventListener('input', debounced(function () { shown = PAGE; draw(); }));
    if (fMax) fMax.addEventListener('input', debounced(function () { shown = PAGE; draw(); }));
    if (tabShop) tabShop.addEventListener('click', function () { draw(); });

    fetch(API)
        .then(function (r) { return r.json(); })
        .then(function (data) {
            data.forEach(function (s) {
                if (!s.image) return;
                s.price = priceOf(s.rarity && s.rarity.color);
                DB.push(s);
            });
            // порядок: сначала «золотые» и красные — они заметнее
            DB.sort(function (a, b) { return b.price - a.price; });
            draw();
        })
        .catch(function () {
            if (shopList) shopList.innerHTML =
                '<p style="color:#f66;grid-column:1/-1;">Каталог не загрузился. Обнови страницу.</p>';
        });
})();
