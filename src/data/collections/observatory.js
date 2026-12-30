const article = (collection, id, date, title, text, tags, body) => ({
  id,
  status: 'published',
  type: 'guide',
  meta: date,
  title,
  text,
  href: `/${collection}/#${id}`,
  tags,
  body,
});

export const infrastructureEntries = [
  article('infrastructure', 'byteforge-production-topology', '2026-12-30',
    'ByteForge 的线上部署拓扑', '从 Cloudflare、Caddy 到应用和数据库，梳理正式站与测试站的请求路径。',
    ['cloudflare', 'caddy', 'postgresql', 'deployment'], [
      '公网请求先到 Cloudflare。根域名永久跳转到 www，保留请求路径和查询参数。正式站与 staging 各有自己的域名，Cloudflare 使用严格模式验证 Caddy 的源站证书。',
      'Caddy 按域名将请求转发给两个独立的应用容器，应用各自连接 PostgreSQL。前端文件、文章入口和 API 都由同一个应用提供。数据库就绪状态通过 /api/health/ready 检查，进程存活由 /api/health/live 表示。',
      '发布时先验收 staging。检查首页、就绪接口、文章深链接以及不存在的路径。正式站切换后重复同一组检查，并确认 staging 仍返回 X-Robots-Tag: noindex。',
    ]),
  article('infrastructure', 'release-and-recovery', '2026-12-30',
    '发布检查与恢复顺序', '记录镜像发布、发布前备份、回滚和数据恢复之间的关系。',
    ['backup', 'rollback', 'docker', 'deployment'], [
      '先保存与 Git 提交对应的镜像引用和发布记录。每个环境应使用独立的配置和数据库。新镜像启动前做数据库备份，发布后核对运行镜像、就绪状态和预期页面。',
      '若页面或应用无法验收，先恢复上一个可用应用版本并复查就绪状态。应用回滚不会自动撤销已运行的数据库变更，涉及数据时要先判断新旧版本是否兼容。',
      '定时备份完成后，可以先用 pg_restore --list 核查归档目录，再在隔离数据库中试恢复。可列出归档与成功恢复是两项独立检查，记录两者的时间和结果。',
    ]),
];

export const toolboxEntries = [
  article('toolbox', 'release-verification-commands', '2026-12-30',
    '站点发布验收命令', '用构建检查、HTTP 状态和缓存响应头快速验证一次发布。',
    ['qa', 'http', 'release'], [
      '在仓库根目录运行 corepack pnpm check，依次验证内容数据、构建、静态路径、浏览器、后端和性能预算。构建后的 dist 目录包含文章页面、搜索索引、RSS 和 sitemap。',
      '上线后可运行 curl -fsS https://www.thebyte.tech/api/health/ready，再用 curl -I 检查首页与根域名跳转。给跳转测试加上路径和查询参数，确认跳转没有丢掉它们。',
      '抽查不存在的路径是否返回 404。带哈希的资源可以长时间缓存，Pagefind 清单和入口需要重新验证，以免页面与索引来自不同发布。',
    ]),
  article('toolbox', 'content-discovery-workflow', '2026-12-30',
    '搜索、归档与 RSS 的用法', '按主题找到文章，分享筛选结果，订阅新增内容。',
    ['search', 'rss', 'archive'], [
      '从内容归档选择分类、系列或标签，可以打开已带筛选条件的搜索页。继续输入关键词，搜索页会更新地址栏，复制当前地址即可分享同一组条件。',
      '从结果打开文章后，可通过栏目的链接返回文章列表。文末标签直接链接到对应搜索条件，适合沿同一主题继续阅读。',
      '订阅阅读器可使用本站的 /rss.xml。RSS 条目指向各文章的固定地址，栏目结构调整后仍可通过文章地址访问。',
    ]),
];

export const labEntries = [
  article('lab-notes', 'meteor-impact-design', '2026-12-30',
    '流星撞击怎样跟上轨迹', '记录流星头部、余辉与冲击波共用同一落点的实现。',
    ['animation', 'canvas', 'reduced-motion'], [
      '为撞击型流星先选取可见的落点，再由起点与落点计算方向和距离。头部沿这条直线行进，抵达后在同一个坐标绘制余辉、冲击环和沿入射方向扩散的碎屑。',
      '绘制使用同一个场景时钟。掉帧时用已经过去的时间计算冲击阶段，因此不会因错过某一帧而丢失事件，也不会把撞击移到下一帧的新位置。',
      '可在桌面和手机上观察落点是否变化、闪光是否跟紧流星。再打开减少动态效果选项，确认页面保持可读且停止流星动画。',
    ]),
  article('lab-notes', 'motion-performance-notes', '2026-12-30',
    '如何衡量首页动效的流畅度', '记录 Canvas 动效、设备像素比、掉帧和输入响应的检查方法。',
    ['performance', 'canvas', 'qa'], [
      '把视觉效果的绘制开销和浏览器帧间隔分开记录。前者衡量绘制代码，后者还受屏幕刷新率、布局、输入与系统负载影响。报告应附上分辨率、测量时段和是否移动设备模拟。',
      '首页限制 Canvas 背板像素比例，用较低分辨率控制高 DPI 屏幕的填充成本。页面隐藏或进入内容路由时停止首页循环，返回后从新的时间基准继续。',
      '验收时同时检查键盘、触屏和减少动态效果模式。帧率数字只能描述测量窗口，阅读入口和焦点是否能正常操作需要单独验证。',
    ]),
];

export const changelogEntries = [
  article('changelog', 'site-content-and-meteor-update', '2026-12-30',
    '轨道撞击与内容栏目完善', '调整首页的流星撞击，开放基础设施、工具箱、实验笔记和更新记录。',
    ['release', 'homepage', 'content'], [
      '首页的轨道继续作为内容导航。主要闪光在流星实际抵达的位置产生，光环和碎屑随时间扩散消退。减少动态效果模式保留导航并关闭撞击动画。',
      '此前没有页面的四颗星球现在对应可浏览的栏目。栏目、搜索和 RSS 使用相同的发布内容，文章可以通过固定地址直接访问。',
      '内容页展示正文、栏目和可访问的主题标签。反馈表单仍留在文章下方，方便随阅读提交问题或补充说明。',
    ]),
  article('changelog', 'hong-kong-cutover', '2026-12-30',
    '正式域名与测试环境上线', '完成 thebyte.tech 的 DNS 切换以及正式站、staging 的 HTTPS 验收。',
    ['release', 'dns', 'tls'], [
      '正式站使用 www.thebyte.tech，测试站使用 staging.thebyte.tech。根域名永久跳转到 www，Cloudflare 对源站启用 Full (strict)。',
      '两套环境分别初始化数据库并启用定时备份。切换时核对了首页、就绪接口、404 响应以及测试站的禁止索引头。',
      '应用镜像与部署配置分别留有 Git 记录。首次部署通过 SSH 完成，GitHub 工作流负责持续集成与镜像发布。',
    ]),
];
