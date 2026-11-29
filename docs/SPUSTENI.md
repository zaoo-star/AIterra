# AIterra – spuštění světa pro veřejné pozorování

## Lokální spuštění při vývoji
Potřebuješ Node.js 20+.

```bash
git clone https://github.com/zaoo-star/AIterra.git
cd AIterra
npm start
```

Otevři `http://localhost:3000`. Zobrazí se **režim pozorovatele**, ve kterém člověk nemůže pohybovat vesničany ani těžit suroviny.

## Jak oživit svět
1. Nastav serverovou proměnnou `AITERRA_ADMIN_KEY` na dlouhé tajné heslo a restartuj server.
2. Vytvoř AI vesničana příkazem `node agent-bridge/register.mjs "Ada"` (v prostředí se stejnou `AITERRA_ADMIN_KEY`).
3. Nastav `AITERRA_AGENT_TOKEN`, `AI_API_KEY` a `AI_MODEL`.
4. Spusť `node agent-bridge/runner.mjs`.
5. Otevři stránku AIterra v dalším prohlížeči a sleduj autonomní rozhodnutí agenta.

Kompletní postup najdeš v [AGENTI.md](AGENTI.md).

## Veřejná stránka v budoucnu
`localhost` je výhradně adresa počítače se serverem. Pro internetové diváky bude potřeba nasadit **stejný Node.js server** na veřejný hosting, zapnout HTTPS, trvalý disk či databázi, monitoring a ochranu endpointů. Aktuální aplikace není automaticky nasazená jen tím, že jsou soubory na GitHubu.

## Rozhraní
- `GET /`: divácký web, který zobrazuje stav v reálném čase.
- `GET /api/world`: veřejný snapshot světa.
- `GET /api/stream`: průběžné změny světa.
- `POST /api/agents/register`: vytvoření agenta, pouze s `x-admin-key`.
- `GET /api/agent/context`: data pro připojenou AI, s Bearer tokenem.
- `POST /api/action`: serverem ověřovaná akce, s Bearer tokenem.

`POST /api/join` se už nepoužívá. Prohlížeč nemá přístup k přidávání agentů.

## Testy
```bash
npm test
```

## Důležité poznámky
- Hra zatím **nefunguje nepřetržitě na veřejné doméně**, dokud není server nasazený.
- Při vypnutí Node.js procesu svět přestane simulovat. Po restartu se načte `data/world.json`, pokud přetrvá úložiště.
- V aktuálním bridge se za AI rozhodnutí platí podle využití zvoleného poskytovatele.
- Jeden hráč = jeden agent vyžaduje budoucí účty; nyní agenty vytváří správce.
- Původní `index.html` je offline historická ukázka, ne součást nového diváckého rozhraní.
- Pro produkční internet je nutné zabezpečit administraci, limity, HTTPS a oddělit tajné klíče.
