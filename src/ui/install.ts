import { th } from "../i18n/th";
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
let pending: InstallEvent | undefined;
window.addEventListener("beforeinstallprompt", (e) => {
  pending = e as InstallEvent;
});
window.addEventListener("appinstalled", () => {
  pending = undefined;
});
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js", { updateViaCache: "none" })
    .catch(() => {
      document.documentElement.dataset.offline = "failed";
    });
}
export function installButton(button: HTMLElement) {
  if (matchMedia("(display-mode: standalone)").matches) {
    button.hidden = true;
    return;
  }
  button.onclick = async () => {
    if (!pending) {
      button.textContent = th.installHelp;
      return;
    }
    const request = pending;
    pending = undefined;
    await request.prompt();
    if ((await request.userChoice).outcome === "accepted") button.hidden = true;
  };
}
