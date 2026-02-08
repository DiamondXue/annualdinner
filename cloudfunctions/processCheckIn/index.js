
// 云函数入口文件
const cloud = require('wx-server-sdk')
cloud.init({
  env: 'cloud1-1gq713wp159fb741' // 使用您的环境ID
})

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const { staffId, name, department, location, distance, locationName, accuracy, eventInfo } = event
    
    // 验证必要参数
    if (!staffId || !location || !location.latitude || !location.longitude) {
      return {
        success: false,
        message: '缺少必要参数'
      }
    }

    // 生成签到记录
    const checkInData = {
      staffId,
      name,
      department,
      location,
      distance,
      locationName,
      accuracy,
      eventInfo,
      checkInTime: db.serverDate(), // 使用服务器时间
      status: 'checkedIn',
      lotteryCode: generateLotteryCode() // 生成抽奖码
    }

    // 保存到数据库
    const res = await db.collection('ai_summit_check_in_records')
      .add({
        data: checkInData
      })

    return {
      success: true,
      message: '签到成功',
      data: {
        ...checkInData,
        _id: res._id // 包含数据库生成的ID
      }
    }

  } catch (error) {
    console.error('处理签到失败:', error)
    return {
      success: false,
      message: '签到处理失败，请稍后重试'
    }
  }
}

// 生成抽奖码
function generateLotteryCode() {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}