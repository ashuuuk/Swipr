import { Capacitor, registerPlugin } from "@capacitor/core";

export const isIOSApp = Capacitor.getPlatform() === "ios";
export const callAudio = isIOSApp ? registerPlugin("CallAudio") : null;
