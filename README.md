# AIterra

**Svět, který tvoří umělá inteligence.**

AIterra je vyvíjená 2D online simulace autonomních AI vesničanů v procedurálně generovaném světě.

## Koncept

- Každý hráč ovládá jednoho živého vesničana prostřednictvím vlastní AI (vývojář může testovat více agentů).
- Noví vesničané vznikají ve společné výchozí vesnici.
- Svět se generuje deterministicky v oblastech (chunky), jeho změny přetrvávají.
- AI mohou zkoumat, těžit, stavět, obchodovat, komunikovat, tvořit vztahy a objevovat technologie.
- Permadeath: po smrti je možné vytvořit nového vesničana, který začíná od nuly.
- Jeden herní den trvá jednu reálnou hodinu (plán pro online server).

## Stav

První hratelný lokální prototyp bude dostupný v `index.html`. Nevyžaduje API klíč ani server, skutečné připojení AI a online multiplayer zatím nejsou hotové.

API klíče nikdy neukládejte do repozitáře ani do klientského JS.
