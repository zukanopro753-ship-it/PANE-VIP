document.addEventListener('DOMContentLoaded', () => {
  const keyInput = document.getElementById('key-input');
  const btnValidate = document.getElementById('btn-validate');
  const logBox = document.getElementById('log');

  const menu = document.getElementById('menu');
  const keyStatusSpan = document.getElementById('key-status');
  const countdownSpan = document.getElementById('countdown');
  const btnLogout = document.getElementById('btn-logout');
  const openGameBtn = document.getElementById('open-game');
  const funcItems = document.querySelectorAll('.func-item');

  let countdownInterval = null;

  // Blacklist key (khóa key khi đăng xuất)
  let blacklistKeys = JSON.parse(localStorage.getItem('blacklistKeys') || '[]');

  function log(message) {
    const now = new Date();
    const time = now.toLocaleTimeString();
    logBox.textContent = `[${time}] ${message}\n` + logBox.textContent;
  }

  function isBlacklisted(key) {
    return blacklistKeys.includes(key);
  }

  function addBlacklist(key) {
    if (!blacklistKeys.includes(key)) {
      blacklistKeys.push(key);
      localStorage.setItem('blacklistKeys', JSON.stringify(blacklistKeys));
      log(`Khóa key: ${key}`);
    }
  }

  function validateKeyFormat(key) {
    if (!key || typeof key !== 'string') return false;
    if (!key.startsWith('Phong-')) return false;
    return true;
  }

  function parseKeyDuration(key) {
    // Ví dụ key: Phong-1phút, Phong-24h, Phong-2ngày, Phong-1tháng, Phong-1năm
    // Trả về ms
    const durationPart = key.slice(6).toLowerCase().trim();

    if (durationPart.endsWith('phút')) {
      let num = parseInt(durationPart.replace('phút', '').trim());
      if (!num || num <= 0) return 0;
      return num * 60 * 1000;
    } else if (durationPart.endsWith('h')) {
      let num = parseInt(durationPart.replace('h', '').trim());
      if (!num || num <= 0) return 0;
      return num * 3600 * 1000;
    } else if (durationPart.endsWith('ngày')) {
      let num = parseInt(durationPart.replace('ngày', '').trim());
      if (!num || num <= 0) return 0;
      return num * 24 * 3600 * 1000;
    } else if (durationPart.endsWith('tháng')) {
      let num = parseInt(durationPart.replace('tháng', '').trim());
      if (!num || num <= 0) return 0;
      return num * 30 * 24 * 3600 * 1000;
    } else if (durationPart.endsWith('năm')) {
      let num = parseInt(durationPart.replace('năm', '').trim());
      if (!num || num <= 0) return 0;
      return num * 365 * 24 * 3600 * 1000;
    }
    return 0;
  }

  function saveKey(key, expireTimestamp) {
    localStorage.setItem('app_key', key);
    localStorage.setItem('app_expire', expireTimestamp);
  }

  function clearKey() {
    localStorage.removeItem('app_key');
    localStorage.removeItem('app_expire');
    funcItems.forEach(el => el.classList.remove('active'));
  }

  function isKeyValid() {
    const key = localStorage.getItem('app_key');
    const expire = parseInt(localStorage.getItem('app_expire'), 10);
    if (!key || !expire) return false;
    return Date.now() < expire;
  }

  function updateStatusOnline() {
    keyStatusSpan.textContent = 'ONLINE';
    keyStatusSpan.style.color = 'green';
  }

  function updateStatusOffline() {
    keyStatusSpan.textContent = 'OFFLINE';
    keyStatusSpan.style.color = 'red';
  }

  function formatTime(ms) {
    if (ms <= 0) return '00:00:00';
    let totalSeconds = Math.floor(ms / 1000);
    let h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    let m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    let s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
      const expire = parseInt(localStorage.getItem('app_expire'), 10);
      const now = Date.now();
      let remain = expire - now;
      if (remain <= 0) {
        clearInterval(countdownInterval);
        log('⏰ Key đã hết hạn, tự động đăng xuất');
        alert('Key đã hết hạn, vui lòng mua key mới liên hệ admin!');
        addBlacklist(localStorage.getItem('app_key'));
        clearKey();
        menu.style.display = 'none';
        updateStatusOffline();
        countdownSpan.textContent = '--:--:--';
        keyInput.value = '';
        keyInput.disabled = false;
        btnValidate.disabled = false;
        return;
      }
      countdownSpan.textContent = formatTime(remain);
    }, 1000);
  }

  function enableMenu() {
    menu.style.display = 'block';
    updateStatusOnline();
    startCountdown();
  }

  function disableMenu() {
    menu.style.display = 'none';
    updateStatusOffline();
    if (countdownInterval) clearInterval(countdownInterval);
    countdownSpan.textContent = '--:--:--';
  }

  function toggleFunction(funcEl) {
    if (!isKeyValid()) {
      alert('Key không hợp lệ, không thể bật chức năng!');
      return;
    }
    funcEl.classList.toggle('active');
    const state = funcEl.classList.contains('active') ? 'Bật' : 'Tắt';
    log(`${state} chức năng ${funcEl.textContent}`);
  }

  btnValidate.addEventListener('click', () => {
    const key = keyInput.value.trim();
    if (!key) {
      alert('Vui lòng nhập key!');
      return;
    }
    if (!validateKeyFormat(key)) {
      alert('Key sai định dạng. Phải bắt đầu bằng "Phong-"');
      return;
    }
    if (isBlacklisted(key)) {
      alert('Key này đã bị khóa, vui lòng liên hệ admin để mua key mới!');
      return;
    }

    const durationMs = parseKeyDuration(key);
    if (durationMs <= 0) {
      alert('Thời gian key không hợp lệ hoặc không hỗ trợ định dạng.');
      return;
    }

    const expireTimestamp = Date.now() + durationMs;
    saveKey(key, expireTimestamp);
    enableMenu();
    log(`✅ Key hợp lệ: ${key}`);
    keyInput.disabled = true;
    btnValidate.disabled = true;
  });

  btnLogout.addEventListener('click', () => {
    if (confirm('Bạn có chắc chắn muốn đăng xuất key? Key sẽ bị khóa và không thể đăng nhập lại.')) {
      const key = localStorage.getItem('app_key');
      if (key) addBlacklist(key);
      clearKey();
      disableMenu();
      keyInput.disabled = false;
      btnValidate.disabled = false;
      keyInput.value = '';
      log('🔴 Đã đăng xuất key và khóa key đó.');
    }
  });

  funcItems.forEach(funcEl => {
    funcEl.addEventListener('click', () => {
      toggleFunction(funcEl);
    });
  });

  openGameBtn.addEventListener('click', () => {
    window.location.href = "freefire://";
  });

  // Khi load trang, kiểm tra key nếu còn hạn tự động mở menu
  if (isKeyValid()) {
    enableMenu();
    keyInput.disabled = true;
    btnValidate.disabled = true;
    log('Tự động đăng nhập key còn hạn.');
  } else {
    disableMenu();
    keyInput.disabled = false;
    btnValidate.disabled = false;
    log('Chưa có key hợp lệ, vui lòng nhập key.');
  }
});