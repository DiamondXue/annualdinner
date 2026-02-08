// pages/checkin/checkin.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    eventInfo: null,
    hasLocationAuth: false,
    showAuthButton: false,
    locationStatus: null,
    checkInStatus: null,
    canCheckIn: false,
    isCheckingIn: false,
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
    this.checkLocationAuth()
  },

  /**
   * 加载页面数据
   */
  async loadPageData() {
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

      // 检查签到状态
      await this.loadCheckInStatus()

      // 如果已签到，直接显示签到结果
      if (this.data.checkInStatus) {
        this.setData({ isLoading: false })
        return
      }

      // 加载活动信息
      await this.loadEventInfo()

      // 检查位置权限
      await this.checkLocationAuth()

    } catch (error) {
      console.error('加载页面数据失败:', error)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ isLoading: false })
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
        // 使用默认活动数据
        this.setData({
          eventInfo: this.getDefaultEventInfo()
        })
      }
    } catch (error) {
      console.error('获取活动信息失败:', error)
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
      title: '2026年度人工智能峰会',
      date: '2026-02-28',
      location: '广州丽思卡尔顿酒店'
      // geoPoint 现在由云函数从数据库获取
    }
  },

  /**
   * 加载签到状态
   */
  async loadCheckInStatus() {
    try {
      const userInfo = wx.getStorageSync('userInfo')
      if (!userInfo || !userInfo.staffId) return

      const res = await wx.cloud.callFunction({
        name: 'getCheckInStatus',
        data: {
          staffId: userInfo.staffId
        }
      })

      if (res.result && res.result.success && res.result.data) {
        this.setData({
          checkInStatus: res.result.data
        })
      }
    } catch (error) {
      console.error('获取签到状态失败:', error)
    }
  },

  /**
   * 检查位置权限
   */
  async checkLocationAuth() {
    try {
      const setting = await wx.getSetting()
      const hasAuth = setting.authSetting['scope.userLocation']

      this.setData({
        hasLocationAuth: !!hasAuth,
        showAuthButton: hasAuth === false // 只有被拒绝过才显示授权按钮
      })

      if (hasAuth) {
        // 已有权限，获取位置
        await this.getLocation()
      }
    } catch (error) {
      console.error('检查权限失败:', error)
    }
  },

  /**
   * 请求位置权限
   */
  async requestLocationAuth() {
    try {
      const res = await wx.authorize({
        scope: 'scope.userLocation'
      })

      this.setData({
        hasLocationAuth: true,
        showAuthButton: false
      })

      // 获取位置
      await this.getLocation()
    } catch (error) {
      console.error('授权失败:', error)
      wx.showToast({
        title: '需要位置权限才能签到',
        icon: 'none'
      })
    }
  },

  /**
   * 获取位置信息
   */
  async getLocation() {
    try {
      wx.showLoading({
        title: '获取位置中...',
        mask: true
      })

      // 获取当前位置
      const location = await wx.getLocation({
        type: 'gcj02',
        altitude: false,
        isHighAccuracy: true // 开启高精度定位
      })

      // 计算距离
      const eventInfo = this.data.eventInfo
      let distance = null
      if (eventInfo && eventInfo.geoPoint) {
        distance = this.calculateDistance(
          location.latitude,
          location.longitude,
          eventInfo.geoPoint.latitude,
          eventInfo.geoPoint.longitude
        )
      }

      // 使用腾讯地图逆地址解析
      let address = '位置获取中...'
      let locationName = '当前位置'
      try {
        const mapRes = await wx.request({
          url: 'https://apis.map.qq.com/ws/geocoder/v1/',
          data: {
            location: `${location.latitude},${location.longitude}`,
            key: '您的小程序腾讯地图KEY', // 请替换为实际KEY
            get_poi: 0
          }
        })
        
        if (mapRes.data && mapRes.data.status === 0) {
          address = mapRes.data.result.address || '位置获取成功'
          locationName = mapRes.data.result.formatted_addresses?.recommend || '当前位置'
        }
      } catch (e) {
        console.error('地址解析失败:', e)
        address = `纬度: ${location.latitude.toFixed(6)}, 经度: ${location.longitude.toFixed(6)}`
      }

      const locationStatus = {
        latitude: location.latitude,
        longitude: location.longitude,
        address: address,
        distance: distance,
        locationName: locationName,
        accuracy: location.accuracy || 0
      }

      this.setData({
        locationStatus: locationStatus,
        canCheckIn: distance !== null && distance <= 500 && location.accuracy <= 100
      })

      wx.hideLoading()

    } catch (error) {
      console.error('获取位置失败:', error)
      wx.hideLoading()

      let errorMsg = '获取位置失败'
      if (error.errMsg && error.errMsg.includes('auth')) {
        errorMsg = '请授权位置信息'
        this.setData({
          hasLocationAuth: false,
          showAuthButton: true
        })
      } else if (error.errMsg && error.errMsg.includes('enable')) {
        errorMsg = '请开启手机定位服务'
      } else if (error.errMsg && error.errMsg.includes('timeout')) {
        errorMsg = '定位超时，请重试'
      }

      wx.showToast({
        title: errorMsg,
        icon: 'none',
        duration: 2000
      })
    }
  },

  /**
   * 刷新位置
   */
  async refreshLocation() {
    if (!this.data.hasLocationAuth) {
      wx.showToast({
        title: '请先授权位置信息',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '刷新位置中...'
    })

    await this.getLocation()

    wx.hideLoading()
  },

  /**
   * 处理签到
   */
  async handleCheckIn() {
    if (!this.data.hasLocationAuth) {
      this.requestLocationAuth()
      return
    }

    if (!this.data.canCheckIn) {
      wx.showToast({
        title: '请在会场范围内签到',
        icon: 'none'
      })
      return
    }

    try {
      this.setData({ isCheckingIn: true })

      const userInfo = wx.getStorageSync('userInfo')
      const locationStatus = this.data.locationStatus

      if (!userInfo || !userInfo.staffId) {
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        })
        return
      }

      // 调用云函数处理签到
      const res = await wx.cloud.callFunction({
        name: 'processCheckIn',
        data: {
          staffId: userInfo.staffId,
          location: {
            latitude: locationStatus.latitude,
            longitude: locationStatus.longitude
          },
          distance: locationStatus.distance,
          locationName: locationStatus.locationName
        }
      })

      if (res.result && res.result.success) {
        // 签到成功
        const checkInData = res.result.data

        wx.showToast({
          title: '签到成功！',
          icon: 'success',
          duration: 2000
        })

        // 更新签到状态
        this.setData({
          checkInStatus: checkInData,
          isCheckingIn: false
        })

        // 延迟后返回首页
        setTimeout(() => {
          wx.navigateBack()
        }, 2000)

      } else {
        // 签到失败
        wx.showToast({
          title: res.result.message || '签到失败，请重试',
          icon: 'none'
        })

        this.setData({ isCheckingIn: false })
      }

    } catch (error) {
      console.error('签到失败:', error)

      // 本地测试模式：模拟签到成功
      const isLocalTest = true
      if (isLocalTest) {
        const mockCheckInData = {
          isCheckedIn: true,
          checkInTime: new Date().toLocaleString('zh-CN'),
          locationName: this.data.locationStatus?.locationName || '测试位置',
          lotteryCode: this.generateLotteryCode()
        }

        this.setData({
          checkInStatus: mockCheckInData,
          isCheckingIn: false
        })

        wx.showToast({
          title: '签到成功！',
          icon: 'success',
          duration: 2000
        })

        return
      }

      wx.showToast({
        title: '签到失败，请重试',
        icon: 'none'
      })

      this.setData({ isCheckingIn: false })
    }
  },

  /**
   * 生成抽奖码（本地测试用）
   */
  generateLotteryCode() {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  },

  /**
   * 计算两点间距离（米）
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3 // 地球半径（米）
    const φ1 = lat1 * Math.PI / 180
    const φ2 = lat2 * Math.PI / 180
    const Δφ = (lat2 - lat1) * Math.PI / 180
    const Δλ = (lon2 - lon1) * Math.PI / 180

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))

    return Math.round(R * c)
  },

  /**
   * 下拉刷新
   */
  async onPullDownRefresh() {
    await this.loadPageData()
    wx.stopPullDownRefresh()
  }
})