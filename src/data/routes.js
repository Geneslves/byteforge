import { archiveIndex, searchEntries, searchEntriesByCollection, searchFacets } from './content-model.js';

export const routeDefinitions = [
  {
    path: '/logs',
    collection: 'logs',
    kicker: '>_ ~/logs',
    title: 'Field Logs',
    summary: '按时间回看 ByteForge 的工程记录、设计调整和开发复盘。',
    description: '按时间整理站点演进、工程修复、视觉基线和内容系统建设记录。',
  },
  {
    path: '/deployments',
    collection: 'deployments',
    kicker: '>_ ~/deployments',
    title: 'Deployments',
    summary: '查阅项目和服务的发布记录、技术选型与验收基线。',
    description: '汇总已经落地或进入验证期的站点、文档、指标和工程模块。',
  },
  {
    path: '/archive',
    collection: 'archive',
    kicker: '>_ ~/archive',
    title: 'Archive Map',
    summary: '按时间线、分类、系列和标签整理站点内容，让搜索之外也有可浏览的知识地图。',
    description: '这里聚合工程记录、项目索引、知识归档、AI 工作流、代码片段和学术笔记的浏览入口。',
    archive: archiveIndex,
  },
  {
    path: '/search',
    collection: 'all',
    kicker: '>_ /.search',
    title: 'Search Core',
    summary: '搜索站点内容，或按集合、类别、系列和标签筛选。',
    description: '本地索引即时显示匹配项，全文索引加载后补充结果。',
    search: {
      placeholder: '搜索文章、项目或标签',
      emptyText: '未找到匹配内容。',
      filters: searchFacets,
    },
  },
  {
    path: '/dev-ai',
    collection: 'dev-ai',
    kicker: '>_ ~/dev-ai',
    title: 'Dev & AI',
    summary: '开发工具、AI 辅助编程和工作流优化的实践与探索。',
    description: '记录 AI 编程工具、编辑器协作方式和自动化开发流程的实践入口。',
  },
  {
    path: '/snippets',
    collection: 'snippets',
    kicker: '>_ ~/snippets',
    title: 'Snippets',
    summary: '可复用的实现片段、配置约定和工程检查方法。',
    description: '涵盖搜索参数、静态路由检查和首页导航绑定。',
  },
  {
    path: '/academic',
    collection: 'academic',
    kicker: '>_ ~/academic',
    title: 'Academic Notes',
    summary: '论文阅读、光谱建模方法与可复现实验札记。',
    description: '聚合论文线索、方法笔记、实验复盘和文献阅读队列。',
    theme: 'ink',
  },
  {
    path: '/infrastructure',
    collection: 'infrastructure',
    kicker: '>_ ~/infrastructure',
    title: '基础设施',
    summary: '了解 ByteForge 的线上拓扑、发布检查和备份恢复流程。',
    description: '从域名入口追踪到应用和数据库，再核对两套环境如何部署和验收。',
  },
  {
    path: '/toolbox',
    collection: 'toolbox',
    kicker: '>_ ~/toolbox',
    title: '工具箱',
    summary: '查阅发布验收命令，以及本站搜索、归档和订阅的用法。',
    description: '提供可以重复执行的操作步骤。',
  },
  {
    path: '/lab-notes',
    collection: 'lab-notes',
    kicker: '>_ ~/lab-notes',
    title: '实验笔记',
    summary: '打开动效实验记录，阅读流星撞击、画布预算和流畅度测量方法。',
    description: '记录实现选择及其在不同设备上的验证方法。',
  },
  {
    path: '/changelog',
    collection: 'changelog',
    kicker: '>_ ~/changelog',
    title: '更新记录',
    summary: '查看 ByteForge 的页面调整、功能更新和部署节点。',
    description: '按发布记录了解具体变化。',
  },
];

const getRouteEntries = (collection) =>
  collection === 'all' ? searchEntries : searchEntriesByCollection[collection] || [];

const getRouteTags = (entries) =>
  [...new Set(entries.flatMap((entry) => entry.tags || []))].sort((a, b) => a.localeCompare(b));

export const routeData = Object.fromEntries(routeDefinitions.map((definition) => {
  const entries = getRouteEntries(definition.collection);
  const tags = getRouteTags(entries);

  return [
    definition.path,
    {
      ...definition,
      entries,
      stats: {
        entries: entries.length,
        tags: tags.length,
      },
      topTags: tags.slice(0, 6),
    },
  ];
}));
