import { initDatabase } from "../lib/store.js";

/**
 * 重新生成本地演示数据库。
 */
async function main() {
  await initDatabase(true);
  console.log("本地数据库初始化完成。");
  console.log("管理员账号：admin / Admin123");
  console.log("会员账号：member / Member123");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
