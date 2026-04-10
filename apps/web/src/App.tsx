import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";
import { useDeferredValue, useEffect, useState } from "react";

const apiBase = import.meta.env.VITE_API_BASE ?? "";

type Role = "CUSTOMER" | "ADMIN";
type PetStatus = "AVAILABLE" | "SOLD" | "HIDDEN";
type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

interface SessionUser {
  id: number;
  username: string;
  role: Role;
  phone: string;
  nickname: string;
}

interface SessionState {
  token: string;
  user: SessionUser;
}

interface Pet {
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
}

interface ServiceItem {
  id: number;
  name: string;
  price: number;
  durationMin: number;
  description: string;
  coverImage: string;
}

interface Banner {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  sortOrder: number;
  isActive: boolean;
}

interface StoreSetting {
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

interface Appointment {
  id: number;
  customerName: string;
  customerPhone: string;
  serviceType: string;
  appointmentTime: string;
  status: AppointmentStatus;
  message: string;
  pet: Pet | null;
  service: ServiceItem | null;
  user: SessionUser | null;
}

interface HomeResponse {
  settings: StoreSetting;
  banners: Banner[];
  pets: Pet[];
  services: ServiceItem[];
}

interface DashboardData {
  cards: Array<{ title: string; value: number; suffix: string }>;
  statusStats: Array<{ status: AppointmentStatus; count: number }>;
  overview: { servicesCount: number; bannersCount: number };
  recentAppointments: Appointment[];
}

interface AdminData {
  dashboard: DashboardData | null;
  pets: Pet[];
  services: ServiceItem[];
  appointments: Appointment[];
  users: Array<{
    id: number;
    username: string;
    nickname: string;
    phone: string;
    createdAt: string;
    appointmentCount: number;
  }>;
  banners: Banner[];
  settings: StoreSetting | null;
}

async function request<T>(path: string, options?: RequestInit, token?: string): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(payload.message ?? "请求失败，请稍后再试。");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function formatPrice(price: number): string {
  return `￥${price.toLocaleString("zh-CN")}`;
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function loadSession(): SessionState | null {
  const raw = localStorage.getItem("pet-shop-session");
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as SessionState;
  } catch {
    return null;
  }
}

function getStatusLabel(status: AppointmentStatus): string {
  return {
    PENDING: "待确认",
    CONFIRMED: "已确认",
    COMPLETED: "已完成",
    CANCELLED: "已取消",
  }[status];
}

async function reloadAdminData(
  token: string,
  setAdminData: React.Dispatch<React.SetStateAction<AdminData>>,
) {
  const [dashboard, pets, services, appointments, users, banners, settings] = await Promise.all([
    request<DashboardData>("/api/admin/dashboard", undefined, token),
    request<Pet[]>("/api/admin/pets", undefined, token),
    request<ServiceItem[]>("/api/admin/services", undefined, token),
    request<Appointment[]>("/api/admin/appointments", undefined, token),
    request<AdminData["users"]>("/api/admin/users", undefined, token),
    request<Banner[]>("/api/admin/banners", undefined, token),
    request<StoreSetting>("/api/admin/settings", undefined, token),
  ]);

  setAdminData({ dashboard, pets, services, appointments, users, banners, settings });
}

function App() {
  const [session, setSession] = useState<SessionState | null>(() => loadSession());
  const [homeData, setHomeData] = useState<HomeResponse | null>(null);
  const [memberAppointments, setMemberAppointments] = useState<Appointment[]>([]);
  const [adminData, setAdminData] = useState<AdminData>({
    dashboard: null,
    pets: [],
    services: [],
    appointments: [],
    users: [],
    banners: [],
    settings: null,
  });

  useEffect(() => {
    request<HomeResponse>("/api/public/home").then(setHomeData).catch(console.error);
  }, []);

  useEffect(() => {
    if (!session || session.user.role !== "CUSTOMER") {
      setMemberAppointments([]);
      return;
    }

    request<Appointment[]>("/api/customer/appointments", undefined, session.token)
      .then(setMemberAppointments)
      .catch(() => setMemberAppointments([]));
  }, [session]);

  useEffect(() => {
    if (!session || session.user.role !== "ADMIN") {
      return;
    }

    void reloadAdminData(session.token, setAdminData);
  }, [session]);

  function applySession(nextSession: SessionState | null) {
    setSession(nextSession);
    if (!nextSession) {
      localStorage.removeItem("pet-shop-session");
      return;
    }

    localStorage.setItem("pet-shop-session", JSON.stringify(nextSession));
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Header session={session} onLogout={() => applySession(null)} storeName={homeData?.settings.storeName} />
        <main className="page-shell">
          <Routes>
            <Route path="/" element={<HomePage homeData={homeData} session={session} />} />
            <Route path="/pets" element={<PetsPage />} />
            <Route path="/pets/:id" element={<PetDetailPage session={session} />} />
            <Route path="/services" element={<ServicesPage session={session} settings={homeData?.settings ?? null} />} />
            <Route path="/member" element={<MemberPage session={session} appointments={memberAppointments} onLoggedIn={applySession} />} />
            <Route path="/admin" element={<AdminPage session={session} adminData={adminData} onLoggedIn={applySession} onReload={() => session && reloadAdminData(session.token, setAdminData)} />} />
          </Routes>
        </main>
        <Footer settings={homeData?.settings ?? null} />
      </div>
    </BrowserRouter>
  );
}

function Header({ session, onLogout, storeName }: { session: SessionState | null; onLogout: () => void; storeName?: string }) {
  return (
    <header className="topbar">
      <div className="brand-block">
        <span className="brand-chip">Pet OS</span>
        <div>
          <p className="brand-kicker">宠物店管理系统</p>
          <h1>{storeName ?? "爪印宠物生活馆"}</h1>
        </div>
      </div>
      <nav className="nav-links">
        <NavLink to="/">首页</NavLink>
        <NavLink to="/pets">宠物列表</NavLink>
        <NavLink to="/services">门店服务</NavLink>
        <NavLink to="/member">会员中心</NavLink>
        <NavLink to="/admin">管理后台</NavLink>
      </nav>
      <div className="session-box">
        {session ? (
          <>
            <span>{session.user.nickname}</span>
            <button onClick={onLogout}>退出</button>
          </>
        ) : (
          <span>游客浏览中</span>
        )}
      </div>
    </header>
  );
}

function HomePage({ homeData, session }: { homeData: HomeResponse | null; session: SessionState | null }) {
  const [currentBanner, setCurrentBanner] = useState(0);

  useEffect(() => {
    if (!homeData?.banners.length) {
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentBanner((value) => (value + 1) % homeData.banners.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [homeData?.banners.length]);

  if (!homeData) {
    return <section className="panel loading-panel">首页数据加载中...</section>;
  }

  const banner = homeData.banners[currentBanner] ?? homeData.banners[0];

  return (
    <div className="page-stack">
      <section className="hero-section panel">
        <div className="hero-copy">
          <p className="section-eyebrow">精选萌宠与服务体验</p>
          <h2>{homeData.settings.heroTitle}</h2>
          <p className="hero-summary">{homeData.settings.heroSubtitle}</p>
          <div className="hero-actions">
            <Link className="button-primary" to="/pets">去选宠</Link>
            <Link className="button-secondary" to="/services">查看服务</Link>
          </div>
          <div className="hero-meta">
            <span>营业时间：{homeData.settings.businessHours}</span>
            <span>联系电话：{homeData.settings.phone}</span>
          </div>
        </div>
        <div className="hero-card">
          <img src={banner.imageUrl} alt={banner.title} />
          <div className="hero-card-copy">
            <p>{banner.title}</p>
            <span>{banner.subtitle}</span>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <article className="stat-card"><strong>{homeData.pets.length}</strong><span>推荐宠物</span></article>
        <article className="stat-card"><strong>{homeData.services.length}</strong><span>热门服务</span></article>
        <article className="stat-card"><strong>7 x 12</strong><span>在线咨询时段</span></article>
        <article className="stat-card"><strong>{session ? "已登录" : "游客"}</strong><span>当前访问状态</span></article>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <p className="section-eyebrow">推荐宠物</p>
            <h3>适合新手与家庭用户的热门选择</h3>
          </div>
          <Link to="/pets">查看全部</Link>
        </div>
        <div className="card-grid">
          {homeData.pets.map((pet) => <PetCard key={pet.id} pet={pet} />)}
        </div>
      </section>

      <section className="panel split-panel">
        <div>
          <p className="section-eyebrow">门店服务</p>
          <h3>除了选宠，我们也照顾日常陪伴</h3>
          <p>{homeData.settings.intro}</p>
          <p className="notice-box">{homeData.settings.announcement}</p>
        </div>
        <div className="service-list">
          {homeData.services.map((service) => (
            <article key={service.id} className="service-mini-card">
              <img src={service.coverImage} alt={service.name} />
              <div>
                <strong>{service.name}</strong>
                <p>{service.description}</p>
                <span>{formatPrice(service.price)} / {service.durationMin} 分钟</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function PetsPage() {
  const [filters, setFilters] = useState({ search: "", category: "", priceMin: "", priceMax: "" });
  const deferredSearch = useDeferredValue(filters.search);
  const [data, setData] = useState<{ pets: Pet[]; categories: string[] }>({ pets: [], categories: [] });

  useEffect(() => {
    const query = new URLSearchParams();
    if (deferredSearch) query.set("search", deferredSearch);
    if (filters.category) query.set("category", filters.category);
    if (filters.priceMin) query.set("priceMin", filters.priceMin);
    if (filters.priceMax) query.set("priceMax", filters.priceMax);
    request<{ pets: Pet[]; categories: string[] }>(`/api/public/pets?${query.toString()}`).then(setData).catch(console.error);
  }, [deferredSearch, filters.category, filters.priceMin, filters.priceMax]);

  return (
    <div className="page-stack">
      <section className="panel filter-panel">
        <div>
          <p className="section-eyebrow">宠物列表</p>
          <h2>按品类、预算和关键词快速筛选</h2>
        </div>
        <div className="filters-grid">
          <input value={filters.search} onChange={(event) => setFilters((value) => ({ ...value, search: event.target.value }))} placeholder="搜索品种、名称或描述" />
          <select value={filters.category} onChange={(event) => setFilters((value) => ({ ...value, category: event.target.value }))}>
            <option value="">全部分类</option>
            {data.categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <input value={filters.priceMin} onChange={(event) => setFilters((value) => ({ ...value, priceMin: event.target.value }))} placeholder="最低价格" />
          <input value={filters.priceMax} onChange={(event) => setFilters((value) => ({ ...value, priceMax: event.target.value }))} placeholder="最高价格" />
        </div>
      </section>

      <section className="card-grid">
        {data.pets.map((pet) => <PetCard key={pet.id} pet={pet} />)}
      </section>
    </div>
  );
}

function PetCard({ pet }: { pet: Pet }) {
  return (
    <article className="pet-card">
      <img src={pet.imageUrl} alt={pet.name} />
      <div className="pet-card-body">
        <div className="pet-card-topline"><span>{pet.category}</span><strong>{formatPrice(pet.price)}</strong></div>
        <h3>{pet.name}</h3>
        <p>{pet.breed}</p>
        <div className="tag-row">{pet.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div>
        <Link to={`/pets/${pet.id}`}>查看详情</Link>
      </div>
    </article>
  );
}

function PetDetailPage({ session }: { session: SessionState | null }) {
  const { id } = useParams();
  const [pet, setPet] = useState<Pet | null>(null);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ customerName: session?.user.nickname ?? "", customerPhone: session?.user.phone ?? "", appointmentTime: "", message: "" });

  useEffect(() => {
    if (!id) return;
    request<Pet>(`/api/public/pets/${id}`).then(setPet).catch(console.error);
  }, [id]);

  if (!pet) {
    return <section className="panel loading-panel">宠物详情加载中...</section>;
  }

  const currentPet = pet;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await request("/api/public/appointments", {
        method: "POST",
        body: JSON.stringify({
          userId: session?.user.role === "CUSTOMER" ? session.user.id : undefined,
          petId: currentPet.id,
          serviceType: "购买咨询",
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          appointmentTime: new Date(form.appointmentTime).toISOString(),
          message: form.message,
        }),
      });
      setMessage("预约提交成功，我们会尽快与你联系。");
      setForm((value) => ({ ...value, appointmentTime: "", message: "" }));
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <div className="page-stack">
      <section className="panel detail-layout">
        <div className="detail-gallery">
          <img className="detail-cover" src={pet.imageUrl} alt={pet.name} />
          <div className="detail-thumbs">{pet.gallery.map((image) => <img key={image} src={image} alt={pet.name} />)}</div>
        </div>
        <div className="detail-copy">
          <p className="section-eyebrow">{pet.category}</p>
          <h2>{pet.name}</h2>
          <p className="detail-price">{formatPrice(pet.price)}</p>
          <p>{pet.description}</p>
          <div className="feature-list">
            <span>品种：{pet.breed}</span>
            <span>月龄：{pet.ageMonth} 个月</span>
            <span>性别：{pet.gender || "未填写"}</span>
            <span>疫苗：{pet.isVaccinated ? "已接种" : "待补种"}</span>
          </div>
          <div className="tag-row">{pet.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <p className="section-eyebrow">预约看宠 / 购买咨询</p>
            <h3>留下联系方式，安排到店沟通</h3>
          </div>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <input value={form.customerName} onChange={(event) => setForm((value) => ({ ...value, customerName: event.target.value }))} placeholder="联系人姓名" required />
          <input value={form.customerPhone} onChange={(event) => setForm((value) => ({ ...value, customerPhone: event.target.value }))} placeholder="联系电话" required />
          <input value={form.appointmentTime} onChange={(event) => setForm((value) => ({ ...value, appointmentTime: event.target.value }))} type="datetime-local" required />
          <textarea value={form.message} onChange={(event) => setForm((value) => ({ ...value, message: event.target.value }))} placeholder="想了解的内容，比如性格、喂养建议、到店时间等" />
          <button className="button-primary" type="submit">提交预约</button>
        </form>
        {message ? <p className="feedback-text">{message}</p> : null}
      </section>
    </div>
  );
}

function ServicesPage({ session, settings }: { session: SessionState | null; settings: StoreSetting | null }) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [form, setForm] = useState({ customerName: session?.user.nickname ?? "", customerPhone: session?.user.phone ?? "", serviceId: "", appointmentTime: "", message: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    request<ServiceItem[]>("/api/public/services").then(setServices).catch(console.error);
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selectedService = services.find((item) => item.id === Number(form.serviceId));
    if (!selectedService) {
      setMessage("请先选择一个服务项目。");
      return;
    }

    try {
      await request("/api/public/appointments", {
        method: "POST",
        body: JSON.stringify({
          userId: session?.user.role === "CUSTOMER" ? session.user.id : undefined,
          serviceId: selectedService.id,
          serviceType: selectedService.name,
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          appointmentTime: new Date(form.appointmentTime).toISOString(),
          message: form.message,
        }),
      });
      setMessage("服务预约已提交，门店会尽快确认时段。");
      setForm((value) => ({ ...value, appointmentTime: "", message: "" }));
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <div className="page-stack">
      <section className="panel split-panel">
        <div>
          <p className="section-eyebrow">门店服务介绍</p>
          <h2>美容、寄养与新手养宠支持</h2>
          <p>{settings?.intro ?? "从到店体验到长期照护，我们希望把服务也做得像陪伴一样稳定。"}</p>
          <div className="contact-card">
            <strong>门店信息</strong>
            <span>{settings?.address}</span>
            <span>{settings?.phone}</span>
            <span>{settings?.businessHours}</span>
          </div>
        </div>
        <div className="service-list">
          {services.map((service) => (
            <article key={service.id} className="service-card">
              <img src={service.coverImage} alt={service.name} />
              <div>
                <h3>{service.name}</h3>
                <p>{service.description}</p>
                <span>{formatPrice(service.price)} / {service.durationMin} 分钟</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <p className="section-eyebrow">服务预约</p>
            <h3>在线提交需求，到店即可衔接服务</h3>
          </div>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <input value={form.customerName} onChange={(event) => setForm((value) => ({ ...value, customerName: event.target.value }))} placeholder="联系人姓名" required />
          <input value={form.customerPhone} onChange={(event) => setForm((value) => ({ ...value, customerPhone: event.target.value }))} placeholder="联系电话" required />
          <select value={form.serviceId} onChange={(event) => setForm((value) => ({ ...value, serviceId: event.target.value }))} required>
            <option value="">选择服务项目</option>
            {services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
          </select>
          <input type="datetime-local" value={form.appointmentTime} onChange={(event) => setForm((value) => ({ ...value, appointmentTime: event.target.value }))} required />
          <textarea value={form.message} onChange={(event) => setForm((value) => ({ ...value, message: event.target.value }))} placeholder="请填写宠物情况、体型或特殊需求" />
          <button className="button-primary" type="submit">提交服务预约</button>
        </form>
        {message ? <p className="feedback-text">{message}</p> : null}
      </section>
    </div>
  );
}

function MemberPage({ session, appointments, onLoggedIn }: { session: SessionState | null; appointments: Appointment[]; onLoggedIn: (session: SessionState | null) => void }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "member", password: "Member123" });
  const [message, setMessage] = useState("");

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = await request<SessionState>("/api/auth/login", { method: "POST", body: JSON.stringify(form) });
      onLoggedIn(result);
      setMessage("登录成功，已为你刷新会员预约记录。");
      if (result.user.role === "ADMIN") navigate("/admin");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  if (!session || session.user.role !== "CUSTOMER") {
    return (
      <section className="panel member-layout">
        <div>
          <p className="section-eyebrow">会员登录</p>
          <h2>查看预约记录与到店安排</h2>
          <p>演示账号已经内置，可直接体验会员查询流程。</p>
          <ul className="info-list">
            <li>会员账号：member / Member123</li>
            <li>管理员账号：admin / Admin123</li>
          </ul>
        </div>
        <form className="login-card" onSubmit={handleLogin}>
          <input value={form.username} onChange={(event) => setForm((value) => ({ ...value, username: event.target.value }))} placeholder="用户名" required />
          <input value={form.password} onChange={(event) => setForm((value) => ({ ...value, password: event.target.value }))} type="password" placeholder="密码" required />
          <button className="button-primary" type="submit">登录会员中心</button>
          {message ? <p className="feedback-text">{message}</p> : null}
        </form>
      </section>
    );
  }

  return (
    <div className="page-stack">
      <section className="panel member-layout">
        <div>
          <p className="section-eyebrow">会员中心</p>
          <h2>{session.user.nickname}，欢迎回来</h2>
          <p>这里会展示你的看宠咨询、购买预约和服务记录。</p>
        </div>
        <div className="profile-card">
          <span>用户名：{session.user.username}</span>
          <span>手机号：{session.user.phone}</span>
          <span>角色：普通会员</span>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <p className="section-eyebrow">预约记录</p>
            <h3>最近的到店与服务安排</h3>
          </div>
        </div>
        <div className="appointment-list">
          {appointments.map((appointment) => (
            <article key={appointment.id} className="appointment-card">
              <div>
                <strong>{appointment.serviceType}</strong>
                <p>{formatDateTime(appointment.appointmentTime)}</p>
                <span>{appointment.message || "暂无补充说明"}</span>
              </div>
              <div className={`status-pill status-${appointment.status.toLowerCase()}`}>{getStatusLabel(appointment.status)}</div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function AdminPage({
  session,
  adminData,
  onLoggedIn,
  onReload,
}: {
  session: SessionState | null;
  adminData: AdminData;
  onLoggedIn: (session: SessionState | null) => void;
  onReload: () => void;
}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loginForm, setLoginForm] = useState({ username: "admin", password: "Admin123" });
  const [message, setMessage] = useState("");
  const [petForm, setPetForm] = useState({
    id: 0,
    name: "",
    category: "猫咪",
    breed: "",
    ageMonth: 3,
    price: 0,
    isVaccinated: true,
    description: "",
    imageUrl: "",
    gallery: "",
    gender: "",
    tags: "",
    status: "AVAILABLE" as PetStatus,
  });
  const [serviceForm, setServiceForm] = useState({
    id: 0,
    name: "",
    price: 0,
    durationMin: 30,
    description: "",
    coverImage: "",
  });
  const [bannerForm, setBannerForm] = useState({
    id: 0,
    title: "",
    subtitle: "",
    imageUrl: "",
    linkUrl: "",
    sortOrder: 1,
    isActive: true,
  });
  const [settingsForm, setSettingsForm] = useState<StoreSetting | null>(null);

  useEffect(() => {
    if (adminData.settings) {
      setSettingsForm(adminData.settings);
    }
  }, [adminData.settings]);

  async function handleAdminLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = await request<SessionState>("/api/auth/login", { method: "POST", body: JSON.stringify(loginForm) });
      if (result.user.role !== "ADMIN") {
        setMessage("当前账号不是管理员，请使用管理员账号登录。");
        return;
      }

      onLoggedIn(result);
      setMessage("管理员登录成功。");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  if (!session || session.user.role !== "ADMIN") {
    return (
      <section className="panel member-layout">
        <div>
          <p className="section-eyebrow">管理员入口</p>
          <h2>登录后台管理平台</h2>
          <p>可管理宠物、服务、预约、轮播图与门店基础设置。</p>
        </div>
        <form className="login-card" onSubmit={handleAdminLogin}>
          <input value={loginForm.username} onChange={(event) => setLoginForm((value) => ({ ...value, username: event.target.value }))} placeholder="管理员用户名" required />
          <input value={loginForm.password} onChange={(event) => setLoginForm((value) => ({ ...value, password: event.target.value }))} type="password" placeholder="管理员密码" required />
          <button className="button-primary" type="submit">登录后台</button>
          {message ? <p className="feedback-text">{message}</p> : null}
        </form>
      </section>
    );
  }

  const adminSession = session;

  async function submitPet(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await request(
      petForm.id ? `/api/admin/pets/${petForm.id}` : "/api/admin/pets",
      {
        method: petForm.id ? "PUT" : "POST",
        body: JSON.stringify({
          ...petForm,
          gallery: petForm.gallery.split(",").map((item) => item.trim()).filter(Boolean),
          tags: petForm.tags.split(",").map((item) => item.trim()).filter(Boolean),
        }),
      },
      adminSession.token,
    );
    setPetForm({ id: 0, name: "", category: "猫咪", breed: "", ageMonth: 3, price: 0, isVaccinated: true, description: "", imageUrl: "", gallery: "", gender: "", tags: "", status: "AVAILABLE" });
    onReload();
  }

  async function submitService(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await request(serviceForm.id ? `/api/admin/services/${serviceForm.id}` : "/api/admin/services", { method: serviceForm.id ? "PUT" : "POST", body: JSON.stringify(serviceForm) }, adminSession.token);
    setServiceForm({ id: 0, name: "", price: 0, durationMin: 30, description: "", coverImage: "" });
    onReload();
  }

  async function submitBanner(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await request(bannerForm.id ? `/api/admin/banners/${bannerForm.id}` : "/api/admin/banners", { method: bannerForm.id ? "PUT" : "POST", body: JSON.stringify(bannerForm) }, adminSession.token);
    setBannerForm({ id: 0, title: "", subtitle: "", imageUrl: "", linkUrl: "", sortOrder: 1, isActive: true });
    onReload();
  }

  async function submitSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settingsForm) return;
    await request("/api/admin/settings", { method: "PUT", body: JSON.stringify(settingsForm) }, adminSession.token);
    onReload();
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar panel">
        {["dashboard", "pets", "appointments", "services", "users", "banners", "settings"].map((tab) => (
          <button key={tab} className={activeTab === tab ? "sidebar-tab active" : "sidebar-tab"} onClick={() => setActiveTab(tab)}>
            {{ dashboard: "仪表盘", pets: "宠物管理", appointments: "预约管理", services: "服务管理", users: "用户管理", banners: "内容管理", settings: "系统设置" }[tab]}
          </button>
        ))}
      </aside>

      <section className="admin-content">
        {activeTab === "dashboard" && adminData.dashboard ? (
          <div className="page-stack">
            <section className="stats-grid">
              {adminData.dashboard.cards.map((card) => (
                <article key={card.title} className="stat-card">
                  <strong>{card.value}{card.suffix}</strong>
                  <span>{card.title}</span>
                </article>
              ))}
            </section>
            <section className="panel">
              <div className="section-head"><h3>预约状态统计</h3></div>
              <div className="status-grid">
                {adminData.dashboard.statusStats.map((item) => (
                  <article key={item.status} className="status-box">
                    <strong>{item.count}</strong>
                    <span>{getStatusLabel(item.status)}</span>
                  </article>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {activeTab === "pets" ? (
          <section className="panel admin-panel">
            <div className="section-head"><h3>宠物管理</h3><span>支持新增、编辑、删除和上下架</span></div>
            <form className="form-grid compact-form" onSubmit={submitPet}>
              <input value={petForm.name} onChange={(event) => setPetForm((value) => ({ ...value, name: event.target.value }))} placeholder="名称" required />
              <input value={petForm.category} onChange={(event) => setPetForm((value) => ({ ...value, category: event.target.value }))} placeholder="分类" required />
              <input value={petForm.breed} onChange={(event) => setPetForm((value) => ({ ...value, breed: event.target.value }))} placeholder="品种" required />
              <input type="number" value={petForm.ageMonth} onChange={(event) => setPetForm((value) => ({ ...value, ageMonth: Number(event.target.value) }))} placeholder="月龄" required />
              <input type="number" value={petForm.price} onChange={(event) => setPetForm((value) => ({ ...value, price: Number(event.target.value) }))} placeholder="价格" required />
              <select value={petForm.status} onChange={(event) => setPetForm((value) => ({ ...value, status: event.target.value as PetStatus }))}>
                <option value="AVAILABLE">上架中</option>
                <option value="SOLD">已售出</option>
                <option value="HIDDEN">已下架</option>
              </select>
              <input value={petForm.gender} onChange={(event) => setPetForm((value) => ({ ...value, gender: event.target.value }))} placeholder="性别" />
              <input value={petForm.imageUrl} onChange={(event) => setPetForm((value) => ({ ...value, imageUrl: event.target.value }))} placeholder="主图地址" required />
              <input value={petForm.gallery} onChange={(event) => setPetForm((value) => ({ ...value, gallery: event.target.value }))} placeholder="图集地址，逗号分隔" />
              <input value={petForm.tags} onChange={(event) => setPetForm((value) => ({ ...value, tags: event.target.value }))} placeholder="标签，逗号分隔" />
              <label className="checkbox-field"><input type="checkbox" checked={petForm.isVaccinated} onChange={(event) => setPetForm((value) => ({ ...value, isVaccinated: event.target.checked }))} />已接种疫苗</label>
              <textarea value={petForm.description} onChange={(event) => setPetForm((value) => ({ ...value, description: event.target.value }))} placeholder="描述" required />
              <button className="button-primary" type="submit">{petForm.id ? "保存修改" : "新增宠物"}</button>
            </form>
            <div className="admin-list">
              {adminData.pets.map((pet) => (
                <article key={pet.id} className="admin-item">
                  <div><strong>{pet.name}</strong><p>{pet.breed}</p><span>{formatPrice(pet.price)}</span></div>
                  <div className="item-actions">
                    <button onClick={() => setPetForm({ ...pet, gallery: pet.gallery.join(","), tags: pet.tags.join(",") })}>编辑</button>
                    <button onClick={async () => { await request(`/api/admin/pets/${pet.id}`, { method: "DELETE" }, session.token); onReload(); }}>删除</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === "appointments" ? (
          <section className="panel admin-panel">
            <div className="section-head"><h3>预约管理</h3><span>快速确认或更新处理状态</span></div>
            <div className="admin-list">
              {adminData.appointments.map((appointment) => (
                <article key={appointment.id} className="admin-item vertical">
                  <div><strong>{appointment.customerName}</strong><p>{appointment.serviceType}</p><span>{formatDateTime(appointment.appointmentTime)}</span></div>
                  <div className="item-actions">
                    <select value={appointment.status} onChange={async (event) => { await request(`/api/admin/appointments/${appointment.id}/status`, { method: "PATCH", body: JSON.stringify({ status: event.target.value }) }, session.token); onReload(); }}>
                      <option value="PENDING">待确认</option>
                      <option value="CONFIRMED">已确认</option>
                      <option value="COMPLETED">已完成</option>
                      <option value="CANCELLED">已取消</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === "services" ? (
          <section className="panel admin-panel">
            <div className="section-head"><h3>服务管理</h3><span>维护美容、寄养与咨询项目</span></div>
            <form className="form-grid compact-form" onSubmit={submitService}>
              <input value={serviceForm.name} onChange={(event) => setServiceForm((value) => ({ ...value, name: event.target.value }))} placeholder="服务名称" required />
              <input type="number" value={serviceForm.price} onChange={(event) => setServiceForm((value) => ({ ...value, price: Number(event.target.value) }))} placeholder="价格" required />
              <input type="number" value={serviceForm.durationMin} onChange={(event) => setServiceForm((value) => ({ ...value, durationMin: Number(event.target.value) }))} placeholder="时长" required />
              <input value={serviceForm.coverImage} onChange={(event) => setServiceForm((value) => ({ ...value, coverImage: event.target.value }))} placeholder="封面图地址" required />
              <textarea value={serviceForm.description} onChange={(event) => setServiceForm((value) => ({ ...value, description: event.target.value }))} placeholder="描述" required />
              <button className="button-primary" type="submit">{serviceForm.id ? "保存修改" : "新增服务"}</button>
            </form>
            <div className="admin-list">
              {adminData.services.map((service) => (
                <article key={service.id} className="admin-item">
                  <div><strong>{service.name}</strong><p>{service.description}</p><span>{formatPrice(service.price)}</span></div>
                  <div className="item-actions">
                    <button onClick={() => setServiceForm(service)}>编辑</button>
                    <button onClick={async () => { await request(`/api/admin/services/${service.id}`, { method: "DELETE" }, session.token); onReload(); }}>删除</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === "users" ? (
          <section className="panel admin-panel">
            <div className="section-head"><h3>用户管理</h3><span>查看会员注册与预约活跃度</span></div>
            <div className="admin-list">
              {adminData.users.map((user) => (
                <article key={user.id} className="admin-item">
                  <div><strong>{user.nickname}</strong><p>{user.username}</p><span>{user.phone}</span></div>
                  <div className="mini-metric">{user.appointmentCount} 次预约</div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === "banners" ? (
          <section className="panel admin-panel">
            <div className="section-head"><h3>内容管理</h3><span>维护首页轮播内容</span></div>
            <form className="form-grid compact-form" onSubmit={submitBanner}>
              <input value={bannerForm.title} onChange={(event) => setBannerForm((value) => ({ ...value, title: event.target.value }))} placeholder="标题" required />
              <input value={bannerForm.subtitle} onChange={(event) => setBannerForm((value) => ({ ...value, subtitle: event.target.value }))} placeholder="副标题" required />
              <input value={bannerForm.imageUrl} onChange={(event) => setBannerForm((value) => ({ ...value, imageUrl: event.target.value }))} placeholder="图片地址" required />
              <input value={bannerForm.linkUrl} onChange={(event) => setBannerForm((value) => ({ ...value, linkUrl: event.target.value }))} placeholder="跳转链接" />
              <input type="number" value={bannerForm.sortOrder} onChange={(event) => setBannerForm((value) => ({ ...value, sortOrder: Number(event.target.value) }))} placeholder="排序" required />
              <label className="checkbox-field"><input type="checkbox" checked={bannerForm.isActive} onChange={(event) => setBannerForm((value) => ({ ...value, isActive: event.target.checked }))} />启用轮播</label>
              <button className="button-primary" type="submit">{bannerForm.id ? "保存修改" : "新增轮播"}</button>
            </form>
            <div className="admin-list">
              {adminData.banners.map((banner) => (
                <article key={banner.id} className="admin-item">
                  <div><strong>{banner.title}</strong><p>{banner.subtitle}</p><span>{banner.linkUrl || "无跳转链接"}</span></div>
                  <div className="item-actions">
                    <button onClick={() => setBannerForm(banner)}>编辑</button>
                    <button onClick={async () => { await request(`/api/admin/banners/${banner.id}`, { method: "DELETE" }, session.token); onReload(); }}>删除</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === "settings" && settingsForm ? (
          <section className="panel admin-panel">
            <div className="section-head"><h3>系统设置</h3><span>门店信息、首页文案与公告配置</span></div>
            <form className="form-grid compact-form" onSubmit={submitSettings}>
              <input value={settingsForm.storeName} onChange={(event) => setSettingsForm((value) => value ? { ...value, storeName: event.target.value } : value)} placeholder="店铺名称" required />
              <input value={settingsForm.phone} onChange={(event) => setSettingsForm((value) => value ? { ...value, phone: event.target.value } : value)} placeholder="联系电话" required />
              <input value={settingsForm.businessHours} onChange={(event) => setSettingsForm((value) => value ? { ...value, businessHours: event.target.value } : value)} placeholder="营业时间" required />
              <input value={settingsForm.address} onChange={(event) => setSettingsForm((value) => value ? { ...value, address: event.target.value } : value)} placeholder="门店地址" required />
              <input value={settingsForm.heroTitle} onChange={(event) => setSettingsForm((value) => value ? { ...value, heroTitle: event.target.value } : value)} placeholder="首页主标题" required />
              <input value={settingsForm.heroSubtitle} onChange={(event) => setSettingsForm((value) => value ? { ...value, heroSubtitle: event.target.value } : value)} placeholder="首页副标题" required />
              <textarea value={settingsForm.intro} onChange={(event) => setSettingsForm((value) => value ? { ...value, intro: event.target.value } : value)} placeholder="店铺介绍" required />
              <textarea value={settingsForm.announcement} onChange={(event) => setSettingsForm((value) => value ? { ...value, announcement: event.target.value } : value)} placeholder="公告内容" required />
              <button className="button-primary" type="submit">保存设置</button>
            </form>
          </section>
        ) : null}
      </section>
    </div>
  );
}

function Footer({ settings }: { settings: StoreSetting | null }) {
  return (
    <footer className="site-footer">
      <div>
        <strong>{settings?.storeName ?? "爪印宠物生活馆"}</strong>
        <p>{settings?.intro ?? "让宠物展示、预约和门店后台管理保持在同一套系统里。"}</p>
      </div>
      <div>
        <span>{settings?.address ?? "上海市浦东新区萌宠路 88 号"}</span>
        <span>{settings?.phone ?? "400-820-5200"}</span>
      </div>
    </footer>
  );
}

export default App;
