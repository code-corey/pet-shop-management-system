/**
 * 系统角色枚举，区分会员与管理员权限。
 */
export enum UserRole {
  CUSTOMER = "CUSTOMER",
  ADMIN = "ADMIN",
}

/**
 * 宠物上架状态枚举。
 */
export enum PetStatus {
  AVAILABLE = "AVAILABLE",
  SOLD = "SOLD",
  HIDDEN = "HIDDEN",
}

/**
 * 预约状态枚举。
 */
export enum AppointmentStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

/**
 * 用户实体。
 */
export interface UserRecord {
  id: number;
  username: string;
  passwordHash: string;
  role: UserRole;
  phone: string;
  nickname: string;
  createdAt: string;
}

/**
 * 宠物实体。
 */
export interface PetRecord {
  id: number;
  name: string;
  category: string;
  breed: string;
  ageMonth: number;
  price: number;
  isVaccinated: boolean;
  description: string;
  imageUrl: string;
  gallery: string[];
  gender: string;
  tags: string[];
  status: PetStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * 服务项目实体。
 */
export interface ServiceRecord {
  id: number;
  name: string;
  price: number;
  durationMin: number;
  description: string;
  coverImage: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 预约实体。
 */
export interface AppointmentRecord {
  id: number;
  userId?: number;
  petId?: number;
  serviceId?: number;
  customerName: string;
  customerPhone: string;
  serviceType: string;
  appointmentTime: string;
  status: AppointmentStatus;
  message: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 首页轮播图实体。
 */
export interface BannerRecord {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * 门店设置实体。
 */
export interface StoreSettingRecord {
  id: number;
  storeName: string;
  intro: string;
  address: string;
  phone: string;
  businessHours: string;
  announcement: string;
  heroTitle: string;
  heroSubtitle: string;
  latitude: string;
  longitude: string;
  updatedAt: string;
}

/**
 * 本地数据库结构。
 */
export interface DatabaseSchema {
  counters: {
    users: number;
    pets: number;
    services: number;
    appointments: number;
    banners: number;
  };
  users: UserRecord[];
  pets: PetRecord[];
  services: ServiceRecord[];
  appointments: AppointmentRecord[];
  banners: BannerRecord[];
  storeSetting: StoreSettingRecord;
}
