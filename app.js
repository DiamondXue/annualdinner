// app.js
App({
  onLaunch() {
    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 云开发初始化
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: 'cloud1-1gq713wp159fb741', // 替换为你的云开发环境ID
        traceUser: true,
      })
    }

    // 检查用户登录状态
    this.checkLoginStatus()
  },

  // 检查登录状态
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo && userInfo.staffId) {
      // 用户已登录，可以在这里验证token有效性
      console.log('用户已登录:', userInfo)
    } else {
      console.log('用户未登录')
    }
  },

  // 全局数据
  globalData: {
    userInfo: null,
    currentEvent: null,
    isLoggedIn: false
  },

  // 设置全局用户信息
  setGlobalUserInfo(userInfo) {
    this.globalData.userInfo = {
      ...userInfo,
      tableNumber: userInfo.tableNumber || null
    }
    this.globalData.isLoggedIn = true
    wx.setStorageSync('userInfo', this.globalData.userInfo)
  },

  // 清除全局用户信息
  clearGlobalUserInfo() {
    this.globalData.userInfo = null
    this.globalData.isLoggedIn = false
    wx.removeStorageSync('userInfo')
  }
})