const state = {
  books: [],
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
  const response = await fetch("../data/books.json");
  if (!response.ok) {
    throw new Error(`Unable to load books.json: ${response.status}`);
  }
  const payload = await response.json();
  state.books = payload.books || [];
  state.activeId = state.books[0]?.id || null;
  render();
}

function filteredBooks() {
  const q = normalize(state.query);
  return state.books.filter((book) => {
    const categoryMatch = state.category === "全部" || book.category === state.category;
    const haystack = normalize([
      book.title,
      book.category,
      book.version_note,
      book.book_summary,
      ...(book.keywords || []),
      ...(book.key_ideas || []),
      ...(book.sections || []).flat(),
    ].join(" "));
    return categoryMatch && (!q || haystack.includes(q));
  });
}

function renderFilters() {
  const categories = ["全部", ...new Set(state.books.map((book) => book.category))];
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
    const pages = book.page_count ? `${book.page_count} 页` : "页数未知";
    return `
      <button class="book-card${active}" type="button" data-book-id="${book.id}">
        <span class="book-meta"><span>${book.category}</span><span>${pages}</span><span>${book.sections.length} 节</span></span>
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
  els.detail.innerHTML = `
    <div class="detail-title">
      <div>
        <p class="eyebrow">${book.category}</p>
        <h3>${book.title}</h3>
      </div>
      <span class="badge">${book.version_note}</span>
    </div>

    <section class="detail-block">
      <h3>全书摘要</h3>
      <p>${book.book_summary}</p>
    </section>

    <section class="detail-block">
      <h3>核心观点</h3>
      <ul class="idea-list">
        ${book.key_ideas.map((idea) => `<li>${idea}</li>`).join("")}
      </ul>
    </section>

    <section class="detail-block">
      <h3>章节/小节摘要</h3>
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
      <p><strong>来源：</strong>${book.source_pdf}；${book.page_count || "未知"} 页；抽取状态：${flags.join("、") || "未记录"}</p>
    </section>
  `;
}

function renderMetrics() {
  els.bookCount.textContent = state.books.length;
  els.sectionCount.textContent = state.books.reduce((total, book) => total + book.sections.length, 0);
}

function render() {
  renderFilters();
  renderMetrics();
  const books = filteredBooks();
  if (!books.some((book) => book.id === state.activeId)) {
    state.activeId = books[0]?.id || null;
  }
  renderList(books);
  renderDetail(state.books.find((book) => book.id === state.activeId));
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
