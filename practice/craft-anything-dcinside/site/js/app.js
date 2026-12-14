(function () {
  'use strict';

  var root = document.documentElement;

  function toggleDarkMode(event) {
    if (event) {
      event.preventDefault();
    }
    root.classList.toggle('darkmode');
  }

  var darkToggle = document.getElementById('darkToggle');
  var footerDark = document.getElementById('footerDark');
  if (darkToggle) {
    darkToggle.addEventListener('click', toggleDarkMode);
  }
  if (footerDark) {
    footerDark.addEventListener('click', toggleDarkMode);
  }

  var tabButtons = document.querySelectorAll('.array_tab button');
  Array.prototype.forEach.call(tabButtons, function (button) {
    button.addEventListener('click', function () {
      Array.prototype.forEach.call(tabButtons, function (other) {
        other.classList.remove('on');
      });
      button.classList.add('on');
    });
  });

  var pagingBox = document.getElementById('pagingBox');
  var totalPages = 15;
  var currentPage = 1;

  function renderPaging() {
    var markup = '';
    for (var page = 1; page <= totalPages; page += 1) {
      markup += page === currentPage ? '<em>' + page + '</em>' : '<a href="#">' + page + '</a>';
    }
    markup += '<a href="#" class="page_next">다음</a><a href="#" class="page_end">끝</a>';
    pagingBox.innerHTML = markup;
  }

  if (pagingBox) {
    pagingBox.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (!link) {
        return;
      }
      event.preventDefault();
      var label = link.textContent.trim();
      if (link.classList.contains('page_next')) {
        currentPage = Math.min(currentPage + 1, totalPages);
      } else if (link.classList.contains('page_end')) {
        currentPage = totalPages;
      } else {
        var page = parseInt(label, 10);
        if (isNaN(page)) {
          return;
        }
        currentPage = page;
      }
      renderPaging();
    });
  }
})();
