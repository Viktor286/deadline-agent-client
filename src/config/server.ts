const HOST_AIR = "192.168.4.85"; // local
const HOST_M4 = "192.168.4.91"; // remote

const HOST = HOST_AIR;
const WS_PATH = "/ws";

export const TERMINAL_SERVER_CONFIG = {
  host: HOST,
  port: 3001,
  wsPath: WS_PATH,
  get url() {
    return `ws://${this.host}:${this.port}${this.wsPath}`;
  },
};

export const SECONDARY_SERVER_CONFIG = {
  host: HOST_M4,
  port: 3001,
  wsPath: WS_PATH,
  get url() {
    return `ws://${this.host}:${this.port}${this.wsPath}`;
  },
};

export const TERTIARY_SERVER_CONFIG = {
  host: HOST,
  port: 3003,
  wsPath: WS_PATH,
  get url() {
    return `ws://${this.host}:${this.port}${this.wsPath}`;
  },
};
