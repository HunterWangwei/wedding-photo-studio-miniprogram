const api = require('./utils/api')

const DEFAULT_SITE = {
  siteName: '屿光影像',
  indexTitle: '屿光影像 · LUMIÈRE',
  indexSubtitle: '用电影感镜头，珍藏每一场真实爱意',
  shareTitle: '屿光影像工作室 | 真实婚礼客片 & 2026档期报价',
  shareImage: ''
}

const DEFAULT_ABOUT = {
  name: '屿光影像 · LUMIÈRE STUDIO',
  intro: '专注高端婚礼纪实 · 户外草坪 · 胶片轻旅拍',
  aboutMe: '拒绝工业化流水线、专注真实情感叙事的独立婚庆摄影工作室。',
  philosophy: '记录真实的眼泪、拥抱与隽永爱意。',
  wechat: 'Lumiere_Wedding',
  phone: '400-820-5210',
  address: '上海市静安区愚园路 688 号创意园 B 栋 302',
  businessHours: '周二至周日 10:00 - 20:00',
  copyright: '© 2026 屿光影像 LUMIÈRE STUDIO',
  processSteps: [],
  faq: []
}

App({
  globalData: {
    site: DEFAULT_SITE,
    banners: [],
    serviceCategories: [],
    photoWorks: [],
    categories: [],
    styles: [],
    packages: [],
    packageCategories: [],
    team: [],
    reviews: [],
    about: DEFAULT_ABOUT,
    usingFallback: false,
    bootstrapped: false,
    // 客户登录状态（可选登录，游客亦可正常浏览和预约）
    customerToken: '',
    customer: null,
    customerBookings: [],
    // 跨 Tab 跳转预填参数（如从客片/套餐点击"预约档期"跳到预约页）
    pendingWorksCategory: '',
    pendingBookingPreset: null
  },

  onLaunch() {
    this.restoreCustomerSession()
    this.loadBootstrap(false).catch(() => {})
    if (this.globalData.customerToken) {
      this.refreshCustomerProfile().catch(() => {})
    }
  },

  restoreCustomerSession() {
    try {
      const token = wx.getStorageSync('customer_token') || ''
      const customer = wx.getStorageSync('customer_info') || null
      this.globalData.customerToken = token
      this.globalData.customer = token ? customer : null
    } catch (e) {
      this.globalData.customerToken = ''
      this.globalData.customer = null
    }
  },

  setCustomerSession(token, customer, bookings) {
    this.globalData.customerToken = token || ''
    this.globalData.customer = customer || null
    if (Array.isArray(bookings)) {
      this.globalData.customerBookings = bookings
    }
    try {
      if (token) wx.setStorageSync('customer_token', token)
      else wx.removeStorageSync('customer_token')
      if (customer) wx.setStorageSync('customer_info', customer)
      else wx.removeStorageSync('customer_info')
    } catch (e) {}
  },

  clearCustomerSession() {
    this.setCustomerSession('', null, [])
  },

  refreshCustomerProfile() {
    if (!this.globalData.customerToken) return Promise.resolve(null)
    return api.getCustomerMe().then(data => {
      this.setCustomerSession(this.globalData.customerToken, data.customer, data.bookings || [])
      return data
    }).catch(err => {
      if (err && (err.statusCode === 401 || err.statusCode === 404)) {
        this.clearCustomerSession()
      }
      return null
    })
  },

  loadBootstrap(force = false) {
    if (!force && this.globalData.bootstrapped && !this.globalData.usingFallback) {
      return Promise.resolve(this.globalData)
    }
    return api.getBootstrap().then(data => {
      this.globalData.site = Object.assign({}, DEFAULT_SITE, data.site || {})
      this.globalData.banners = data.banners || []
      this.globalData.serviceCategories = data.serviceCategories || []
      this.globalData.photoWorks = data.works || []
      this.globalData.categories = data.categories || []
      this.globalData.styles = data.styles || []
      this.globalData.packages = data.packages || []
      this.globalData.packageCategories = data.packageCategories || []
      this.globalData.team = data.team || []
      this.globalData.reviews = data.reviews || []
      this.globalData.about = Object.assign({}, DEFAULT_ABOUT, data.about || {})
      this.globalData.usingFallback = false
      this.globalData.bootstrapped = true
      return this.globalData
    }).catch(err => {
      console.warn('后台暂不可达，启用兜底状态:', err.message || err)
      this.globalData.usingFallback = true
      this.globalData.bootstrapped = true
      return this.globalData
    })
  }
})
