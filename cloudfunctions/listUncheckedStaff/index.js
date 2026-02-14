// 云函数：列出未签到的员工并按部门分组
const cloud = require('wx-server-sdk')

cloud.init({
  env: 'cloud1-1gq713wp159fb741'
})

const db = cloud.database()

// 从集合中批量读取所有文档（每次最多100条）
async function fetchAll(collectionName) {
  const collection = db.collection(collectionName)
  const countRes = await collection.count()
  const total = countRes.total || 0
  const batchSize = 100
  const batches = Math.ceil(total / batchSize)
  const all = []
  for (let i = 0; i < batches; i++) {
    const res = await collection.skip(i * batchSize).limit(batchSize).get()
    all.push(...(res.data || []))
  }
  return all
}

exports.main = async (event, context) => {
  try {
    // 获取今天起始时间（用于过滤当天签到记录）
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    // 读取所有白名单员工
    const allowed = await fetchAll('allowed_staff_ids')

    // 读取当天的签到记录（status 为 checkedIn）
    const checkInQuery = db.collection('ai_summit_check_in_records')
      .where({
        status: 'checkedIn',
        checkInTime: db.command.gte(startOfDay)
      })

    const checkInCount = await checkInQuery.count()
    const totalChecks = checkInCount.total || 0
    const batchSize = 100
    const batches = Math.ceil(totalChecks / batchSize)
    const checked = []
    for (let i = 0; i < batches; i++) {
      const res = await checkInQuery.skip(i * batchSize).limit(batchSize).get()
      checked.push(...(res.data || []))
    }

    const checkedSet = new Set((checked || []).map(r => String(r.staffId)))

    // 过滤出未签到成员并按部门分组
    const groups = {}
    for (const s of allowed) {
      const sid = String(s.staffId)
      if (checkedSet.has(sid)) continue
      const dept = s.department || '未分配部门'
      if (!groups[dept]) groups[dept] = []
      groups[dept].push({ staffId: sid, name: s.name || '', tableNumber: s.tableNumber || '' })
    }

    // 转为数组格式
    const result = Object.keys(groups).sort().map(dept => ({ department: dept, members: groups[dept] }))

    return { success: true, data: result }
  } catch (error) {
    console.error('列出未签到员工失败:', error)
    return { success: false, message: '列出未签到员工失败' }
  }
}
