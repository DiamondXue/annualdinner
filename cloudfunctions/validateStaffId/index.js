// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: 'cloud1-1gq713wp159fb741'
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { staffId } = event

  // 参数验证
  if (!staffId || staffId.trim().length === 0) {
    return {
      success: false,
      message: '工号不能为空'
    }
  }

  try {
    // 查询 allowed_staff_ids 集合，确认工号是否在白名单中
    const result = await db.collection('allowed_staff_ids')
      .where({
        staffId: staffId.trim()
      })
      .limit(1)
      .get()

    if (result.data.length === 0) {
      return {
        success: false,
        message: '工号未在白名单中，请联系管理员'
      }
    }

    // 获取员工信息
    const staffInfo = result.data[0]

    // 调试 - 打印原始数据
    console.log('员工原始数据:', staffInfo)
    console.log('tableNumber 值:', staffInfo.tableNumber)
    console.log('包含 tableNumber 字段:', 'tableNumber' in staffInfo)

    return {
      success: true,
      message: '登录成功',
      debug: {
        rawData: staffInfo,
        hasTableNumber: 'tableNumber' in staffInfo,
        tableNumberValue: staffInfo.tableNumber
      },
      userInfo: {
        staffId: staffInfo.staffId,
        name: staffInfo.name,
        department: staffInfo.department,
        tableNumber: staffInfo.tableNumber || null
      }
    }

  } catch (error) {
    console.error('验证工号失败:', error)
    return {
      success: false,
      message: '系统错误，请稍后重试'
    }
  }
}