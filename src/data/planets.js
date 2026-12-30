// 星球配置表 - 添加新功能时优先在 routeData 中建路由，再在这里绑定星球状态。
export const planetRoutes = {
  'Infrastructure': { route: '/infrastructure', state: 'ready', collection: 'infrastructure' },
  'Logs': { route: '/logs', state: 'ready', collection: 'logs' },
  'Dev and AI': { route: '/dev-ai', state: 'ready', collection: 'dev-ai' },
  'Snippets': { route: '/snippets', state: 'ready', collection: 'snippets' },
  'Academic': { route: '/academic', state: 'ready', collection: 'academic' },
  'Deployments': { route: '/deployments', state: 'ready', collection: 'deployments' },
  'Search': { route: '/search', state: 'ready', collection: 'search' },
  'Knowledge Base': { route: '/archive', state: 'ready', collection: 'archive' },
  'Toolbox': { route: '/toolbox', state: 'ready', collection: 'toolbox' },
  'Lab Notes': { route: '/lab-notes', state: 'ready', collection: 'lab-notes' },
  'Changelog': { route: '/changelog', state: 'ready', collection: 'changelog' },
};
