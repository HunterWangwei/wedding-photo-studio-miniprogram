const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    work: null,
    id: null
  },

  onLoad(options) {
    const id = parseInt(options.id, 10)
    this.setData({ id })
    this.loadWorkDetail(id)
  },

  loadWorkDetail(id) {
    api.getWorkDetail(id).then(work => {
      this.applyWork(work)
    }).catch(() => {
      const localWork = (app.globalData.photoWorks || []).find(item => item.id === id)
      if (localWork) {
        this.applyWork(localWork)
      } else {
        wx.showToast({ title: '未找到客片信息', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1500)
      }
    })
  },

  applyWork(work) {
    this.setData({ work })
    wx.setNavigationBarTitle({ title: work.venue || work.title || '客片详情' })
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url
    const urls = (this.data.work && this.data.work.images || []).map(img => img.url)
    wx.previewImage({ current: url, urls: urls.length ? urls : [url] })
  },

  openLinkedPackage() {
    const pkg = this.data.work && this.data.work.relatedPackage
    if (pkg && pkg.id) {
      wx.navigateTo({ url: `/pages/package-detail/package-detail?id=${pkg.id}` })
    }
  },

  bookSameStyle() {
    const w = this.data.work
    if (!w) return
    const pkg = w.relatedPackage
    app.globalData.pendingBookingPreset = {
      serviceType: w.category || '婚礼跟拍',
      packageId: pkg ? pkg.id : 0,
      packageName: pkg ? pkg.name : '',
      notes: `很喜欢客片《${w.title}》的风格，想咨询同款档期。`
    }
    wx.switchTab({ url: '/pages/about/about' })
  },

  onShareAppMessage() {
    const work = this.data.work || {}
    return {
      title: `${work.title || '真实婚礼客片'} - ${app.globalData.site.siteName || '屿光影像'}`,
      path: `/pages/detail/detail?id=${this.data.id}`,
      imageUrl: work.coverImage || ''
    }
  }
})
