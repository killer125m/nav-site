/* 格漫成影收集：點工具列圖示，在目前分頁自動捲動載入、收集大圖，開格漫成影播放。
   只處理使用者瀏覽器已載入的圖，不經伺服器、不繞登入/付費牆/防護。 */
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || !tab.id || !/^https?:/i.test(tab.url || "")) {
    chrome.tabs.create({ url: "https://iiuume.com/tools/comic/" });
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["collect.js"]
    });
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.__gemanCollect()
    });
    const result = results && results[0] && results[0].result;
    const target = (result && result.target) || "https://iiuume.com/tools/comic/";
    chrome.tabs.create({ url: target });
  } catch (e) {
    /* 受保護頁面（瀏覽器設定頁、商店頁等）不能注入，開工具頁讓使用者改用其他方法 */
    chrome.tabs.create({ url: "https://iiuume.com/tools/comic/" });
  }
});
