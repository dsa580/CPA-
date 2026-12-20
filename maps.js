// CPA 随身学 · 思维导图数据
window.CPA_MAPS = {
  lessons: {
    L01: {
      center: "会计是什么",
      sub: "目标 · 假设 · 权责发生制",
      branches: [
        { side: "left", title: "会计目标", items: ["决策有用", "受托责任"] },
        { side: "left", title: "四项基本假设", items: ["会计主体", "持续经营", "会计分期", "货币计量"] },
        { side: "right", title: "权责发生制", items: ["看权利和责任", "不看现金收付"] },
        { side: "right", title: "信息质量要求", items: ["可靠性", "相关性", "实质重于形式"] }
      ]
    },
    L02: {
      center: "会计要素与等式",
      sub: "六大要素 · 两个等式",
      branches: [
        { side: "left", title: "时点要素", items: ["资产", "负债", "所有者权益"] },
        { side: "left", title: "静态等式", items: ["资产=负债+权益", "任何业务都平衡"] },
        { side: "right", title: "期间要素", items: ["收入", "费用", "利润"] },
        { side: "right", title: "动态等式", items: ["收入-费用=利润", "期末并入权益"] }
      ]
    },
    L03: {
      center: "会计科目与账户",
      sub: "分类 · T 型账 · 方向",
      branches: [
        { side: "left", title: "科目分类", items: ["资产类", "负债类", "权益类", "损益类"] },
        { side: "left", title: "账户结构", items: ["左边借方", "右边贷方"] },
        { side: "right", title: "资产/成本类", items: ["增加记借方", "减少记贷方"] },
        { side: "right", title: "负债/权益/收入", items: ["增加记贷方", "减少记借方"] }
      ]
    },
    L04: {
      center: "借贷记账法",
      sub: "有借必有贷，借贷必相等",
      branches: [
        { side: "left", title: "记账规则", items: ["有借必有贷", "借贷必相等"] },
        { side: "left", title: "分录五步", items: ["找科目", "判性质", "判增减", "定方向", "查平衡"] },
        { side: "right", title: "试算平衡", items: ["发生额平衡", "余额平衡"] },
        { side: "right", title: "试算局限", items: ["漏记整笔", "科目记错"] }
      ]
    },
    L05: {
      center: "会计循环与报表",
      sub: "凭证 → 账簿 → 报表",
      branches: [
        { side: "left", title: "会计循环", items: ["凭证", "账簿", "期末调整", "结账", "报表"] },
        { side: "left", title: "凭证", items: ["原始凭证", "记账凭证"] },
        { side: "right", title: "三张报表", items: ["资产负债表", "利润表", "现金流量表"] },
        { side: "right", title: "勾稽关系", items: ["净利润→未分配利润", "期末现金→货币资金"] }
      ]
    },
    L06: {
      center: "存货：从买到卖",
      sub: "成本流转 · 孰低计量",
      branches: [
        { side: "left", title: "存货成本", items: ["采购成本", "加工成本", "其他成本"] },
        { side: "left", title: "发出计价", items: ["先进先出", "加权平均", "个别计价"] },
        { side: "right", title: "期末计量", items: ["成本与可变现净值孰低", "跌价准备可转回"] },
        { side: "right", title: "进项税额", items: ["一般纳税人可抵扣", "不计入存货成本"] }
      ]
    },
    L07: {
      center: "固定资产",
      sub: "入账 · 折旧 · 处置",
      branches: [
        { side: "left", title: "初始计量", items: ["买价", "相关税费", "运输安装"] },
        { side: "left", title: "折旧方法", items: ["年限平均", "工作量", "双倍余额", "年数总和"] },
        { side: "right", title: "时间规则", items: ["当月增加下月提", "当月减少当月提"] },
        { side: "right", title: "后续与处置", items: ["资本化/费用化", "资产处置损益"] }
      ]
    },
    L08: {
      center: "收入、费用与利润",
      sub: "五步法 · 利润表逻辑",
      branches: [
        { side: "left", title: "收入五步法", items: ["合同", "履约义务", "交易价格", "分摊", "确认"] },
        { side: "left", title: "收入 vs 利得", items: ["日常活动", "非日常活动"] },
        { side: "right", title: "费用", items: ["营业成本", "税金及附加", "期间费用"] },
        { side: "right", title: "利润", items: ["营业利润", "利润总额", "净利润"] }
      ]
    },
    L09: {
      center: "财务报表阅读",
      sub: "家底 · 成绩 · 血液",
      branches: [
        { side: "left", title: "资产负债表", items: ["时点报表", "资产=负债+权益"] },
        { side: "left", title: "利润表", items: ["期间报表", "收入-费用=利润"] },
        { side: "right", title: "现金流量表", items: ["经营活动", "投资活动", "筹资活动"] },
        { side: "right", title: "勾稽关系", items: ["净利润→未分配利润", "期末现金→货币资金"] }
      ]
    },
    L10: {
      center: "CPA 会计地图",
      sub: "30 章怎么学",
      branches: [
        { side: "left", title: "考试结构", items: ["3 小时", "100 分", "60 分合格"] },
        { side: "left", title: "主观题核心", items: ["长投", "金融工具", "收入", "所得税", "合并报表"] },
        { side: "right", title: "学习顺序", items: ["基础资产", "长投金融", "收入所得税", "企业合并"] },
        { side: "right", title: "学习闭环", items: ["概念", "例题", "写分录", "章节题", "错题"] }
      ]
    }
  },
  subjects: {
    "K-ACC": {
      center: "会计",
      sub: "30 章 · 2027",
      branches: [
        { side: "left", title: "基础资产", items: ["总论", "存货", "固定资产", "无形资产"] },
        { side: "left", title: "长投与金融", items: ["长期股权投资", "资产减值", "金融工具"] },
        { side: "left", title: "负债与权益", items: ["负债", "职工薪酬", "股份支付", "所有者权益"] },
        { side: "right", title: "收入与所得税", items: ["收入费用利润", "政府补助", "所得税"] },
        { side: "right", title: "特殊交易", items: ["非货币性交换", "债务重组", "外币折算"] },
        { side: "right", title: "报表与合并", items: ["财务报告", "企业合并", "合并报表"] }
      ]
    },
    "K-TAX": {
      center: "税法",
      sub: "14 章 · 2027",
      branches: [
        { side: "left", title: "流转税", items: ["增值税", "消费税", "关税"] },
        { side: "left", title: "所得税", items: ["企业所得税", "个人所得税"] },
        { side: "left", title: "小税种", items: ["城建税", "资源税", "房产税", "土地增值税"] },
        { side: "right", title: "国际税收", items: ["税收协定", "境外抵免", "转让定价"] },
        { side: "right", title: "征管与法制", items: ["税收征管法", "行政复议", "行政诉讼"] },
        { side: "right", title: "学习关键", items: ["税率记准", "计算步骤", "跨章综合"] }
      ]
    },
    "K-AUD": {
      center: "审计",
      sub: "8 章 · 2028",
      branches: [
        { side: "left", title: "基本原理", items: ["审计概述", "职业道德", "独立性"] },
        { side: "left", title: "风险导向", items: ["审计计划", "风险评估", "风险应对"] },
        { side: "left", title: "循环审计", items: ["销售收款", "采购付款", "生产存货", "货币资金"] },
        { side: "right", title: "特殊事项", items: ["舞弊", "集团审计", "持续经营"] },
        { side: "right", title: "报告与内控", items: ["审计报告", "内部控制审计"] },
        { side: "right", title: "新增与质量", items: ["可持续鉴证", "质量管理"] }
      ]
    },
    "K-FM": {
      center: "财管",
      sub: "7 章 · 2029",
      branches: [
        { side: "left", title: "财务管理基础", items: ["报表分析", "财务预测", "时间价值", "风险收益"] },
        { side: "left", title: "长期投资", items: ["资本成本", "资本预算", "期权估值", "企业估值"] },
        { side: "left", title: "长期筹资", items: ["资本结构", "长期筹资", "股利分配"] },
        { side: "right", title: "营运资本", items: ["现金管理", "应收账款", "存货管理"] },
        { side: "right", title: "成本计算", items: ["产品成本", "标准成本", "作业成本"] },
        { side: "right", title: "管理会计", items: ["本量利", "短期决策", "全面预算", "业绩评价"] }
      ]
    },
    "K-STR": {
      center: "战略",
      sub: "8 章 · 2029",
      branches: [
        { side: "left", title: "战略概述", items: ["战略层次", "战略管理过程"] },
        { side: "left", title: "战略分析", items: ["PEST", "五力模型", "价值链", "SWOT"] },
        { side: "left", title: "战略选择", items: ["总体战略", "业务单位战略", "国际化"] },
        { side: "right", title: "战略实施", items: ["组织结构", "企业文化", "战略控制", "数智化"] },
        { side: "right", title: "公司治理", items: ["代理问题", "内部治理", "外部治理"] },
        { side: "right", title: "风险管理", items: ["风险要素", "管理流程", "主要风险"] }
      ]
    },
    "K-LAW": {
      center: "经济法",
      sub: "4 部分 12 节 · 2028",
      branches: [
        { side: "left", title: "民事法律制度", items: ["法律行为", "代理", "诉讼时效", "物权"] },
        { side: "left", title: "合同法律制度", items: ["订立", "效力", "履行", "违约责任"] },
        { side: "left", title: "商事主体", items: ["合伙企业", "公司法律制度"] },
        { side: "right", title: "证券与破产", items: ["证券发行交易", "上市公司收购", "破产清算"] },
        { side: "right", title: "票据与支付", items: ["汇票", "本票", "支票", "追索权"] },
        { side: "right", title: "经济法律制度", items: ["国有资产", "反垄断", "涉外经济"] }
      ]
    },
    "K-COM": {
      center: "综合阶段",
      sub: "试卷一 + 试卷二",
      branches: [
        { side: "left", title: "试卷一", items: ["会计", "审计", "税法", "英文附加"] },
        { side: "left", title: "试卷二", items: ["财管", "战略", "经济法"] },
        { side: "right", title: "能力要求", items: ["综合运用", "职业判断", "书面表达"] },
        { side: "right", title: "备考方式", items: ["真题案例", "限时模考", "实务经验"] }
      ]
    }
  }
};
