// 인증 상태 UI + 내 메모(Supabase) 처리
(function () {
  const loginLink = document.getElementById('authLogin');
  const userBox = document.getElementById('authUser');
  const userBtn = document.getElementById('authUserBtn');
  const userName = document.getElementById('authUserName');
  const userAvatar = document.getElementById('authAvatar');
  const userMenu = document.getElementById('authMenu');
  const signOutBtn = document.getElementById('signOutBtn');
  const openNotesBtn = document.getElementById('openNotesBtn');

  const notesModal = document.getElementById('notesModal');
  const notesClose = document.getElementById('notesClose');
  const notesForm = document.getElementById('notesForm');
  const noteTitle = document.getElementById('noteTitle');
  const noteContent = document.getElementById('noteContent');
  const notesList = document.getElementById('notesList');

  function displayName(user) {
    return (user && user.user_metadata && user.user_metadata.username) || (user && user.email) || '내 계정';
  }

  function renderAuth(user) {
    if (user) {
      loginLink.hidden = true;
      userBox.hidden = false;
      userName.textContent = displayName(user);
      userAvatar.textContent = (displayName(user)[0] || 'U').toUpperCase();
    } else {
      loginLink.hidden = false;
      userBox.hidden = true;
      userMenu.hidden = true;
    }
  }

  if (window.authAPI) {
    window.authAPI.getUser().then(renderAuth);
    window.authAPI.onAuthChange((_e, session) => renderAuth(session && session.user));

    userBtn && userBtn.addEventListener('click', () => {
      const open = userMenu.hidden;
      userMenu.hidden = !open;
      userBtn.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && userMenu && !userMenu.hidden) {
        userMenu.hidden = true;
        userBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('click', (e) => {
      if (userMenu && !userMenu.hidden && !userMenu.contains(e.target) && !userBtn.contains(e.target)) {
        userMenu.hidden = true;
        userBtn.setAttribute('aria-expanded', 'false');
      }
    });

    signOutBtn && signOutBtn.addEventListener('click', async () => {
      try { await window.authAPI.signOut(); } catch (e) { /* ignore */ }
      userMenu.hidden = true;
    });

    openNotesBtn && openNotesBtn.addEventListener('click', async () => {
      userMenu.hidden = true;
      openNotes();
    });

    async function openNotes() {
      notesModal.hidden = false;
      notesModal.setAttribute('aria-hidden', 'false');
      notesModal.classList.add('open');
      await loadNotes();
    }
    function closeNotes() {
      notesModal.classList.remove('open');
      notesModal.setAttribute('aria-hidden', 'true');
      notesModal.hidden = true;
    }
    notesClose && notesClose.addEventListener('click', closeNotes);
    notesModal && notesModal.addEventListener('click', (e) => { if (e.target === notesModal) closeNotes(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && notesModal && !notesModal.hidden) closeNotes();
    });

    async function loadNotes() {
      notesList.innerHTML = '<p class="rail-empty">불러오는 중...</p>';
      try {
        const notes = await window.authAPI.listNotes();
        if (!notes.length) { notesList.innerHTML = '<p class="rail-empty">아직 메모가 없습니다.</p>'; return; }
        notesList.innerHTML = '';
        notes.forEach((n) => {
          const item = document.createElement('div');
          item.className = 'note-item';
          item.setAttribute('role', 'listitem');
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'note-del';
          del.setAttribute('aria-label', '삭제');
          del.textContent = '×';
          del.addEventListener('click', async () => {
            try { await window.authAPI.deleteNote(n.id); await loadNotes(); } catch (e) { /* ignore */ }
          });
          const body = document.createElement('div');
          body.className = 'note-body';
          const h = document.createElement('h3');
          h.textContent = n.title;
          const p = document.createElement('p');
          p.textContent = n.content || '';
          const t = document.createElement('time');
          t.textContent = new Date(n.created_at).toLocaleString('ko-KR');
          body.append(h, p, t);
          item.append(del, body);
          notesList.append(item);
        });
      } catch (e) {
        notesList.innerHTML = '<p class="rail-empty">불러오기 실패: ' + (e.message || '') + '</p>';
      }
    }

    notesForm && notesForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = noteTitle.value.trim();
      const content = noteContent.value.trim();
      if (!title) return;
      try {
        await window.authAPI.addNote(title, content);
        noteTitle.value = '';
        noteContent.value = '';
        await loadNotes();
      } catch (err) {
        notesList.insertAdjacentHTML('afterbegin', '<p class="rail-empty">저장 실패: ' + (err.message || '') + '</p>');
      }
    });
  }
})();