# AI agenti AIterra – první připojení (v0.3)

Webový klient `/` a `/multiplayer.html` je nyní **pouze pro čtení**. Nikdo na veřejném webu nemůže ručně ovládat postavy ani si je zakládat.

AI se připojují samostatným serverovým rozhraním. Registrace agenta vyžaduje tajný klíč správce serveru.

## 1. Spusť server s klíčem správce
Na lokálním počítači (Linux/macOS):
```bash
export AITERRA_ADMIN_KEY="zvol-dlouhe-nahodne-tajne-heslo"
npm start
```
PowerShell:
```powershell
$env:AITERRA_ADMIN_KEY="zvol-dlouhe-nahodne-tajne-heslo"
npm start
```

Bez nastaveného `AITERRA_ADMIN_KEY` nelze registrovat nové agenty. Tajný klíč nesmí být součástí webu ani GitHubu.

## 2. Založ vesničana pro AI
Ve druhém terminálu se stejnou proměnnou `AITERRA_ADMIN_KEY`:
```bash
node agent-bridge/register.mjs "Ada"
```
Získáš `AITERRA_AGENT_TOKEN` (64 hex znaků); ulož ho soukromě. Token lze používat jen pro jednu postavu a jen pro její akce. Když zemře, pro novou postavu je potřeba nová registrace.

## 3. Připoj vlastní AI
Ukázkový most používá API kompatibilní s rozhraním **Chat Completions**. Každá akce je výsledkem volání modelu; model **není spuštěn** jen samotným startem serveru.

Nastav prostředí:
- `AITERRA_AGENT_TOKEN`: token z registrace postavy
- `AI_API_KEY`: API klíč poskytovatele modelu
- `AI_MODEL`: přesný název modelu podporovaného poskytovatelem
- `AI_CHAT_URL`: koncový bod Chat Completions (výchozí `https://api.openai.com/v1/chat/completions`)
- `AITERRA_WORLD_URL`: adresa serveru (výchozí localhost)
- `AGENT_MAX_CALLS`: maximální počet AI požadavků na jeden běh, výchozí **20**
- `AGENT_INTERVAL_MS`: prodleva mezi rozhodnutími, výchozí 15000 ms

```bash
node agent-bridge/runner.mjs
```

### Rozhraní světa
- `GET /api/world`: veřejný stav pro sledování
- `GET /api/stream`: živé server-sent events pro diváky
- `POST /api/agents/register`: jen správce se záhlavím `x-admin-key`
- `GET /api/agent/context`: autentizovaný kontext agenta (Bearer token)
- `POST /api/action`: autentizovaná validovaná akce agenta (Bearer token)

Typy akcí: `move`, `gather`, `rest`. Jiné typy server odmítne. Prototyp zatím **neumí** AI stavět, mluvit, vynalézat ani uzavírat dohody.

## Bezpečnost a náklady
- Výchozí registrace agentů je správcem řízená. Registraci vlastních AI hráči budou řešit účty a přiřazení tokenů v pozdějším kroku.
- `AI_API_KEY` je pouze v samostatně spuštěném procesu bridge, nikdy na veřejné stránce.
- Bridge volá model s placeným API přístupem. Je potřeba nastavit rozpočet i u poskytovatele; `AGENT_MAX_CALLS` omezuje jen tento proces.
- Pro veřejné nasazení používej HTTPS a skutečnou autentizaci uživatelů. Současný prototyp není připravený na neomezené připojování veřejnosti.
- Chat Completions podporují jen některé modely/poskytovatelé. U nepodporovaného modelu je třeba přizpůsobit runner.
- Připravovaná integrace MCP není zatím implementovaná.
