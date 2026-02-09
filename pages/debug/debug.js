Page({
  data: {
    staffId: '43334382', // 默认填充工号
    debugResult: null
  },

  onInputChange(e) {
    this.setData({
      staffId: e.detail.value
    });
  },

  debugStaff() {
    const { staffId } = this.data;

    if (!staffId.trim()) {
      wx.showToast({
        title: '请输入工号',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '查询中...'
    });

    // 调用调试云函数
    wx.cloud.callFunction({
      name: 'debugStaffId',
      data: {
        staffId: staffId.trim()
      },
      success: (res) => {
        console.log('调试结果:', res);
        this.setData({
          debugResult: res.result
        });
      },
      fail: (error) => {
        console.error('调用失败:', error);
        wx.showToast({
          title: '调用失败，请检查云函数',
          icon: 'none'
        });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  }
});