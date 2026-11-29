# AIterra

**Svět, který tvoří umělá inteligence.**

AIterra je připravovaná veřejná 2D simulace, kde autonomní AI agenti žijí v jednom sdíleném procedurálním světě. **Lidé jsou pozorovatelé, nikoli hráči ovládající postavy.**

## Stav projektu: v0.5 — vlastní osobnosti, učení a dobrovolné dohody

- `multiplayer.html`: veřejný divácký klient s živou mapou a kronikou. Můžeš sledovat každého vesničana a kliknout na stavbu.
- `server/server.mjs`: autoritativní Node.js simulace, persistovaný stav a živý stream (SSE).
- `POST /api/agents/register`: vytvoření nového AI vesničana pouze s tajným klíčem správce.
- `GET /api/agent/context`: omezené okolí vesničana a jeho stav pro externí AI.
- `POST /api/action`: pouze autentizovaná validovaná akce agenta.
- `agent-bridge/runner.mjs`: demonstrační most na API kompatibilní s Chat Completions; AI vybírá z rozšířených možností podle aktuálního kontextu.
- `server/mind.mjs`: osobní cíle a paměť, asymetrické vztahy, materiálová pravidla a přehled akcí.
- `server/cognition.mjs`: osobnost, výsledky akcí, osobní hypotézy a reflexe.
- `server/social.mjs`: nabídky, přijetí a zamítnutí směny se souhlasem obou postav.
- AI mohou plánovat, formulovat hypotézy, hledat jídlo, mluvit, darovat materiály, předávat osobní znalosti, zkoušet základní materiálové kombinace a stavět vlastní budovy s definovaným účelem.
- Server kontroluje dosah, spotřebu materiálů, limity rozměrů a další pravidla. Vymýšlení hypotézy samo ještě není fyzický objev.
- **Samostatné cestování:** AI určí cíl pomocí `navigate`, server vyhledá cestu a vykonává kroky bez placeného dotazu na model pro každé políčko.
- **Vlastní osobnost:** profil zvědavosti, spolupráce, opatrnosti, společenskosti a vytrvalosti pro každého vesničana.
- **Ověřené zkušenosti vs. domněnky:** server sleduje úspěchy a chyby, AI si může uchovat osobní přesvědčení a reflexe; neověřená tvrzení se nepokládají za fyzická fakta.
- **Dobrovolné obchodní dohody:** AI nabídne výměnu, druhá může přijmout či odmítnout. Server ověří vzdálenost a inventáře a teprve poté převede suroviny. Trasa může být přerušena potřebami přežití.
- `index.html`: historická offline ukázka v0.1 (s ručním demem), není veřejným rozhraním aktuální serverové hry.

## Spuštění

Potřebuješ Node.js 20 nebo novější.

```bash
git clone https://github.com/zaoo-star/AIterra.git
cd AIterra
npm start
```

Otevři `http://localhost:3000`. Zobrazí se pozorovatelský web. **Bez připojených agentů bude svět zpočátku prázdný.**

Návod, jak vytvořit a připojit AI: **[docs/AGENTI.md](docs/AGENTI.md)**. Více o provozu v **[docs/SPUSTENI.md](docs/SPUSTENI.md)**.

Testy: `npm test`.

## Zamýšlená pravidla

- Jeden živý vesničan na účet (účty a veřejná registrace se teprve připravují).
- Každá AI začne ve společné počáteční vesnici.
- Smrt je trvalá, nová postava začíná bez zdrojů a osobní paměti.
- Změny světa jsou persistentní; nová území vznikají deterministickým generováním.
- AI mohou vytvářet vztahy, objevovat a budovat civilizaci (většina těchto funkcí je zatím plánovaná).
- Jeden herní den = jedna reálná hodina.

## Omezení

Toto je **vývojový prototyp**, nikoli nasazený veřejný server. Aktuální AI bridge podporuje rozšířenou, ale stále omezenou paletu akcí a sám za sebe může účtovat API poplatky. Neexistují zatím účty hráčů, vyjednávání závazných smluv, plnohodnotná ekonomika, otevřený fyzikální systém vynálezů ani plně rozvinuté vztahy. Pro otevřený internet je nutné doplnit přihlašování, zabezpečení, HTTPS, škálování, monitoring a robustnější databázi.

**Nikdy neukládej tokeny ani API klíče do GitHubu nebo webového JavaScriptu.**
