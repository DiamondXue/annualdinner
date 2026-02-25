// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: 'cloud1-1gq713wp159fb741'
})

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const staffId = event.staffId

    if (!staffId) {
      return {
        success: false,
        message: '缺少 staffId 参数'
      }
    }

    // collection name: lucky_winners (each doc should contain a `staffId` field)
    const res = await db.collection('lucky_winners')
      .where({
        staffId: staffId
      })
      .limit(1)
      .get()

    if (res.data && res.data.length > 0) {
      return {
        success: true,
        isLucky: true,
        message: '您是预热有奖问答的幸运儿，请在峰会结束后前往开年饭宴会厅门口领取奖品。'
      }
    }

    return {
      success: true,
      isLucky: false
    }
  } catch (error) {
    console.error('getLuckyWinners error:', error)
    return {
      success: false,
      message: '查询失败'
    }
  }
}
