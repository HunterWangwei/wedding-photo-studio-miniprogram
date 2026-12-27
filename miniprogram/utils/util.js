/**
 * 格式化时间
 * @param {Date} date 日期对象
 * @param {String} format 格式字符串，如 'YYYY-MM-DD'
 * @return {String} 格式化后的日期字符串
 */
const formatTime = (date, format = 'YYYY-MM-DD') => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()

  format = format.replace('YYYY', year)
  format = format.replace('MM', formatNumber(month))
  format = format.replace('DD', formatNumber(day))
  format = format.replace('HH', formatNumber(hour))
  format = format.replace('mm', formatNumber(minute))
  format = format.replace('ss', formatNumber(second))

  return format
}

/**
 * 数字补零
 * @param {Number} n 数字
 * @return {String} 补零后的字符串
 */
const formatNumber = n => {
  n = n.toString()
  return n[1] ? n : `0${n}`
}

/**
 * 生成唯一ID
 * @return {String} 唯一ID
 */
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

/**
 * 防抖函数
 * @param {Function} func 要执行的函数
 * @param {Number} wait 等待时间，单位毫秒
 * @return {Function} 防抖后的函数
 */
const debounce = (func, wait = 300) => {
  let timeout
  return function() {
    const context = this
    const args = arguments
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      func.apply(context, args)
    }, wait)
  }
}

module.exports = {
  formatTime,
  formatNumber,
  generateUUID,
  debounce
} 