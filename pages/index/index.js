// pages/index/index.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: {},
    eventInfo: null,
    checkInStatus: null,
    isLoading: true
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.loadPageData()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 每次显示页面时重新加载签到状态
    this.loadCheckInStatus()
  },

  /**
   * 加载页面数据
   */
  async loadPageData() {
    try {
      // 获取用户信息
      const userInfo = wx.getStorageSync('userInfo')
      if (!userInfo || !userInfo.staffId) {
        // 未登录，跳转到登录页
        wx.redirectTo({
          url: '/pages/login/login'
        })
        return
      }

      this.setData({
        userInfo: userInfo
      })

      // 并行加载活动信息和签到状态
      await Promise.all([
        this.loadEventInfo(),
        this.loadCheckInStatus()
      ])

    } catch (error) {
      console.error('加载页面数据失败:', error)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({
        isLoading: false
      })
    }
  },

  /**
   * 加载活动信息
   */
  async loadEventInfo() {
    try {
      // 调用云函数获取活动信息
      const res = await wx.cloud.callFunction({
        name: 'getEventInfo',
        data: {}
      })

      if (res.result && res.result.success) {
        this.setData({
          eventInfo: res.result.data
        })
      } else {
        // 使用默认活动数据（用于测试）
        this.setData({
          eventInfo: this.getDefaultEventInfo()
        })
      }
    } catch (error) {
      console.error('获取活动信息失败:', error)
      // 使用默认活动数据
      this.setData({
        eventInfo: this.getDefaultEventInfo()
      })
    }
  },

  /**
   * 获取默认活动信息
   */
  getDefaultEventInfo() {
    return {
      title: '2024年度技术创新峰会',
      date: '2024-12-20',
      location: '总部大楼国际会议中心',
      isActive: true,
      schedule: [
        { time: '09:00-09:30', title: '开幕式', speaker: 'CEO' },
        { time: '09:30-10:30', title: '主题演讲：AI未来', speaker: 'CTO' },
        { time: '10:30-10:45', title: '茶歇', speaker: '' },
        { time: '10:45-11:45', title: '技术分享：云原生架构', speaker: '架构师' },
        { time: '14:00-15:00', title: '圆桌讨论：数字化转型', speaker: '各部门负责人' }
      ]
    }
  },

  /**
   * 加载签到状态
   */
  async loadCheckInStatus() {
    try {
      const userInfo = this.data.userInfo
      if (!userInfo || !userInfo.staffId) return

      // 调用云函数获取签到状态
      const res = await wx.cloud.callFunction({
        name: 'getCheckInStatus',
        data: {
          staffId: userInfo.staffId
        }
      })

      if (res.result && res.result.success) {
        this.setData({
          checkInStatus: res.result.data
        })
      }
    } catch (error) {
      console.error('获取签到状态失败:', error)
    }
  },

  /**
   * 导航到签到页面
   */
  navigateToCheckIn() {
    wx.navigateTo({
      url: '/pages/checkin/checkin'
    })
  },

  /**
   * 导航到座位地图页面
   */
  navigateToMap() {
    wx.navigateTo({
      url: '/pages/map/map'
    })
  },

  /**
   * 导航到抽奖码页面
   */
  navigateToLottery() {
    wx.navigateTo({
      url: '/pages/lottery/lottery'
    })
  },

  /**
   * 导航到个人中心页面
   */
  navigateToProfile() {
    wx.navigateTo({
      url: '/pages/profile/profile'
    })
  },

  /**
   * 显示完整日程
   */
  showFullSchedule() {
    if (this.data.eventInfo && this.data.eventInfo.schedule) {
      const scheduleText = this.data.eventInfo.schedule.map(item =>
        `${item.time} - ${item.title}${item.speaker ? ' (' + item.speaker + ')' : ''}`
      ).join('\n')

      wx.showModal({
        title: '活动日程',
        content: scheduleText,
        showCancel: false,
        confirmText: '知道了'
      })
    }
  },

  /**
   * 下拉刷新
   */
  async onPullDownRefresh() {
    await this.loadPageData()
    wx.stopPullDownRefresh()
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '公司活动签到 - ' + (this.data.eventInfo ? this.data.eventInfo.title : '活动签到'),
      path: '/pages/index/index'
    }
  },

  /**
   * 用户点击右上角分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '公司活动签到 - ' + (this.data.eventInfo ? this.data.eventInfo.title : '活动签到')
    }
  }
})