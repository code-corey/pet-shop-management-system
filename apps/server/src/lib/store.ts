import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSeedDatabase } from "./seed-data.js";
import type { DatabaseSchema } from "../types.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultDatabaseFile = path.resolve(currentDir, "../../data/database.json");
const databaseFile = path.resolve(
  currentDir,
  "../../",
  process.env.DATABASE_FILE ?? "./data/database.json",
);

let databaseCache: DatabaseSchema | null = null;
let writeQueue = Promise.resolve();

/**
 * 深拷贝数据库对象，避免路由层误改缓存内容。
 * @param value 原始数据库对象。
 * @returns 克隆后的对象。
 */
function cloneDatabase(value: DatabaseSchema): DatabaseSchema {
  return JSON.parse(JSON.stringify(value)) as DatabaseSchema;
}

/**
 * 将数据库内容写入磁盘文件。
 * @param database 当前数据库对象。
 */
async function persistDatabase(database: DatabaseSchema): Promise<void> {
  const targetFile = process.env.DATABASE_FILE ? databaseFile : defaultDatabaseFile;
  await mkdir(path.dirname(targetFile), { recursive: true });
  await writeFile(targetFile, JSON.stringify(database, null, 2), "utf8");
}

/**
 * 初始化本地数据库文件，不存在时自动写入演示数据。
 * @param force 是否强制重建数据库。
 */
export async function initDatabase(force = false): Promise<void> {
  const targetFile = process.env.DATABASE_FILE ? databaseFile : defaultDatabaseFile;

  if (force) {
    await rm(targetFile, { force: true });
    databaseCache = null;
  }

  if (databaseCache) {
    return;
  }

  try {
    const content = await readFile(targetFile, "utf8");
    databaseCache = JSON.parse(content) as DatabaseSchema;
  } catch {
    databaseCache = await createSeedDatabase();
    await persistDatabase(databaseCache);
  }
}

/**
 * 读取当前数据库快照。
 * @returns 数据库克隆对象。
 */
export async function readDatabase(): Promise<DatabaseSchema> {
  await initDatabase();
  return cloneDatabase(databaseCache!);
}

/**
 * 在单线程队列中修改数据库并持久化。
 * @param mutator 对数据库的修改函数。
 * @returns 修改函数的返回值。
 */
export async function mutateDatabase<T>(
  mutator: (database: DatabaseSchema) => T | Promise<T>,
): Promise<T> {
  await initDatabase();

  const job = writeQueue.then(async () => {
    const result = await mutator(databaseCache!);
    await persistDatabase(databaseCache!);
    return result;
  });

  writeQueue = job.then(
    () => undefined,
    () => undefined,
  );

  return job;
}
