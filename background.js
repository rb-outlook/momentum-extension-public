// Background service worker: notifies you when a focus session ends, even with no tab open.

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== "focus-timer") return;
  chrome.storage.local.get("timer").then(({ timer }) => {
    const label = timer && timer.label ? ` on “${timer.label}”` : "";
    chrome.notifications.create("focus-done", {
      type: "basic",
      iconUrl: "icons/icon128.png",
      title: "Focus session complete",
      message: `${timer ? timer.minutes : ""} minutes${label}. Take a breath.`.trim(),
      priority: 2,
    });
  });
});

chrome.notifications.onClicked.addListener((id) => {
  if (id === "focus-done") { chrome.tabs.create({}); chrome.notifications.clear(id); }
});
