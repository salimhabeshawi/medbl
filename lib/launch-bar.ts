/** The invitation above the header while Medbl is new. Set to false to retire it. */
export const LAUNCH_BAR = true;

export const LAUNCH_BAR_KEY = "medbl-launch-bar";
export const LAUNCH_BAR_CLOSED_CLASS = "launch-bar-closed";

/** Runs in <head>, so a bar that was closed on this device never flashes. */
export const LAUNCH_BAR_SCRIPT = LAUNCH_BAR
  ? `try{if(localStorage.getItem('${LAUNCH_BAR_KEY}'))document.documentElement.classList.add('${LAUNCH_BAR_CLOSED_CLASS}')}catch(e){}`
  : "";
