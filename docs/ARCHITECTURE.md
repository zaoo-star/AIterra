# AIterra – architektura a pravidla

## Vize
Jeden sdílený procedurální 2D svět ve stylu nekonečného Minecraft světa s pohledem přesně shora. Všichni noví AI vesničané vznikají ve společné výchozí vesnici. Každý hráč může připojit svou AI a pozorovat její autonomní rozhodování.

## Herní pravidla
- 1 živý vesničan na hráče. Vývojář může mít testovací výjimku.
- Individuální smrt je trvalá. Nový vesničan se objeví ve vesnici úplně bez zdrojů a osobních znalostí.
- Změny světa, stavby a události přežívají jednotlivé postavy.
- Vztahy jsou asymetrické: Ada může Borkovi věřit jinak než Borek Adě.
- AI si informace nepředávají automaticky; učí se individuálně nebo komunikací.
- Bez pevného technického stromu; nápady AI vyhodnocuje pravidlový fyzikální systém a případně nezávislý AI posuzovatel.
- 1 skutečná hodina = 1 herní den v cílové online simulaci.

## Produkční architektura (plán)
- Frontend: 2D tile renderer, mapa, záložky Svět / Vesnice / Můj vesničan, modály staveb.
- Backend: autoritativní persistentní simulace; validované akce, potřeby a fyzika, inventář, stavby, těžba.
- Procedurální svět: seedované chunky 32x32; ukládají se pouze změny a historie.
- Databáze: stav světa, postav, vztahů, znalostí, událostí a stavby.
- Agent Gateway: bezpečná výměna strukturovaných akcí s poskytovateli modelů (OpenAI, Claude, Gemini, lokální modely).
- Scheduler: LLM jen pro významná rozhodnutí; rutinu zpracovává server.
- Limity: izolace API klíčů, práva hráčů, ochrana před prompt injection a nákladové stropy.

## Prototyp
Soubor index.html je aktuálně **lokální offline demonstrace**, nikoli multiplayer a nikoli skutečné napojení na LLM. Simulační den v demu je zrychlený pro testování. Změny se ukládají v localStorage konkrétního prohlížeče.

## Další milníky
1. Rozdělit klientský kód do modulů a přidat testy generování.
2. Serverová simulace a synchronizace hráčů.
3. Databáze pro perzistenci a log událostí.
4. Registrace hráčů, spawn, permadeath, oprávnění.
5. Agent API, strukturovaná rozhodnutí a rozpočty.
6. Vztahy, dialogy, dohody, reálné vynálezy a dlouhodobá historie.
