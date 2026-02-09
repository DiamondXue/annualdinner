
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

  onLoad() {},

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