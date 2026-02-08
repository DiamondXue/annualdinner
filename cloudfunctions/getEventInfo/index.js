
// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: 'cloud1-1gq713wp159fb741'
})

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const res = await db.collection('event_locations')
      .where({
        active: true
      })
      .orderBy('createTime', 'desc')
      .limit(1)
      .get()

    if (res.data.length > 0) {
      const eventData = res.data[0]
      return {
        success: true,
        data: {
          geoPoint: eventData.geoPoint,
          title: eventData.title,
          location: eventData.location,
          date: eventData.date
        }
      }
    } else {
      return {
        success: false,
        message: '当前没有有效的活动地点配置'
      }
    }
  } catch (error) {
    console.error('获取活动信息失败:', error)
    return {
      success: false,
      message: '获取活动信息失败，请稍后重试'
    }
  }
}