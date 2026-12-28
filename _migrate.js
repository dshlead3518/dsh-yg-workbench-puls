import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const OLD = join(homedir(), '.dsh', 'workbench', 'data.json');
const NEW = join(homedir(), '.dsh', 'workbench-plus', 'data.json');

async function main() {
  let oldData = null;
  try {
    oldData = JSON.parse(await readFile(OLD, 'utf8'));
    console.log('[migrate] 旧数据读取成功:', OLD);
  } catch (e) {
    console.log('[migrate] 旧数据不存在或损坏，按空库初始化:', e.message);
  }
  const base = {
    projects: Array.isArray(oldData?.projects) ? oldData.projects : [],
    tasks: Array.isArray(oldData?.tasks) ? oldData.tasks : [],
    todos: Array.isArray(oldData?.todos) ? oldData.todos : [],
    notes: Array.isArray(oldData?.notes) ? oldData.notes : [],
  };
  await mkdir(join(homedir(), '.dsh', 'workbench-plus'), { recursive: true });
  await writeFile(NEW, JSON.stringify(base, null, 2), 'utf8');
  console.log('[migrate] 迁移完成 ->', NEW);
  console.log('[migrate] projects=' + base.projects.length + ' tasks=' + base.tasks.length + ' todos=' + base.todos.length + ' notes=' + base.notes.length);
}
main().catch((e) => { console.error('[migrate] 失败:', e); process.exit(1); });