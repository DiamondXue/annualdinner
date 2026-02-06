// pages/map/map.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    seatNumber: '',
    searchedSeatNumber: '',
    selectedSeat: null,
    searched: false,
    isSearching: false,
    hasMapKey: false,
    mapKey: '',
    mapLongitude: 116.4074, // 默认北京
    mapLatitude: 39.9042,
    mapScale: 16,
    markers: [],
    polyline: [],
    currentLocation: null,
    seatDatabase: []
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.loadPageData()
  },

  /**
   * 加载页面数据
   */
  async loadPageData() {
    try {
      // 检查地图密钥配置
      this.checkMapConfig()

      // 加载座位数据
      await this.loadSeatDatabase()

      // 获取当前位置
      await this.getCurrentLocation()

      // 如果有传入座位号参数，直接搜索
      if (options.seatNumber) {
        this.setData({ seatNumber: options.seatNumber })
        this.searchSeat()
      }

    } catch (error) {
      console.error('加载页面数据失败:', error)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    }
  },

  /**
   * 检查地图配置
   */
  checkMapConfig() {
    // 检查是否在 app.json 中配置了地图密钥
    const appConfig = require('../../app.json')
    if (appConfig.plugins && appConfig.plugins.chooseLocation && appConfig.plugins.chooseLocation.version) {
      this.setData({
        hasMapKey: true,
        mapKey: '' // 实际使用时需要配置腾讯地图key
      })
    } else {
      // 本地测试模式
      this.setData({
        hasMapKey: true // 本地测试时显示地图
      })
    }
  },

  /**
   * 加载座位数据库
   */
  async loadSeatDatabase() {
    try {
      // 调用云函数获取座位数据
      const res = await wx.cloud.callFunction({
        name: 'getSeatDatabase',
        data: {}
      })

      if (res.result && res.result.success) {
        this.setData({
          seatDatabase: res.result.data
        })
      } else {
        // 使用默认座位数据（本地测试）
        this.setData({
          seatDatabase: this.getDefaultSeatDatabase()
        })
      }
    } catch (error) {
      console.error('加载座位数据失败:', error)
      this.setData({
        seatDatabase: this.getDefaultSeatDatabase()
      })
    }
  },

  /**
   * 获取默认座位数据
   */
  getDefaultSeatDatabase() {
    return [
      {
        seatNumber: 'A12',
        area: 'A区',
        row: 3,
        type: 'VIP座位',
        isAvailable: true,
        description: '前排VIP座位，视野开阔',
        coordinates: {
          latitude: 39.9042,
          longitude: 116.4074
        }
      },
      {
        seatNumber: 'B08',
        area: 'B区',
        row: 5,
        type: '普通座位',
        isAvailable: false,
        description: '中间区域，音响效果佳',
        coordinates: {
          latitude: 39.9043,
          longitude: 116.4075
        }
      },
      {
        seatNumber: 'C15',
        area: 'C区',
        row: 8,
        type: '普通座位',
        isAvailable: true,
        description: '后排座位，适合记录笔记',
        coordinates: {
          latitude: 39.9044,
          longitude: 116.4076
        }
      },
      {
        seatNumber: 'D06',
        area: 'D区',
        row: 2,
        type: 'VIP座位',
        isAvailable: true,
        description: '侧边VIP座位，便于出入',
        coordinates: {
          latitude: 39.9041,
          longitude: 116.4073
        }
      }
    ]
  },

  /**
   * 获取当前位置
   */
  async getCurrentLocation() {
    try {
      const location = await wx.getLocation({
        type: 'gcj02',
        altitude: false
      })

      this.setData({
        currentLocation: {
          latitude: location.latitude,
          longitude: location.longitude
        },
        mapLatitude: location.latitude,
        mapLongitude: location.longitude
      })

      // 在地图上显示当前位置
      this.updateCurrentLocationMarker()

    } catch (error) {
      console.error('获取当前位置失败:', error)
      // 使用默认位置
      this.updateCurrentLocationMarker()
    }
  },

  /**
   * 更新当前位置标记
   */
  updateCurrentLocationMarker() {
    if (!this.data.currentLocation) return

    const currentMarkers = this.data.markers.filter(marker => marker.id !== 'current')
    const currentMarker = {
      id: 'current',
      latitude: this.data.currentLocation.latitude,
      longitude: this.data.currentLocation.longitude,
      title: '我的位置',
      iconPath: '/assets/icons/current-location.png', // 需要添加图标
      width: 24,
      height: 24,
      anchor: { x: 0.5, y: 0.5 }
    }

    this.setData({
      markers: [...currentMarkers, currentMarker]
    })
  },

  /**
   * 座位号输入
   */
  onSeatInput(e) {
    this.setData({
      seatNumber: e.detail.value.toUpperCase()
    })
  },

  /**
   * 搜索座位
   */
  async searchSeat() {
    const seatNumber = this.data.seatNumber.trim()
    if (!seatNumber) {
      wx.showToast({
        title: '请输入座位号',
        icon: 'none'
      })
      return
    }

    this.setData({
      isSearching: true,
      searched: true,
      searchedSeatNumber: seatNumber
    })

    try {
      // 在座位数据库中查找
      const seat = this.data.seatDatabase.find(seat =>
        seat.seatNumber.toUpperCase() === seatNumber
      )

      if (seat) {
        // 找到座位
        this.setData({
          selectedSeat: seat
        })

        // 在地图上显示座位位置
        if (seat.coordinates) {
          this.showSeatOnMap(seat)
        }

        wx.showToast({
          title: '找到座位',
          icon: 'success'
        })
      } else {
        // 未找到座位
        this.setData({
          selectedSeat: null
        })

        wx.showToast({
          title: '未找到该座位',
          icon: 'none'
        })
      }

    } catch (error) {
      console.error('搜索座位失败:', error)
      wx.showToast({
        title: '搜索失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ isSearching: false })
    }
  },

  /**
   * 在地图上显示座位
   */
  showSeatOnMap(seat) {
    if (!seat.coordinates) return

    // 清除之前的座位标记
    const otherMarkers = this.data.markers.filter(marker =>
      marker.id !== seat.seatNumber && marker.id !== 'current'
    )

    // 添加座位标记
    const seatMarker = {
      id: seat.seatNumber,
      latitude: seat.coordinates.latitude,
      longitude: seat.coordinates.longitude,
      title: `座位 ${seat.seatNumber}`,
      iconPath: seat.isAvailable ? '/assets/icons/seat-available.png' : '/assets/icons/seat-occupied.png',
      width: 32,
      height: 32,
      anchor: { x: 0.5, y: 0.5 },
      callout: {
        content: `${seat.seatNumber} - ${seat.type}`,
        color: '#ffffff',
        fontSize: 12,
        borderRadius: 6,
        bgColor: seat.isAvailable ? '#52c41a' : '#ff4d4f',
        padding: 6,
        display: 'ALWAYS'
      }
    }

    // 移动地图中心到座位位置
    this.setData({
      mapLatitude: seat.coordinates.latitude,
      mapLongitude: seat.coordinates.longitude,
      mapScale: 18,
      markers: [...otherMarkers, seatMarker]
    })

    // 如果有当前位置，绘制路线
    if (this.data.currentLocation) {
      this.drawRoute(this.data.currentLocation, seat.coordinates)
    }
  },

  /**
   * 绘制路线
   */
  drawRoute(from, to) {
    // 简化的直线导航（实际应用中可以调用腾讯地图路径规划API）
    const route = {
      points: [
        { latitude: from.latitude, longitude: from.longitude },
        { latitude: to.latitude, longitude: to.longitude }
      ],
      color: '#1890ff',
      width: 4,
      dottedLine: true
    }

    this.setData({
      polyline: [route]
    })
  },

  /**
   * 导航到座位
   */
  navigateToSeat() {
    if (!this.data.selectedSeat || !this.data.selectedSeat.coordinates) {
      wx.showToast({
        title: '座位位置信息不完整',
        icon: 'none'
      })
      return
    }

    const seat = this.data.selectedSeat

    // 使用微信内置地图导航
    wx.openLocation({
      latitude: seat.coordinates.latitude,
      longitude: seat.coordinates.longitude,
      name: `座位 ${seat.seatNumber}`,
      address: `${seat.area} - ${seat.type}`,
      scale: 18,
      success: () => {
        console.log('打开导航成功')
      },
      fail: (error) => {
        console.error('打开导航失败:', error)
        wx.showToast({
          title: '导航失败，请重试',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 在地图上显示路线
   */
  showRouteOnMap() {
    if (!this.data.selectedSeat || !this.data.currentLocation) {
      wx.showToast({
        title: '位置信息不完整',
        icon: 'none'
      })
      return
    }

    // 重新显示座位和路线
    this.showSeatOnMap(this.data.selectedSeat)

    // 调整地图视野包含两个点
    this.fitMapToPoints([
      this.data.currentLocation,
      this.data.selectedSeat.coordinates
    ])
  },

  /**
   * 调整地图视野
   */
  fitMapToPoints(points) {
    if (points.length < 2) return

    // 计算中心点
    const centerLat = (points[0].latitude + points[1].latitude) / 2
    const centerLng = (points[0].longitude + points[1].longitude) / 2

    // 计算距离确定缩放级别
    const distance = this.calculateDistance(
      points[0].latitude, points[0].longitude,
      points[1].latitude, points[1].longitude
    )

    let scale = 16
    if (distance > 1000) scale = 14
    else if (distance > 500) scale = 15
    else if (distance > 200) scale = 16
    else scale = 17

    this.setData({
      mapLatitude: centerLat,
      mapLongitude: centerLng,
      mapScale: scale
    })
  },

  /**
   * 计算距离
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3
    const φ1 = lat1 * Math.PI / 180
    const φ2 = lat2 * Math.PI / 180
    const Δφ = (lat2 - lat1) * Math.PI / 180
    const Δλ = (lon2 - lon1) * Math.PI / 180

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))

    return R * c
  },

  /**
   * 地图控制功能
   */
  locateCurrentPosition() {
    if (!this.data.currentLocation) {
      wx.showToast({
        title: '无法获取当前位置',
        icon: 'none'
      })
      return
    }

    this.setData({
      mapLatitude: this.data.currentLocation.latitude,
      mapLongitude: this.data.currentLocation.longitude,
      mapScale: 18
    })
  },

  resetMapView() {
    if (this.data.selectedSeat && this.data.selectedSeat.coordinates) {
      this.setData({
        mapLatitude: this.data.selectedSeat.coordinates.latitude,
        mapLongitude: this.data.selectedSeat.coordinates.longitude,
        mapScale: 18
      })
    } else if (this.data.currentLocation) {
      this.setData({
        mapLatitude: this.data.currentLocation.latitude,
        mapLongitude: this.data.currentLocation.longitude,
        mapScale: 16
      })
    }
  },

  zoomIn() {
    const newScale = Math.min(this.data.mapScale + 1, 20)
    this.setData({ mapScale: newScale })
  },

  zoomOut() {
    const newScale = Math.max(this.data.mapScale - 1, 3)
    this.setData({ mapScale: newScale })
  },

  /**
   * 标记点击事件
   */
  onMarkerTap(e) {
    const markerId = e.markerId
    if (markerId === 'current') {
      wx.showToast({
        title: '当前位置',
        icon: 'none'
      })
    } else {
      // 查找对应的座位
      const seat = this.data.seatDatabase.find(seat => seat.seatNumber === markerId)
      if (seat) {
        this.setData({
          selectedSeat: seat,
          seatNumber: seat.seatNumber
        })
      }
    }
  },

  /**
   * 气泡点击事件
   */
  onCalloutTap(e) {
    const markerId = e.markerId
    if (markerId !== 'current') {
      this.onMarkerTap(e)
    }
  }
})