# 项目名称：公司内部活动签到小程序

## 核心功能
1.  员工身份认证（简化版）
    ◦   仅工号登录（后台白名单验证）
    ◦   自动关联员工信息（部门、姓名）

2.  抽奖互动
    ◦   签到后自动生成唯一抽奖码（8位数字字母组合）

3.  座位导航
    ◦   输入座位号后跳转交互式座位地图（集成腾讯地图API）

4.  活动信息集成
    ◦   活动日程表（时间、地点、演讲主题）

5.  地理位置签到
    ◦   获取用户精确定位，并校验是否在活动地点500米范围内

## 技术栈与配置
├── 前端框架
│   ├── 微信小程序原生
│   ├── Vant Weapp UI组件库 (v2.x)
│   └── 主色：#1890ff (企业蓝)
├── 后端服务
│   ├── 微信云开发 (CloudBase)
│   ├── 云函数：Node.js
│   └── 数据库：CloudDB (员工表、活动表、签到记录表)
├── 地图服务
│   └── 腾讯地图API (座位导航与位置校验) 
├── 权限配置
│   ├── `app.json` 中需声明 `requiredPrivateInfos: ["getLocation"]`
│   └── 地理位置用途说明 (用户授权时展示)

## 开发约定
1.  **样式**：使用 `rpx` 单位，禁止使用 CSS 变量。
2.  **组件**：命名使用 kebab-case。
3.  **API**：所有网络请求使用 `wx.cloud` 云函数。
4.  **数据加载**：页面数据在 `onLoad` 生命周期中请求。

## 界面设计规范 (UI/UX)

1.  色彩体系：主色 #1890ff，辅助色 #52c41a (成功)、#faad14 (警告)。
2.  字体规范：重点信息 18px Medium，正文 14px Regular。
3.  组件库：优先使用 Vant Weapp 组件，保持统一性。

## 重要提醒
- 小程序不支持 `document` 等浏览器 BOM/DOM API。
- 布局优先使用 Flex。
- 广告组件需谨慎集成，避免影响用户体验。

## 特别提醒 (给Claude)
1.  app.json 中必须声明地理位置权限：
    {
      "requiredPrivateInfos": ["getLocation"]
    }
    
2.  腾讯地图密钥配置：在 app.json 中正确配置 permission 和 plugins。
3.  用户体验：
    ◦   首次获取地理位置时需清晰提示用户授权目的。

    ◦   签到成功后应有明确的反馈（成功Toast、抽奖码展示）。

    ◦   座位地图应提供清晰的输入提示和导航结果展示。

4.  错误处理：网络请求、云函数调用、地理位置获取等操作需有完善的 fail 回调处理。

## 安全与性能
1.  工号白名单：所有允许登录的工号需在云数据库 allowed_staff_ids 集合中预先录入。
2.  位置校验：距离计算在云端或前端进行，但关键签到操作必须在云函数中完成，防止篡改。
3.  抽奖码唯一性：必须在云函数生成抽奖码时检查数据库，确保全局唯一。
4.  权限控制：敏感接口（如获取位置、用户数据）需妥善处理授权逻辑和失败情况。

## 页面路由规划
pages/
├── login/           // 登录页
├── index/           // 活动首页 (简介、日程)
├── checkin/         // 签到页 (集成地理位置获取与校验)
├── map/             // 座位地图页
├── lottery/         // 我的抽奖码页
└── profile/         // 个人中心

## 数据库设计 (CloudDB集合结构)

// allowed_staff_ids 员工工号白名单表
{
  _id: string,
  staffId: string,      // 工号
  name: string,         // 姓名
  department: string,   // 部门
  tableNumber: number,  // 桌号（1-54）
  createdAt: date       // 创建时间
}

// events 活动表
{
  _id: string,
  title: string,
  date: string,
  location: string,
  geoPoint: GeoPoint, // 活动地点经纬度 (用于距离计算)
  schedule: array,    // 日程安排
  seatMap: object     // 座位映射表 { "A12": { latitude: xx, longitude: xx } }
}

// checkin_records 签到记录表
{
  _id: string,
  staffId: string,
  eventId: string,
  checkInTime: date,   // 签到时间
  lotteryCode: string, // 抽奖码
  location: GeoPoint,  // 签到时的位置
  distance: number     // 与会场距离
}

## 关键功能实现指南 (供Claude参考)

1. 员工登录认证（工号白名单验证）

// pages/login/login.js - 简化版只验证工号
Page({
  data: { staffId: '' },

  handleLogin: function() {
    if (!this.data.staffId) {
      wx.showToast({ title: '请输入工号', icon: 'none' })
      return
    }

    wx.cloud.callFunction({
      name: 'validateStaffId', // 新的云函数
      data: {
        staffId: this.data.staffId
      },
      success: res => {
        if (res.result.success) {
          wx.setStorageSync('userInfo', res.result.userInfo)
          wx.navigateTo({ url: '/pages/index/index' })
        } else {
          wx.showToast({ title: '工号无效或未在白名单中', icon: 'none' })
        }
      }
    })
  }
})

•   云函数 (validateStaffId) 只需验证工号是否在 allowed_staff_ids 集合中。

2. 抽奖码生成逻辑 (确保唯一性)

// utils/lottery.js - 抽奖码生成函数
const generateUniqueLotteryCode = () => {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  // 建议在云函数中调用此方法，并校验数据库确保唯一性 
  return code
}


3. 地理位置签到与校验

// pages/checkin/checkin.js - 核心签到逻辑
const checkIn = () => {
  // 1. 获取用户当前位置 
  wx.getLocation({
    type: 'gcj02',
    success: (locRes) => {
      const userLat = locRes.latitude
      const userLon = locRes.longitude
      // 2. 计算与活动地点坐标 (预设) 的距离
      const distance = calculateDistance(userLat, userLon, eventLat, eventLon)
      // 3. 判断是否在500米内
      if (distance <= 500) {
        // 4. 调用云函数完成签到并生成抽奖码
        wx.cloud.callFunction({
          name: 'processCheckIn',
          data: {
            staffId: wx.getStorageSync('userInfo').staffId,
            location: { lat: userLat, lon: userLon },
            distance: distance
          },
          success: (res) => {
            wx.showToast({ title: '签到成功！' })
            // 5. 展示抽奖码等信息
          }
        })
      } else {
        wx.showToast({ title: `您距离会场还有${distance}米，请靠近后重试`, icon: 'none' })
      }
    },
    fail: (err) => {
      wx.showToast({ title: '获取位置失败，请授权位置信息', icon: 'none' })
    }
  })
}

// 计算两点间距离函数 (Haversine公式) 
function calculateDistance(lat1, lon1, lat2, lon2) { ... } // 具体实现需补充

•   此功能强烈依赖 用户授权 和 精确的坐标计算。

4. 座位地图导航

<!-- pages/map/map.wxml -->
<view class="map-container">
  <!-- 腾讯地图组件 -->
  <map id="myMap" longitude="{{longitude}}" latitude="{{latitude}}" scale="16" markers="{{markers}}" polyline="{{polyline}}" bindmarkertap="onMarkerTap" style="width: 100%; height: 300px;"></map>
  <view class="input-area">
    <input placeholder="请输入您的座位号 (如:A12)" bindinput="onSeatInput" />
    <button bindtap="navigateToSeat">导航</button>
  </view>
</view>

•   需提前在云数据库中存储 座位号与经纬度坐标的映射关系。

•   导航逻辑：用户输入座位号 -> 查询对应坐标 -> 在地图上添加标记并规划路线（可调用腾讯地图路径规划API）。

5. 活动日程展示

// data/event.json - 活动数据示例
{
  "title": "2026年度人工智能峰会",
  "date": "2026-02-28",
  "location": "广州丽思卡尔顿酒店",
  "schedule": [
    { time: '18:00-18:30', title: '入场签到', speaker: '酒店会议室' },
    { time: '18:30-19:30', title: '主题演讲：AI未来', speaker: '酒店会议室' },
    { time: '19:30-20:30', title: '晚宴', speaker: '' }
  ]
}

•   建议从云数据库动态获取，便于更新。

## 开发状态跟踪表
        模块       状态
---------------------------
       登录页     进行中（简化为工号登录）
---------------------------
      活动首页    未开始
---------------------------
       签到页     未开始
---------------------------
     座位地图页   未开始
---------------------------
    我的抽奖码页  未开始
---------------------------
      个人中心    未开始
---------------------------