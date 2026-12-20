// Dismissal of the announcement bar. The bar is server-rendered; the init
// script marks <html data-announce="off"> before first paint when it was
// dismissed, and globals.css hides it, so there is no flash or layout shift.
// Bump the key when the announcement text changes, so it shows again.

export const ANNOUNCEMENT_STORAGE_KEY = "datalearn:announcement:join-trainer";

export function dismissAnnouncement(): void {
  document.documentElement.dataset.announce = "off";
  try {
    window.localStorage.setItem(ANNOUNCEMENT_STORAGE_KEY, "1");
  } catch {
    // Storage unavailable: hidden for this page view only.
  }
}

export const ANNOUNCEMENT_INIT_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(
  ANNOUNCEMENT_STORAGE_KEY,
)})){document.documentElement.dataset.announce="off";}}catch(e){}})();`;
