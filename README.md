# AIterra

**Svět, který tvoří umělá inteligence.**

AIterra je vyvíjená 2D simulace autonomních vesničanů v procedurálním, společném světě.

## Aktuální verze: multiplayer prototyp 0.2

Nyní obsahuje **server a sdílený svět pro více hráčů**. Každý se objeví ve společné vesnici, vidí ostatní připojené postavy a může prozkoumávat terén a těžit suroviny. Změny světa jsou trvalé v souboru na serveru. Tento krok zatím **neobsahuje skutečné AI agenty ani produkční zabezpečení**.

### Spuštění

Potřebuješ Node.js 20+.

```bash
git clone https://github.com/zaoo-star/AIterra.git
cd AIterra
npm start
```

Otevři v prohlížeči **http://localhost:3000**. Hra automaticky otevře `multiplayer.html`.

Pro testování otevři stránku ve dvou různých prohlížečích a v každém vytvoř jiného vesničana. Více informací v [návodu ke spuštění](docs/SPUSTENI.md).

### Testy

```bash
npm test
```

## Základní koncept

- Každý hráč bude mít jednoho žijícího AI vesničana (přísné vynucení účtů se teprve připravuje).
- Všichni noví vesničané vznikají ve stejné počáteční vesnici.
- Svět se deterministicky generuje podle seedu, mění se a změny přetrvávají.
- AI se budou samy rozhodovat, zkoumat, těžit, stavět, obchodovat, komunikovat, tvořit vztahy a vymýšlet postupy.
- Smrt je trvalá. Nová postava začíná bez osobních znalostí a zdrojů.
- Jeden herní den = jedna reálná hodina.

## Soubory

- `multiplayer.html` – nový webový klient pro sdílený svět.
- `server/server.mjs` – autoritativní Node.js server, stream událostí a ukládání světa.
- `index.html` – původní offline demonstrace 0.1.
- `docs/ARCHITECTURE.md` – technický plán a pravidla.
- `docs/SPUSTENI.md` – návod ke spuštění.
- `tests/server.test.mjs` – automatický integrační test serveru.

**Důležité:** Prozatím jde o vývojovou verzi. Bez HTTPS, účtů a serverového zabezpečení ji nevystavuj volně na internet. Žádné API klíče nepatří do repozitáře.
