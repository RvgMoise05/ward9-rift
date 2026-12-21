// ============================================================================
// src/engine/network.js — PeerJS (WebRTC) oda kodlu 2 oyunculu bağlantı
// Sunucu yok: PeerJS'in genel sinyal sunucusu yalnızca el sıkışma için kullanılır,
// oyun verisi tarayıcıdan tarayıcıya doğrudan (DataChannel) akar.
// Oda kodu: WARD-XXXX  ->  Peer kimliği: ward9rift-ward-xxxx
// ============================================================================

const PREFIX = 'ward9rift-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // karışan karakterler (I, O, 0, 1) yok

export function generateRoomCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return 'WARD-' + s;
}

export function normalizeRoomCode(input) {
  let s = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.startsWith('WARD')) s = s.slice(4);
  return 'WARD-' + s;
}

function peerIdFor(code) {
  return PREFIX + code.toLowerCase();
}

export class NetSession {
  constructor() {
    this.peer = null;
    this.conn = null;
    this.isHost = false;
    this.roomCode = null;
    this.connected = false;
    this.handlers = { data: [], open: [], close: [], error: [], status: [] };
    this.lastPartnerSeen = 0;
  }

  on(evt, fn) { (this.handlers[evt] ||= []).push(fn); return this; }
  _emit(evt, ...args) { for (const fn of this.handlers[evt] || []) { try { fn(...args); } catch (e) { console.error(e); } } }

  static available() { return typeof window.Peer === 'function'; }

  _newPeer(id) {
    // PeerJS'in varsayılan ayarı Google STUN + PeerJS'in ücretsiz TURN sunucularını kullanır.
    // TURN, iki oyuncu sıkı NAT / mobil ağ arkasındayken doğrudan bağlantı kurulamazsa trafiği aktarır.
    const opts = { debug: 1 };
    // Geliştirme / test: ?sinyal=127.0.0.1:9000 ile yerel PeerJS sunucusu
    try {
      const q = new URLSearchParams(location.search).get('sinyal');
      if (q) { const [host, port] = q.split(':'); Object.assign(opts, { host, port: Number(port || 9000), path: '/', secure: false }); }
    } catch (e) {}
    return id ? new window.Peer(id, opts) : new window.Peer(opts);
  }

  // Bağlantı canlılık kontrolü: 2 sn'de bir ping. Sekme arka plandayken de çalışır.
  _startHeartbeat() {
    this._stopHeartbeat();
    this._hb = setInterval(() => {
      if (this.conn && this.conn.open) { try { this.conn.send({ t: 'ping' }); } catch (e) {} }
    }, 2000);
  }
  _stopHeartbeat() { if (this._hb) { clearInterval(this._hb); this._hb = null; } }

  // Son mesajdan bu yana geçen süre (ms)
  silenceMs() { return this.connected ? performance.now() - this.lastPartnerSeen : Infinity; }

  // Kurucu: oda açar, arkadaşın bağlanmasını bekler
  host(code) {
    return new Promise((resolve, reject) => {
      if (!NetSession.available()) return reject(new Error('PeerJS yüklenemedi (internet bağlantısını kontrol et).'));
      this.isHost = true;
      this.roomCode = normalizeRoomCode(code || generateRoomCode());
      this.peer = this._newPeer(peerIdFor(this.roomCode));
      let opened = false;
      this.peer.on('open', () => { opened = true; this._emit('status', 'Oda açıldı, arkadaşın bekleniyor…'); resolve(this.roomCode); });
      this.peer.on('connection', (conn) => {
        if (this.conn && this.conn.open) { conn.on('open', () => setTimeout(() => conn.close(), 200)); return; } // sadece 2 oyuncu
        this._bindConn(conn);
      });
      this.peer.on('error', (err) => {
        if (!opened && err && err.type === 'unavailable-id' && !this._retried) {
          // aynı kod başka bir odada kullanılıyor: yeni kodla bir kez daha dene
          this._retried = true;
          try { this.peer.destroy(); } catch (e) {}
          this.host(generateRoomCode()).then(resolve, reject);
          return;
        }
        this._emit('error', err);
        if (!opened) reject(err);
      });
      this.peer.on('disconnected', () => { this._emit('status', 'Sinyal sunucusuyla bağlantı koptu, yeniden deneniyor…'); try { this.peer.reconnect(); } catch (e) {} });
    });
  }

  // Katılan: oda koduyla kurucuya bağlanır
  join(code) {
    return new Promise((resolve, reject) => {
      if (!NetSession.available()) return reject(new Error('PeerJS yüklenemedi (internet bağlantısını kontrol et).'));
      this.isHost = false;
      this.roomCode = normalizeRoomCode(code);
      this.peer = this._newPeer();
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) { settled = true; reject(new Error('Bağlantı zaman aşımına uğradı. Oda kodunu kontrol et; kod doğruysa ikiniz de sayfayı yenileyip tekrar deneyin.')); }
      }, 25000);
      this.peer.on('open', () => {
        this._emit('status', 'Odaya bağlanılıyor…');
        const conn = this.peer.connect(peerIdFor(this.roomCode), { reliable: true });
        this._bindConn(conn, () => { if (!settled) { settled = true; clearTimeout(timeout); resolve(this.roomCode); } });
      });
      this.peer.on('error', (err) => {
        this._emit('error', err);
        if (!settled) { settled = true; clearTimeout(timeout); reject(err); }
      });
    });
  }

  _bindConn(conn, onOpen) {
    this.conn = conn;
    conn.on('open', () => {
      this.connected = true;
      this.lastPartnerSeen = performance.now();
      this._startHeartbeat();
      this._emit('status', 'Bağlantı kuruldu');
      if (onOpen) onOpen();
      this._emit('open');
    });
    conn.on('data', (data) => {
      this.lastPartnerSeen = performance.now();
      if (data && data.t === 'ping') return;
      this._emit('data', data);
    });
    conn.on('close', () => {
      if (this.conn !== conn) return; // eski bağlantı
      this.connected = false;
      this._stopHeartbeat();
      this._emit('close');
    });
    conn.on('error', (err) => this._emit('error', err));
  }

  send(msg) {
    if (this.conn && this.conn.open) {
      try { this.conn.send(msg); return true; } catch (e) { console.warn('send failed', e); }
    }
    return false;
  }

  close() {
    this._stopHeartbeat();
    try { if (this.conn) this.conn.close(); } catch (e) {}
    try { if (this.peer) this.peer.destroy(); } catch (e) {}
    this.connected = false;
  }
}

// PeerJS hata türlerini oyuncuya anlaşılır Türkçe mesaja çevirir
export function describeNetError(err) {
  const type = err && err.type;
  switch (type) {
    case 'peer-unavailable': return 'Bu kodla açık bir oda bulunamadı. Kodu ve odayı kuranın lobide beklediğini kontrol et.';
    case 'network': return 'Sinyal sunucusuna ulaşılamadı. İnternet bağlantını kontrol et.';
    case 'server-error': return 'Sinyal sunucusu şu an yanıt vermiyor. Biraz sonra tekrar dene.';
    case 'browser-incompatible': return 'Bu tarayıcı WebRTC desteklemiyor. Chrome, Edge veya Firefox kullan.';
    case 'unavailable-id': return 'Bu oda kodu kullanımda. Yeni bir oda kur.';
    case 'socket-error': case 'socket-closed': return 'Sinyal sunucusuyla bağlantı koptu. Sayfayı yenileyip tekrar dene.';
    case 'webrtc': return 'Doğrudan bağlantı kurulamadı (ağ engeli olabilir). Farklı bir ağ ya da mobil veriyle dene.';
    default: return (err && (err.message || type)) || String(err);
  }
}
