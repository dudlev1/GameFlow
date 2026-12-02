/* SKINUP — загрузка реального каталога скинов CS2 (ByMykel/CSGO-API) */
(function () {
    var API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json';

    var PRICES = {
        '#b0c3d9': 50, '#5e98d9': 100, '#4b69ff': 250, '#8847ff': 500,
        '#d32ce6': 1500, '#eb4b4b': 5000, '#e4ae39': 10000
    };

    window.GameSkins = window.GameSkins || { onReady: null };

    // Кладём данные в ТОТ ЖЕ массив, на который смотрит script.js (const SHOP)
    var DB = (window.SKINS_DB = window.SKINS_DB || []);

    function priceOf(color) {
        var c = (color || '#b0c3d9').toLowerCase();
        return PRICES[c] || 250;
    }

    fetch(API)
        .then(function (r) { return r.json(); })
        .then(function (data) {
            data.forEach(function (s, idx) {
                if (!s.image) return;
                var color = (s.rarity && s.rarity.color) ? s.rarity.color : '#b0c3d9';
                DB.push({
                    id: idx,
                    name: s.name,
                    price: priceOf(color),
                    rc: color,
                    img: s.image,
                    kn: (s.category === 'Knife' || s.category === 'Gloves' || /^★/.test(s.name))
                });
            });
            DB.sort(function (a, b) { return b.price - a.price; });
            if (typeof window.GameSkins.onReady === 'function') window.GameSkins.onReady();
        })
        .catch(function () {
            console.warn('Каталог скинов не загрузился — обнови страницу');
        });
})();
