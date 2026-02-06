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
  onPasswordChange(event) {
    const password = event.detail.value
    this.setData({
      password: password
    })
    this.updateSubmitButtonState()
  },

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

    if (password.trim().length === 0) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      })
      return
    }

    // 开始登录流程
    this.setData({
      isLoading: true
    })

    // 本地测试模式：任何工号密码都可以登录
    // 注意：生产环境请删除此逻辑
    const isLocalTest = true // 设置为false可启用正式验证

    if (isLocalTest) {
      // 本地测试用户数据
      const testUserInfo = {
        staffId: staffId.trim(),
        name: '测试用户',
        department: '技术部'
      }

      // 保存用户信息
      wx.setStorageSync('userInfo', testUserInfo)

      // 显示成功提示
      wx.showToast({
        title: '登录成功',
        icon: 'success',
        duration: 1500
      })

      // 跳转到首页
      setTimeout(() => {
        wx.redirectTo({
          url: '/pages/index/index'
        })
      }, 1500)

      this.setData({
        isLoading: false
      })
      return
    }

    // 正式环境：调用云函数进行登录验证
    wx.cloud.callFunction({
      name: 'staffLogin',
      data: {
        staffId: staffId.trim(),
        password: password.trim()
      },
      success: (res) => {
        const result = res.result

        if (result.success) {
          // 登录成功，保存用户信息
          wx.setStorageSync('userInfo', result.userInfo)

          // 显示成功提示
          wx.showToast({
            title: '登录成功',
            icon: 'success',
            duration: 1500
          })

          // 跳转到首页
          setTimeout(() => {
            wx.redirectTo({
              url: '/pages/index/index'
            })
          }, 1500)
        } else {
          // 登录失败，显示错误信息
          wx.showToast({
            title: result.message || '工号或密码错误',
            icon: 'none',
            duration: 2000
          })
        }
      },
      fail: (err) => {
        console.error('登录云函数调用失败:', err)
        wx.showToast({
          title: '网络错误，请重试',
          icon: 'none',
          duration: 2000
        })
      },
      complete: () => {
        this.setData({
          isLoading: false
        })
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