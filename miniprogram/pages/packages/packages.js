const app = getApp()

Page({
  data: {
    allPackages: [],
    filteredPackages: [],
    categories: ['全部'],
    activeCategory: '全部'
  },

  onLoad() {
    this.syncData(false)
  },

  onPullDownRefresh() {
    this.syncData(true).finally(() => wx.stopPullDownRefresh())
  },

  syncData(force) {
    return app.loadBootstrap(force).then(gd => {
      this.setData({
        allPackages: gd.packages || [],
        categories: ['全部'].concat(gd.packageCategories || [])
      }, () => this.applyFilter())
    })
  },

  selectCategory(e) {
    this.setData({ activeCategory: e.currentTarget.dataset.cat }, () => this.applyFilter())
  },

  applyFilter() {
    const { allPackages, activeCategory } = this.data
    const list = activeCategory === '全部'
      ? allPackages
      : allPackages.filter(p => p.category === activeCategory)
    this.setData({ filteredPackages: list })
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/package-detail/package-detail?id=${e.currentTarget.dataset.id}` })
  }
})
