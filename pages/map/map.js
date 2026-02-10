
Page({
  data: {
    seatNumber: '',
    isSearching: false,
    selectedTable: null,
    userTableNumber: 0, // 用户实际的桌号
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

  onLoad(options) {
    // 从options中获取桌号（可能从其他页面传过来）
    if (options && options.tableNumber) {
      const tableNum = parseInt(options.tableNumber);
      this.setData({
        userTableNumber: tableNum,
        selectedTable: tableNum
      });
    } else {
      // 检查已登录员工的桌号
      this.checkUserTable();
    }
  },

  // 检查用户桌号
  checkUserTable() {
    const userInfo = wx.getStorageSync('userInfo');

    if (userInfo && userInfo.tableNumber != null && userInfo.tableNumber > 0) {
      const tableNum = userInfo.tableNumber;
      this.setData({
        userTableNumber: tableNum,
        selectedTable: tableNum,
        seatNumber: tableNum.toString()
      });

      // 添加特殊高亮效果
      this.highlightUserTable(tableNum);
    } else {
      console.log('用户桌号为空或未分配');
    }
  },

  // 高亮用户桌号
  highlightUserTable(tableNum) {
    // 添加视觉动画效果
    setTimeout(() => {
      this.setData({
        selectedTable: tableNum
      });

      // 计算表格位置实现滚动到用户桌号
      this.scrollToTable(tableNum);

      // 显示桌号信息提示
      wx.showToast({
        title: `您的桌号：${tableNum}`,
        icon: 'none',
        duration: 2000
      });
    }, 300);
  },

  // 滚动到指定桌号
  scrollToTable(tableNumber) {
    // 计算桌号所在的行（0-8）
    const row = Math.floor((tableNumber - 1) / 6);
    const col = (tableNumber - 1) % 6;

    // 计算滚动位置（大约位置）
    const scrollTop = row * 80; // 每行大约80px高度

    // 使用页面滚动
    wx.pageScrollTo({
      scrollTop: scrollTop,
      duration: 1000
    });
  }

  ,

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
  },

  onReady() {
    // 页面渲染完成后再执行某些操作
    if (!this.data.userTableNumber) {
      // 如果没有用户桌号，显示提示
      setTimeout(() => {
        wx.showToast({
          title: '暂无分配的桌号',
          icon: 'none',
          duration: 2000
        });
      }, 500);
    }
  }
})