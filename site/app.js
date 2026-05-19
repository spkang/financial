const state = {
  resources: [],
  activeId: null,
  category: "全部",
  query: "",
};

const els = {
  search: document.querySelector("#searchInput"),
  filters: document.querySelector("#categoryFilters"),
  list: document.querySelector("#bookList"),
  detail: document.querySelector("#bookDetail"),
  bookCount: document.querySelector("#bookCount"),
  sectionCount: document.querySelector("#sectionCount"),
  resultCount: document.querySelector("#resultCount"),
};

const normalize = (value) => String(value || "").toLowerCase().trim();

async function loadBooks() {
  const [booksResponse, articlesResponse] = await Promise.all([
    fetch("../data/books.json"),
    fetch("../data/articles.json"),
  ]);
  if (!booksResponse.ok) {
    throw new Error(`Unable to load books.json: ${booksResponse.status}`);
  }
  if (!articlesResponse.ok) {
    throw new Error(`Unable to load articles.json: ${articlesResponse.status}`);
  }

  const booksPayload = await booksResponse.json();
  const articlesPayload = await articlesResponse.json();
  const books = (booksPayload.books || []).map((book) => ({
    ...book,
    content_type: "book",
    source_label: book.source_pdf,
    metric_label: book.page_count ? `${book.page_count} 页` : "页数未知",
  }));
  const articles = (articlesPayload.articles || []).map((article) => ({
    ...article,
    source_label: article.source_url,
    metric_label: article.published_at || "日期未知",
  }));

  state.resources = [...books, ...articles];
  state.activeId = state.resources[0]?.id || null;
  render();
}

function filteredBooks() {
  const q = normalize(state.query);
  return state.resources.filter((resource) => {
    const categoryMatch = state.category === "全部" || resource.category === state.category;
    const haystack = normalize([
      resource.title,
      resource.subtitle,
      resource.author,
      resource.category,
      resource.version_note,
      resource.book_summary,
      ...(resource.keywords || []),
      ...(resource.key_ideas || []),
      ...(resource.sections || []).flat(),
    ].join(" "));
    return categoryMatch && (!q || haystack.includes(q));
  });
}

function renderFilters() {
  const categories = ["全部", ...new Set(state.resources.map((resource) => resource.category))];
  els.filters.innerHTML = categories.map((category) => {
    const active = category === state.category ? " is-active" : "";
    return `<button class="chip${active}" type="button" data-category="${category}">${category}</button>`;
  }).join("");
}

function renderList(books) {
  els.resultCount.textContent = `${books.length} results`;
  if (!books.length) {
    els.list.innerHTML = `<div class="empty">没有匹配的书籍。换一个关键词或主题。</div>`;
    return;
  }

  els.list.innerHTML = books.map((book) => {
    const active = book.id === state.activeId ? " is-active" : "";
    const typeLabel = book.content_type === "article" ? "文章" : "书籍";
    return `
      <button class="book-card${active}" type="button" data-book-id="${book.id}">
        <span class="book-meta"><span>${typeLabel}</span><span>${book.category}</span><span>${book.metric_label}</span><span>${book.sections.length} 节</span></span>
        <strong>${book.title}</strong>
        <p>${book.book_summary}</p>
      </button>
    `;
  }).join("");
}

function renderDetail(book) {
  if (!book) {
    els.detail.innerHTML = `<div class="empty">选择一本书查看解读。</div>`;
    return;
  }

  const flags = (book.quality_flags || []).filter((flag) => !flag.startsWith("extract_failed"));
  const summaryTitle = book.content_type === "article" ? "全文摘要" : "全书摘要";
  const sectionTitle = book.content_type === "article" ? "文章小节摘要" : "章节/小节摘要";
  const sourceLine = book.content_type === "article"
    ? `<p><strong>来源：</strong><a href="${book.source_url}">${book.source_host}</a>；发布：${book.published_at || "未知"}；状态：${flags.join("、") || "未记录"}</p>`
    : `<p><strong>来源：</strong>${book.source_pdf}；${book.page_count || "未知"} 页；抽取状态：${flags.join("、") || "未记录"}</p>`;
  els.detail.innerHTML = `
    <div class="detail-title">
      <div>
        <p class="eyebrow">${book.category}</p>
        <h3>${book.title}</h3>
      </div>
      <span class="badge">${book.version_note}</span>
    </div>

    <section class="detail-block">
      <h3>${summaryTitle}</h3>
      <p>${book.book_summary}</p>
    </section>

    <section class="detail-block">
      <h3>核心观点</h3>
      <ul class="idea-list">
        ${book.key_ideas.map((idea) => `<li>${idea}</li>`).join("")}
      </ul>
    </section>

    <section class="detail-block">
      <h3>${sectionTitle}</h3>
      <div class="section-grid">
        ${book.sections.map(([title, summary], index) => `
          <article class="section-card">
            <strong>${String(index + 1).padStart(2, "0")} ${title}</strong>
            <p>${summary}</p>
          </article>
        `).join("")}
      </div>
    </section>

    <section class="detail-block">
      <h3>检索提示</h3>
      <p>${book.reading_path}</p>
      <p><strong>关键词：</strong>${book.keywords.join("、")}</p>
      ${sourceLine}
    </section>
  `;
}

function renderMetrics() {
  els.bookCount.textContent = state.resources.length;
  els.sectionCount.textContent = state.resources.reduce((total, book) => total + book.sections.length, 0);
}

function render() {
  renderFilters();
  renderMetrics();
  const books = filteredBooks();
  if (!books.some((book) => book.id === state.activeId)) {
    state.activeId = books[0]?.id || null;
  }
  renderList(books);
  renderDetail(state.resources.find((book) => book.id === state.activeId));
}

els.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  render();
});

els.filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  render();
});

els.list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-book-id]");
  if (!button) return;
  state.activeId = button.dataset.bookId;
  render();
});

loadBooks().catch((error) => {
  els.detail.innerHTML = `<div class="empty">${error.message}</div>`;
});
