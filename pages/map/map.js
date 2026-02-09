
Page({
  data: {
    seatNumber: '',
    isSearching: false,
    selectedTable: null,
    tableMatrix: (() => {
      const matrix = [];
      for (let row = 0; row < 9; row++) {
        const rowTables = [];
        for (let col = 0; col < 6; col++) {
          rowTables.push(row * 6 + col + 1);
        }
        matrix.push(rowTables);
      }
      return matrix;
    })()
  },

  onLoad() {
    // 检查是否有已登录员工
    const userInfo = wx.getStorageSync('userInfo');

    if (userInfo && userInfo.tableNumber != null && userInfo.tableNumber > 0) {
      const tableNum = userInfo.tableNumber;
      this.setData({
        seatNumber: tableNum.toString(),
        selectedTable: tableNum
      });
      wx.showToast({
        title: `您的桌号: ${tableNum}`,
        icon: 'none',
        duration: 2000
      });
    } else {
      // 如果桌号为空，可以在这里显示提示
      console.log('用户桌号为空或未分配');
    }
  },

  onSeatInput(e) {
    this.setData({
      seatNumber: e.detail.value
    })
  },

  searchSeat() {
    const tableNumber = this.data.seatNumber.trim()
    if (!tableNumber) {
      wx.showToast({
        title: '请输入桌号',
        icon: 'none'
      })
      return
    }

    const num = parseInt(tableNumber)
    if (isNaN(num) || num < 1 || num > 54) {
      wx.showToast({
        title: '请输入1-54的桌号',
        icon: 'none'
      })
      return
    }

    this.setData({
      isSearching: true,
      selectedTable: num
    })
    
    setTimeout(() => {
      this.setData({ isSearching: false })
      wx.showToast({
        title: `已选中桌号: ${tableNumber}`,
        icon: 'none'
      })
    }, 500)
  },

  selectTable(e) {
    const tableNumber = parseInt(e.currentTarget.dataset.number)
    this.setData({
      seatNumber: tableNumber.toString(),
      selectedTable: tableNumber
    })
    wx.showToast({
      title: `选中桌号: ${tableNumber}`,
      icon: 'none'
    })
  }
})