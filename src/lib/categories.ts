/**
 * 商户分类配置
 * 定义一级分类和二级分类的映射关系，以及是否涉及食品
 */

// 一级分类定义
export const PRIMARY_CATEGORIES = {
  SHOPPING: '购物',
  DINING: '餐饮', 
  CULTURE: '文化',
  SERVICE: '服务'
} as const;

// 二级分类定义
export const SECONDARY_CATEGORIES = {
  // 购物类
  SUPERMARKET: '超市',
  CONVENIENCE_STORE: '便利店',
  FOOD_SPECIALTY: '食品专卖店',
  PHARMACY: '药店',
  DIGITAL_SPECIALTY: '数码专卖店',
  FLOWER_SHOP: '鲜花专卖店',
  HOME_LIVING: '家居生活专卖店',
  SPECIALTY_STORE: '专卖店',
  
  // 餐饮类
  RESTAURANT: '餐厅',
  COFFEE_SHOP: '咖啡厅',
  COFFEE_BAR: '咖啡吧',
  FOOD_STALL: '档口',
  
  // 文化类
  BOOKSTORE: '书店',
  NEWSSTAND: '报刊亭',
  CULTURAL_CREATIVE: '文创店',
  
  // 服务类
  REPAIR: '维修',
  BANK: '银行',
  POSTAL_EXPRESS: '邮政快递',
  TELECOM: '电信',
  LAUNDRY_SHOES: '洗衣、洗鞋',
  PRINT_COPY: '打印、复印',
  BEAUTY_HAIR: '美容、美发',
  PHOTOGRAPHY: '摄影',
  CLINIC: '诊所'
} as const;

// 食品涉及类型
export const FOOD_INVOLVEMENT = {
  YES: '是',
  NO: '否'
} as const;

// 二级分类的食品涉及情况
export const FOOD_INVOLVEMENT_MAPPING = {
  [SECONDARY_CATEGORIES.SUPERMARKET]: FOOD_INVOLVEMENT.YES,
  [SECONDARY_CATEGORIES.CONVENIENCE_STORE]: FOOD_INVOLVEMENT.YES,
  [SECONDARY_CATEGORIES.FOOD_SPECIALTY]: FOOD_INVOLVEMENT.YES,
  [SECONDARY_CATEGORIES.PHARMACY]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.DIGITAL_SPECIALTY]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.FLOWER_SHOP]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.HOME_LIVING]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.SPECIALTY_STORE]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.RESTAURANT]: FOOD_INVOLVEMENT.YES,
  [SECONDARY_CATEGORIES.COFFEE_SHOP]: FOOD_INVOLVEMENT.YES,
  [SECONDARY_CATEGORIES.COFFEE_BAR]: FOOD_INVOLVEMENT.YES,
  [SECONDARY_CATEGORIES.FOOD_STALL]: FOOD_INVOLVEMENT.YES,
  [SECONDARY_CATEGORIES.BOOKSTORE]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.NEWSSTAND]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.CULTURAL_CREATIVE]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.REPAIR]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.BANK]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.POSTAL_EXPRESS]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.TELECOM]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.LAUNDRY_SHOES]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.PRINT_COPY]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.BEAUTY_HAIR]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.PHOTOGRAPHY]: FOOD_INVOLVEMENT.NO,
  [SECONDARY_CATEGORIES.CLINIC]: FOOD_INVOLVEMENT.NO
};

// 一级分类到二级分类的映射
export const CATEGORY_MAPPING = {
  [PRIMARY_CATEGORIES.SHOPPING]: [
    SECONDARY_CATEGORIES.SUPERMARKET,
    SECONDARY_CATEGORIES.CONVENIENCE_STORE,
    SECONDARY_CATEGORIES.FOOD_SPECIALTY,
    SECONDARY_CATEGORIES.PHARMACY,
    SECONDARY_CATEGORIES.DIGITAL_SPECIALTY,
    SECONDARY_CATEGORIES.FLOWER_SHOP,
    SECONDARY_CATEGORIES.HOME_LIVING,
    SECONDARY_CATEGORIES.SPECIALTY_STORE
  ],
  [PRIMARY_CATEGORIES.DINING]: [
    SECONDARY_CATEGORIES.RESTAURANT,
    SECONDARY_CATEGORIES.COFFEE_SHOP,
    SECONDARY_CATEGORIES.COFFEE_BAR,
    SECONDARY_CATEGORIES.FOOD_STALL
  ],
  [PRIMARY_CATEGORIES.CULTURE]: [
    SECONDARY_CATEGORIES.BOOKSTORE,
    SECONDARY_CATEGORIES.NEWSSTAND,
    SECONDARY_CATEGORIES.CULTURAL_CREATIVE
  ],
  [PRIMARY_CATEGORIES.SERVICE]: [
    SECONDARY_CATEGORIES.REPAIR,
    SECONDARY_CATEGORIES.BANK,
    SECONDARY_CATEGORIES.POSTAL_EXPRESS,
    SECONDARY_CATEGORIES.TELECOM,
    SECONDARY_CATEGORIES.LAUNDRY_SHOES,
    SECONDARY_CATEGORIES.PRINT_COPY,
    SECONDARY_CATEGORIES.BEAUTY_HAIR,
    SECONDARY_CATEGORIES.PHOTOGRAPHY,
    SECONDARY_CATEGORIES.CLINIC
  ]
};

// 获取所有一级分类
export function getPrimaryCategories(): string[] {
  return Object.values(PRIMARY_CATEGORIES);
}

// 获取所有二级分类
export function getSecondaryCategories(): string[] {
  return Object.values(SECONDARY_CATEGORIES);
}

// 根据一级分类获取对应的二级分类
export function getSecondaryCategoriesByPrimary(primaryCategory: string): string[] {
  return CATEGORY_MAPPING[primaryCategory as keyof typeof CATEGORY_MAPPING] || [];
}

// 根据二级分类获取食品涉及情况
export function getFoodInvolvementBySecondaryCategory(secondaryCategory: string): string {
  return FOOD_INVOLVEMENT_MAPPING[secondaryCategory as keyof typeof FOOD_INVOLVEMENT_MAPPING] || FOOD_INVOLVEMENT.NO;
}

// 根据商户的businessScope自动推断分类和食品涉及情况
export function inferCategoryFromBusinessScope(businessScope: string): { primary: string; secondary: string; foodInvolvement: string } {
  const type = businessScope.toLowerCase();
  
  // 购物类推断
  if (type.includes('超市') || type.includes('市场')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.SUPERMARKET,
      foodInvolvement: FOOD_INVOLVEMENT.YES
    };
  }
  if (type.includes('便利') || type.includes('小卖')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.CONVENIENCE_STORE,
      foodInvolvement: FOOD_INVOLVEMENT.YES
    };
  }
  if (type.includes('食品') || type.includes('零食') || type.includes('糖果')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.FOOD_SPECIALTY,
      foodInvolvement: FOOD_INVOLVEMENT.YES
    };
  }
  if (type.includes('药店') || type.includes('药房') || type.includes('医药')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.PHARMACY,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('数码') || type.includes('电子') || type.includes('手机') || type.includes('电脑')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.DIGITAL_SPECIALTY,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('鲜花') || type.includes('花店') || type.includes('花卉')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.FLOWER_SHOP,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('家居') || type.includes('生活') || type.includes('日用')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.HOME_LIVING,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('专卖') || type.includes('专营')) {
    return { 
      primary: PRIMARY_CATEGORIES.SHOPPING, 
      secondary: SECONDARY_CATEGORIES.SPECIALTY_STORE,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  
  // 餐饮类推断
  if (type.includes('餐厅') || type.includes('饭店') || type.includes('酒楼') || type.includes('食府')) {
    return { 
      primary: PRIMARY_CATEGORIES.DINING, 
      secondary: SECONDARY_CATEGORIES.RESTAURANT,
      foodInvolvement: FOOD_INVOLVEMENT.YES
    };
  }
  if (type.includes('咖啡厅') || type.includes('咖啡店')) {
    return { 
      primary: PRIMARY_CATEGORIES.DINING, 
      secondary: SECONDARY_CATEGORIES.COFFEE_SHOP,
      foodInvolvement: FOOD_INVOLVEMENT.YES
    };
  }
  if (type.includes('咖啡吧') || type.includes('咖啡屋')) {
    return { 
      primary: PRIMARY_CATEGORIES.DINING, 
      secondary: SECONDARY_CATEGORIES.COFFEE_BAR,
      foodInvolvement: FOOD_INVOLVEMENT.YES
    };
  }
  if (type.includes('档口') || type.includes('小吃') || type.includes('快餐')) {
    return { 
      primary: PRIMARY_CATEGORIES.DINING, 
      secondary: SECONDARY_CATEGORIES.FOOD_STALL,
      foodInvolvement: FOOD_INVOLVEMENT.YES
    };
  }
  
  // 文化类推断
  if (type.includes('书店') || type.includes('图书')) {
    return { 
      primary: PRIMARY_CATEGORIES.CULTURE, 
      secondary: SECONDARY_CATEGORIES.BOOKSTORE,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('报刊') || type.includes('杂志')) {
    return { 
      primary: PRIMARY_CATEGORIES.CULTURE, 
      secondary: SECONDARY_CATEGORIES.NEWSSTAND,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('文创') || type.includes('文化') || type.includes('创意')) {
    return { 
      primary: PRIMARY_CATEGORIES.CULTURE, 
      secondary: SECONDARY_CATEGORIES.CULTURAL_CREATIVE,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  
  // 服务类推断
  if (type.includes('维修') || type.includes('修理')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.REPAIR,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('银行') || type.includes('金融')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.BANK,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('邮政') || type.includes('快递') || type.includes('物流')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.POSTAL_EXPRESS,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('电信') || type.includes('通信') || type.includes('移动') || type.includes('联通')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.TELECOM,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('洗衣') || type.includes('洗鞋') || type.includes('干洗')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.LAUNDRY_SHOES,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('打印') || type.includes('复印') || type.includes('印刷')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.PRINT_COPY,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('美容') || type.includes('美发') || type.includes('理发') || type.includes('发廊')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.BEAUTY_HAIR,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('摄影') || type.includes('照相')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.PHOTOGRAPHY,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  if (type.includes('诊所') || type.includes('医疗') || type.includes('医院') || type.includes('门诊')) {
    return { 
      primary: PRIMARY_CATEGORIES.SERVICE, 
      secondary: SECONDARY_CATEGORIES.CLINIC,
      foodInvolvement: FOOD_INVOLVEMENT.NO
    };
  }
  
  // 默认返回服务类维修
  return { 
    primary: PRIMARY_CATEGORIES.SERVICE, 
    secondary: SECONDARY_CATEGORIES.REPAIR,
    foodInvolvement: FOOD_INVOLVEMENT.NO
  };
}