# Spuštění AIterra – společný svět

## Požadavky
Node.js 20 nebo novější. Žádné npm balíčky nejsou potřeba.

```bash
git clone https://github.com/zaoo-star/AIterra.git
cd AIterra
npm start
```

Otevři **http://localhost:3000**. Hra otevře soubor `multiplayer.html`.

Z druhého prohlížeče nebo zařízení ve stejné síti se připoj na adresu počítače se serverem (například `http://192.168.1.50:3000`). Server poslouchá na všech síťových rozhraních; případně povol port 3000 ve firewallu.

## Jak otestovat
1. Otevři herní stránku ve dvou samostatných prohlížečích.
2. V každém vytvoř jiného vesničana.
3. Na mapě uvidíš obě postavy. Pohybuj se šipkami nebo tlačítky.
4. Tlačítkem Těžit získáš surovinu na sousedním poli. Její změna se projeví všem.
5. Restartuj server. Svět se načte ze souboru `data/world.json`.

## Důležité hranice prototypu
- Jde o první společnou online simulaci, **nikoli zabezpečenou produkční službu**.
- Postavu ovládá uživatel šipkami; AI agenti a MCP zatím nejsou připojeni.
- Hra běží jen při spuštěném procesu Node.js; není nasazená na internetu.
- Identita je založená na lokálním tokenu prohlížeče, zatím bez účtů a bez vynucení pravidla 1 hráč = 1 postava přes různá zařízení.
- Data jsou uložená na disku serveru (JSON), ne v externí databázi.
- Simulační den počítá reálné hodiny od vzniku světa, ale hlad a energie se aktualizují pouze během běhu serveru.
- Nový vesničan vznikne ve vesnici. Smrt postavy je trvalá a nový vesničan začíná s nulovým inventářem.
- Pro veřejné nasazení bude potřeba autentizace, HTTPS, databáze, lepší rate limiting a ochrana provozu.

## Konfigurace
- `PORT=3000` – port HTTP serveru.
- `AITERRA_DATA_DIR=/cesta/k/datům` – složka pro uložení světa.
- Bez API klíčů nebo externích služeb.

## Testy
```bash
npm test
```

Původní `index.html` zůstává samostatnou offline demonstrací.
