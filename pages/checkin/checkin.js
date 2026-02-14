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
    isLoading: true,
    // 未签到名单相关
    showUnchecked: false,
    uncheckedByDepartment: [],
    loadingUnchecked: false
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

      // 如果已签到，直接显示签到结果（仅当 isCheckedIn 为 true 时视为已签到）
      if (this.data.checkInStatus && this.data.checkInStatus.isCheckedIn) {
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
   * 切换显示未签到名单
   */
  async toggleUnchecked() {
    const userInfo = wx.getStorageSync('userInfo') || {}
    const staffId = userInfo.staffId || ''

    // 仅允许已签到且工号为 43334382 的用户查看
    if (!this.data.checkInStatus || !this.data.checkInStatus.isCheckedIn) {
      wx.showToast({ title: '请先签到后查看未签到名单', icon: 'none' })
      return
    }

    if (String(staffId) !== '43334382') {
      wx.showToast({ title: '您无权限查看未签到名单', icon: 'none' })
      return
    }

    const show = !this.data.showUnchecked
    this.setData({ showUnchecked: show })
    if (show && (!this.data.uncheckedByDepartment || this.data.uncheckedByDepartment.length === 0)) {
      await this.loadUncheckedStaff()
    }
  },

  /**
   * 加载未签到名单（按部门分组）
   */
  async loadUncheckedStaff() {
    try {
      this.setData({ loadingUnchecked: true })
      const res = await wx.cloud.callFunction({ name: 'listUncheckedStaff', data: {} })
      if (res && res.result && res.result.success) {
        this.setData({ uncheckedByDepartment: res.result.data || [] })
      } else if (res && res.result && !res.result.success) {
        wx.showToast({ title: res.result.message || '获取未签到名单失败', icon: 'none' })
      } else {
        wx.showToast({ title: '获取未签到名单失败', icon: 'none' })
      }
    } catch (error) {
      console.error('加载未签到名单失败:', error)
      wx.showToast({ title: '加载未签到名单失败', icon: 'none' })
    } finally {
      this.setData({ loadingUnchecked: false })
    }
  },

  /**
   * 复制某个部门的未签到名单到剪贴板
   */
  copyDepartment(e) {
    const didx = e.currentTarget.dataset.didx
    const dept = (this.data.uncheckedByDepartment || [])[didx]
    if (!dept) return
    const lines = (dept.members || []).map(m => `${m.staffId} - ${m.name}`).join('\n')
    const text = `${dept.department}\n${lines}`
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' })
      }
    })
  },

  /**
   * 复制全部未签到名单到剪贴板
   */
  copyAll() {
    const groups = this.data.uncheckedByDepartment || []
    if (groups.length === 0) {
      wx.showToast({ title: '名单为空', icon: 'none' })
      return
    }
    const parts = groups.map(g => `${g.department}\n${(g.members || []).map(m => `${m.staffId} - ${m.name}`).join('\n')}`)
    const text = parts.join('\n\n')
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: '已复制全部名单', icon: 'success' })
      }
    })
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
  
      // 读取本地缓存但不立即当作已签到，优先使用服务器数据
      const localCheckIn = wx.getStorageSync('checkInStatus')
      const hasLocal = !!(localCheckIn && localCheckIn.checkInTime)

      // 从服务器获取最新状态
      const res = await wx.cloud.callFunction({
        name: 'getCheckInStatus',
        data: {
          staffId: userInfo.staffId
        }
      })
  
      console.log('签到状态响应:', res) // 调试用
  
      if (res.result && res.result.success) {
        const serverData = res.result.data || {}
        const newStatus = {
          ...serverData,
          // 统一判断条件
          isCheckedIn: serverData.status === 'checkedIn' || 
                      serverData.isCheckedIn ||
                      !!serverData.checkInTime
        }

        this.setData({ checkInStatus: newStatus })
        // 更新本地缓存
        wx.setStorageSync('checkInStatus', newStatus)
      } else if (hasLocal) {
        // 服务器没有数据 but local cache exists — use local as fallback
        this.setData({
          checkInStatus: {
            ...localCheckIn,
            isCheckedIn: true
          }
        })
      }
    } catch (error) {
      console.error('获取签到状态失败:', error)
      // 如果请求失败但本地有缓存，则使用本地缓存（离线模式）
      const localCheckIn = wx.getStorageSync('checkInStatus')
      if (localCheckIn && localCheckIn.checkInTime) {
        this.setData({
          checkInStatus: {
            ...localCheckIn,
            isCheckedIn: true
          }
        })
      } else {
        wx.showToast({
          title: '获取状态失败，请下拉刷新',
          icon: 'none'
        })
      }
    }
  },

  /**
   * 检查位置权限
   */
  async checkLocationAuth() {
    try {
      const setting = await wx.getSetting()
      const hasAuth = setting.authSetting['scope.userLocation']

      console.log('位置权限状态:', hasAuth)

      this.setData({
        hasLocationAuth: !!hasAuth,
        showAuthButton: hasAuth === false
      })

      if (hasAuth) {
        // 已有权限，获取位置
        await this.getLocation()
      } else if (hasAuth === false) {
        // 用户之前拒绝过，显示引导提示
        wx.showModal({
          title: '需要位置权限',
          content: '请允许获取您的位置信息，用于验证签到位置',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) {
              this.openSettingForAuth()
            }
          }
        })
      } else if (hasAuth === undefined) {
        // 首次请求权限，直接获取位置会弹出授权提示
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
      wx.showLoading({
        title: '请求权限中...',
        mask: true
      })
      // 直接调用 getLocation 以触发授权弹窗（wx.authorize 对定位已不推荐）
      await this.getLocation()

      this.setData({
        hasLocationAuth: true,
        showAuthButton: false
      })

      wx.hideLoading()
    } catch (error) {
      console.error('授权失败:', error)
      wx.hideLoading()
      const errMsg = (error && (error.errMsg || error.message)) || ''

      if (errMsg.includes('auth') || errMsg.includes('auth deny') || errMsg.includes('auth denied') || error.errCode === 10001) {
        this.setData({
          hasLocationAuth: false,
          showAuthButton: true
        })

        wx.showModal({
          title: '权限被拒绝',
          content: '请在系统设置中允许位置权限，否则无法完成签到',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) {
              this.openSettingForAuth()
            }
          }
        })
      } else if (errMsg.includes('timeout') || error.errCode === 10003) {
        wx.showToast({ title: '定位超时，请重试', icon: 'none' })
      } else if (errMsg.includes('enable') || errMsg.includes('system') || error.errCode === 10002) {
        wx.showToast({ title: '请开启手机GPS定位服务', icon: 'none' })
      } else {
        wx.showToast({ title: '获取位置权限失败', icon: 'none', duration: 2000 })
      }
    }
  },

  /**
   * 打开设置页授权
   */
  async openSettingForAuth() {
    try {
      const setting = await wx.openSetting()
      if (setting.authSetting['scope.userLocation']) {
        this.setData({
          hasLocationAuth: true,
          showAuthButton: false
        })
        await this.getLocation()
      }
    } catch (error) {
      console.error('打开设置页失败:', error)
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
        isHighAccuracy: true, // 开启高精度定位
        highAccuracyExpireTime: 3000 // 高精度定位超时时间（毫秒）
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
      const errMsg = error.errMsg || error.message || ''

      if (errMsg.includes('auth') || errMsg.includes('AUTH') || error.errCode === 10001) {
        errorMsg = '请授权位置信息'
        this.setData({
          hasLocationAuth: false,
          showAuthButton: true
        })
      } else if (errMsg.includes('enable') || errMsg.includes('system') || error.errCode === 10002) {
        errorMsg = '请开启手机GPS定位服务'
      } else if (errMsg.includes('timeout') || error.errCode === 10003) {
        errorMsg = '定位超时，请重试'
      } else if (errMsg.includes('permission') || errMsg.includes('permission denied')) {
        errorMsg = '请在设置中允许位置权限'
        this.setData({
          hasLocationAuth: false,
          showAuthButton: true
        })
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
        const userInfo = wx.getStorageSync('userInfo') || {}
        const staffId = String(userInfo.staffId || '')
        // 如果是特殊管理员 43334382，则不要自动返回，留在页面以便查看未签到名单
        if (staffId !== '43334382') {
          setTimeout(() => {
            wx.navigateBack()
          }, 2000)
        }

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