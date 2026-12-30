import { escapeHtml } from './dom.js';

const renderEntry = (entry) => `
  <article class="route-entry" id="${escapeHtml(entry.id)}">
    <code>${escapeHtml(entry.meta)}</code>
    <div>
      <a class="route-entry-title" href="${escapeHtml(entry.href)}">${escapeHtml(entry.title)}</a>
      <span>${escapeHtml(entry.text)}</span>
      ${entry.tags?.length ? `
        <div class="route-tags" aria-label="Tags">
          ${entry.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('')}
        </div>
      ` : ''}
    </div>
  </article>
`;

export const renderEntries = (entries, emptyText = 'No entries.') => {
  if (!entries.length) return `<p class="route-empty">${escapeHtml(emptyText)}</p>`;

  return `
    <div class="route-list" data-route-list>
      ${entries.map(renderEntry).join('')}
    </div>
  `;
};

export const renderDocumentDetail = (document, sourcePath, { interactive = true } = {}) => {
  const tagList = document.tags || [];

  return `
    <article class="document-view" data-document-view data-pagefind-body>
      <div class="route-kicker">
        <span>>_ ~/documents/${escapeHtml(document.id)}</span>
        ${interactive
          ? '<button class="route-back" type="button" data-back-button>← 返回上一页</button>'
          : '<a class="route-back" href="/">← 首页</a>'}
      </div>
      <h1 class="route-title document-title" data-pagefind-meta="title">${escapeHtml(document.title)}</h1>
      <div class="route-meta document-meta" data-route-meta>
        <a href="${escapeHtml(sourcePath)}" data-pagefind-filter="collection[data-collection]" data-collection="${escapeHtml(document.collection)}">${escapeHtml(document.collectionLabel)}</a>
        <span data-pagefind-filter="category">${escapeHtml(document.category)}</span>
        <span data-pagefind-filter="series">${escapeHtml(document.series)}</span>
        <time datetime="${escapeHtml(document.publishedAt)}">${escapeHtml(document.publishedAt)}</time>
      </div>
      <p class="route-summary document-summary">${escapeHtml(document.summary)}</p>
      <div class="document-body">
        ${document.body.split(/\n\n+/).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
      </div>
      <div class="route-tags document-tags" aria-label="文章标签">
        ${tagList.map((tag) => `<a href="/search/?${escapeHtml(new URLSearchParams({ tag }).toString())}" data-pagefind-filter="tag">${escapeHtml(tag)}</a>`).join('')}
      </div>
      <div class="document-actions">
        <a class="route-back" href="${escapeHtml(sourcePath)}">浏览${escapeHtml(document.collectionLabel)}</a>
        <a class="route-back" href="/rss.xml">RSS 订阅</a>
      </div>

      ${interactive ? `<div class="document-feedback" data-pagefind-ignore>
        <h2>文章反馈</h2>
        <form data-feedback-form>
          <textarea
            aria-label="反馈内容"
            placeholder="觉得这篇文章怎么样？有什么建议或问题？（2-1000 字符）"
            minlength="2"
            maxlength="1000"
            rows="4"
            required
          ></textarea>
          <div class="feedback-actions">
            <button type="submit">提交反馈</button>
            <span data-status role="status"></span>
          </div>
        </form>
      </div>` : ''}
    </article>
  `;
};

const renderRouteMeta = (config) => {
  const stats = config.stats || { entries: config.entries.length, tags: 0 };

  return `
    <div class="route-meta" data-route-meta>
      <span>${escapeHtml(config.collection)} collection</span>
      <span>${escapeHtml(stats.entries)} entries</span>
      <span>${escapeHtml(stats.tags)} tags</span>
    </div>
  `;
};

const renderFilterButton = (filter, option, isActive = false) => `
  <button
    class="route-filter-chip${isActive ? ' is-active' : ''}"
    type="button"
    data-filter-button="${escapeHtml(filter)}"
    data-filter-value="${escapeHtml(option.id)}"
    aria-pressed="${isActive ? 'true' : 'false'}"
  >${escapeHtml(option.label)}</button>
`;

const renderFilterSelect = (filter, label, options) => `
  <label class="route-filter-select">
    <span>${escapeHtml(label)}</span>
    <select data-filter-select="${escapeHtml(filter)}">
      <option value="">all ${escapeHtml(label)}</option>
      ${options.map((option) => `<option value="${escapeHtml(option.id)}">${escapeHtml(option.label)}</option>`).join('')}
    </select>
  </label>
`;

const renderSearchControls = (searchConfig) => {
  const filters = searchConfig.filters;
  if (!filters) {
    return `<input class="route-search" data-route-search type="search" placeholder="${escapeHtml(searchConfig.placeholder)}" aria-label="Search ByteForge" />`;
  }

  return `
    <div class="route-search-controls" data-search-filters>
      <input class="route-search" data-route-search type="search" placeholder="${escapeHtml(searchConfig.placeholder)}" aria-label="Search ByteForge" />
      <div class="route-filter-group" aria-label="collection filter">
        <span>collection</span>
        <div class="route-filter-tabs">
          ${filters.collections.map((option) => renderFilterButton('collection', option, option.id === 'all')).join('')}
        </div>
      </div>
      <div class="route-filter-row">
        ${renderFilterSelect('category', 'category', filters.categories)}
        ${renderFilterSelect('series', 'series', filters.series)}
      </div>
      <details class="route-tag-filter">
        <summary>标签<span data-active-tag></span></summary>
        <div class="route-filter-tabs">
          ${filters.tags.map((option) => renderFilterButton('tag', option)).join('')}
        </div>
      </details>
    </div>
  `;
};

const renderArchiveGroup = (title, groups, filter = title) => `
  <section class="archive-group">
    <h2>${escapeHtml(title)}</h2>
    <div class="archive-chip-grid">
      ${groups.map((group) => `
        <a href="/search/?${escapeHtml(new URLSearchParams({ [filter]: group.label }).toString())}" class="archive-chip">
          <span>${escapeHtml(group.label)}</span>
          <code>${escapeHtml(group.count)}</code>
        </a>
      `).join('')}
    </div>
  </section>
`;

const renderArchiveIndex = (archive) => {
  if (!archive) return '';

  return `
    <div class="archive-index" data-archive-index>
      ${renderArchiveGroup('timeline', archive.timeline, 'q')}
      ${renderArchiveGroup('category', archive.categories)}
      ${renderArchiveGroup('series', archive.series)}
      ${renderArchiveGroup('tag', archive.tags.slice(0, 18))}
    </div>
  `;
};

export const renderCollectionRoute = (config) => `
  <header class="route-heading">
    <div class="route-kicker">
      <span>${escapeHtml(config.kicker)}</span>
      <a href="/" class="route-back">← 首页</a>
    </div>
    <h1 class="route-title">${escapeHtml(config.title)}</h1>
    ${config.search ? '' : renderRouteMeta(config)}
    <p class="route-summary">${escapeHtml(config.summary)}</p>
    ${config.search ? '' : `<p class="route-description">${escapeHtml(config.description)}</p>`}
  </header>
  ${config.search ? renderSearchControls(config.search) : ''}
  ${config.search ? '<p class="route-result-count" data-search-count role="status"></p>' : ''}
  ${config.archive ? renderArchiveIndex(config.archive) : ''}
  ${renderEntries(config.entries, config.search?.emptyText)}
`;
