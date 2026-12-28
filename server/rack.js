// Racken: fart, skruv och kontroll. Utseendet byggs i src/rackmodell.js
export const RACKS = {
  klassikern: { name: 'Klassikern', text: 'Lagom av allt. Svår att bli osams med.', speed: 1, spin: 1, ctrl: 1.05 },
  kanten: { name: 'Kanten', text: 'Kantigt anfallsrack i blått och gult. Snabbt och skruvigt på samma gång.', speed: 1.14, spin: 1.14, ctrl: .97 },
  kanonen: { name: 'Kanonen', text: 'Kolfiber rakt igenom. Smäller hårdast men kräver bra träff.', speed: 1.28, spin: .94, ctrl: .82 },
  skruven: { name: 'Skruven', text: 'Klibbigt gummi som får bollen att böja av ordentligt.', speed: .95, spin: 1.34, ctrl: .92 },
  muren: { name: 'Muren', text: 'Stort och lugnt blad. Allt kommer tillbaka.', speed: .82, spin: 1.04, ctrl: 1.35 }
};
export const RACK_IDS = Object.keys(RACKS);
