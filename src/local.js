// Spela mot bottar helt utan server: bordet körs direkt i webbläsaren
import { Room } from '../server/room.js';
globalThis.LocalSocket = class {
  constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 1; this.onopen?.(); }, 0); this.peer = { readyState: 1, send: d => setTimeout(() => this.onmessage?.({ data: d }), 0), close() { } }; }
  send(d) { const m = JSON.parse(d), w = this.peer; if (m.t === 'create') { w.room?.handle(w.player, { t: 'leave' }); const room = new Room('LOKAL', { ...m, solo: true }, () => { }); const p = room.join(w, { name: m.name, char: m.char, rack: m.rack, token: null }); room.start(p.pid); } else if (m.t === 'join') w.send('{"t":"error","code":"noroom","msg":"Matchen är slut. Starta en ny."}'); else if (w.room) w.room.handle(w.player, m); }
};
