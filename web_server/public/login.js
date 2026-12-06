// 로그인/회원가입 폼 처리
(function () {
  const form = document.getElementById('authForm');
  if (!form) return;

  const titleEl = document.getElementById('authTitle');
  const subEl = document.getElementById('authSub');
  const usernameField = document.getElementById('usernameField');
  const usernameInput = document.getElementById('username');
  const emailInput = document.getElementById('email');
  const pwInput = document.getElementById('password');
  const submitBtn = document.getElementById('authSubmit');
  const msgEl = document.getElementById('authMsg');
  const switchBtn = document.getElementById('switchMode');
  const switchText = document.getElementById('switchText');

  let mode = 'signin';

  function setMode(next) {
    mode = next;
    const isUp = mode === 'signup';
    titleEl.textContent = isUp ? '회원가입' : '로그인';
    subEl.textContent = isUp ? '새 계정을 만들어 기록을 시작하세요.' : '다시 만나 반가워요. 이어서 기록하세요.';
    usernameField.hidden = !isUp;
    submitBtn.textContent = isUp ? '회원가입' : '로그인';
    switchText.textContent = isUp ? '이미 계정이 있나요?' : '아직 계정이 없나요?';
    switchBtn.textContent = isUp ? '로그인' : '회원가입';
    pwInput.setAttribute('autocomplete', isUp ? 'new-password' : 'current-password');
    msgEl.textContent = '';
    msgEl.className = 'auth-msg';
  }

  function show(msg, ok) {
    msgEl.textContent = msg;
    msgEl.className = 'auth-msg ' + (ok ? 'ok' : 'error');
  }

  switchBtn.addEventListener('click', () => setMode(mode === 'signin' ? 'signup' : 'signin'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = pwInput.value;
    if (!email || !password) return show('이메일과 비밀번호를 입력하세요.', false);
    if (mode === 'signup' && password.length < 8) return show('비밀번호는 8자 이상이어야 합니다.', false);

    submitBtn.disabled = true;
    try {
      if (mode === 'signup') {
        const username = usernameInput.value.trim() || email.split('@')[0];
        await window.authAPI.signUp(email, password, username);
        show('가입 확인 메일을 보냈습니다. 메일을 확인한 뒤 로그인하세요.', true);
        setMode('signin');
      } else {
        await window.authAPI.signIn(email, password);
        window.location.href = 'index.html';
      }
    } catch (err) {
      show(err.message || '오류가 발생했습니다.', false);
    } finally {
      submitBtn.disabled = false;
    }
  });

  // 이미 로그인 상태면 바로 이동
  if (window.authAPI) {
    window.authAPI.getUser().then((u) => { if (u) window.location.href = 'index.html'; });
  }
})();