# Pingis

Pingis i 3D i webbläsaren. Spela mot bottar i tre nivåer eller med polare via länk. Upp till sex kan vara i samma rum: vinnaren står kvar och nästa i kön går in.

## Köra på Render
Web Service, Language Node, Build Command `npm install`, Start Command `npm start`. Inga miljövariabler behövs.

## Köra på egen dator
`npm install` och `npm start`, öppna sedan http://localhost:3000

## Ändra i spelet
- `server/boll.js`: bollens fysik, slagen och domsluten. Samma kod körs på servern och i webbläsaren.
- `server/rack.js`: rackens fart, skruv och kontroll. `src/rackmodell.js`: hur de ser ut.
- `server/room.js`: serve, poäng, set och kö. `server/bot.js`: hur bra bottarna är.
- `src/world.js`: hallen. `src/scene.js`: spelarna, bollen och kameran.

Efter en ändring i `src/` eller `server/`: `npm install --include=dev` och `npm run bundle`. Tester: `npm test`.

## Tack till
- Figurer och rörelser: Microsoft Rocketbox (MIT), se `LICENS-Rocketbox.txt`
- 3D-motor: three.js (MIT)
- Träyta: Poly Haven (CC0)
- Typsnitt: Bricolage Grotesque (SIL Open Font License)
