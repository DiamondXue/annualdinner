// pages/login/login.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    staffId: '',
    isLoading: false,
    canSubmit: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 检查是否已登录，如果已登录直接跳转到首页
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo && userInfo.staffId) {
      wx.redirectTo({
        url: '/pages/index/index'
      })
    }
  },

  /**
   * 工号输入变化
   */
  onStaffIdChange(event) {
    const staffId = event.detail.value
    this.setData({
      staffId: staffId
    })
    this.updateSubmitButtonState()
  },

  /**
   * 密码输入变化
   */
  // 密码已从简化登录流程中移除

  /**
   * 更新提交按钮状态
   */
  updateSubmitButtonState() {
    const { staffId } = this.data
    const canSubmit = staffId.trim().length > 0
    this.setData({
      canSubmit: canSubmit
    })
  },

  /**
   * 处理登录
   */
  handleLogin: function() {
    const { staffId, isLoading } = this.data

    // 基础验证
    const { canSubmit, isLoading: isLoadingState } = this.data
    if (!canSubmit || isLoadingState) {
      return
    }

    if (staffId.trim().length === 0) {
      wx.showToast({
        title: '请输入工号',
        icon: 'none'
      })
      return
    }

    // 开始登录流程
    this.setData({
      isLoading: true
    })

    // 调用云函数 validateStaffId 验证工号（简化版）
    wx.cloud.callFunction({
      name: 'validateStaffId',
      data: {
        staffId: staffId.trim()
      },
      success: (res) => {
        const result = res.result || {}

        if (result.success) {
          // 登录成功，保存用户信息
          console.log('登录成功，用户数据:', result)

          if (result.debug) {
            console.log('调试信息:', result.debug)
            if (result.debug.tableNumberValue === null || result.debug.tableNumberValue === undefined) {
              wx.showModal({
                title: '调试信息',
                content: `tableNumber为${result.debug.tableNumberValue}，原始数据：${JSON.stringify(result.debug.rawData)}`,
                showCancel: false
              })
            }
          }

          const app = getApp()
          app.setGlobalUserInfo(result.userInfo)

          wx.showToast({ title: '登录成功', icon: 'success', duration: 1200 })

          setTimeout(() => {
            wx.redirectTo({ url: '/pages/index/index' })
          }, 1200)
        } else {
          wx.showToast({ title: result.message || '工号无效或未在白名单中', icon: 'none', duration: 2000 })
        }
      },
      fail: (err) => {
        console.error('validateStaffId 云函数调用失败:', err)
        wx.showToast({ title: '网络错误，请重试', icon: 'none', duration: 2000 })
      },
      complete: () => {
        this.setData({ isLoading: false })
      }
    })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})