// pages/index/index.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: {},
    eventInfo: null,
    checkInStatus: null,
    isLoading: true,
    isLucky: false,
    luckyMessage: ''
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
  async onShow() {
    // 每次显示页面时重新加载签到状态和活动信息
    await Promise.all([
      this.loadCheckInStatus(),
      this.loadEventInfo(),
      this.checkLucky()
    ])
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

      // 并行加载活动信息、签到状态和幸运儿名单检查
      await Promise.all([
        this.loadEventInfo(),
        this.loadCheckInStatus(),
        this.checkLucky()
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
        // Ensure returned data has expected fields (fallback to defaults)
        const remote = res.result.data || {}
        const defaults = this.getDefaultEventInfo()
        const merged = Object.assign({}, defaults, remote)
        // If schedule was not provided by backend, keep default schedule
        if (!remote.schedule) merged.schedule = defaults.schedule

        // append meeting room name based on user's department
        const currentUser = this.data.userInfo || wx.getStorageSync('userInfo') || {}
        const dept = (currentUser.department || '').toString()
        const baseLocation = merged.location || defaults.location || '酒店'
        const room = this._roomForDepartment(dept)
        merged.location = baseLocation + (room ? ' · ' + room : '')

        this.setData({
          eventInfo: merged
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

  // map a department string to a room name
  _roomForDepartment(department) {
    if (!department) return '卡尔顿一厅'
    const d = department.toUpperCase()
    if (d.includes('TRADING')) return '宴会厅B厅'
    if (d.includes('DIGITAL')) return '宴会厅A厅'
    if (d.includes('WEALTH CTO') || d.includes('WEALTH_CTO') || d.includes('WEALTHCTO')) return '宴会厅C厅'
    if (d.includes('INVESTMENT')) return '宴会厅C厅'
    return '卡尔顿一厅'
  },

  /**
   * 获取默认活动信息
   */
  getDefaultEventInfo() {
    return {
      "title": "2026年度人工智能峰会",
      "date": "2026-02-28",
      "location": "广州丽思卡尔顿酒店",
      isActive: true,
      schedule: [
        { time: '18:00-18:30', title: '入场签到', speaker: '酒店会议室' },
        { time: '18:30-19:30', title: '主题演讲', speaker: '酒店会议室' },
        { time: '19:30-20:30', title: '晚宴', speaker: '酒店豪华宴会厅' }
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
   * 检查当前用户是否在幸运儿名单中
   */
  async checkLucky() {
    try {
      const userInfo = this.data.userInfo || wx.getStorageSync('userInfo') || {}
      const staffId = userInfo.staffId
      if (!staffId) return

      const res = await wx.cloud.callFunction({
        name: 'getLuckyWinners',
        data: { staffId }
      })

      if (res.result && res.result.success) {
        this.setData({
          isLucky: !!res.result.isLucky,
          luckyMessage: res.result.message || ''
        })
      }
    } catch (error) {
      console.error('获取幸运儿信息失败:', error)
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
    const userInfo = wx.getStorageSync('userInfo');
    let url = '/pages/map/map';

    // 如果有桌号，作为参数传递
    if (userInfo && userInfo.tableNumber) {
      url += '?tableNumber=' + userInfo.tableNumber;
    }

    wx.navigateTo({
      url
    })
  },

  /**
   * 导航到抽奖码页面（暂不开放）
   */
  navigateToLottery() {
    const url = 'https://kahoot.it/'

    // 复制链接到剪贴板并提示用户在外部浏览器打开
    wx.setClipboardData({
      data: url,
      success: () => {
        wx.showModal({
          title: '有奖问答',
          content: `已经复制网址${url}，请在外部浏览器打开，并且输入主持人提供的游戏PIN码进入有奖问答环节`,
          showCancel: false,
          confirmText: '好的'
        })
      },
      fail: () => {
        wx.showModal({
          title: '有奖问答',
          content: `请手动打开链接：${url}`,
          showCancel: false,
          confirmText: '知道了'
        })
      }
    })
  },

  /**
   * 导航到个人中心页面（暂不开放）
   */
  navigateToProfile() {
    wx.showToast({
      title: '个人中心暂未开放',
      icon: 'none'
    })
  },

  /**
   * 显示完整日程
   */
  showFullSchedule() {
    if (this.data.eventInfo && this.data.eventInfo.schedule) {
      const scheduleText = this.data.eventInfo.schedule.map(item => {
        const timePart = item.time.padEnd(11) // 固定时间部分宽度为11字符
        const titlePart = item.title
        const speakerPart = item.speaker ? ` (${item.speaker})` : ''
        return `${timePart} ${titlePart}${speakerPart}`
      }).join('\n')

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