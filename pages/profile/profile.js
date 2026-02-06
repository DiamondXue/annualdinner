// pages/profile/profile.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: {},
    userStats: {
      checkInCount: 0,
      lotteryCount: 0,
      winCount: 0
    },
    currentEvent: null,
    currentCheckIn: {
      isCheckedIn: false,
      checkInTime: '',
      lotteryCode: ''
    },
    settings: {
      notifications: true
    },
    cacheSize: '0KB',
    appVersion: '1.0.0',
    showLogoutModal: false,
    isLoading: true
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.loadProfileData()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 每次显示页面时刷新数据
    this.loadProfileData()
  },

  /**
   * 加载个人中心数据
   */
  async loadProfileData() {
    try {
      // 获取用户信息
      const userInfo = wx.getStorageSync('userInfo')
      if (!userInfo || !userInfo.staffId) {
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        })
        setTimeout(() => {
          wx.redirectTo({
            url: '/pages/login/login'
          })
        }, 1500)
        return
      }

      this.setData({ userInfo })

      // 并行加载其他数据
      await Promise.all([
        this.loadUserStats(userInfo.staffId),
        this.loadCurrentEvent(),
        this.loadCurrentCheckIn(userInfo.staffId),
        this.loadSettings(),
        this.calculateCacheSize()
      ])

    } catch (error) {
      console.error('加载个人中心数据失败:', error)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ isLoading: false })
    }
  },

  /**
   * 加载用户统计数据
   */
  async loadUserStats(staffId) {
    try {
      // 调用云函数获取统计数据
      const res = await wx.cloud.callFunction({
        name: 'getUserStats',
        data: { staffId }
      })

      if (res.result && res.result.success) {
        this.setData({
          userStats: res.result.data
        })
      } else {
        // 本地测试数据
        this.setData({
          userStats: {
            checkInCount: 5,
            lotteryCount: 5,
            winCount: 1
          }
        })
      }
    } catch (error) {
      console.error('获取用户统计数据失败:', error)
      // 本地测试数据
      this.setData({
        userStats: {
          checkInCount: 5,
          lotteryCount: 5,
          winCount: 1
        }
      })
    }
  },

  /**
   * 加载当前活动
   */
  async loadCurrentEvent() {
    try {
      // 调用云函数获取当前活动
      const res = await wx.cloud.callFunction({
        name: 'getCurrentEvent',
        data: {}
      })

      if (res.result && res.result.success) {
        this.setData({
          currentEvent: res.result.data
        })
      } else {
        // 本地测试数据
        this.setData({
          currentEvent: {
            title: '2024年度技术创新峰会',
            date: '2024-12-20',
            time: '09:00-17:00',
            isActive: true
          }
        })
      }
    } catch (error) {
      console.error('获取当前活动失败:', error)
      // 本地测试数据
      this.setData({
        currentEvent: {
          title: '2024年度技术创新峰会',
          date: '2024-12-20',
          time: '09:00-17:00',
          isActive: true
        }
      })
    }
  },

  /**
   * 加载当前签到状态
   */
  async loadCurrentCheckIn(staffId) {
    try {
      // 调用云函数获取签到状态
      const res = await wx.cloud.callFunction({
        name: 'getCheckInStatus',
        data: { staffId }
      })

      if (res.result && res.result.success && res.result.data) {
        this.setData({
          currentCheckIn: res.result.data
        })
      } else {
        // 本地测试数据
        this.setData({
          currentCheckIn: {
            isCheckedIn: true,
            checkInTime: '2024-12-20 10:30:00',
            lotteryCode: 'A7B9C2D1'
          }
        })
      }
    } catch (error) {
      console.error('获取签到状态失败:', error)
      // 本地测试数据
      this.setData({
        currentCheckIn: {
          isCheckedIn: true,
          checkInTime: '2024-12-20 10:30:00',
          lotteryCode: 'A7B9C2D1'
        }
      })
    }
  },

  /**
   * 加载设置
   */
  async loadSettings() {
    try {
      // 从本地存储加载设置
      const settings = wx.getStorageSync('userSettings')
      if (settings) {
        this.setData({ settings })
      } else {
        // 默认设置
        const defaultSettings = {
          notifications: true
        }
        this.setData({ settings: defaultSettings })
        wx.setStorageSync('userSettings', defaultSettings)
      }
    } catch (error) {
      console.error('加载设置失败:', error)
    }
  },

  /**
   * 计算缓存大小
   */
  async calculateCacheSize() {
    try {
      // 获取本地存储信息
      const info = wx.getStorageInfoSync()
      const sizeInKB = Math.round(info.currentSize)

      let sizeText = sizeInKB + 'KB'
      if (sizeInKB > 1024) {
        sizeText = Math.round(sizeInKB / 1024 * 10) / 10 + 'MB'
      }

      this.setData({
        cacheSize: sizeText
      })
    } catch (error) {
      console.error('计算缓存大小失败:', error)
      this.setData({
        cacheSize: '0KB'
      })
    }
  },

  /**
   * 导航功能
   */
  goToCheckIn() {
    wx.navigateTo({
      url: '/pages/checkin/checkin'
    })
  },

  goToMap() {
    wx.navigateTo({
      url: '/pages/map/map'
    })
  },

  goToLottery() {
    wx.navigateTo({
      url: '/pages/lottery/lottery'
    })
  },

  viewLotteryCode() {
    if (this.data.currentCheckIn.lotteryCode) {
      wx.navigateTo({
        url: '/pages/lottery/lottery'
      })
    } else {
      wx.showToast({
        title: '暂无抽奖码',
        icon: 'none'
      })
    }
  },

  viewEventDetails() {
    if (this.data.currentEvent) {
      wx.showModal({
        title: this.data.currentEvent.title,
        content: `时间：${this.data.currentEvent.date} ${this.data.currentEvent.time || ''}\n地点：${this.data.currentEvent.location || '活动现场'}`,
        showCancel: false,
        confirmText: '知道了'
      })
    }
  },

  viewHistory() {
    wx.showToast({
      title: '历史记录功能开发中',
      icon: 'none'
    })
  },

  viewSettings() {
    wx.showToast({
      title: '设置功能开发中',
      icon: 'none'
    })
  },

  contactSupport() {
    wx.showModal({
      title: '联系客服',
      content: '如有问题，请联系：\n电话：400-123-4567\n邮箱：support@company.com',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 设置功能
   */
  toggleNotification() {
    const newSettings = {
      ...this.data.settings,
      notifications: !this.data.settings.notifications
    }

    this.setData({ settings: newSettings })
    wx.setStorageSync('userSettings', newSettings)

    wx.showToast({
      title: newSettings.notifications ? '已开启通知' : '已关闭通知',
      icon: 'success'
    })
  },

  onNotificationChange(e) {
    const newSettings = {
      ...this.data.settings,
      notifications: e.detail.value
    }

    this.setData({ settings: newSettings })
    wx.setStorageSync('userSettings', newSettings)
  },

  async clearCache() {
    try {
      wx.showModal({
        title: '清除缓存',
        content: '确定要清除应用缓存吗？这将删除本地存储的数据。',
        success: async (res) => {
          if (res.confirm) {
            // 清除本地存储（除了用户信息和设置）
            const userInfo = wx.getStorageSync('userInfo')
            const userSettings = wx.getStorageSync('userSettings')

            wx.clearStorageSync()

            if (userInfo) {
              wx.setStorageSync('userInfo', userInfo)
            }
            if (userSettings) {
              wx.setStorageSync('userSettings', userSettings)
            }

            // 重新计算缓存大小
            await this.calculateCacheSize()

            wx.showToast({
              title: '缓存已清除',
              icon: 'success'
            })
          }
        }
      })
    } catch (error) {
      console.error('清除缓存失败:', error)
      wx.showToast({
        title: '清除失败',
        icon: 'none'
      })
    }
  },

  aboutApp() {
    wx.showModal({
      title: '关于应用',
      content: `公司活动签到小程序\n版本：${this.data.appVersion}\n\n功能特点：\n• 员工身份认证\n• 地理位置签到\n• 自动抽奖码生成\n• 座位导航服务\n• 活动信息管理\n\n© 2024 公司技术部`,
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 退出登录
   */
  logout() {
    this.setData({
      showLogoutModal: true
    })
  },

  cancelLogout() {
    this.setData({
      showLogoutModal: false
    })
  },

  confirmLogout() {
    this.setData({
      showLogoutModal: false
    })

    // 清除用户信息
    wx.removeStorageSync('userInfo')

    wx.showToast({
      title: '已退出登录',
      icon: 'success',
      duration: 1500
    })

    // 跳转回登录页
    setTimeout(() => {
      wx.redirectTo({
        url: '/pages/login/login'
      })
    }, 1500)
  },

  /**
   * 下拉刷新
   */
  async onPullDownRefresh() {
    await this.loadProfileData()
    wx.stopPullDownRefresh()
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '个人中心 - 公司活动签到',
      path: '/pages/profile/profile'
    }
  }
})