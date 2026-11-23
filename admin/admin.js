/* vasylian admin: the site owner's editor at site.com/admin/.
   Reads schema.json next to it (fields, labels, languages, the API address), signs in at the vasylian-admin Worker and saves
   the content there; the public pages pick it up with assets/js/cms.js. Photos are made smaller in the browser (<= 1600 px,
   WebP or JPEG, <= 2 MB) before they are sent. Nothing secret lives here: only this tab's 12-hour token (sessionStorage).
   Every text from the schema or the server is put in the page as text (never as HTML). */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var UI_LANGS = ['lv', 'ru', 'pl', 'et', 'uk', 'en'];
  var LANG_NAME = { lv: 'Latviešu', ru: 'Русский', pl: 'Polski', et: 'Eesti', uk: 'Українська', en: 'English' };
  var STR = {
    lv: { admin: 'Administrēšana', user: 'Lietotājvārds', pass: 'Parole', show: 'Rādīt paroli', hide: 'Slēpt paroli', signIn: 'Ieiet', signingIn: 'Pārbauda…',
      bad: 'Nepareizs lietotājvārds vai parole.', left: 'Atlikuši mēģinājumi: {n}.', locked: 'Pārāk daudz mēģinājumu. Mēģiniet vēlreiz pēc {m} min.',
      origin: 'No šīs adreses vietni rediģēt nevar.', net: 'Nav savienojuma ar serveri. Pārbaudiet internetu un mēģiniet vēlreiz.', srv: 'Serverī radās kļūda. Mēģiniet vēlreiz vēlāk.',
      expired: 'Sesija beigusies. Ielogojieties vēlreiz, izmaiņas nepazudīs.', save: 'Saglabāt', saving: 'Saglabā…',
      saved: 'Saglabāts. Vietnē izmaiņas būs redzamas pēc minūtes.', savedDemo: 'Saglabāts. Izmaiņas redzat tikai jūs.', dirty: 'Ir nesaglabātas izmaiņas',
      clean: 'Visas izmaiņas saglabātas', err: 'Neizdevās saglabāt. Mēģiniet vēlreiz.', badField: 'Lauks «{f}» nav aizpildīts pareizi.',
      unknownField: 'Lauks «{f}» vēl nav pieslēgts. Sazinieties ar izstrādātāju.', texts: 'Tekstu valoda', view: 'Skatīt vietni', logout: 'Iziet',
      undo: 'Atcelt pēdējo saglabāšanu', undoQ: 'Atgriezt vietni stāvoklī pirms pēdējās saglabāšanas?', undone: 'Atjaunots iepriekšējais variants.',
      noUndo: 'Iepriekšējā varianta nav.', add: 'Pievienot', remove: 'Dzēst', up: 'Uz augšu', down: 'Uz leju', removeQ: 'Dzēst šo ierakstu?',
      photo: 'Mainīt foto', photoUp: 'Augšupielādē foto…', photoOk: 'Foto augšupielādēts. Nospiediet «Saglabāt».',
      photoBad: 'Šo failu nevar atvērt kā foto. Izvēlieties JPG, PNG vai WEBP.', photoBig: 'Foto ir pārāk liels.', resetPhoto: 'Atjaunot oriģinālo',
      items: '{n} no {max}', demo: 'Šī ir demonstrācija: izmaiņas redzat tikai jūs, un pēc 24 stundām tās pazūd.',
      demoCreds: 'Demo pieeja: lietotājvārds {u}, parole {p}', busy: 'Uzgaidiet, foto vēl augšupielādējas.', limit: 'Sasniegts demo limits.',
      newItem: 'Jauns ieraksts', loadErr: 'Neizdevās ielādēt vietnes saturu.', schemaErr: 'Neizdevās ielādēt redaktora iestatījumus (schema.json).',
      item: 'Ieraksts {n}', orig: 'Oriģināls', empty: 'Tukšs: vietnē paliek oriģinālais teksts' },
    ru: { admin: 'Администрирование', user: 'Логин', pass: 'Пароль', show: 'Показать пароль', hide: 'Скрыть пароль', signIn: 'Войти', signingIn: 'Проверяем…',
      bad: 'Неверный логин или пароль.', left: 'Осталось попыток: {n}.', locked: 'Слишком много попыток. Попробуйте снова через {m} мин.',
      origin: 'С этого адреса редактировать сайт нельзя.', net: 'Нет связи с сервером. Проверьте интернет и попробуйте снова.', srv: 'Ошибка на сервере. Попробуйте позже.',
      expired: 'Сессия закончилась. Войдите снова, изменения не пропадут.', save: 'Сохранить', saving: 'Сохраняем…',
      saved: 'Сохранено. На сайте изменения появятся в течение минуты.', savedDemo: 'Сохранено. Изменения видите только вы.', dirty: 'Есть несохранённые изменения',
      clean: 'Все изменения сохранены', err: 'Не удалось сохранить. Попробуйте снова.', badField: 'Поле «{f}» заполнено неверно.',
      unknownField: 'Поле «{f}» ещё не подключено. Свяжитесь с разработчиком.', texts: 'Язык текстов', view: 'Открыть сайт', logout: 'Выйти',
      undo: 'Отменить последнее сохранение', undoQ: 'Вернуть сайт к состоянию до последнего сохранения?', undone: 'Предыдущий вариант восстановлен.',
      noUndo: 'Предыдущего варианта нет.', add: 'Добавить', remove: 'Удалить', up: 'Выше', down: 'Ниже', removeQ: 'Удалить эту запись?',
      photo: 'Заменить фото', photoUp: 'Загружаем фото…', photoOk: 'Фото загружено. Нажмите «Сохранить».',
      photoBad: 'Этот файл не открывается как фото. Выберите JPG, PNG или WEBP.', photoBig: 'Фото слишком большое.', resetPhoto: 'Вернуть исходное',
      items: '{n} из {max}', demo: 'Это демонстрация: изменения видите только вы, через 24 часа они исчезнут.',
      demoCreds: 'Демо-доступ: логин {u}, пароль {p}', busy: 'Подождите, фото ещё загружается.', limit: 'Достигнут лимит демо.',
      newItem: 'Новая запись', loadErr: 'Не удалось загрузить содержимое сайта.', schemaErr: 'Не удалось загрузить настройки редактора (schema.json).',
      item: 'Запись {n}', orig: 'Исходное', empty: 'Пусто: на сайте остаётся исходный текст' },
    pl: { admin: 'Panel administracyjny', user: 'Login', pass: 'Hasło', show: 'Pokaż hasło', hide: 'Ukryj hasło', signIn: 'Zaloguj się', signingIn: 'Sprawdzanie…',
      bad: 'Nieprawidłowy login lub hasło.', left: 'Pozostałe próby: {n}.', locked: 'Zbyt wiele prób. Spróbuj ponownie za {m} min.',
      origin: 'Z tego adresu nie można edytować strony.', net: 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.', srv: 'Błąd serwera. Spróbuj ponownie później.',
      expired: 'Sesja wygasła. Zaloguj się ponownie, zmiany nie zginą.', save: 'Zapisz', saving: 'Zapisywanie…',
      saved: 'Zapisano. Zmiany pojawią się na stronie w ciągu minuty.', savedDemo: 'Zapisano. Zmiany widzisz tylko Ty.', dirty: 'Niezapisane zmiany',
      clean: 'Wszystkie zmiany zapisane', err: 'Nie udało się zapisać. Spróbuj ponownie.', badField: 'Pole «{f}» jest wypełnione nieprawidłowo.',
      unknownField: 'Pole «{f}» nie jest jeszcze podłączone. Skontaktuj się z twórcą strony.', texts: 'Język tekstów', view: 'Zobacz stronę', logout: 'Wyloguj',
      undo: 'Cofnij ostatni zapis', undoQ: 'Przywrócić stronę do stanu sprzed ostatniego zapisu?', undone: 'Przywrócono poprzednią wersję.',
      noUndo: 'Brak poprzedniej wersji.', add: 'Dodaj', remove: 'Usuń', up: 'W górę', down: 'W dół', removeQ: 'Usunąć ten wpis?',
      photo: 'Zmień zdjęcie', photoUp: 'Wysyłanie zdjęcia…', photoOk: 'Zdjęcie wysłane. Naciśnij «Zapisz».',
      photoBad: 'Tego pliku nie da się otworzyć jako zdjęcia. Wybierz JPG, PNG lub WEBP.', photoBig: 'Zdjęcie jest za duże.', resetPhoto: 'Przywróć oryginał',
      items: '{n} z {max}', demo: 'To jest demo: zmiany widzisz tylko Ty i znikają po 24 godzinach.',
      demoCreds: 'Demo: login {u}, hasło {p}', busy: 'Poczekaj, zdjęcie jeszcze się wysyła.', limit: 'Osiągnięto limit demo.',
      newItem: 'Nowy wpis', loadErr: 'Nie udało się wczytać treści strony.', schemaErr: 'Nie udało się wczytać ustawień edytora (schema.json).',
      item: 'Wpis {n}', orig: 'Oryginał', empty: 'Puste: na stronie zostaje oryginalny tekst' },
    et: { admin: 'Haldus', user: 'Kasutajanimi', pass: 'Parool', show: 'Näita parooli', hide: 'Peida parool', signIn: 'Logi sisse', signingIn: 'Kontrollin…',
      bad: 'Vale kasutajanimi või parool.', left: 'Katseid jäänud: {n}.', locked: 'Liiga palju katseid. Proovige uuesti {m} minuti pärast.',
      origin: 'Sellelt aadressilt ei saa saiti muuta.', net: 'Serveriga ei saa ühendust. Kontrollige internetti ja proovige uuesti.', srv: 'Serveri viga. Proovige hiljem uuesti.',
      expired: 'Seanss on lõppenud. Logige uuesti sisse, muudatused jäävad alles.', save: 'Salvesta', saving: 'Salvestan…',
      saved: 'Salvestatud. Saidil on muudatused näha umbes minuti pärast.', savedDemo: 'Salvestatud. Muudatusi näete ainult teie.', dirty: 'Salvestamata muudatused',
      clean: 'Kõik muudatused on salvestatud', err: 'Salvestamine ebaõnnestus. Proovige uuesti.', badField: 'Väli «{f}» ei ole korrektne.',
      unknownField: 'Väli «{f}» pole veel ühendatud. Võtke ühendust arendajaga.', texts: 'Tekstide keel', view: 'Vaata saiti', logout: 'Logi välja',
      undo: 'Tühista viimane salvestus', undoQ: 'Kas taastada sait viimase salvestuse eelsesse seisu?', undone: 'Eelmine versioon on taastatud.',
      noUndo: 'Eelmist versiooni ei ole.', add: 'Lisa', remove: 'Kustuta', up: 'Üles', down: 'Alla', removeQ: 'Kas kustutada see kirje?',
      photo: 'Vaheta foto', photoUp: 'Laadin fotot üles…', photoOk: 'Foto on üles laaditud. Vajutage «Salvesta».',
      photoBad: 'Seda faili ei saa fotona avada. Valige JPG, PNG või WEBP.', photoBig: 'Foto on liiga suur.', resetPhoto: 'Taasta algne',
      items: '{n} / {max}', demo: 'See on demo: muudatusi näete ainult teie ja need kaovad 24 tunni pärast.',
      demoCreds: 'Demo: kasutajanimi {u}, parool {p}', busy: 'Oodake, foto laadimine on pooleli.', limit: 'Demo piirang on täis.',
      newItem: 'Uus kirje', loadErr: 'Saidi sisu ei õnnestunud laadida.', schemaErr: 'Redaktori seadeid (schema.json) ei õnnestunud laadida.',
      item: 'Kirje {n}', orig: 'Algne', empty: 'Tühi: saidil jääb algne tekst' },
    uk: { admin: 'Адміністрування', user: 'Логін', pass: 'Пароль', show: 'Показати пароль', hide: 'Сховати пароль', signIn: 'Увійти', signingIn: 'Перевіряємо…',
      bad: 'Неправильний логін або пароль.', left: 'Залишилося спроб: {n}.', locked: 'Забагато спроб. Спробуйте знову через {m} хв.',
      origin: 'З цієї адреси редагувати сайт не можна.', net: 'Немає зв’язку із сервером. Перевірте інтернет і спробуйте знову.', srv: 'Помилка на сервері. Спробуйте пізніше.',
      expired: 'Сесія завершилася. Увійдіть знову, зміни не зникнуть.', save: 'Зберегти', saving: 'Зберігаємо…',
      saved: 'Збережено. На сайті зміни з’являться протягом хвилини.', savedDemo: 'Збережено. Зміни бачите лише ви.', dirty: 'Є незбережені зміни',
      clean: 'Усі зміни збережено', err: 'Не вдалося зберегти. Спробуйте знову.', badField: 'Поле «{f}» заповнено неправильно.',
      unknownField: 'Поле «{f}» ще не підключене. Зверніться до розробника.', texts: 'Мова текстів', view: 'Відкрити сайт', logout: 'Вийти',
      undo: 'Скасувати останнє збереження', undoQ: 'Повернути сайт до стану перед останнім збереженням?', undone: 'Попередній варіант відновлено.',
      noUndo: 'Попереднього варіанта немає.', add: 'Додати', remove: 'Видалити', up: 'Вище', down: 'Нижче', removeQ: 'Видалити цей запис?',
      photo: 'Замінити фото', photoUp: 'Завантажуємо фото…', photoOk: 'Фото завантажено. Натисніть «Зберегти».',
      photoBad: 'Цей файл не відкривається як фото. Виберіть JPG, PNG або WEBP.', photoBig: 'Фото завелике.', resetPhoto: 'Повернути початкове',
      items: '{n} з {max}', demo: 'Це демонстрація: зміни бачите лише ви, через 24 години вони зникнуть.',
      demoCreds: 'Демо-доступ: логін {u}, пароль {p}', busy: 'Зачекайте, фото ще завантажується.', limit: 'Досягнуто ліміту демо.',
      newItem: 'Новий запис', loadErr: 'Не вдалося завантажити вміст сайту.', schemaErr: 'Не вдалося завантажити налаштування редактора (schema.json).',
      item: 'Запис {n}', orig: 'Початкове', empty: 'Порожньо: на сайті лишається початковий текст' },
    en: { admin: 'Site editor', user: 'Username', pass: 'Password', show: 'Show password', hide: 'Hide password', signIn: 'Sign in', signingIn: 'Checking…',
      bad: 'Wrong username or password.', left: 'Tries left: {n}.', locked: 'Too many tries. Try again in {m} min.',
      origin: 'The site cannot be edited from this address.', net: 'No connection to the server. Check the internet and try again.', srv: 'Server error. Please try again later.',
      expired: 'Your session has ended. Sign in again; your changes are kept.', save: 'Save', saving: 'Saving…',
      saved: 'Saved. The site shows the changes within a minute.', savedDemo: 'Saved. Only you see these changes.', dirty: 'Unsaved changes',
      clean: 'All changes saved', err: 'Could not save. Please try again.', badField: 'The field «{f}» is not filled in correctly.',
      unknownField: 'The field «{f}» is not connected yet. Please contact the developer.', texts: 'Text language', view: 'View site', logout: 'Sign out',
      undo: 'Undo the last save', undoQ: 'Return the site to how it was before the last save?', undone: 'The previous version is back.',
      noUndo: 'There is no previous version.', add: 'Add', remove: 'Delete', up: 'Move up', down: 'Move down', removeQ: 'Delete this item?',
      photo: 'Change photo', photoUp: 'Uploading the photo…', photoOk: 'Photo uploaded. Press «Save».',
      photoBad: 'This file cannot be opened as a photo. Choose a JPG, PNG or WEBP.', photoBig: 'The photo is too large.', resetPhoto: 'Restore the original',
      items: '{n} of {max}', demo: 'This is a demo: only you see your changes, and they disappear after 24 hours.',
      demoCreds: 'Demo access: username {u}, password {p}', busy: 'Please wait, a photo is still uploading.', limit: 'The demo limit is reached.',
      newItem: 'New item', loadErr: 'Could not load the site content.', schemaErr: 'Could not load the editor settings (schema.json).',
      item: 'Item {n}', orig: 'Original', empty: 'Empty: the site keeps its original text' }
  };
  var ICON = {
    eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    eyeOff: 'M3 3l18 18M10.6 6.1A10.7 10.7 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.1 3.9M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
    up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M19 12l-7 7-7-7', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    plus: 'M12 5v14M5 12h14', ext: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
    photo: 'M4 7h3l2-2h6l2 2h3v12H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2', chev: 'M6 9l6 6 6-6'
  };

  var S = null, API = '', SLUG = '', ui = 'lv', clang = null, auth = null;
  var base = {}, cur = {}, busy = 0, open = {}, dialogPromise = null;
  var store = function (kind) { try { var s = window[kind]; s.getItem('x'); return s; } catch (e) { return null; } };
  var SS = store('sessionStorage'), LS = store('localStorage');

  /* ---------------------------------------------------------------- small helpers */
  function t(k, vars) {
    var s = (STR[ui] && STR[ui][k]) || STR.en[k] || k;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, n) { return vars[n] != null ? vars[n] : m; });
    return s;
  }
  function L(x, fallback) {
    if (x == null) return fallback || '';
    if (typeof x === 'string') return x;
    return x[ui] || x.en || x.lv || x[Object.keys(x)[0]] || fallback || '';
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      (Array.isArray(c) ? c : [c]).forEach(function (x) { if (x != null && x !== false) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
    }
    return el;
  }
  function icon(name) {
    var NS = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICON[name]); s.appendChild(p);
    return s;
  }
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var langs = function () { return Array.isArray(S.langs) ? S.langs : []; };
  var isI18n = function (f) { return !!f.i18n && langs().length > 0; };
  function siteUrl(rel) {
    try { return new URL(rel || '', new URL(S.site || '../', location.href)).href; } catch (e) { return rel; }
  }

  /* ---------------------------------------------------------------- session */
  var AKEY = function () { return 'cms:auth:' + SLUG; };
  function loadAuth() {
    try {
      var a = JSON.parse(SS && SS.getItem(AKEY()) || 'null');
      if (a && a.token && a.exp - 30 > Date.now() / 1000) return a;
    } catch (e) {}
    return null;
  }
  function saveAuth(a) {
    auth = a;
    if (SS) { try { if (a) SS.setItem(AKEY(), JSON.stringify(a)); else SS.removeItem(AKEY()); } catch (e) {} }
    if (a && a.sb && LS) { try { LS.setItem('cms:sb:' + SLUG, a.sb); } catch (e) {} }
  }

  function call(method, path, body, headers) {
    var hd = Object.assign({}, headers || {});
    if (auth) hd.Authorization = 'Bearer ' + auth.token;
    var b = body;
    if (body != null && !(window.Blob && body instanceof Blob)) { b = JSON.stringify(body); hd['Content-Type'] = 'application/json'; }
    return fetch(API + path, { method: method, headers: hd, body: b, mode: 'cors', credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j || {} }; }); })
      .catch(function () { return { status: 0, j: { error: 'network' } }; });
  }
  // runs fn(); when the token has run out, asks for the password in a dialog (the edits stay) and runs fn() again
  function withSession(fn) {
    return fn().then(function (r) {
      if (r.status !== 401) return r;
      return askLogin(t('expired')).then(function () { return fn(); });
    });
  }

  /* ---------------------------------------------------------------- start */
  function fatal(msg) {
    app.className = 'app';
    app.removeAttribute('aria-busy');
    app.textContent = '';
    app.appendChild(h('div', { class: 'login' }, h('div', { class: 'login__card' }, h('p', { class: 'login__msg', role: 'alert', text: msg }))));
  }
  function pickUi() {
    var saved = LS && LS.getItem('cms:ui');
    if (saved && STR[saved]) return saved;
    if (S.ui && STR[S.ui]) return S.ui;
    var nav = (navigator.language || '').slice(0, 2).toLowerCase();
    return STR[nav] ? nav : 'lv';
  }
  function accent(c) {
    if (!/^#[0-9a-f]{6}$/i.test(c || '')) return;
    var n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    var root = document.documentElement.style;
    root.setProperty('--a', c);
    root.setProperty('--a-soft', 'rgba(' + r + ',' + g + ',' + b + ',.1)');
    root.setProperty('--a-ink', (0.2126 * r + 0.7152 * g + 0.0722 * b) > 160 ? '#1b1d1f' : '#ffffff');
  }
  function start() {
    fetch('schema.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (s) {
        S = s;
        API = String(S.api || '').replace(/\/+$/, '');
        SLUG = String(S.slug || '');
        ui = pickUi();
        clang = langs()[0] || null;
        accent(S.accent);
        document.documentElement.lang = ui;
        auth = loadAuth();
        if (auth) return enter();
        renderLogin();
      })
      .catch(function () { STR[ui] = STR[ui] || STR.lv; fatal(t('schemaErr')); });
  }
  function enter() {
    app.classList.add('is-loading');
    var sb = auth && auth.sb ? '&sb=' + encodeURIComponent(auth.sb) : '';
    return fetch(API + '/c/' + SLUG + '?fresh=1' + sb, { mode: 'cors', credentials: 'omit', cache: 'no-store' })
      .then(function (r) {
        if (r.status === 404) return { data: {} };
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (c) {
        base = withDefaults(c.data || {});
        cur = clone(base);
        renderEditor();
      })
      .catch(function () { fatal(t('loadErr')); });
  }
  // fields the content does not have yet start from the schema's "default" (when it gives one)
  function withDefaults(d) {
    (S.sections || []).forEach(function (s) {
      (s.fields || []).forEach(function (f) {
        if (d[f.key] === undefined && f['default'] !== undefined && f.type !== 'image') d[f.key] = clone(f['default']);
      });
    });
    return d;
  }

  /* ---------------------------------------------------------------- login */
  function langSelect(onChange) {
    var offered = (Array.isArray(S.uiLangs) && S.uiLangs.length ? S.uiLangs : UI_LANGS).filter(function (l) { return STR[l]; });
    var sel = h('select', { 'aria-label': 'Language', onchange: function () { ui = sel.value; if (LS) { try { LS.setItem('cms:ui', ui); } catch (e) {} } document.documentElement.lang = ui; onChange(); } },
      offered.map(function (l) { var o = h('option', { value: l, text: LANG_NAME[l] }); if (l === ui) o.selected = true; return o; }));
    return sel;
  }
  function loginCard(msg, onDone, inDialog) {
    var user = h('input', { class: 'in', id: 'cmsUser', name: 'username', autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false', required: true, maxlength: '64' });
    var pass = h('input', { class: 'in', id: 'cmsPass', name: 'password', type: 'password', autocomplete: 'current-password', required: true, maxlength: '256' });
    var eye = h('button', { type: 'button', class: 'btn btn--ghost btn--icon', 'aria-label': t('show'), 'aria-pressed': 'false' }, icon('eye'));
    eye.addEventListener('click', function () {
      var showing = pass.type === 'text';
      pass.type = showing ? 'password' : 'text';
      eye.setAttribute('aria-pressed', showing ? 'false' : 'true');
      eye.setAttribute('aria-label', t(showing ? 'show' : 'hide'));
      eye.replaceChild(icon(showing ? 'eye' : 'eyeOff'), eye.firstChild);
    });
    var go = h('button', { type: 'submit', class: 'btn btn--a login__go', text: t('signIn') });
    var out = h('p', { class: 'login__msg', role: 'alert', 'aria-live': 'assertive', text: msg || '' });
    if (S.demo && S.demo.user) { user.value = S.demo.user; pass.value = S.demo.pass || ''; }
    else if (auth && auth.user) user.value = auth.user;
    else if (LS && LS.getItem('cms:user:' + SLUG)) user.value = LS.getItem('cms:user:' + SLUG);

    var form = h('form', { class: 'login__card', novalidate: true, 'aria-labelledby': 'cmsLoginH' },
      h('p', { class: 'login__site', text: S.title || SLUG }),
      h('h1', { class: 'login__h', id: 'cmsLoginH', text: t('admin') }),
      h('label', { class: 'field', for: 'cmsUser' }, h('span', { class: 'field__l', text: t('user') }), user),
      h('label', { class: 'field', for: 'cmsPass' }, h('span', { class: 'field__l', text: t('pass') }), h('div', { class: 'pw' }, pass, eye)),
      go, out,
      S.demo && S.demo.user ? h('p', { class: 'login__demo' }, h('b', { text: t('demoCreds', { u: S.demo.user, p: S.demo.pass || '' }) }), h('br'), t('demo')) : null,
      inDialog ? null : h('div', { class: 'login__foot' }, langSelect(function () { renderLogin(out.textContent); }), h('span', { text: 'vasylian.com' })));
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!user.value.trim() || !pass.value) { out.textContent = t('bad'); (user.value.trim() ? pass : user).focus(); return; }
      go.disabled = true; go.textContent = t('signingIn'); out.textContent = '';
      var body = { slug: SLUG, user: user.value.trim(), pass: pass.value };
      var oldSb = (auth && auth.sb) || (LS && LS.getItem('cms:sb:' + SLUG));
      if (oldSb) body.sb = oldSb;
      var keep = auth;
      auth = null;                                          // the login request itself carries no token
      call('POST', '/login', body).then(function (r) {
        go.disabled = false; go.textContent = t('signIn');
        if (r.status === 200 && r.j.token) {
          pass.value = '';
          if (LS) { try { LS.setItem('cms:user:' + SLUG, body.user); } catch (e) {} }
          saveAuth({ token: r.j.token, exp: r.j.exp, user: r.j.user || body.user, sb: r.j.sb || null });
          onDone();
          return;
        }
        auth = keep;
        if (r.status === 429) out.textContent = r.j.error === 'rate_limited' ? t('locked', { m: Math.max(1, Math.ceil((r.j.retry || 600) / 60)) }) : t('limit');
        else if (r.status === 403) out.textContent = t('origin');
        else if (r.status === 401) out.textContent = t('bad') + (r.j.left != null && r.j.left <= 3 ? ' ' + t('left', { n: r.j.left }) : '');
        else out.textContent = r.status >= 500 ? t('srv') : t('net');
        pass.focus(); pass.select();
      });
    });
    setTimeout(function () { (user.value ? pass : user).focus(); }, 30);
    return form;
  }
  function renderLogin(msg) {
    app.className = 'app';
    app.removeAttribute('aria-busy');
    document.title = t('admin') + ' · ' + (S.title || SLUG);
    app.textContent = '';
    app.appendChild(h('main', { class: 'login' }, loginCard(msg, function () { enter(); })));
  }
  function askLogin(msg) {
    if (dialogPromise) return dialogPromise;
    dialogPromise = new Promise(function (resolve) {
      var dlg = h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' });
      dlg.appendChild(loginCard(msg, function () { document.body.removeChild(dlg); dialogPromise = null; resolve(); }, true));
      document.body.appendChild(dlg);
    });
    return dialogPromise;
  }

  /* ---------------------------------------------------------------- values */
  function getV(obj, f) {
    var v = obj[f.key];
    if (isI18n(f)) return v && typeof v === 'object' && typeof v[clang] === 'string' ? v[clang] : '';
    return typeof v === 'string' ? v : '';
  }
  function setV(obj, f, val) {
    if (isI18n(f)) {
      var o = obj[f.key] && typeof obj[f.key] === 'object' && !Array.isArray(obj[f.key]) ? obj[f.key] : {};
      o[clang] = val;
      obj[f.key] = o;
    } else obj[f.key] = val;
    dirtyCheck();
  }
  function emptyItem(f) {
    if (!(f.fields || []).length) return '';
    return {};
  }
  function itemEmpty(it) {
    if (typeof it === 'string') return it.trim() === '';
    return Object.keys(it || {}).every(function (k) {
      var v = it[k];
      if (v && typeof v === 'object') return Object.keys(v).every(function (l) { return !String(v[l] || '').trim(); });
      return !String(v || '').trim();
    });
  }
  function forSave() {
    var d = clone(cur);
    (S.sections || []).forEach(function (s) {
      (s.fields || []).forEach(function (f) {
        if (f.type === 'list' && Array.isArray(d[f.key])) d[f.key] = d[f.key].filter(function (it) { return !itemEmpty(it); });
      });
    });
    return d;
  }
  var isDirty = function () { return JSON.stringify(forSave()) !== JSON.stringify(base); };

  /* ---------------------------------------------------------------- editor */
  var statusEl = null, saveBtn = null, undoBtn = null;
  function status(msg, kind) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = 'bar__st' + (kind ? ' is-' + kind : '');
  }
  function dirtyCheck() {
    var d = isDirty();
    if (saveBtn) saveBtn.disabled = !d;
    status(d ? t('dirty') : t('clean'), d ? 'dirty' : '');
  }
  function fieldLabel(path) {
    var top = String(path || '').split('.')[0];
    var found = null;
    (S.sections || []).forEach(function (s) { (s.fields || []).forEach(function (f) { if (f.key === path || f.key === top || path.indexOf(f.key + '.') === 0) found = found || f; }); });
    if (!found) return path;
    var sub = path.slice(found.key.length + 1);
    var sf = sub && (found.fields || []).filter(function (x) { return x.key === sub; })[0];
    return L(found.label, found.key) + (sf ? ' / ' + L(sf.label, sf.key) : '');
  }

  function textField(obj, f, id) {
    var area = f.type === 'textarea';
    var max = f.max || (area ? 3000 : f.type === 'price' ? 40 : 200);
    var input = h(area ? 'textarea' : 'input', { class: 'in' + (f.type === 'price' ? ' in--price' : ''), id: id, maxlength: String(max), rows: area ? String(f.rows || 4) : null,
      placeholder: f.placeholder ? L(f.placeholder) : (getV(base, f) ? null : t('empty')), spellcheck: 'true', autocomplete: 'off' });
    input.value = getV(obj, f);
    var n = h('span', { class: 'field__n', 'aria-hidden': 'true' });
    var wrap = h('label', { class: 'field', for: id }, h('span', { class: 'field__l' }, L(f.label, f.key), n), input, f.help ? h('p', { class: 'field__h', text: L(f.help) }) : null);
    function upd() {
      n.textContent = input.value.length + '/' + max;
      n.className = 'field__n' + (input.value.length > max * 0.9 ? ' is-near' : '');
      if (area) { input.style.height = 'auto'; input.style.height = Math.min(Math.max(input.scrollHeight + 2, 88), 560) + 'px'; }
    }
    input.addEventListener('input', function () {
      var v = area ? input.value : input.value.replace(/[\r\n]+/g, ' ');
      setV(obj, f, v);
      upd();
      wrap.classList.toggle('is-changed', obj === cur && getV(cur, f) !== getV(base, f));
    });
    setTimeout(upd, 0);
    return wrap;
  }

  function photoField(obj, f, id) {
    var val = getV(obj, f);
    var img = h('img', { alt: '', loading: 'lazy', decoding: 'async' });
    var box = h('div', { class: 'ph__img' }, img);
    var tag = h('span', { class: 'ph__tag', text: t('orig') });
    var msg = h('p', { class: 'ph__msg', role: 'status', 'aria-live': 'polite' });
    var file = h('input', { type: 'file', id: id, accept: 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif' });
    var pick = h('label', { class: 'btn btn--s', for: id }, icon('photo'), h('span', { text: t('photo') }));
    var reset = h('button', { type: 'button', class: 'btn btn--s btn--ghost', text: t('resetPhoto') });
    // the original photo: the site's own file the field started with (its path in the content), or the schema's "default"
    var orig = /^assets\//.test(val) ? val : (f['default'] || '');
    function show(v) {
      var shown = v || orig;
      var src = !shown ? '' : shown.indexOf('/i/') === 0 ? API + shown : siteUrl(shown);
      if (src) { img.src = src; img.hidden = false; } else { img.removeAttribute('src'); img.hidden = true; }
      var isOrig = !!orig && (!v || v === orig);
      if (isOrig) box.appendChild(tag); else if (tag.parentNode) tag.parentNode.removeChild(tag);
      reset.hidden = isOrig || !orig;
    }
    show(val);
    reset.addEventListener('click', function () { setV(obj, f, orig); show(orig); msg.textContent = ''; msg.className = 'ph__msg'; });
    file.addEventListener('change', function () {
      var fl = file.files && file.files[0];
      file.value = '';
      if (!fl) return;
      busy++;
      box.classList.add('is-busy');
      msg.className = 'ph__msg'; msg.textContent = t('photoUp');
      shrink(fl).then(function (blob) {
        return withSession(function () { return call('POST', '/img/' + SLUG, blob, { 'Content-Type': blob.type }); });
      }).then(function (r) {
        if (r.status === 200 && r.j.path) {
          setV(obj, f, r.j.path);
          show(r.j.path);
          msg.textContent = t('photoOk');
        } else {
          msg.className = 'ph__msg is-err';
          msg.textContent = r.status === 413 ? t('photoBig') : r.status === 415 || r.status === 400 ? t('photoBad') : r.status === 429 ? t('limit') : r.status === 403 ? t('origin') : t('net');
        }
      }, function (e) {
        msg.className = 'ph__msg is-err';
        msg.textContent = e === 'too_large' ? t('photoBig') : t('photoBad');
      }).then(function () { busy--; box.classList.remove('is-busy'); });
    });
    return h('div', { class: 'field' },
      h('span', { class: 'field__l', text: L(f.label, f.key) }),
      h('div', { class: 'ph' }, box, h('div', null, h('div', { class: 'ph__acts' }, pick, reset), file, f.help ? h('p', { class: 'field__h', text: L(f.help) }) : null, msg)));
  }

  function listField(f, id) {
    if (!Array.isArray(cur[f.key])) cur[f.key] = [];
    var arr = cur[f.key];
    var max = f.max || 50;
    var box = h('div', { class: 'lst' });
    var count = h('span', { class: 'lst__k' });
    var add = h('button', { type: 'button', class: 'btn btn--s lst__add' }, icon('plus'), h('span', { text: t('add') }));
    // long lists start folded (the names stay in view); an item opens with a click on its name, a new one opens by itself
    var openSet = typeof WeakSet === 'function' ? new WeakSet() : null;
    var foldByDefault = arr.length > 3;
    function title(it, i) {
      var first = (f.fields || []).filter(function (x) { return x.type === 'text'; })[0];
      var v = first ? getV(it, first) : (typeof it === 'string' ? it : '');
      return v ? v.slice(0, 60) : t('item', { n: i + 1 });
    }
    function draw() {
      box.textContent = '';
      arr.forEach(function (it, i) {
        var plain = !(f.fields || []).length;
        var body = h('div', { class: 'lst__b' });
        if (plain) {
          var pf = { key: '_', type: 'text', max: f.itemMax || 300, label: t('item', { n: i + 1 }) };
          var holder = { _: it };
          var tf = textField(holder, pf, id + '-' + i);
          tf.querySelector('input').addEventListener('input', function () { arr[i] = holder._; dirtyCheck(); });
          body.appendChild(tf);
        } else {
          (f.fields || []).forEach(function (sf, k) {
            body.appendChild(sf.type === 'image' ? photoField(it, sf, id + '-' + i + '-' + k) : textField(it, sf, id + '-' + i + '-' + k));
          });
        }
        var upB = h('button', { type: 'button', class: 'btn btn--ghost btn--icon', 'aria-label': t('up'), title: t('up'), disabled: i === 0 }, icon('up'));
        var dnB = h('button', { type: 'button', class: 'btn btn--ghost btn--icon', 'aria-label': t('down'), title: t('down'), disabled: i === arr.length - 1 }, icon('down'));
        var rmB = h('button', { type: 'button', class: 'btn btn--ghost btn--icon', 'aria-label': t('remove'), title: t('remove') }, icon('trash'));
        upB.addEventListener('click', function () { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); draw(); dirtyCheck(); });
        dnB.addEventListener('click', function () { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); draw(); dirtyCheck(); });
        rmB.addEventListener('click', function () { if (itemEmpty(it) || window.confirm(t('removeQ'))) { arr.splice(i, 1); draw(); dirtyCheck(); } });
        var isObj = it && typeof it === 'object';
        var shut = !plain && foldByDefault && isObj && openSet && !openSet.has(it);
        var name = h('button', { type: 'button', class: 'lst__n', 'aria-expanded': String(!shut), text: plain ? t('item', { n: i + 1 }) : title(it, i) });
        var row = h('div', { class: 'lst__i', 'data-open': String(!shut) }, h('div', { class: 'lst__h' }, name, upB, dnB, rmB), body);
        name.addEventListener('click', function () {
          var o = row.getAttribute('data-open') !== 'true';
          row.setAttribute('data-open', String(o)); name.setAttribute('aria-expanded', String(o));
          if (isObj && openSet) { if (o) openSet.add(it); else openSet['delete'](it); }
        });
        box.appendChild(row);
      });
      count.textContent = t('items', { n: arr.length, max: max });
      add.disabled = arr.length >= max;
    }
    add.addEventListener('click', function () {
      if (arr.length >= max) return;
      var fresh = emptyItem(f);
      if (fresh && typeof fresh === 'object' && openSet) openSet.add(fresh);
      arr.push(fresh);
      draw();
      dirtyCheck();
      var last = box.lastElementChild;
      if (last) { var inp = last.querySelector('input,textarea'); if (inp) inp.focus(); last.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    });
    draw();
    return h('div', { class: 'field' }, h('span', { class: 'field__l' }, L(f.label, f.key), count), f.help ? h('p', { class: 'field__h', text: L(f.help) }) : null, box, add);
  }

  function renderEditor() {
    app.className = 'app';
    app.removeAttribute('aria-busy');
    document.title = t('admin') + ' · ' + (S.title || SLUG);
    var y = window.scrollY;
    app.textContent = '';
    var viewHref = siteUrl('') + (siteUrl('').indexOf('?') < 0 ? '?' : '&') + 'cms=fresh';
    var top = h('header', { class: 'top' },
      h('div', { class: 'top__t' }, h('span', { class: 'top__site', text: S.title || SLUG }), h('span', { class: 'top__sub', text: t('admin') + (auth && auth.user ? ' · ' + auth.user : '') })),
      langSelect(renderEditor),
      h('a', { class: 'btn btn--s btn--ghost', href: viewHref, target: '_blank', rel: 'noopener' }, icon('ext'), h('span', { class: 'hide-s', text: t('view') })),
      h('button', { type: 'button', class: 'btn btn--s btn--ghost', 'aria-label': t('logout'), title: t('logout'), onclick: logout }, icon('out'), h('span', { class: 'hide-s', text: t('logout') })));
    var main = h('main', { class: 'wrap', id: 'cmsMain' });
    if (S.demo) main.appendChild(h('p', { class: 'notice', text: t('demo') }));
    if (langs().length > 1) {
      main.appendChild(h('div', { class: 'clang', role: 'group', 'aria-label': t('texts') }, h('span', { class: 'clang__k', text: t('texts') }),
        h('div', { class: 'seg' }, langs().map(function (l) {
          return h('button', { type: 'button', 'aria-pressed': String(l === clang), lang: l, text: l.toUpperCase(), onclick: function () { if (l !== clang) { clang = l; renderEditor(); } } });
        }))));
    }
    (S.sections || []).forEach(function (s, si) {
      var id = 's-' + (s.id || si);
      if (open[id] === undefined) open[id] = true;
      var head = h('button', { type: 'button', class: 'card__h', 'aria-expanded': String(open[id]), 'aria-controls': id + '-b' }, h('span', { text: L(s.label, s.id) }), icon('chev'));
      var body = h('div', { class: 'card__b', id: id + '-b' }, s.help ? h('p', { class: 'card__d', text: L(s.help) }) : null);
      (s.fields || []).forEach(function (f, fi) {
        var fid = id + '-' + fi;
        body.appendChild(f.type === 'list' ? listField(f, fid) : f.type === 'image' ? photoField(cur, f, fid) : textField(cur, f, fid));
      });
      var card = h('section', { class: 'card', 'data-open': String(open[id]) }, head, body);
      head.addEventListener('click', function () { open[id] = !open[id]; card.setAttribute('data-open', String(open[id])); head.setAttribute('aria-expanded', String(open[id])); });
      main.appendChild(card);
    });
    statusEl = h('p', { class: 'bar__st', role: 'status', 'aria-live': 'polite' });
    undoBtn = h('button', { type: 'button', class: 'btn btn--s btn--ghost', title: t('undo'), onclick: undo }, icon('undo'), h('span', { class: 'hide-s', text: t('undo') }));
    saveBtn = h('button', { type: 'button', class: 'btn btn--a', text: t('save'), onclick: save });
    var bar = h('div', { class: 'bar' }, h('div', { class: 'bar__in' }, statusEl, undoBtn, saveBtn));
    app.appendChild(top); app.appendChild(main); app.appendChild(bar);
    dirtyCheck();
    window.scrollTo(0, y);
  }

  function save() {
    if (busy) { status(t('busy'), 'err'); return; }
    var data = forSave();
    saveBtn.disabled = true; saveBtn.textContent = t('saving'); status(t('saving'));
    withSession(function () { return call('PUT', '/c/' + SLUG, { data: data }); }).then(function (r) {
      saveBtn.textContent = t('save');
      if (r.status === 200) {
        base = clone(data);
        var listsChanged = JSON.stringify(cur) !== JSON.stringify(data);
        cur = clone(data);
        if (listsChanged) renderEditor();
        dirtyCheck();
        status(r.j.sandbox ? t('savedDemo') : t('saved'), 'ok');
        app.querySelectorAll('.field.is-changed').forEach(function (el) { el.classList.remove('is-changed'); });
        return;
      }
      saveBtn.disabled = false;
      if (r.status === 400 && r.j.error === 'unknown_field') status(t('unknownField', { f: fieldLabel(r.j.key) }), 'err');
      else if (r.status === 400 && r.j.key) status(t('badField', { f: fieldLabel(r.j.key) }), 'err');
      else if (r.status === 403) status(t('origin'), 'err');
      else if (r.status === 429) status(t('limit'), 'err');
      else if (r.status === 0) status(t('net'), 'err');
      else status(t('err'), 'err');
    });
  }
  function undo() {
    if (!window.confirm(t('undoQ'))) return;
    withSession(function () { return call('POST', '/c/' + SLUG + '/restore'); }).then(function (r) {
      if (r.status === 200) { enter().then(function () { status(t('undone'), 'ok'); }); }
      else if (r.status === 404) status(t('noUndo'), 'err');
      else status(r.status === 0 ? t('net') : t('err'), 'err');
    });
  }
  function logout() {
    if (isDirty() && !window.confirm(t('dirty') + '. ' + t('logout') + '?')) return;
    saveAuth(null);
    base = {}; cur = {};
    renderLogin();
  }
  window.addEventListener('beforeunload', function (e) {
    if (auth && statusEl && isDirty()) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------------------------------------------------------------- photos: smaller in the browser before upload */
  function decode(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return viaImg(file); });
    }
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res(im); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); };
      im.onerror = function () { URL.revokeObjectURL(u); rej('decode'); };
      im.src = u;
    });
  }
  function toBlob(c, type, q) { return new Promise(function (res) { c.toBlob(res, type, q); }); }
  function shrink(file) {
    if (file.size > 40 * 1024 * 1024) return Promise.reject('too_large');
    return decode(file).then(function (src) {
      var w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
      if (!w0 || !h0) throw 'decode';
      var k = Math.min(1, 1600 / Math.max(w0, h0));
      var w = Math.max(1, Math.round(w0 * k)), hh = Math.max(1, Math.round(h0 * k));
      // halve in steps first: one big jump down makes a photo grainy
      var cw = w0, ch = h0, cur2 = src;
      while (cw / 2 >= w * 1.1) {
        var c2 = document.createElement('canvas');
        c2.width = Math.round(cw / 2); c2.height = Math.round(ch / 2);
        var x2 = c2.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(cur2, 0, 0, c2.width, c2.height);
        cur2 = c2; cw = c2.width; ch = c2.height;
      }
      var c = document.createElement('canvas');
      c.width = w; c.height = hh;
      var x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(cur2, 0, 0, w, hh);
      if (src.close) src.close();
      var qs = [0.86, 0.8, 0.72, 0.62, 0.52];
      var i = 0;
      function next() {
        if (i >= qs.length) throw 'too_large';
        var q = qs[i++];
        return toBlob(c, 'image/webp', q).then(function (b) {
          if (!b || b.type !== 'image/webp') return toBlob(c, 'image/jpeg', q);     // Safari before 17 cannot write WebP
          return b;
        }).then(function (b) {
          if (!b) throw 'decode';
          if (b.size <= 2 * 1024 * 1024 - 2048) return b;
          return next();
        });
      }
      return next();
    });
  }

  start();
})();
