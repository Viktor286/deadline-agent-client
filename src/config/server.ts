const HOST_AIR = "192.168.4.85"; // local
const HOST_M4 = "192.168.4.91"; // remote

const HOST = HOST_AIR;
const WS_PATH = "/ws";

export const TERMINAL_SERVER_CONFIG = {
  id: "local-3001",
  name: "Local Macbook AIR",
  host: HOST,
  port: 3001,
  wsPath: WS_PATH,
  color: "#796aff", // blue
  isDefault: true,
  get url() {
    return `ws://${this.host}:${this.port}${this.wsPath}`;
  },
};

export const SECONDARY_SERVER_CONFIG = {
  id: "remote-3001",
  name: "Remote Mac Mini M5",
  host: HOST_M4,
  port: 3001,
  wsPath: WS_PATH,
  color: "#b753ff", // green
  isDefault: false,
  get url() {
    return `ws://${this.host}:${this.port}${this.wsPath}`;
  },
};

export const TERTIARY_SERVER_CONFIG = {
  id: "local-3003",
  name: "Server C",
  host: HOST,
  port: 3003,
  wsPath: WS_PATH,
  color: "#f59e0b", // amber
  isDefault: false,
  get url() {
    return `ws://${this.host}:${this.port}${this.wsPath}`;
  },
};
