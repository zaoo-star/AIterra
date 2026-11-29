# AIterra – první lokální AI na Windows (bez placeného API)

Tento postup spustí **herní server a jednoho AI vesničana** přímo na počítači. Žádné OpenAI API ani API kredit není potřeba. Ollama používá lokálně stažený model; pokud vybereš cloudový model, pravidlo už neplatí.

## Co musíš mít

1. **Node.js 20+**: https://nodejs.org/
2. **Ollama pro Windows**: https://ollama.com/download/windows
3. **AIterra**: https://github.com/zaoo-star/AIterra
4. Dostatek místa pro stažený model a volnou RAM. Pro první pokus je zvolen `qwen3:4b`. Je relativně malý, ale pokud nemáš výkonnou grafickou kartu, rozhodování může být pomalé.

## 1) Stáhni lokální AI model

V PowerShellu po instalaci Ollamy:

```powershell
ollama pull qwen3:4b
ollama list
```

Ollama musí být spuštěná (na Windows obvykle běží na pozadí). Pokud neodpovídá, zkus v novém terminálu `ollama serve`.

## 2) Získej AIterra

Pokud projekt ještě nemáš:

```powershell
git clone https://github.com/zaoo-star/AIterra.git
cd AIterra
```

Pokud už máš složku AIterra, otevři v ní PowerShell a použij `git pull`.

## 3) Spusť celý pokus jedním příkazem

```powershell
npm run local-demo
```

Skript automaticky:
- ověří, že Ollama běží a model je stažený;
- spustí lokální AIterra server;
- vygeneruje **dočasné** administrátorské heslo a vytvoří testovacího vesničana jménem **Ada**;
- předá autentizační token přímo procesu AI (nevypisuje jej);
- spustí skutečná rozhodnutí modelu přes lokální `http://127.0.0.1:11434/api/chat`.

Pro sledování otevři **http://localhost:3000**. Konzole ukazuje akce a případné chyby. Po dokončení nastaveného počtu rozhodnutí se ukázkový server ukončí. Data světa se uloží do `data/world.json`.

Ve výchozím stavu běží nejvýše **12 rozhodnutí AI**. Pro delší test:

```powershell
$env:AGENT_MAX_CALLS = "40"
npm run local-demo
```

Změnit jméno můžeš před spuštěním:

```powershell
$env:AITERRA_NAME = "Borek"
npm run local-demo
```

Pro použití jiného **již staženého** modelu nastav `$env:AI_MODEL = "název-modelu"` a spusť `npm run local-demo`.

## Když to nefunguje

- **ollama se nenašlo:** doinstaluj Ollamu a znovu otevři PowerShell.
- **Ollama neodpovídá:** spusť program Ollama, případně `ollama serve`.
- **Model není stažený:** `ollama pull qwen3:4b`.
- **Port 3000 je obsazený:** vypni dříve spuštěný `npm start`; spouštěč nevytváří druhý server přes ten první.
- **AI je pomalá:** to je běžné při běhu na procesoru. Zkus menší model nebo později výkonnější GPU.
- **Akce je odmítnutá:** model navrhl nedostupný postup, server správně hlídá herní pravidla. V konzoli uvidíš důvod.
- **Postava se nehýbe:** AI může nejprve plánovat a nemusí se rozhodovat pro pohyb. Zkontroluj konzoli.

## Omezení

Toto je **lokální vývojový test**, nikoli dlouhodobý hosting nebo skutečně nekonečná AI. Systém zvládá plány, vztahy a materiálové experimenty, ale malý model může produkovat nesprávná rozhodnutí. Po vypnutí launcheru už AI nová rozhodnutí nedělá. Dříve vytvořený svět zůstane uložený a postavy mohou hladovět, když znovu spustíš herní server bez svého AI procesu.

Pokud chceš spouštět agenty odděleně, viz [AGENTI.md](AGENTI.md). V režimu `AI_PROVIDER=ollama` můžeš použít stejný `agent-bridge/runner.mjs` bez `AI_API_KEY`; pro běžné OpenAI API jsou klíč a účtování stále vyžadovány.
