// 云函数入口文件
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

// 初始化云环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 初始化数据库
const db = cloud.database()
const employeesCollection = db.collection('employees')

/**
 * MD5加密函数
 * @param {string} text - 需要加密的文本
 * @returns {string} - 加密后的字符串
 */
function md5Encrypt(text) {
  return crypto.createHash('md5').update(text).digest('hex')
}

/**
 * 验证员工身份
 * @param {string} staffId - 工号
 * @param {string} password - 密码
 * @returns {Object} - 验证结果
 */
async function validateStaff(staffId, password) {
  try {
    // 查询员工信息
    const result = await employeesCollection
      .where({
        staffId: staffId
      })
      .limit(1)
      .get()

    // 检查是否找到员工
    if (result.data.length === 0) {
      return {
        success: false,
        message: '工号或密码错误'
      }
    }

    const employee = result.data[0]

    // 对输入的密码进行MD5加密
    const encryptedPassword = md5Encrypt(password)

    // 验证密码
    if (employee.password !== encryptedPassword) {
      return {
        success: false,
        message: '工号或密码错误'
      }
    }

    // 登录成功，返回用户信息（不包含密码）
    const userInfo = {
      _id: employee._id,
      staffId: employee.staffId,
      name: employee.name,
      department: employee.department
    }

    return {
      success: true,
      userInfo: userInfo,
      message: '登录成功'
    }

  } catch (error) {
    console.error('员工验证失败:', error)
    return {
      success: false,
      message: '系统错误，请稍后重试'
    }
  }
}

// 云函数入口函数
exports.main = async (event, context) => {
  const { staffId, password } = event

  // 参数验证
  if (!staffId || !password) {
    return {
      success: false,
      message: '工号和密码不能为空'
    }
  }

  // 验证员工身份
  const result = await validateStaff(staffId.trim(), password.trim())

  return result
}