const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    pkg: null,
    processSteps: [],
    faq: [],
    openFaqIndex: 0
  },

  onLoad(options) {
    const id = parseInt(options.id, 10)
    api.getPackageDetail(id).then(res => {
      this.setData({
        pkg: res.package,
        processSteps: res.processSteps || [],
        faq: res.faq || []
      })
      if (res.package && res.package.name) {
        wx.setNavigationBarTitle({ title: res.package.category || '套系详情' })
      }
    }).catch(() => {
      const local = (app.globalData.packages || []).find(p => p.id === id)
      if (local) {
        this.setData({
          pkg: local,
          processSteps: (app.globalData.about && app.globalData.about.processSteps) || [],
          faq: (app.globalData.about && app.globalData.about.faq) || []
        })
      }
    })
  },

  toggleFaq(e) {
    const idx = e.currentTarget.dataset.idx
    this.setData({ openFaqIndex: this.data.openFaqIndex === idx ? -1 : idx })
  },

  copyWechat() {
    const wxId = (app.globalData.about && app.globalData.about.wechat) || ''
    if (!wxId) return
    wx.setClipboardData({
      data: wxId,
      success() {
        wx.showToast({ title: '已复制顾问微信', icon: 'success' })
      }
    })
  },

  bookThisPackage() {
    const p = this.data.pkg
    if (!p) return
    app.globalData.pendingBookingPreset = {
      serviceType: p.category || '婚礼跟拍',
      packageId: p.id,
      packageName: p.name,
      notes: `想查询《${p.name}》（¥${p.price}）的档期情况。`
    }
    wx.switchTab({ url: '/pages/about/about' })
  }
})
