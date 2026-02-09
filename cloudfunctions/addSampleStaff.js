// addSampleStaff.js - 示例数据插入脚本
// 在云开发控制台的云函数页面部署并运行此函数，或者使用云开发控制台手动添加数据

const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  try {
    // 示例员工数据 - 桌号从1到54随机分配
    const sampleStaffData = [
      { staffId: '43334381', name: '张三', department: '技术部', tableNumber: 1 },
      { staffId: '43334383', name: '李四', department: '市场部', tableNumber: 2 },
      { staffId: '43334384', name: '王五', department: '人事部', tableNumber: 3 },
      { staffId: '43334380', name: '赵六', department: '财务部', tableNumber: 4 },
      { staffId: '43334385', name: '钱七', department: '技术部', tableNumber: 5 },
      { staffId: '43334386', name: '孙八', department: '运营部', tableNumber: 6 },
      { staffId: '43334387', name: '周九', department: '设计部', tableNumber: 7 },
      { staffId: '43334388', name: '吴十', department: '产品部', tableNumber: 8 },
      { staffId: '43334389', name: '郑十一', department: '销售部', tableNumber: 9 },
      { staffId: '43334390', name: '王十二', department: '技术部', tableNumber: 10 }
    ]

    // 批量插入数据
    const batchInsert = db.collection('allowed_staff_ids')

    for (const staff of sampleStaffData) {
      // 检查是否已存在该工号
      const existingStaff = await batchInsert.where({
        staffId: staff.staffId
      }).count()

      if (existingStaff.total === 0) {
        // 不存在则插入
        await batchInsert.add({
          data: {
            ...staff,
            createdAt: db.serverDate()
          }
        })
      }
    }

    return {
      success: true,
      message: '成功添加示例员工数据',
      addedCount: sampleStaffData.length
    }

  } catch (error) {
    console.error('添加数据失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}