import "dotenv/config";
import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import { z } from "zod";
import { requireAuth, requireRole, signToken, type AuthenticatedRequest } from "./lib/auth.js";
import { initDatabase, mutateDatabase, readDatabase } from "./lib/store.js";
import {
  AppointmentStatus,
  PetStatus,
  UserRole,
  type AppointmentRecord,
  type BannerRecord,
  type PetRecord,
  type ServiceRecord,
} from "./types.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";
const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

app.use(
  cors({
    origin: clientOrigin === "*" ? true : clientOrigin,
    credentials: true,
  }),
);
app.use(express.json());

const loginSchema = z.object({
  username: z.string().min(1, "用户名不能为空。"),
  password: z.string().min(1, "密码不能为空。"),
});

const petSchema = z.object({
  name: z.string().min(1, "宠物名称不能为空。"),
  category: z.string().min(1, "宠物分类不能为空。"),
  breed: z.string().min(1, "宠物品种不能为空。"),
  ageMonth: z.number().int().min(1, "月龄必须大于 0。"),
  price: z.number().min(0, "价格不能小于 0。"),
  isVaccinated: z.boolean(),
  description: z.string().min(1, "宠物描述不能为空。"),
  imageUrl: z.string().url("主图地址格式不正确。"),
  gallery: z.array(z.string().url("图集图片地址格式不正确。")).default([]),
  gender: z.string().default(""),
  tags: z.array(z.string()).default([]),
  status: z.nativeEnum(PetStatus),
});

const serviceSchema = z.object({
  name: z.string().min(1, "服务名称不能为空。"),
  price: z.number().min(0, "服务价格不能小于 0。"),
  durationMin: z.number().int().min(10, "服务时长至少为 10 分钟。"),
  description: z.string().min(1, "服务描述不能为空。"),
  coverImage: z.string().url("封面图片地址格式不正确。").default(""),
});

const appointmentSchema = z.object({
  userId: z.number().int().optional(),
  petId: z.number().int().optional(),
  serviceId: z.number().int().optional(),
  customerName: z.string().min(2, "联系人姓名至少 2 个字。"),
  customerPhone: z.string().min(6, "联系电话格式不正确。"),
  serviceType: z.string().min(2, "预约类型不能为空。"),
  appointmentTime: z.string().datetime("预约时间格式不正确。"),
  status: z.nativeEnum(AppointmentStatus).optional(),
  message: z.string().default(""),
});

const appointmentStatusSchema = z.object({
  status: z.nativeEnum(AppointmentStatus),
});

const bannerSchema = z.object({
  title: z.string().min(1, "轮播标题不能为空。"),
  subtitle: z.string().default(""),
  imageUrl: z.string().url("轮播图片地址格式不正确。"),
  linkUrl: z.string().default(""),
  sortOrder: z.number().int().min(0, "排序值不能小于 0。"),
  isActive: z.boolean(),
});

const storeSettingSchema = z.object({
  storeName: z.string().min(1, "店铺名称不能为空。"),
  intro: z.string().min(1, "店铺介绍不能为空。"),
  address: z.string().min(1, "店铺地址不能为空。"),
  phone: z.string().min(1, "联系电话不能为空。"),
  businessHours: z.string().min(1, "营业时间不能为空。"),
  announcement: z.string().default(""),
  heroTitle: z.string().min(1, "首页主标题不能为空。"),
  heroSubtitle: z.string().min(1, "首页副标题不能为空。"),
  latitude: z.string().default(""),
  longitude: z.string().default(""),
});

/**
 * 统一包装异步路由，避免重复编写错误捕获。
 * @param handler 实际处理请求的异步函数。
 * @returns 包装后的 Express 处理函数。
 */
function asyncHandler(
  handler: (
    request: AuthenticatedRequest,
    response: express.Response,
  ) => Promise<void>,
) {
  return (
    request: AuthenticatedRequest,
    response: express.Response,
    next: express.NextFunction,
  ) => {
    handler(request, response).catch(next);
  };
}

/**
 * 获取 ISO 时间字符串。
 * @returns 当前时间字符串。
 */
function nowIso(): string {
  return new Date().toISOString();
}

/**
 * 将宠物对象转成接口输出格式。
 * @param pet 宠物记录。
 * @returns 可供前端直接使用的宠物对象。
 */
function serializePet(pet: PetRecord) {
  return {
    ...pet,
    price: Number(pet.price.toFixed(2)),
  };
}

/**
 * 将服务对象转成接口输出格式。
 * @param service 服务记录。
 * @returns 可供前端直接使用的服务对象。
 */
function serializeService(service: ServiceRecord) {
  return {
    ...service,
    price: Number(service.price.toFixed(2)),
  };
}

/**
 * 拼装预约详情对象，附带关联的用户、宠物和服务信息。
 * @param appointment 预约记录。
 * @param database 当前数据库快照。
 * @returns 可供前端直接使用的预约对象。
 */
function serializeAppointment(appointment: AppointmentRecord, database: Awaited<ReturnType<typeof readDatabase>>) {
  const pet = appointment.petId
    ? database.pets.find((item) => item.id === appointment.petId) ?? null
    : null;
  const service = appointment.serviceId
    ? database.services.find((item) => item.id === appointment.serviceId) ?? null
    : null;
  const user = appointment.userId
    ? database.users.find((item) => item.id === appointment.userId) ?? null
    : null;

  return {
    ...appointment,
    pet: pet ? serializePet(pet) : null,
    service: service ? serializeService(service) : null,
    user: user
      ? {
          id: user.id,
          username: user.username,
          role: user.role,
          phone: user.phone,
          nickname: user.nickname,
        }
      : null,
  };
}

/**
 * 按分类和关键词筛选可展示宠物。
 * @param pets 宠物列表。
 * @param search 搜索关键词。
 * @param category 分类筛选。
 * @param priceMin 最低价格。
 * @param priceMax 最高价格。
 * @returns 过滤后的宠物列表。
 */
function filterPublicPets(
  pets: PetRecord[],
  search: string,
  category: string,
  priceMin: number,
  priceMax: number,
): PetRecord[] {
  return pets.filter((pet) => {
    if (pet.status !== PetStatus.AVAILABLE) {
      return false;
    }

    if (category && pet.category !== category) {
      return false;
    }

    if (pet.price < priceMin || pet.price > priceMax) {
      return false;
    }

    if (!search) {
      return true;
    }

    const keyword = search.toLowerCase();
    return [pet.name, pet.breed, pet.description].some((field) =>
      field.toLowerCase().includes(keyword),
    );
  });
}

app.get(
  "/api/health",
  asyncHandler(async (_request, response) => {
    response.json({ ok: true });
  }),
);

app.post(
  "/api/auth/login",
  asyncHandler(async (request, response) => {
    const payload = loginSchema.parse(request.body);
    const database = await readDatabase();
    const user = database.users.find((item) => item.username === payload.username);

    if (!user) {
      response.status(401).json({ message: "用户名或密码不正确。" });
      return;
    }

    const matched = await bcrypt.compare(payload.password, user.passwordHash);
    if (!matched) {
      response.status(401).json({ message: "用户名或密码不正确。" });
      return;
    }

    response.json({
      token: signToken(user.id, user.role),
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        phone: user.phone,
        nickname: user.nickname,
      },
    });
  }),
);

app.get(
  "/api/auth/me",
  requireAuth,
  asyncHandler(async (request, response) => {
    const database = await readDatabase();
    const user = database.users.find((item) => item.id === request.auth!.userId);

    if (!user) {
      response.status(404).json({ message: "未找到当前用户信息。" });
      return;
    }

    response.json({
      id: user.id,
      username: user.username,
      role: user.role,
      phone: user.phone,
      nickname: user.nickname,
    });
  }),
);

app.get(
  "/api/public/home",
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();

    response.json({
      settings: database.storeSetting,
      banners: database.banners
        .filter((item) => item.isActive)
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .map((item) => ({ ...item })),
      pets: database.pets
        .filter((item) => item.status === PetStatus.AVAILABLE)
        .slice(0, 6)
        .map(serializePet),
      services: database.services.slice(0, 4).map(serializeService),
    });
  }),
);

app.get(
  "/api/public/pets",
  asyncHandler(async (request, response) => {
    const database = await readDatabase();
    const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
    const category =
      typeof request.query.category === "string" ? request.query.category.trim() : "";
    const priceMin = Number(request.query.priceMin ?? 0);
    const priceMax = Number(request.query.priceMax ?? 999999);

    const pets = filterPublicPets(
      database.pets,
      search,
      category,
      Number.isFinite(priceMin) ? priceMin : 0,
      Number.isFinite(priceMax) ? priceMax : 999999,
    ).map(serializePet);

    response.json({
      pets,
      categories: [...new Set(database.pets.map((item) => item.category))],
    });
  }),
);

app.get(
  "/api/public/pets/:id",
  asyncHandler(async (request, response) => {
    const database = await readDatabase();
    const pet = database.pets.find((item) => item.id === Number(request.params.id));

    if (!pet) {
      response.status(404).json({ message: "未找到对应宠物信息。" });
      return;
    }

    response.json(serializePet(pet));
  }),
);

app.get(
  "/api/public/services",
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();
    response.json(database.services.map(serializeService));
  }),
);

app.post(
  "/api/public/appointments",
  asyncHandler(async (request, response) => {
    const payload = appointmentSchema.parse(request.body);
    const appointment = await mutateDatabase((database) => {
      database.counters.appointments += 1;

      const nextAppointment: AppointmentRecord = {
        id: database.counters.appointments,
        userId: payload.userId,
        petId: payload.petId,
        serviceId: payload.serviceId,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        serviceType: payload.serviceType,
        appointmentTime: payload.appointmentTime,
        status: payload.status ?? AppointmentStatus.PENDING,
        message: payload.message,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };

      database.appointments.unshift(nextAppointment);
      return nextAppointment;
    });

    const latestDatabase = await readDatabase();
    response.status(201).json(serializeAppointment(appointment, latestDatabase));
  }),
);

app.get(
  "/api/customer/appointments",
  requireAuth,
  asyncHandler(async (request, response) => {
    const database = await readDatabase();
    const appointments = database.appointments
      .filter((item) => item.userId === request.auth!.userId)
      .sort((left, right) => right.appointmentTime.localeCompare(left.appointmentTime))
      .map((item) => serializeAppointment(item, database));

    response.json(appointments);
  }),
);

app.get(
  "/api/admin/dashboard",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();
    const availablePets = database.pets.filter((item) => item.status === PetStatus.AVAILABLE).length;
    const soldPets = database.pets.filter((item) => item.status === PetStatus.SOLD).length;
    const members = database.users.filter((item) => item.role === UserRole.CUSTOMER).length;
    const estimatedSales = database.pets
      .filter((item) => item.status === PetStatus.SOLD)
      .reduce((sum, item) => sum + item.price, 0);

    response.json({
      cards: [
        { title: "在售宠物", value: availablePets, suffix: "只" },
        { title: "已成交宠物", value: soldPets, suffix: "只" },
        { title: "会员数量", value: members, suffix: "位" },
        { title: "预计销售额", value: Number(estimatedSales.toFixed(2)), suffix: "元" },
      ],
      statusStats: Object.values(AppointmentStatus).map((status) => ({
        status,
        count: database.appointments.filter((item) => item.status === status).length,
      })),
      overview: {
        servicesCount: database.services.length,
        bannersCount: database.banners.length,
      },
      recentAppointments: database.appointments
        .slice()
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .slice(0, 6)
        .map((item) => serializeAppointment(item, database)),
    });
  }),
);

app.get(
  "/api/admin/pets",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();
    response.json(database.pets.map(serializePet));
  }),
);

app.post(
  "/api/admin/pets",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = petSchema.parse(request.body);
    const pet = await mutateDatabase((database) => {
      database.counters.pets += 1;
      const nextPet: PetRecord = {
        id: database.counters.pets,
        ...payload,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      database.pets.unshift(nextPet);
      return nextPet;
    });

    response.status(201).json(serializePet(pet));
  }),
);

app.put(
  "/api/admin/pets/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = petSchema.parse(request.body);
    const pet = await mutateDatabase((database) => {
      const current = database.pets.find((item) => item.id === Number(request.params.id));
      if (!current) {
        throw new Error("NOT_FOUND");
      }

      Object.assign(current, payload, {
        updatedAt: nowIso(),
      });

      return current;
    }).catch((error: Error) => {
      if (error.message === "NOT_FOUND") {
        return null;
      }
      throw error;
    });

    if (!pet) {
      response.status(404).json({ message: "未找到对应宠物信息。" });
      return;
    }

    response.json(serializePet(pet));
  }),
);

app.delete(
  "/api/admin/pets/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const removed = await mutateDatabase((database) => {
      const index = database.pets.findIndex((item) => item.id === Number(request.params.id));
      if (index === -1) {
        return false;
      }
      database.pets.splice(index, 1);
      return true;
    });

    if (!removed) {
      response.status(404).json({ message: "未找到对应宠物信息。" });
      return;
    }

    response.status(204).send();
  }),
);

app.get(
  "/api/admin/services",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();
    response.json(database.services.map(serializeService));
  }),
);

app.post(
  "/api/admin/services",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = serviceSchema.parse(request.body);
    const service = await mutateDatabase((database) => {
      database.counters.services += 1;
      const nextService: ServiceRecord = {
        id: database.counters.services,
        ...payload,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      database.services.unshift(nextService);
      return nextService;
    });

    response.status(201).json(serializeService(service));
  }),
);

app.put(
  "/api/admin/services/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = serviceSchema.parse(request.body);
    const service = await mutateDatabase((database) => {
      const current = database.services.find((item) => item.id === Number(request.params.id));
      if (!current) {
        throw new Error("NOT_FOUND");
      }

      Object.assign(current, payload, {
        updatedAt: nowIso(),
      });

      return current;
    }).catch((error: Error) => {
      if (error.message === "NOT_FOUND") {
        return null;
      }
      throw error;
    });

    if (!service) {
      response.status(404).json({ message: "未找到对应服务信息。" });
      return;
    }

    response.json(serializeService(service));
  }),
);

app.delete(
  "/api/admin/services/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const removed = await mutateDatabase((database) => {
      const index = database.services.findIndex((item) => item.id === Number(request.params.id));
      if (index === -1) {
        return false;
      }
      database.services.splice(index, 1);
      return true;
    });

    if (!removed) {
      response.status(404).json({ message: "未找到对应服务信息。" });
      return;
    }

    response.status(204).send();
  }),
);

app.get(
  "/api/admin/appointments",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();
    response.json(database.appointments.map((item) => serializeAppointment(item, database)));
  }),
);

app.patch(
  "/api/admin/appointments/:id/status",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = appointmentStatusSchema.parse(request.body);
    const appointment = await mutateDatabase((database) => {
      const current = database.appointments.find((item) => item.id === Number(request.params.id));
      if (!current) {
        throw new Error("NOT_FOUND");
      }

      current.status = payload.status;
      current.updatedAt = nowIso();
      return current;
    }).catch((error: Error) => {
      if (error.message === "NOT_FOUND") {
        return null;
      }
      throw error;
    });

    if (!appointment) {
      response.status(404).json({ message: "未找到对应预约信息。" });
      return;
    }

    const database = await readDatabase();
    response.json(serializeAppointment(appointment, database));
  }),
);

app.get(
  "/api/admin/users",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();

    response.json(
      database.users
        .filter((item) => item.role === UserRole.CUSTOMER)
        .map((user) => ({
          id: user.id,
          username: user.username,
          nickname: user.nickname,
          phone: user.phone,
          createdAt: user.createdAt,
          appointmentCount: database.appointments.filter((item) => item.userId === user.id).length,
        })),
    );
  }),
);

app.get(
  "/api/admin/banners",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();
    response.json(database.banners);
  }),
);

app.post(
  "/api/admin/banners",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = bannerSchema.parse(request.body);
    const banner = await mutateDatabase((database) => {
      database.counters.banners += 1;
      const nextBanner: BannerRecord = {
        id: database.counters.banners,
        ...payload,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      database.banners.unshift(nextBanner);
      return nextBanner;
    });

    response.status(201).json(banner);
  }),
);

app.put(
  "/api/admin/banners/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = bannerSchema.parse(request.body);
    const banner = await mutateDatabase((database) => {
      const current = database.banners.find((item) => item.id === Number(request.params.id));
      if (!current) {
        throw new Error("NOT_FOUND");
      }

      Object.assign(current, payload, {
        updatedAt: nowIso(),
      });

      return current;
    }).catch((error: Error) => {
      if (error.message === "NOT_FOUND") {
        return null;
      }
      throw error;
    });

    if (!banner) {
      response.status(404).json({ message: "未找到对应轮播图信息。" });
      return;
    }

    response.json(banner);
  }),
);

app.delete(
  "/api/admin/banners/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const removed = await mutateDatabase((database) => {
      const index = database.banners.findIndex((item) => item.id === Number(request.params.id));
      if (index === -1) {
        return false;
      }
      database.banners.splice(index, 1);
      return true;
    });

    if (!removed) {
      response.status(404).json({ message: "未找到对应轮播图信息。" });
      return;
    }

    response.status(204).send();
  }),
);

app.get(
  "/api/admin/settings",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (_request, response) => {
    const database = await readDatabase();
    response.json(database.storeSetting);
  }),
);

app.put(
  "/api/admin/settings",
  requireAuth,
  requireRole(UserRole.ADMIN),
  asyncHandler(async (request, response) => {
    const payload = storeSettingSchema.parse(request.body);
    const settings = await mutateDatabase((database) => {
      database.storeSetting = {
        ...database.storeSetting,
        ...payload,
        updatedAt: nowIso(),
      };
      return database.storeSetting;
    });

    response.json(settings);
  }),
);

app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error instanceof z.ZodError) {
      response.status(400).json({
        message: error.issues[0]?.message ?? "提交的数据格式不正确。",
        issues: error.issues,
      });
      return;
    }

    console.error(error);
    response.status(500).json({ message: "服务器繁忙，请稍后再试。" });
  },
);

initDatabase()
  .then(() => {
    app.listen(port, host, () => {
      console.log(`宠物店服务端已启动：http://${host}:${port}`);
    });
  })
  .catch((error) => {
    console.error("数据库初始化失败：", error);
    process.exit(1);
  });
