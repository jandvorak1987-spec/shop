# MyShop – Osobní nákupní centrum

Statická PWA (žádný build, žádný server). Soubory: `index.html`, `manifest.json`, `sw.js`, ikony `icon-*.png`, `vercel.json`.

## 1) Nasazení (zdarma, HTTPS = nutné pro instalaci na plochu)

### Vercel (doporučeno)
1. Na github.com vytvoř nový repozitář `myshop` a přes „Add file → Upload files“ nahraj **všechny soubory z tohoto balíčku** (včetně `.nojekyll`, `vercel.json`).
2. vercel.com → Add New → Project → vyber repozitář → Framework Preset **Other**, Build Command prázdný, Output Directory `.` → Deploy.
3. Dostaneš adresu `https://myshop-xxx.vercel.app`.

### GitHub Pages (alternativa)
Repozitář → Settings → Pages → Branch `main` / root → Save. Adresa: `https://<uživatel>.github.io/myshop/`.

## 2) Instalace na plochu
- **Android (Chrome):** menu ⋮ → Instalovat aplikaci.
- **iPhone (Safari):** Sdílet → Přidat na plochu.
- **PC (Chrome/Edge):** ikona instalace v adresním řádku.

## 3) Synchronizace telefon ↔ PC (Firebase Realtime Database)
Databáze `myshop-jan` (Belgie) je už vytvořená a její adresa je v aplikaci předvyplněná. Pravidla: kořen je zamčený, čte a zapisuje se jen na tajné cestě (`$secret`).
- **Spárování zařízení:** otevři na každém zařízení adresu aplikace s koncovkou `#sync-<tajná-cesta>`. Cesta se uloží a odkaz se z adresy sám odstraní.
- Nebo ručně: Nastavení → Firebase → vlož cestu → Uložit. „Kopírovat odkaz pro spárování“ vytvoří odkaz pro další zařízení.
- Změny se přenášejí automaticky (při otevření, každou minutu a po změně). Přílohy dokladů se nepřenášejí. Při souběžných úpravách vyhrává novější změna.
- Cesta funguje jako heslo – nikomu ji nesděluj.

## 4) Vlastní data
- Nastavení → Import JSON (záloha), nebo na Přehledu „Přidat objednávku“ (vložení e-mailu/SMS, nahrání dokladu).
- Záloha: Nastavení → Export JSON.

## Poznámka k cenám
Hlídač cen běží bez serveru, proto jsou nabídky a historie cen **simulované**. Skutečné ceny vyžadují backend (např. Vercel Function), který stránky e-shopů stahuje.

## Automatický import z Gmailu
Soubor `gmail-import.gs` je skript pro Google Apps Script (nenasazuje se na Vercel). Jednou ho vlož na script.google.com,
spusť funkci `nastavit` a potvrď přístup ke Gmailu. Pak každých 10 minut zapisuje nové objednávky a změny stavu
(vyzvednutí, PIN, doručení) do Firebase a aplikace je sama stáhne.

## Fotky produktů
Funkce `api/image.js` (Vercel) hledá fotku podle názvu produktu a aplikace si ji uloží k objednávce / hlídanému produktu.
Funguje jen na nasazené adrese (Vercel), ne při otevření souboru z disku. Nepovedené nebo nenalezené fotky nahrazuje barevná dlaždice.

## Automatické ceny (Hlídač cen)
- V hlídači stačí napsat název produktu. `api/price.js` najde produkt na Heurece.cz a vrátí ceny všech obchodů.
- Aplikace ceny obnovuje při otevření (nejvýš co 6 hodin) a ukládá denní historii.
- **Kontrola i při zavřené aplikaci:** `api/cron.js` běží denně (vercel.json). Ve Vercelu → Settings → Environment Variables přidej
  `FB_PATH` = tvoje tajná cesta (např. `myshop-cc1b69cfe28b219b0a2c`) a znovu nasaď (Redeploy). Volitelně `CRON_SECRET`.

## Amazon.de a německé ceny
- **Idealo.de:** ke každému produktu se přidá řádek „Idealo.de (nejnižší v EU)" s cenou převedenou na Kč kurzem ČNB (bez dopravy do ČR). Pokud Idealo server blokuje, řádek se prostě nezobrazí.
- **Amazon.de přes Keepa / CamelCamelCamel:** založ si zdarma sledování produktu s upozorněním e-mailem. Apps Script (`gmail-import.gs`, funkce `cenoveAlerty`) e-mail najde,
  spáruje s produktem v hlídači podle názvu (nebo založí nový) a zapíše cenu „Amazon.de". Zpracované e-maily dostanou štítek `myshop-ceny`.

## Hlídač cen – jak zadávat
- **Název produktu** (např. `JBL Tour One M2`) → najdou se všechny obchody a ceny (Heureka + Idealo.de).
- **Odkaz na konkrétní nabídku** (např. adresa na alza.cz) → hlídá se jen tato nabídka (cena se čte ze stránky). U chráněných webů (Amazon) to nemusí projít – pak použij Keepa/CamelCamelCamel e-maily.
- **Odkaz na produkt na Heurece** → porovnání všech obchodů z této stránky.
