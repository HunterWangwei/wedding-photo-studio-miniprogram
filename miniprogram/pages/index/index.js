const app = getApp()

const VALID_ICONS = {
  heart: true,
  video: true,
  flower: true,
  camera: true,
  sparkles: true,
  users: true,
  gift: true,
  crown: true
}

Page({
  data: {
    site: app.globalData.site,
    banners: [],
    featuredWorks: [],
    featuredPackages: [],
    reviews: [],
    usingFallback: false,
    services: [
      { name: '婚礼跟拍', en: 'WEDDING', cat: '婚礼跟拍', tab: 'works', icon: 'heart' },
      { name: '影像全包', en: 'CINEMA', cat: '影像全包', tab: 'packages', icon: 'video' },
      { name: '订婚回门', en: 'ORIENTAL', cat: '订婚回门', tab: 'works', icon: 'flower' },
      { name: '领证纪实', en: 'ELOPEMENT', cat: '领证纪实', tab: 'works', icon: 'camera' }
    ]
  },

  onLoad() {
    this.syncData(false)
  },

  onPullDownRefresh() {
    this.syncData(true).finally(() => wx.stopPullDownRefresh())
  },

  syncData(force) {
    return app.loadBootstrap(force).then(gd => {
      const featuredWorks = (gd.photoWorks || []).filter(w => w.featured).slice(0, 4)
      const featuredPackages = (gd.packages || []).filter(p => p.featured)
      const dynamicServices = (gd.serviceCategories || [])
        .filter(c => c.showOnHome)
        .map(c => ({
          name: c.name,
          en: c.englishName || 'SERVICE',
          cat: c.name,
          tab: c.targetTab || 'works',
          icon: VALID_ICONS[c.icon] ? c.icon : 'heart'
        }))
      this.setData({
        site: gd.site,
        banners: gd.banners || [],
        services: dynamicServices.length ? dynamicServices : this.data.services,
        featuredWorks: featuredWorks.length ? featuredWorks : (gd.photoWorks || []).slice(0, 4),
        featuredPackages: featuredPackages.length ? featuredPackages : (gd.packages || []),
        reviews: gd.reviews || [],
        usingFallback: gd.usingFallback
      })
      if (gd.site && gd.site.siteName) {
        wx.setNavigationBarTitle({ title: gd.site.siteName })
      }
    })
  },

  onBannerTap(e) {
    const { type, target } = e.currentTarget.dataset
    if (type === 'work' && target) {
      wx.navigateTo({ url: `/pages/detail/detail?id=${target}` })
    } else if (type === 'package' && target) {
      wx.navigateTo({ url: `/pages/package-detail/package-detail?id=${target}` })
    } else if (type === 'booking') {
      wx.switchTab({ url: '/pages/about/about' })
    }
  },

  onServiceTap(e) {
    const { cat, tab } = e.currentTarget.dataset
    if (tab === 'packages') {
      wx.switchTab({ url: '/pages/packages/packages' })
    } else {
      app.globalData.pendingWorksCategory = cat
      wx.switchTab({ url: '/pages/works/works' })
    }
  },

  goAllWorks() {
    app.globalData.pendingWorksCategory = '全部'
    wx.switchTab({ url: '/pages/works/works' })
  },

  goAllPackages() {
    wx.switchTab({ url: '/pages/packages/packages' })
  },

  goBooking() {
    wx.switchTab({ url: '/pages/about/about' })
  },

  goWorkDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` })
  },

  goPackageDetail(e) {
    wx.navigateTo({ url: `/pages/package-detail/package-detail?id=${e.currentTarget.dataset.id}` })
  },

  onShareAppMessage() {
    const site = this.data.site || {}
    return {
      title: site.shareTitle || site.siteName || '屿光影像',
      path: '/pages/index/index',
      imageUrl: site.shareImage || ''
    }
  }
})
