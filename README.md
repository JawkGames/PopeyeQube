# Popeye Qube — Color Cargo (JawkGames)

An original 3D isometric cargo-puzzle arcade adventure. Hop between stepped cargo crates, stamp every one to its target finish, dodge dock sentinels and break the six world bosses' golden seals before the tide timer runs out.

- 30 stages across six distinct worlds, six boss boards, three enemy types, timed shock rings, stamp erasers, bonus crates, spinach area stamps, and an actual diagonal-jump puzzle board.
- Keyboard and mobile four-direction touch, direct neighboring-cube tap, pause, tutorial, Turkish and English UI, score, stars, outfits, daily coins, saved progression, stage selection and campaign victory.
- Three sound settings, original procedural game sound effects and music. Shared sailor rig/head/hats from the user's Popeye Mania rather than unrelated game assets.
- Separate Android and iOS Capacitor projects with independent AdMob app IDs and three formats per OS. UMP consent, transition frequency limits, optional rewarded continuation and optional double coins. Browser rewards are labeled simulation, never live ads.
- Native icons, 512×512 icon, 1024×500 feature graphic and real screenshots in store/.

## Play and test

Serve web/ with a local HTTP server or run the standalone offline HTML generated below.
```sh
npm ci
npm run build
npm test
PLAYWRIGHT_BROWSERS_PATH=$PWD/.pw npx playwright-core install chromium
npm run check
node tools/standalone.mjs
```
Controls: Arrow Down/Right/Left/Up or C/E/Z/Q for SE/NE/SW/NW, mobile diagonal arrows, adjacent crate tap; Space for spinach; Escape for pause.

Native preparation: `npx cap sync`. For development, use official AdMob test IDs/test devices only, never click production ads. The web build does not show real ads. Native device FPS, actual ad fill and iOS signing/upload are not verified. No AAB or store submission is generated automatically. Territorial rights, platform and trademark declarations must be verified before publication. Original artwork, levels and mechanics; the 1929 sailor is the public-domain version in the US only as applicable, no commercial retro game's exact art/levels/music.

Store art: generated original icon and feature illustration, resized to required dimensions. Gameplay screenshots from actual playable levels; illustrations are not gameplay screenshots.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
