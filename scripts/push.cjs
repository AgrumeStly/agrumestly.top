/* One-click GitHub push. Uses only Node.js, Git and the site's YAML parser. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const gitExecutable = process.platform === 'win32' ? 'git.exe' : 'git';
// Do not automatically publish local acceptance evidence, logs or private files.
const candidates = ['index.html', 'css', 'js', 'data', 'assets', 'scripts', 'push.cmd', 'netlify.toml', 'README.md', '.gitignore'];

function execute(command, args, inherit = false) {
  const result = spawnSync(command, args, {
    cwd: root, encoding: 'utf8', stdio: inherit ? 'inherit' : 'pipe', windowsHide: true
  });
  if (result.error) throw new Error(`无法运行 ${command}：${result.error.message}`);
  return result;
}
function git(args, inherit = false) {
  const result = execute(gitExecutable, args, inherit);
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `git ${args[0]} 失败，请查看上方提示。`);
  return result.stdout?.trim() || '';
}
const allowed = file => candidates.some(candidate => file === candidate || file.startsWith(`${candidate}/`));
const mapping = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function localized(value, label, required = false) {
  if (value == null && !required) return;
  if (!mapping(value)) throw new Error(`${label} 必须使用 zh/en 结构。`);
  for (const code of ['zh', 'en']) {
    if (value[code] != null && typeof value[code] !== 'string') throw new Error(`${label}.${code} 必须是文字，请用引号包住。`);
  }
  if (required && !['zh', 'en'].some(code => value[code]?.trim())) throw new Error(`${label} 至少填写一种语言。`);
}
function validateContent() {
  const context = {};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(root, 'assets/vendor/js-yaml.min.js'), 'utf8'), context, { timeout: 5000 });
  const data = context.jsyaml.load(fs.readFileSync(path.join(root, 'data/site.yml'), 'utf8'), {
    schema: context.jsyaml.JSON_SCHEMA, filename: 'data/site.yml', maxDepth: 20, maxAliases: 0
  });
  if (!mapping(data) || typeof data.name !== 'string' || !data.name.trim()) throw new Error('data/site.yml：name 不能为空，且必须是文字。');
  if (data.avatar != null && typeof data.avatar !== 'string') throw new Error('avatar 必须是图片路径或空字符串。');
  localized(data.bio, 'bio');
  for (const key of ['links', 'projects']) {
    if (data[key] != null && !Array.isArray(data[key])) throw new Error(`${key} 必须是列表，空列表写成 []。`);
  }
  for (const [index, link] of (data.links || []).entries()) {
    if (!mapping(link) || typeof link.label !== 'string' || !link.label.trim() || typeof link.url !== 'string' || !link.url.trim()) throw new Error(`links 第 ${index + 1} 项需要 label 和 url。`);
  }
  for (const [index, project] of (data.projects || []).entries()) {
    const label = `projects 第 ${index + 1} 项`;
    if (!mapping(project)) throw new Error(`${label} 格式错误。`);
    localized(project.name, `${label} name`, true);
    localized(project.description, `${label} description`);
    if (project.url != null && typeof project.url !== 'string') throw new Error(`${label} url 必须是文字。`);
  }
  console.log(`YAML 检查通过：${(data.projects || []).length} 个项目，${(data.links || []).length} 个链接。`);
}
function validateScripts(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) validateScripts(file);
    else if (/\.(?:js|cjs|mjs)$/.test(entry.name)) {
      const result = execute(process.execPath, ['--check', file]);
      if (result.status !== 0) throw new Error(result.stderr.trim());
    }
  }
}
function timestamp() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  }).format(new Date());
}
function main() {
  const args = process.argv.slice(2);
  let checkOnly = false;
  let message = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--check') checkOnly = true;
    else if (args[i] === '--message' && args[i + 1]?.trim()) message = args[++i];
    else throw new Error('用法：node scripts/push.cjs [--check] [--message "更新说明"]');
  }
  console.log('Agrumestly · 一键推送\n');
  const repositoryRoot = git(['rev-parse', '--show-toplevel']);
  if (fs.realpathSync(repositoryRoot).toLowerCase() !== fs.realpathSync(root).toLowerCase()) throw new Error('脚本必须放在本项目的 scripts 目录中。');
  if (git(['branch', '--show-current']) !== 'main') throw new Error('当前不是 main 分支。请先确认并切换到 main，再运行。');
  git(['remote', 'get-url', 'origin']);
  if (git(['ls-files', '--unmerged'])) throw new Error('存在未解决的合并冲突，请先处理冲突。');
  const staged = git(['diff', '--cached', '--name-only', '-z']).split('\0').filter(Boolean);
  if (staged.some(file => !allowed(file))) throw new Error('暂存区已有本脚本范围外的文件。请先处理这些暂存内容，再运行。');
  validateContent();
  validateScripts(path.join(root, 'js'));
  validateScripts(path.join(root, 'scripts'));
  const paths = candidates.filter(candidate => fs.existsSync(path.join(root, candidate)) || git(['ls-files', '--', candidate]));
  const changes = git(['status', '--short', '--', ...paths]);
  console.log(changes ? `\n本次检查的改动：\n${changes}` : '\n没有新的站点文件改动。');
  if (checkOnly) {
    console.log('\n本地检查通过。检查模式不会暂存、提交、推送或连接远程仓库。');
    return;
  }
  console.log('\n检查 GitHub main 最新状态…');
  git(['fetch', 'origin', 'main'], true);
  const remoteSHA = git(['rev-parse', 'FETCH_HEAD']);
  const ancestor = execute(gitExecutable, ['merge-base', '--is-ancestor', remoteSHA, 'HEAD']);
  if (ancestor.status === 1) throw new Error('远端 main 有尚未同步的提交。请先同步并处理本地改动，再重新运行；脚本不会自动合并或强制覆盖。');
  if (ancestor.status !== 0) throw new Error(ancestor.stderr.trim() || '无法比较本地与远端提交。');
  git(['add', '-A', '--', ...paths]);
  const difference = execute(gitExecutable, ['diff', '--cached', '--quiet']);
  if (difference.status === 1) git(['commit', '-m', message || `Update homepage ${timestamp()}`], true);
  else if (difference.status !== 0) throw new Error(difference.stderr.trim() || '无法检查暂存区。');
  if (git(['rev-parse', 'HEAD']) === remoteSHA) {
    console.log('\n已是最新版本，无需重复推送。');
    return;
  }
  console.log('\n推送到 GitHub…');
  git(['push', 'origin', 'HEAD:refs/heads/main'], true);
  console.log('\n推送成功！Netlify 将自动部署，稍后刷新 https://www.agrumestly.top/');
  console.log('部署状态：https://app.netlify.com/projects/agrumestly-mainpage/deploys');
}
try { main(); }
catch (error) {
  console.error(`\n推送未完成：${error.message}`);
  console.error('检查并修正后可再次运行；已创建的提交会保留，重试会继续推送。');
  process.exitCode = 1;
}
