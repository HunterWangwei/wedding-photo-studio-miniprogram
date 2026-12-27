const config = require('./config')

const getBaseUrl = () => (config.API_BASE_URL || '').replace(/\/+$/, '')

const getCustomerToken = () => {
  try {
    return wx.getStorageSync('customer_token') || ''
  } catch (e) {
    return ''
  }
}

const request = (path, options = {}) => {
  const baseUrl = getBaseUrl()
  const url = path.startsWith('http') ? path : `${baseUrl}${path}`
  const headers = Object.assign({
    'content-type': 'application/json'
  }, options.header || {})

  const token = getCustomerToken()
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method: options.method || 'GET',
      data: options.data || {},
      timeout: options.timeout || config.REQUEST_TIMEOUT || 10000,
      header: headers,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300 && res.data && res.data.code === 0) {
          resolve(res.data.data)
        } else {
          const msg = (res.data && res.data.message) || `请求失败(${res.statusCode})`
          const err = new Error(msg)
          err.statusCode = res.statusCode
          reject(err)
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

const uploadCustomerAvatar = (filePath) => {
  const baseUrl = getBaseUrl()
  const token = getCustomerToken()
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${baseUrl}/api/public/customer/avatar`,
      filePath,
      name: 'file',
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success(res) {
        try {
          const parsed = JSON.parse(res.data)
          if (res.statusCode >= 200 && res.statusCode < 300 && parsed.code === 0) {
            resolve(parsed.data)
            return
          }
          reject(new Error(parsed.message || '头像上传失败'))
        } catch (e) {
          reject(new Error('头像上传响应异常'))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '头像上传失败'))
      }
    })
  })
}

module.exports = {
  getBaseUrl,
  getCustomerToken,
  request,
  getBootstrap: () => request('/api/public/bootstrap'),
  getWorks: (params = {}) => request('/api/public/works', { data: params }),
  getWorkDetail: (id) => request(`/api/public/works/${id}`),
  getPackages: (params = {}) => request('/api/public/packages', { data: params }),
  getPackageDetail: (id) => request(`/api/public/packages/${id}`),
  getAbout: () => request('/api/public/about'),
  submitBooking: (data) => request('/api/public/bookings', { method: 'POST', data }),
  wxLogin: (data) => request('/api/public/auth/wx-login', { method: 'POST', data }),
  getWxPhone: (code) => request('/api/public/auth/wx-phone', { method: 'POST', data: { code } }),
  getCustomerMe: () => request('/api/public/customer/me'),
  updateCustomerMe: (data) => request('/api/public/customer/me', { method: 'PUT', data }),
  uploadCustomerAvatar
}
