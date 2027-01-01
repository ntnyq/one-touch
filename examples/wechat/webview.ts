declare const WECHAT_WEBVIEW_URL: string

Page({
  data: {
    url: WECHAT_WEBVIEW_URL,
    failed: false,
  },
  loadFailed() {
    this.setData({
      failed: true,
    })
  },
})
