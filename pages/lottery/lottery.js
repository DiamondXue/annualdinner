// pages/lottery/lottery.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    hasCheckIn: false,
    lotteryCode: '',
    checkInInfo: {},
    showHistory: false,
    showFullHistory: false,
    lotteryHistory: [],
    isLoading: true
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.loadLotteryData()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 每次显示页面时刷新数据
    this.loadLotteryData()
  },

  /**
   * 加载抽奖码数据
   */
  async loadLotteryData() {
    try {
      // 检查用户登录状态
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

      // 获取签到状态和抽奖码
      await this.getCheckInStatus(userInfo.staffId)

      // 如果已签到，获取历史记录
      if (this.data.hasCheckIn) {
        await this.getLotteryHistory(userInfo.staffId)
      }

    } catch (error) {
      console.error('加载抽奖码数据失败:', error)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ isLoading: false })
    }
  },

  /**
   * 获取签到状态
   */
  async getCheckInStatus(staffId) {
    try {
      // 调用云函数获取签到状态
      const res = await wx.cloud.callFunction({
        name: 'getCheckInStatus',
        data: { staffId }
      })

      if (res.result && res.result.success && res.result.data) {
        const checkInData = res.result.data
        this.setData({
          hasCheckIn: checkInData.isCheckedIn,
          lotteryCode: checkInData.lotteryCode || '',
          checkInInfo: {
            checkInTime: checkInData.checkInTime || '',
            locationName: checkInData.locationName || '活动现场',
            eventTitle: checkInData.eventTitle || '公司活动'
          }
        })
      } else {
        // 本地测试模式
        this.setData({
          hasCheckIn: false,
          lotteryCode: '',
          checkInInfo: {}
        })
      }
    } catch (error) {
      console.error('获取签到状态失败:', error)
      // 本地测试模式
      this.setData({
        hasCheckIn: true,
        lotteryCode: this.generateTestLotteryCode(),
        checkInInfo: {
          checkInTime: new Date().toLocaleString('zh-CN'),
          locationName: '总部大楼国际会议中心',
          eventTitle: '2024年度技术创新峰会'
        }
      })
    }
  },

  /**
   * 获取抽奖码历史
   */
  async getLotteryHistory(staffId) {
    try {
      // 调用云函数获取历史记录
      const res = await wx.cloud.callFunction({
        name: 'getLotteryHistory',
        data: { staffId }
      })

      if (res.result && res.result.success) {
        this.setData({
          lotteryHistory: res.result.data || []
        })
      }
    } catch (error) {
      console.error('获取历史记录失败:', error)
      // 本地测试数据
      this.setData({
        lotteryHistory: this.getTestHistoryData()
      })
    }
  },

  /**
   * 生成测试抽奖码
   */
  generateTestLotteryCode() {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  },

  /**
   * 获取测试历史数据
   */
  getTestHistoryData() {
    return [
      {
        id: '1',
        code: 'A7B9C2D1',
        eventTitle: '2024年度技术创新峰会',
        createTime: '2024-12-20 10:30:00',
        isWin: false
      },
      {
        id: '2',
        code: 'E4F6G8H2',
        eventTitle: '2024年中秋晚会',
        createTime: '2024-09-15 19:00:00',
        isWin: true
      },
      {
        id: '3',
        code: 'I1J3K5L7',
        eventTitle: '2024年员工运动会',
        createTime: '2024-05-01 09:00:00',
        isWin: false
      }
    ]
  },

  /**
   * 跳转到签到页面
   */
  goToCheckIn() {
    wx.navigateTo({
      url: '/pages/checkin/checkin'
    })
  },

  /**
   * 复制抽奖码
   */
  copyLotteryCode() {
    if (!this.data.lotteryCode) {
      wx.showToast({
        title: '暂无抽奖码',
        icon: 'none'
      })
      return
    }

    wx.setClipboardData({
      data: this.data.lotteryCode,
      success: () => {
        wx.showToast({
          title: '抽奖码已复制',
          icon: 'success'
        })
      },
      fail: () => {
        wx.showToast({
          title: '复制失败，请重试',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 分享抽奖码
   */
  shareLotteryCode() {
    if (!this.data.lotteryCode) {
      wx.showToast({
        title: '暂无抽奖码',
        icon: 'none'
      })
      return
    }

    // 生成分享图片
    this.generateShareImage()
  },

  /**
   * 保存抽奖码图片
   */
  saveLotteryImage() {
    if (!this.data.lotteryCode) {
      wx.showToast({
        title: '暂无抽奖码',
        icon: 'none'
      })
      return
    }

    // 生成分享图片并保存
    this.generateShareImage(true)
  },

  /**
   * 生成分享图片
   */
  generateShareImage(saveToAlbum = false) {
    wx.showLoading({
      title: '生成图片中...'
    })

    const ctx = wx.createCanvasContext('shareCanvas')
    const canvasWidth = 600
    const canvasHeight = 400

    // 清空画布
    ctx.clearRect(0, 0, canvasWidth, canvasHeight)

    // 背景
    const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight)
    gradient.addColorStop(0, '#f6ffed')
    gradient.addColorStop(1, '#ffffff')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    // 边框
    ctx.strokeStyle = '#b7eb8f'
    ctx.lineWidth = 4
    ctx.strokeRect(20, 20, canvasWidth - 40, canvasHeight - 40)

    // 标题
    ctx.fillStyle = '#52c41a'
    ctx.font = 'bold 36px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('我的抽奖码', canvasWidth / 2, 80)

    // 抽奖码
    ctx.fillStyle = '#1890ff'
    ctx.font = 'bold 72px monospace'
    ctx.fillText(this.data.lotteryCode, canvasWidth / 2, 180)

    // 活动信息
    ctx.fillStyle = '#666'
    ctx.font = '28px sans-serif'
    ctx.fillText(this.data.checkInInfo.eventTitle, canvasWidth / 2, 240)

    // 时间
    ctx.font = '24px sans-serif'
    ctx.fillText(`生成时间：${this.data.checkInInfo.checkInTime}`, canvasWidth / 2, 280)

    // 提示文字
    ctx.fillStyle = '#999'
    ctx.font = '20px sans-serif'
    ctx.fillText('请妥善保存，活动抽奖时将使用此号码', canvasWidth / 2, 340)

    // 绘制完成
    ctx.draw(false, () => {
      // 导出图片
      wx.canvasToTempFilePath({
        canvasId: 'shareCanvas',
        success: (res) => {
          if (saveToAlbum) {
            // 保存到相册
            this.saveImageToAlbum(res.tempFilePath)
          } else {
            // 分享图片
            this.shareGeneratedImage(res.tempFilePath)
          }
        },
        fail: (error) => {
          console.error('生成图片失败:', error)
          wx.hideLoading()
          wx.showToast({
            title: '生成图片失败',
            icon: 'none'
          })
        }
      })
    })
  },

  /**
   * 分享生成的图片
   */
  shareGeneratedImage(filePath) {
    wx.hideLoading()

    // 使用微信分享
    wx.shareAppMessage({
      title: `我的抽奖码：${this.data.lotteryCode} - ${this.data.checkInInfo.eventTitle}`,
      path: '/pages/lottery/lottery',
      imageUrl: filePath,
      success: () => {
        console.log('分享成功')
      },
      fail: () => {
        wx.showToast({
          title: '分享失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 保存图片到相册
   */
  saveImageToAlbum(filePath) {
    // 先请求授权
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.writePhotosAlbum']) {
          wx.authorize({
            scope: 'scope.writePhotosAlbum',
            success: () => {
              this.doSaveImage(filePath)
            },
            fail: () => {
              wx.hideLoading()
              wx.showToast({
                title: '需要授权才能保存图片',
                icon: 'none'
              })
            }
          })
        } else {
          this.doSaveImage(filePath)
        }
      }
    })
  },

  /**
   * 执行保存图片
   */
  doSaveImage(filePath) {
    wx.saveImageToPhotosAlbum({
      filePath: filePath,
      success: () => {
        wx.hideLoading()
        wx.showToast({
          title: '图片已保存到相册',
          icon: 'success'
        })
      },
      fail: (error) => {
        wx.hideLoading()
        console.error('保存图片失败:', error)
        wx.showToast({
          title: '保存失败，请重试',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 切换历史记录显示
   */
  toggleHistory() {
    this.setData({
      showFullHistory: !this.data.showFullHistory
    })
  },

  /**
   * 下拉刷新
   */
  async onPullDownRefresh() {
    await this.loadLotteryData()
    wx.stopPullDownRefresh()
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    if (this.data.lotteryCode) {
      return {
        title: `我的抽奖码：${this.data.lotteryCode} - ${this.data.checkInInfo.eventTitle}`,
        path: '/pages/lottery/lottery',
        imageUrl: '' // 可以设置分享图片
      }
    } else {
      return {
        title: '我的抽奖码 - 公司活动签到',
        path: '/pages/lottery/lottery'
      }
    }
  },

  /**
   * 用户点击右上角分享到朋友圈
   */
  onShareTimeline() {
    if (this.data.lotteryCode) {
      return {
        title: `我的抽奖码：${this.data.lotteryCode} - ${this.data.checkInInfo.eventTitle}`,
        query: ''
      }
    } else {
      return {
        title: '我的抽奖码 - 公司活动签到',
        query: ''
      }
    }
  }
})