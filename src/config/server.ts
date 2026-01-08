const HOST_AIR = "192.168.4.85"; // local
const HOST_M4 = "192.168.4.91"; // remote

const WS_PATH = "/ws";

export const PRIMARY_SERVER_CONFIG = {
  id: "local-3001",
  name: "Local Macbook AIR",
  host: HOST_AIR,
  port: 3001,
  wsPath: WS_PATH,
  color: "#796aff",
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
  color: "#b753ff",
  isDefault: false,
  get url() {
    return `ws://${this.host}:${this.port}${this.wsPath}`;
  },
};
