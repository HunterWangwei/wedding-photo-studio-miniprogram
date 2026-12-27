const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    about: app.globalData.about,
    team: [],
    packages: [],
    customer: null,
    prefilled: false,
    skipPrefill: false,
    dirtyFields: {},
    serviceTypes: ['婚礼跟拍', '影像全包', '婚纱旅拍', '领证纪实', '订婚回门'],
    budgets: ['3000元以内', '3000-6000元', '6000-10000元', '10000-15000元', '15000元以上'],
    packageOptions: ['暂不确定，需要顾问推荐'],
    serviceIdx: 0,
    budgetIdx: 2,
    packageIdx: 0,
    form: {
      name: '',
      phone: '',
      weddingDate: '',
      packageId: 0,
      packageName: '',
      venue: '',
      referralCode: '',
      notes: ''
    },
    submitting: false,
    submittedLead: null
  },

  onLoad(options) {
    if (options && options.ref) {
      this.setData({ 'form.referralCode': String(options.ref).trim().toUpperCase() })
    }
    this.syncData(false)
    this.syncCustomerPrefill()
  },

  onShow() {
    this.syncCustomerPrefill()
    if (app.globalData.pendingBookingPreset) {
      const pre = app.globalData.pendingBookingPreset
      app.globalData.pendingBookingPreset = null
      const sIdx = this.data.serviceTypes.indexOf(pre.serviceType)
      const pIdx = (this.data.packages || []).findIndex(p => p.id === pre.packageId)
      this.setData({
        submittedLead: null,
        serviceIdx: sIdx >= 0 ? sIdx : 0,
        packageIdx: pIdx >= 0 ? pIdx + 1 : 0,
        'form.packageId': pre.packageId || 0,
        'form.packageName': pre.packageName || '',
        'form.notes': pre.notes || ''
      })
    }
  },

  syncCustomerPrefill() {
    const cust = app.globalData.customer || null
    const updates = { customer: cust }
    if (cust && !this.data.skipPrefill) {
      const dirty = this.data.dirtyFields || {}
      const nextName = (!dirty.name && !this.data.form.name && cust.authStatus === 'authorized') ? (cust.nickname || '') : this.data.form.name
      const nextPhone = (!dirty.phone && !this.data.form.phone) ? (cust.phone || '') : this.data.form.phone
      updates['form.name'] = nextName
      updates['form.phone'] = nextPhone
      updates.prefilled = Boolean(
        (cust.authStatus === 'authorized' && cust.nickname) || cust.phone
      )
    } else if (!cust) {
      updates.prefilled = false
    }
    this.setData(updates)
  },

  clearPrefill() {
    this.setData({
      skipPrefill: true,
      prefilled: false,
      dirtyFields: {},
      'form.name': '',
      'form.phone': ''
    })
  },

  restorePrefill() {
    this.setData({
      skipPrefill: false,
      dirtyFields: {},
      'form.name': '',
      'form.phone': ''
    }, () => this.syncCustomerPrefill())
  },

  goMine() {
    wx.switchTab({ url: '/pages/mine/mine' })
  },

  onPullDownRefresh() {
    this.syncData(true).finally(() => wx.stopPullDownRefresh())
  },

  syncData(force) {
    return app.loadBootstrap(force).then(gd => {
      const dynamicTypes = (gd.serviceCategories || []).map(c => c.name)
      const pkgs = gd.packages || []
      const pkgOptions = ['暂不确定，需要顾问推荐'].concat(pkgs.map(p => `${p.name}（¥${p.price}）`))
      const pIdx = pkgs.findIndex(p => p.id === this.data.form.packageId)
      this.setData({
        about: gd.about,
        team: gd.team || [],
        packages: pkgs,
        packageOptions: pkgOptions,
        packageIdx: pIdx >= 0 ? pIdx + 1 : 0,
        serviceTypes: dynamicTypes.length ? dynamicTypes : this.data.serviceTypes
      })
    })
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`form.${field}`]: e.detail.value,
      [`dirtyFields.${field}`]: true
    })
  },

  onDateChange(e) {
    this.setData({ 'form.weddingDate': e.detail.value })
  },

  onServiceChange(e) {
    this.setData({ serviceIdx: parseInt(e.detail.value, 10) })
  },

  onBudgetChange(e) {
    this.setData({ budgetIdx: parseInt(e.detail.value, 10) })
  },

  onPackageChange(e) {
    const idx = parseInt(e.detail.value, 10)
    const pkg = idx > 0 ? this.data.packages[idx - 1] : null
    this.setData({
      packageIdx: idx,
      'form.packageId': pkg ? pkg.id : 0,
      'form.packageName': pkg ? pkg.name : ''
    })
  },

  submitBooking() {
    const { form, serviceTypes, budgets, serviceIdx, budgetIdx, submitting } = this.data
    if (submitting) return
    if (!form.name.trim()) {
      wx.showToast({ title: '请填写您的称呼', icon: 'none' })
      return
    }
    if (!form.phone.trim()) {
      wx.showToast({ title: '请填写您的手机号码', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    api.submitBooking({
      name: form.name.trim(),
      phone: form.phone.trim(),
      weddingDate: form.weddingDate,
      serviceType: serviceTypes[serviceIdx],
      budget: budgets[budgetIdx],
      packageId: form.packageId,
      packageName: form.packageName,
      venue: form.venue.trim(),
      referralCode: (form.referralCode || '').trim().toUpperCase(),
      notes: form.notes.trim(),
      source: 'miniprogram'
    }).then(lead => {
      this.setData({ submitting: false, submittedLead: lead })
      if (app.globalData.customerToken) {
        app.refreshCustomerProfile().catch(() => {})
      }
      wx.showToast({ title: '档期查询已提交', icon: 'success' })
    }).catch(err => {
      this.setData({ submitting: false })
      wx.showToast({ title: err.message || '提交失败', icon: 'none' })
    })
  },

  resetForm() {
    this.setData({
      submittedLead: null,
      skipPrefill: false,
      dirtyFields: {},
      form: { name: '', phone: '', weddingDate: '', packageId: 0, packageName: '', venue: '', referralCode: '', notes: '' }
    }, () => this.syncCustomerPrefill())
  },

  copyContact(e) {
    const text = e.currentTarget.dataset.text
    if (!text) return
    wx.setClipboardData({
      data: text,
      success() {
        wx.showToast({ title: '已复制到剪贴板', icon: 'success' })
      }
    })
  }
})
