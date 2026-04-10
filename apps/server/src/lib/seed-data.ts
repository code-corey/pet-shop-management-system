import bcrypt from "bcryptjs";
import {
  AppointmentStatus,
  PetStatus,
  UserRole,
  type DatabaseSchema,
} from "../types.js";

/**
 * 生成当前时间的 ISO 字符串。
 * @returns ISO 格式时间。
 */
function nowIso(): string {
  return new Date().toISOString();
}

/**
 * 创建系统默认演示数据。
 * @returns 初始化后的本地数据库内容。
 */
export async function createSeedDatabase(): Promise<DatabaseSchema> {
  const createdAt = nowIso();
  const adminPasswordHash = await bcrypt.hash("Admin123", 10);
  const memberPasswordHash = await bcrypt.hash("Member123", 10);

  return {
    counters: {
      users: 3,
      pets: 5,
      services: 3,
      appointments: 3,
      banners: 3,
    },
    users: [
      {
        id: 1,
        username: "admin",
        passwordHash: adminPasswordHash,
        role: UserRole.ADMIN,
        phone: "13800000000",
        nickname: "店长 Mia",
        createdAt,
      },
      {
        id: 2,
        username: "member",
        passwordHash: memberPasswordHash,
        role: UserRole.CUSTOMER,
        phone: "13900000000",
        nickname: "小雨",
        createdAt,
      },
      {
        id: 3,
        username: "nana",
        passwordHash: memberPasswordHash,
        role: UserRole.CUSTOMER,
        phone: "13666668888",
        nickname: "Nana",
        createdAt,
      },
    ],
    pets: [
      {
        id: 1,
        name: "奶油",
        category: "猫咪",
        breed: "英短金渐层",
        ageMonth: 5,
        price: 6800,
        isVaccinated: true,
        description: "性格亲人，适合首次养宠家庭，已经完成基础驱虫和首轮疫苗。",
        imageUrl:
          "https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=1200&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1200&q=80",
        ],
        gender: "母",
        tags: ["亲人", "已免疫", "适合新手"],
        status: PetStatus.AVAILABLE,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 2,
        name: "阿布",
        category: "狗狗",
        breed: "柯基犬",
        ageMonth: 7,
        price: 9800,
        isVaccinated: true,
        description: "活泼外向，适合喜欢互动训练的家庭，可提供喂养建议。",
        imageUrl:
          "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=1200&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=1200&q=80",
        ],
        gender: "公",
        tags: ["活泼", "可训练", "家庭伴侣"],
        status: PetStatus.AVAILABLE,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 3,
        name: "雪球",
        category: "兔兔",
        breed: "垂耳兔",
        ageMonth: 4,
        price: 2200,
        isVaccinated: false,
        description: "安静温顺，适合小户型家庭，提供基础笼舍搭配建议。",
        imageUrl:
          "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=1200&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=1200&q=80",
        ],
        gender: "母",
        tags: ["安静", "小体型", "互动友好"],
        status: PetStatus.AVAILABLE,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 4,
        name: "栗子",
        category: "狗狗",
        breed: "柴犬",
        ageMonth: 9,
        price: 11800,
        isVaccinated: true,
        description: "毛量优秀，已完成社交适应训练，适合重视陪伴感的家庭。",
        imageUrl:
          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80",
        ],
        gender: "公",
        tags: ["高颜值", "社交适应", "已免疫"],
        status: PetStatus.SOLD,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 5,
        name: "米露",
        category: "猫咪",
        breed: "布偶猫",
        ageMonth: 6,
        price: 12800,
        isVaccinated: true,
        description: "毛发蓬松，性格黏人，适合喜欢高互动度陪伴的用户。",
        imageUrl:
          "https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=1200&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=1200&q=80",
        ],
        gender: "母",
        tags: ["高互动", "毛量佳", "热门品种"],
        status: PetStatus.AVAILABLE,
        createdAt,
        updatedAt: createdAt,
      },
    ],
    services: [
      {
        id: 1,
        name: "精致洗护",
        price: 168,
        durationMin: 60,
        description: "包含基础清洁、指甲修剪、耳道护理和吹整造型。",
        coverImage:
          "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=1200&q=80",
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 2,
        name: "安心寄养",
        price: 198,
        durationMin: 1440,
        description: "提供独立休息区、定时喂养、遛放和每日状态反馈。",
        coverImage:
          "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1200&q=80",
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 3,
        name: "幼宠健康咨询",
        price: 99,
        durationMin: 30,
        description: "围绕喂养、疫苗、环境适应和训练建立新手养宠方案。",
        coverImage:
          "https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?auto=format&fit=crop&w=1200&q=80",
        createdAt,
        updatedAt: createdAt,
      },
    ],
    appointments: [
      {
        id: 1,
        userId: 2,
        petId: 1,
        customerName: "小雨",
        customerPhone: "13900000000",
        serviceType: "购买咨询",
        appointmentTime: "2026-04-10T02:30:00.000Z",
        status: AppointmentStatus.CONFIRMED,
        message: "想现场看看英短的性格和喂养方式。",
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 2,
        userId: 2,
        serviceId: 1,
        customerName: "小雨",
        customerPhone: "13900000000",
        serviceType: "精致洗护",
        appointmentTime: "2026-04-12T06:00:00.000Z",
        status: AppointmentStatus.PENDING,
        message: "带家里的比熊来做洗护。",
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 3,
        userId: 3,
        petId: 2,
        customerName: "Nana",
        customerPhone: "13666668888",
        serviceType: "到店看宠",
        appointmentTime: "2026-04-13T08:00:00.000Z",
        status: AppointmentStatus.COMPLETED,
        message: "希望了解柯基犬的作息和训练建议。",
        createdAt,
        updatedAt: createdAt,
      },
    ],
    banners: [
      {
        id: 1,
        title: "春季新宠到店",
        subtitle: "精选健康萌宠，支持在线预约看宠。",
        imageUrl:
          "https://images.unsplash.com/photo-1548681528-6a5c45b66b42?auto=format&fit=crop&w=1400&q=80",
        linkUrl: "/pets",
        sortOrder: 1,
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 2,
        title: "洗护寄养套餐",
        subtitle: "节假日寄养与美容护理一站搞定。",
        imageUrl:
          "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=1400&q=80",
        linkUrl: "/services",
        sortOrder: 2,
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: 3,
        title: "新会员福利",
        subtitle: "到店咨询即可领取宠物健康手册。",
        imageUrl:
          "https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=1400&q=80",
        linkUrl: "/member",
        sortOrder: 3,
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      },
    ],
    storeSetting: {
      id: 1,
      storeName: "爪印宠物生活馆",
      intro: "一家面向城市家庭的精品宠物店，提供宠物甄选、寄养、美容和新手养宠指导。",
      address: "上海市浦东新区萌宠路 88 号",
      phone: "400-820-5200",
      businessHours: "周一至周日 09:00 - 21:00",
      announcement: "周末到店咨询宠物领养与选购，可获赠新手养宠清单。",
      heroTitle: "从第一眼喜欢，到长期安心陪伴",
      heroSubtitle: "把宠物展示、预约咨询、会员记录与门店管理合成一套顺手的系统。",
      latitude: "31.2304",
      longitude: "121.4737",
      updatedAt: createdAt,
    },
  };
}
