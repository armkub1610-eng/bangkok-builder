import { time } from "../config/balance";
import { advance } from "./model";
let speed = time.normal,
  hour = time.start;
self.onmessage = ({ data }) => {
  if (time.speeds.includes(data)) speed = data;
};
setInterval(() => {
  hour = advance(hour, speed);
  self.postMessage(hour);
}, time.tickMs);
