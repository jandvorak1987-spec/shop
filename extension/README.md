# MyShop – Hlídač cen (rozšíření pro Chrome)

Na stránce e-shopu jedním klikem přidá produkt do hlídače cen v MyShopu. Zapisuje do stejné Firebase databáze jako aplikace, takže produkt se hned objeví i v telefonu.

## Instalace
1. Chrome → `chrome://extensions` → zapni „Režim pro vývojáře“.
2. „Načíst rozbalené“ → vyber složku `extension/`.
3. V nastavení rozšíření vlož odkaz pro spárování z MyShopu (Nastavení → Firebase → „Kopírovat odkaz pro spárování“) a adresu aplikace.

## Jak se používá
- Na stránce produktu klikni na ikonu. „Hlídat ve všech obchodech“ najde produkt podle názvu (Heureka + Idealo), „Hlídat jen tuto stránku“ čte cenu přímo z tohoto e-shopu.
- Zadat jde i název v poli v okně rozšíření.
- Každou hodinu kontroluje pokles ceny podle stejných pravidel jako aplikace a pošle oznámení. Číslo na ikoně ukazuje počet produktů s poklesem.

## Omezení
- Chrome na Androidu rozšíření nepodporuje. Na telefonu použij nainstalovanou aplikaci MyShop (sdílení odkazu z prohlížeče do aplikace už umí).
- Pokud v MyShopu zapneš přihlášení a zamkneš databázi na `auth != null`, rozšíření se k datům nedostane.
