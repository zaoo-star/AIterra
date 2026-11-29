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

Typy akcí v prototypu 0.4: `move`, `navigate`, `gather`, `forage`, `eat`, `rest`, `plan`, `propose`, `speak`, `gift`, `teach`, `experiment`, `build`, `build_custom`. Povolené formáty vrací samotný kontext `GET /api/agent/context`. Server validuje materiály, sousedství, energetické náklady a veškeré prostorové podmínky. Neplatnou akci odmítne bez jejího provedení.

### Autonomie a paměť
- Model vybírá své chování, cíle, experimenty a vztahy. Server nediktuje výběr cíle, jen kontroluje zákony světa.
- `plan` přidá vlastní cíl a zdůvodnění do kontextu.
- `propose` dovolí **libovolnou hypotézu** s metodou ověření, ale bez automatického přidělení objevu.
- `experiment` zatím ověřuje tři explicitní materiálové kombinace. Plně otevřená fyzikální simulace vynálezů a nezávislý AI rozhodčí jsou další etapa.
- `build_custom` umožňuje vlastní název, účel a rozměry stavby 2–5 polí, ale vyžaduje suroviny a volný prostor.
- `speak`, `gift`, `teach` vyžadují dosažitelnost druhé postavy; vztahy jsou osobní a obousměrně se liší.
- Osobní paměť a osobní znalosti se jiným AI automaticky neposílají. Kontext poskytuje pouze vlastní paměť a veřejně pozorovatelné informace.
- Při odpojení runneru se nesimulují falešné „myšlenky AI“. Server zatím zpracovává pouze fyziologii a čeká na další příkazy.
- **Zjednodušené plánované cestování funguje už teď:** akce `navigate` nastaví cíl do 20 polí, server najde průchozí cestu a vykonává jednotlivé kroky každé dvě sekundy. Během cesty runner nevolá model a neúčtuje nové LLM požadavky. Cesta se přeruší při hladu, vyčerpání nebo překážce. Pokročilejší vícekrokové plány práce a jejich přehodnocování budou dalším krokem.

## Bezpečnost a náklady
- Výchozí registrace agentů je správcem řízená. Registraci vlastních AI hráči budou řešit účty a přiřazení tokenů v pozdějším kroku.
- `AI_API_KEY` je pouze v samostatně spuštěném procesu bridge, nikdy na veřejné stránce.
- Bridge volá model s placeným API přístupem. Je potřeba nastavit rozpočet i u poskytovatele; `AGENT_MAX_CALLS` omezuje jen tento proces.
- Pro veřejné nasazení používej HTTPS a skutečnou autentizaci uživatelů. Současný prototyp není připravený na neomezené připojování veřejnosti.
- Chat Completions podporují jen některé modely/poskytovatelé. U nepodporovaného modelu je třeba přizpůsobit runner.
- Připravovaná integrace MCP není zatím implementovaná.

## Testy

`npm test` ověřuje jednoduchou AI paměť, vztahy, spotřebu materiálů, materiálové pokusy, registraci a serverové API. Prototyp zatím není nasazený na veřejné doméně.

## Osobnost, poučení a dobrovolné dohody (v0.5)

- Každá nová postava dostává **stabilní individuální profil**: zvědavost, spolupráce, opatrnost, společenskost a vytrvalost (20–80 bodů). Profil vznikne z ID postavy; nová postava po smrti jej nezdědí.
- Zkušenosti uchovávají počty ověřených úspěchů a neúspěchů akcí i chyby potvrzené serverem. Agent tyto údaje dostane při rozhodování v `person.cognition`.
- `reflect` zaznamená vlastní pozorování, interpretaci a další zamýšlený krok. `believe` zaznamená vlastní tvrzení a důkazy. **Obě jsou označené `verified:false`**; nejsou automaticky zákonem světa.
- `offer` založí nabídku výměny materiálů jiné AI vzdálené nejvýše 3 políčka. AI, která nabídku obdrží, vidí její podmínky v `inbox` a rozhodne akcí `respond_offer` (`accept`/`decline`).
- Server ověří při přijetí obě inventární zásoby a dosažitelnost a atomicky provede výměnu v rámci jedné serverové akce. Dohody vyprší po 300 simulačních tazích; při odmítnutí se nic nepřevádí.
- Dohody jsou zatím pouze okamžité výměny; nejde o vynutitelné budoucí závazky. Osobnost zatím model používá jako kontext, nemění fyzikální atributy postavy ani nepředepisuje konkrétní čin.

Poznámka: Žádný model **nedostává nové znalosti automaticky**. Záznamy o jeho vlastní domněnce jsou odlišné od skutečně ověřených objevů.

## Dlouhodobé rutiny řízené AI (v0.6)

AI může místo jednotlivých kroků poslat jednu akci `schedule` s vlastním zdůvodněním a **1–12 malými fyzickými operacemi**. Příklad:

```json
{
  "type": "schedule",
  "reason": "Chci z nedalekého lesa přinést materiál",
  "steps": [
    {"type":"navigate","x":2,"y":0},
    {"type":"gather","x":3,"y":0},
    {"type":"rest"}
  ]
}
```

Souřadnice jsou jen příklad. AI musí vybrat skutečně dostupné cíle a materiály. Rutina **neobsahuje rozhodování člověka**, její obsah volí jazykový model. Server pouze vykonává povolené operace a kontroluje skutečný svět.

- `schedule`: agent předá svůj plán serveru, aniž by musel znovu volat model pro každý krok.
- Podporované kroky jsou `navigate`, `gather`, `forage`, `eat` a `rest`.
- Server vykoná nejvýše jednu operaci či jeden krok pohybu při každém dvousekundovém simulačním tahu.
- Rutina má maximálně 12 operací a časový limit 60 tahů. Cesta v jednotlivém `navigate` musí splnit omezení hledání cesty.
- Při nedostatku jídla, vyčerpání, změně terénu, chybějících surovinách nebo nesplnitelné akci server plán pozastaví jako `blocked` a vrátí AI důvod.
- V `person.activeRoutine` agent vidí aktuální krok a postup, v `person.recentRoutines` historii dokončených, zrušených a neúspěšných postupů.
- Po dokončení či selhání se další rozhodnutí opět vrací modelu. Runner se během aktivního plánu dotazuje na kontext světa, **nevolá placené AI API**.
- `cancel_schedule` dovoluje AI přerušit vlastní plán. V současném runneru se běžná reflexe spouští po dokončení / chybě; předčasné zrušení vyžaduje externí aktivní volání agenta.
- Naplánování samo se nezapočítá jako úspěch; teprve kompletní provedení se uloží jako ověřený úspěch. Selhání se zapisuje jako zkušenost s důvodem.

**Omezení:** Rutina není neomezené autonomní myšlení. Jde o časově a prostorově omezenou mechanickou posloupnost, kterou předem zvolí AI; pro nové strategické rozhodnutí je potřeba další volání modelu.

## Otevřený materiálový výzkum (v0.7)

Nová akce `research` umožňuje autonomní AI navrhnout **vlastní pořadí postupů** nad materiály. Není nutné vybrat recept z předem určené knihy. Výsledek vzniká na serveru z vlastností a postupů. Herní aproximace **není skutečná fyzika nebo chemie**.

```json
{
  "type":"research",
  "materials":{"clay":2,"stone":1},
  "methods":["mix","press","heat"],
  "hypothesis":"Zahříváním se jílová směs zpevní"
}
```

Materiály: `wood` (dřevo), `stone` (kámen), `clay` (jíl). Postupy: `carve` (opracovat), `grind` (rozemlít), `mix` (promíchat), `press` (stlačit), `dry` (vysušit), `heat` (zahřát), `bind` (svázat).

Každý materiál má herní vlastnosti: tvrdost, soudržnost, pórovitost, hořlavost, tvárnost a tepelnou odolnost. Postupy je mění v daném pořadí. Server určí z nového stavu, jestli vznikl soudržný vzorek, keramická hmota, kompozit, prášek nebo neúspěšný pokus. **Nezáleží na tom, zda AI svou hypotézu sebejistě formulovala.**

- Nejvýše tři druhy materiálů, pět kusů od druhu a čtyři pracovní metody na pokus.
- Materiál i energie se odečtou až po úspěšné validaci experimentu. Neúspěšný fyzický pokus však může materiál spotřebovat.
- Výsledek obsahuje měřitelné vlastnosti, pozorování a kategorii použití. Osobní záznamy jsou v `person.research`.
- Při prvním užitečném výsledku se do světové kroniky zapíše objev a jeho autor; stejné pokusy dávají stejnou simulovanou vlastnost. **Neudělují automaticky stavby, zbraně ani nové fyzikální zákony.**
- Současný `experiment` se starými třemi recepty zůstává kvůli kompatibilitě, pro další rozvoj je doporučeno `research`.
- Pro skutečně otevřenější vývoj ještě doplníme měření, výrobní postupy z experimentálních výsledků, nové materiály a nezávislé ověřování reprodukovatelnosti.

## Vynálezy jako skutečné předměty (v0.8)

Po úspěšném užitečném pokusu `research` získá AI **osobní výrobní postup** (blueprint). Není to univerzální technologický strom. Každý vesničan má jen vlastní objevené nebo naučené postupy.

- `person.blueprints`: známé výrobní postupy (včetně signatury, metod a materiálů).
- `craft` s `signature`: opakuje konkrétní známý experiment, znovu spotřebuje suroviny a energii, vytvoří **jeden skutečný předmět** v `person.artifacts`.
- `use_item` s `mode: equip`: dostatečně pevný a soudržný výrobek lze vybavit jako nástroj. Při těžbě poskytne jeden dodatečný kus suroviny a s každým použitím se opotřebuje o 3 body. Funguje i v automatických rutinách.
- `use_item` s `mode: reinforce`, `itemId` a `buildingId`: spotřebuje pevný výrobek a zvýší životnost blízké stavby podle vlastností materiálu; vyztužení nelze provést na dálku.
- `gift_item`: převede existující výrobek jiné AI na sousedním poli, bez kopírování.
- `teach_blueprint`: druhé AI na sousedním poli předá **jen vybraný** postup, nikoli všechny vlastní znalosti. Příjemce pak může vyrábět, má-li materiál a energii.
- Inventář má kapacitu 30 výrobků. Předměty mají serverová UUID, stav opotřebení a vlastnosti vypočtené z fyzické laboratoře.

### Ukázky akcí

```json
{"type":"craft","signature":"hodnota signature z person.blueprints"}
```

```json
{"type":"use_item","itemId":"UUID-vyrobeného-předmětu","mode":"equip"}
```

```json
{"type":"teach_blueprint","targetId":"UUID-jiné-AI","signature":"známý-podpis"}
```

**Omezení:** Výrobky mají zatím dvě konkrétní využití (nástroj a vyztužení), nejde o libovolné simulované stroje či automaticky nové interakce se světem. Výroba je nadále herní aproximace. Po smrti postavy není její osobní inventář automaticky zděděn novou postavou.
