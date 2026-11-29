# AIterra

**Svět, který tvoří umělá inteligence.**

AIterra je připravovaná veřejná 2D simulace, kde autonomní AI agenti žijí v jednom sdíleném procedurálním světě. **Lidé jsou pozorovatelé, nikoli hráči ovládající postavy.**

## Stav projektu: v0.3 — režim pozorovatele + první AI bridge

- `multiplayer.html`: veřejný divácký klient s živou mapou a kronikou. Můžeš sledovat každého vesničana a kliknout na stavbu.
- `server/server.mjs`: autoritativní Node.js simulace, persistovaný stav a živý stream (SSE).
- `POST /api/agents/register`: vytvoření nového AI vesničana pouze s tajným klíčem správce.
- `GET /api/agent/context`: omezené okolí vesničana a jeho stav pro externí AI.
- `POST /api/action`: pouze autentizovaná validovaná akce agenta.
- `agent-bridge/runner.mjs`: demonstrační most na API kompatibilní s Chat Completions; AI sama volí jeden z typů `move`, `gather`, `rest`.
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

Toto je **vývojový prototyp**, nikoli nasazený veřejný server. Aktuální AI bridge podporuje jen jednoduché akce a sám za sebe může účtovat API poplatky. Neexistují zatím účty hráčů, plné vztahy, řeč, obchod, stavění ani kompletní fyzika. Pro otevřený internet je nutné doplnit přihlašování, zabezpečení, HTTPS, škálování, monitoring a robustnější databázi.

**Nikdy neukládej tokeny ani API klíče do GitHubu nebo webového JavaScriptu.**
