export class JeopardyWSClient {
  constructor(onMessage, onStatus) {
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.ws = null;
    this.connected = false;
    this.queue = [];
    this.reconnectAttempts = 0;
  }

  connect() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    this.onStatus?.('connecting');
    this.ws = new WebSocket(url);

    this.ws.addEventListener('open', () => {
      this.connected = true;
      this.reconnectAttempts = 0;
      this.onStatus?.('connected');
      while (this.queue.length > 0) {
        this.ws.send(this.queue.shift());
      }
    });

    this.ws.addEventListener('message', (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        this.onMessage?.(parsed);
      } catch {
        // Ignore malformed frame
      }
    });

    this.ws.addEventListener('close', () => {
      this.connected = false;
      this.onStatus?.('disconnected');
      const delay = Math.min(5000, 800 * Math.pow(1.4, this.reconnectAttempts++));
      setTimeout(() => this.connect(), delay);
    });

    this.ws.addEventListener('error', () => {
      this.onStatus?.('error');
    });
  }

  send(payload) {
    const str = JSON.stringify(payload);
    if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(str);
    } else {
      this.queue.push(str);
    }
  }
}
