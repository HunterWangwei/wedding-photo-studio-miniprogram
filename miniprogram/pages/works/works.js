const app = getApp()

Page({
  data: {
    allWorks: [],
    serviceCategories: [],
    allStyles: [],
    filteredWorks: [],
    categories: ['全部'],
    styles: ['全部'],
    activeCategory: '全部',
    activeStyle: '全部',
    keyword: ''
  },

  onLoad() {
    this.syncData(false)
  },

  onShow() {
    if (app.globalData.pendingWorksCategory) {
      const cat = app.globalData.pendingWorksCategory
      app.globalData.pendingWorksCategory = ''
      this.setData({ activeCategory: cat, activeStyle: '全部' }, () => this.applyFilter())
    }
  },

  onPullDownRefresh() {
    this.syncData(true).finally(() => wx.stopPullDownRefresh())
  },

  syncData(force) {
    return app.loadBootstrap(force).then(gd => {
      this.setData({
        allWorks: gd.photoWorks || [],
        serviceCategories: gd.serviceCategories || [],
        allStyles: gd.styles || [],
        categories: ['全部'].concat(gd.categories || [])
      }, () => this.applyFilter())
    })
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value }, () => this.applyFilter())
  },

  selectCategory(e) {
    this.setData({
      activeCategory: e.currentTarget.dataset.cat,
      activeStyle: '全部'
    }, () => this.applyFilter())
  },

  selectStyle(e) {
    this.setData({ activeStyle: e.currentTarget.dataset.style }, () => this.applyFilter())
  },

  applyFilter() {
    const { allWorks, serviceCategories, allStyles, activeCategory, activeStyle, keyword } = this.data
    let subList = allStyles
    if (activeCategory !== '全部') {
      const parent = serviceCategories.find(c => c.name === activeCategory)
      if (parent && parent.children && parent.children.length > 0) {
        subList = parent.children.map(sub => sub.name)
      } else {
        const set = {}
        subList = []
        allWorks.forEach(w => {
          if (w.category === activeCategory && w.style && !set[w.style]) {
            set[w.style] = true
            subList.push(w.style)
          }
        })
      }
    }
    const styles = ['全部'].concat(subList)
    const effectiveStyle = styles.includes(activeStyle) ? activeStyle : '全部'
    const q = (keyword || '').trim().toLowerCase()
    const filtered = allWorks.filter(w => {
      if (activeCategory !== '全部' && w.category !== activeCategory) return false
      if (effectiveStyle !== '全部' && w.style !== effectiveStyle) return false
      if (q) {
        const hay = `${w.title} ${w.venue} ${w.location} ${w.photographer} ${w.style} ${(w.tags || []).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    this.setData({
      styles,
      activeStyle: effectiveStyle,
      filteredWorks: filtered
    })
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` })
  }
})
