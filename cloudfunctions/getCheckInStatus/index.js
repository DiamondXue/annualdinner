
// 云函数入口文件
const cloud = require('wx-server-sdk')
cloud.init({
  env: 'cloud1-1gq713wp159fb741' // 使用您的环境ID
})

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const { staffId } = event

    if (!staffId) {
      return {
        success: false,
        message: '缺少工号参数'
      }
    }

    // 查询签到记录
    const res = await db.collection('ai_summit_check_in_records')
      .where({
        staffId: staffId
      })
      .orderBy('checkInTime', 'desc')
      .limit(1)
      .get()

    return {
      success: true,
      data: res.data[0] || null
    }

  } catch (error) {
    console.error('获取签到状态失败:', error)
    return {
      success: false,
      message: '获取签到状态失败，请稍后重试'
    }
  }
}