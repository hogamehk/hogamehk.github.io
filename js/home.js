// ========== 首頁初始化 ==========
async function initHomepage() {
  try {
    // 同時載入 cards.json 與 games.json（結構需一致）
    const [cardsRes, gamesRes, carouselRes] = await Promise.all([
      fetch('data/cards.json'),
      fetch('data/games.json'),
      fetch('data/carousel.json')
    ]);

    if (!cardsRes.ok || !gamesRes.ok || !carouselRes.ok) {
      console.warn('某些 JSON 檔案載入失敗，但繼續執行');
    }

    // 解析 JSON，若失敗則設為空陣列（避免整個崩潰）
    const cards = cardsRes.ok ? await cardsRes.json() : [];
    const games = gamesRes.ok ? await gamesRes.json() : [];
    const carouselItems = carouselRes.ok ? await carouselRes.json() : [];

    // 合併所有商品（順序：點卡在前，遊戲在後）
    const allSearchItems = [...cards, ...games];

    // 初始化功能
    setupSearch(allSearchItems);
    renderCarousel(carouselItems);
  } catch (error) {
    console.error('首頁初始化發生錯誤:', error);
  }
}

// ========== 搜尋功能 ==========
function normalizeSearchText(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, '');
}

function setupSearch(items) {
  const searchInput = document.querySelector('.search-input');
  const searchDropdown = document.getElementById('searchDropdown');
  if (!searchInput || !searchDropdown) return;

  // 點擊外部關閉下拉
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
      searchDropdown.classList.remove('show');
    }
  });

  // 輸入搜尋
  searchInput.addEventListener('input', () => {
    const keyword = normalizeSearchText(searchInput.value);
    if (keyword === '') {
      searchDropdown.classList.remove('show');
      return;
    }

    const filtered = items.filter(item =>
      (typeof item.name === 'string' && normalizeSearchText(item.name).includes(keyword)) ||
      (typeof item.desc === 'string' && normalizeSearchText(item.desc).includes(keyword))
    );

    if (filtered.length > 0) {
      searchDropdown.innerHTML = filtered
        .map(item => `<a href="${item.link}" class="search-result-item">${item.name}</a>`)
        .join('');
    } else {
      searchDropdown.innerHTML = '<div class="search-result-item" style="color:#999;text-align:center;">無相關商品</div>';
    }
    searchDropdown.classList.add('show');
  });

  // Enter 鍵跳轉
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const firstLink = searchDropdown.querySelector('a.search-result-item');
      if (firstLink) {
        window.location.href = firstLink.href;
      }
    }
  });
}

// ========== 輪播圖（支援 2 或 3 張，亦可顯示其他張數） ==========
function renderCarousel(images) {
  const inner = document.getElementById('carouselInner');
  const indicators = document.getElementById('carouselIndicators');
  if (!inner || !indicators) return;

  const slides = (Array.isArray(images) ? images : [])
    .filter(img => img && img.imageUrl)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (slides.length === 0) {
    inner.innerHTML = '';
    indicators.innerHTML = '';
    return;
  }

  inner.innerHTML = slides.map((img, i) =>
    `<div class="carousel-item${i === 0 ? ' active' : ''}">
      <img src="${img.imageUrl}" alt="${img.alt || ''}" loading="${i === 0 ? 'eager' : 'lazy'}">
    </div>`
  ).join('');

  indicators.innerHTML = slides.map((_, i) =>
    `<button type="button" class="carousel-indicator${i === 0 ? ' active' : ''}" aria-label="第 ${i + 1} 張輪播圖"></button>`
  ).join('');

  const items = inner.querySelectorAll('.carousel-item');
  const dots = indicators.querySelectorAll('.carousel-indicator');
  const totalSlides = items.length;

  inner.style.width = (totalSlides * 100) + '%';
  items.forEach(item => {
    const basis = (100 / totalSlides) + '%';
    item.style.flex = '0 0 ' + basis;
    item.style.width = basis;
  });

  items.forEach(item => {
    const image = item.querySelector('img');
    if (!image) return;
    image.addEventListener('error', () => {
      item.hidden = true;
    });
  });

  let currentIndex = 0;
  let slideTimer = null;

  function showSlide(index) {
    currentIndex = (index + totalSlides) % totalSlides;
    inner.style.transform = `translateX(-${(currentIndex * 100) / totalSlides}%)`;
    items.forEach((item, i) => item.classList.toggle('active', i === currentIndex));
    dots.forEach((dot, i) => dot.classList.toggle('active', i === currentIndex));
  }

  function startAutoPlay() {
    stopAutoPlay();
    if (totalSlides < 2) return;
    slideTimer = setInterval(() => {
      showSlide(currentIndex + 1);
    }, 5000);
  }

  function stopAutoPlay() {
    if (slideTimer) {
      clearInterval(slideTimer);
      slideTimer = null;
    }
  }

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      showSlide(i);
      startAutoPlay();
    });
  });

  showSlide(0);
  startAutoPlay();
}

// ========== 啟動 ==========

document.addEventListener('DOMContentLoaded', initHomepage);
