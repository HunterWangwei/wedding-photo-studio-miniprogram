const app = getApp()
const api = require('../../utils/api')

const STATUS_MAP = {
  pending: { label: '待联系', cls: 'st-pending' },
  contacted: { label: '沟通跟进中', cls: 'st-contacted' },
  quoted: { label: '已出方案', cls: 'st-quoted' },
  locked: { label: '已定档', cls: 'st-locked' },
  shooting: { label: '拍摄/修图中', cls: 'st-shooting' },
  completed: { label: '已完单交付', cls: 'st-completed' },
  closed: { label: '已关闭', cls: 'st-closed' }
}

Page({
  data: {
    about: app.globalData.about,
    customer: null,
    bookings: [],
    showAuthSheet: false,
    showEditSheet: false,
    submitting: false,
    authForm: {
      avatar: '',
      nickname: '',
      phone: '',
      city: ''
    },
    editInitNickname: '',
    editForm: {
      avatar: '',
      nickname: '',
      phone: '',
      city: ''
    }
  },

  onLoad() {
    this.syncState()
  },

  onShow() {
    this.syncState()
  },

  onPullDownRefresh() {
    Promise.all([
      app.loadBootstrap(true).catch(() => null),
      app.refreshCustomerProfile().catch(() => null)
    ]).finally(() => {
      this.syncState()
      wx.stopPullDownRefresh()
    })
  },

  syncState() {
    const cust = app.globalData.customer || null
    const rawBookings = app.globalData.customerBookings || []
    const bookings = rawBookings.map(item => Object.assign({}, item, {
      statusMeta: STATUS_MAP[item.status] || STATUS_MAP.pending
    }))
    this.setData({
      about: app.globalData.about,
      customer: cust,
      bookings
    })
    if (app.globalData.customerToken) {
      app.refreshCustomerProfile().then(data => {
        if (!data) return
        const nextBookings = (data.bookings || []).map(item => Object.assign({}, item, {
          statusMeta: STATUS_MAP[item.status] || STATUS_MAP.pending
        }))
        this.setData({
          customer: data.customer,
          bookings: nextBookings
        })
      })
    }
  },

  openAuthSheet() {
    this._authNickname = ''
    this.setData({
      showAuthSheet: true,
      authForm: { avatar: '', nickname: '', phone: '', city: '' }
    })
  },

  closeAuthSheet() {
    this.setData({ showAuthSheet: false })
  },

  noop() {},

  skipLogin() {
    this.setData({ showAuthSheet: false })
    wx.showToast({ title: '已跳过，游客可正常浏览预约', icon: 'none' })
  },

  onChooseAuthAvatar(e) {
    const url = e.detail && e.detail.avatarUrl
    if (url) this.setData({ 'authForm.avatar': url })
  },

  onAuthInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`authForm.${field}`]: e.detail.value })
  },

  // 不对 type="nickname" 做 setData 回写，防止与微信底部昵称栏竞争导致闪一下清空
  onAuthNickname(e) {
    const val = (e.detail && e.detail.value) || ''
    if (e.type === 'input' || val) {
      this._authNickname = val
    }
  },

  onEditNickname(e) {
    const val = (e.detail && e.detail.value) || ''
    if (e.type === 'input' || val) {
      this._editNickname = val
    }
  },

  formatRegion(arr) {
    const parts = []
    ;(arr || []).forEach(item => {
      const s = (item || '').trim()
      if (!s || s === '市辖区' || s === '省直辖县级行政区划' || s === '自治区直辖县级行政区划') return
      if (parts.length && parts[parts.length - 1] === s) return
      parts.push(s)
    })
    return parts.join(' ')
  },

  onAuthRegionChange(e) {
    this.setData({ 'authForm.city': this.formatRegion(e.detail.value) })
  },

  onGetAuthPhoneNumber(e) {
    this.handleWxPhoneEvent(e, 'authForm.phone')
  },

  onEditRegionChange(e) {
    this.setData({ 'editForm.city': this.formatRegion(e.detail.value) })
  },

  onGetEditPhoneNumber(e) {
    this.handleWxPhoneEvent(e, 'editForm.phone')
  },

  handleWxPhoneEvent(e, targetField) {
    const detail = e.detail || {}
    if (detail.code) {
      wx.showLoading({ title: '获取微信手机号' })
      api.getWxPhone(detail.code).then(res => {
        wx.hideLoading()
        if (res && res.phone) {
          this.setData({ [targetField]: res.phone })
          wx.showToast({ title: '已获取微信手机号', icon: 'success' })
        }
      }).catch(err => {
        wx.hideLoading()
        wx.showModal({
          title: '暂无法一键获取手机号',
          content: (err && err.message) || '请确认已在后台配置小程序 AppSecret 且为已认证非个人主体小程序，您也可以直接手动输入手机号。',
          showCancel: false
        })
      })
      return
    }
    const errMsg = detail.errMsg || ''
    if (errMsg.indexOf('deny') >= 0 || errMsg.indexOf('cancel') >= 0) {
      wx.showToast({ title: '您已取消手机号授权，可手动填写', icon: 'none' })
    } else {
      wx.showModal({
        title: '无法调用微信手机号接口',
        content: '微信规定仅「已认证的企业/个体工商户主体小程序」支持一键获取手机号；当前可直接手动输入手机号。',
        showCancel: false
      })
    }
  },

  getWxLoginCode() {
    return new Promise(resolve => {
      wx.login({
        success: res => resolve(res.code || ''),
        fail: () => resolve('')
      })
    })
  },

  // 本地未配置 AppSecret 时的持久化调试标识（配置 AppSecret 后后端会自动用微信真实 OpenID 覆盖）
  getOrCreateDevOpenID() {
    try {
      let id = wx.getStorageSync('wx_dev_openid')
      if (!id) {
        id = 'wx_mp_dev_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
        wx.setStorageSync('wx_dev_openid', id)
      }
      return id
    } catch (e) {
      return ''
    }
  },

  // 允许并登录（由 <form bindsubmit> 收集原生 nickname 值，确保微信昵称不会丢失）
  onAuthFormSubmit(e) {
    if (this.data.submitting) return
    const fv = (e && e.detail && e.detail.value) || {}
    const f = this.data.authForm
    const nickname = (fv.nickname || this._authNickname || f.nickname || '').trim()
    const phone = (fv.phone || f.phone || '').trim()
    const city = (f.city || '').trim()
    const hasProfile = Boolean(nickname || phone || city || f.avatar)
    this.setData({ submitting: true })
    this.getWxLoginCode().then(code => {
      return api.wxLogin({
        code,
        openId: this.getOrCreateDevOpenID(),
        nickname: nickname || (hasProfile ? '微信新人' : ''),
        avatar: '',
        phone,
        city,
        authStatus: hasProfile ? 'authorized' : 'minimal',
        source: 'miniprogram'
      })
    }).then(data => {
      app.setCustomerSession(data.token, data.customer, data.bookings || [])
      if (f.avatar) {
        return api.uploadCustomerAvatar(f.avatar).then(up => {
          return api.updateCustomerMe({
            nickname: data.customer.nickname,
            avatar: up.url || up.publicUrl,
            phone: data.customer.phone,
            city: data.customer.city,
            authStatus: 'authorized'
          }).then(updated => {
            app.setCustomerSession(data.token, updated, data.bookings || [])
          })
        }).catch(() => {})
      }
    }).then(() => {
      this.setData({ submitting: false, showAuthSheet: false })
      this.syncState()
      wx.showToast({ title: '登录成功', icon: 'success' })
    }).catch(err => {
      this.setData({ submitting: false })
      wx.showToast({ title: err.message || '登录失败', icon: 'none' })
    })
  },

  openEditSheet() {
    const cust = this.data.customer
    if (!cust) return
    const initNick = cust.authStatus === 'authorized' ? (cust.nickname || '') : ''
    this._editNickname = initNick
    this.setData({
      showEditSheet: true,
      editInitNickname: initNick,
      editForm: {
        avatar: cust.avatar || '',
        nickname: initNick,
        phone: cust.phone || '',
        city: cust.city || ''
      }
    })
  },

  closeEditSheet() {
    this.setData({ showEditSheet: false })
  },

  onChooseEditAvatar(e) {
    const url = e.detail && e.detail.avatarUrl
    if (!url) return
    wx.showLoading({ title: '上传头像中' })
    api.uploadCustomerAvatar(url).then(up => {
      this.setData({ 'editForm.avatar': up.publicUrl || up.url })
      wx.hideLoading()
      wx.showToast({ title: '头像已上传', icon: 'success' })
    }).catch(err => {
      wx.hideLoading()
      wx.showToast({ title: err.message || '上传失败', icon: 'none' })
    })
  },

  onEditInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`editForm.${field}`]: e.detail.value })
  },

  onEditFormSubmit(e) {
    if (this.data.submitting) return
    const fv = (e && e.detail && e.detail.value) || {}
    const f = this.data.editForm
    const nickname = (fv.nickname || this._editNickname || f.nickname || '').trim()
    const phone = (fv.phone || f.phone || '').trim()
    this.setData({ submitting: true })
    api.updateCustomerMe({
      nickname,
      avatar: f.avatar || '',
      phone,
      city: (f.city || '').trim(),
      authStatus: 'authorized'
    }).then(updated => {
      app.setCustomerSession(app.globalData.customerToken, updated, app.globalData.customerBookings)
      this.setData({ submitting: false, showEditSheet: false })
      this.syncState()
      wx.showToast({ title: '资料已保存', icon: 'success' })
    }).catch(err => {
      this.setData({ submitting: false })
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
    })
  },

  logout() {
    app.clearCustomerSession()
    this.setData({ customer: null, bookings: [] })
    wx.showToast({ title: '已退出登录', icon: 'none' })
  },

  goBooking() {
    wx.switchTab({ url: '/pages/about/about' })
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
