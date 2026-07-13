(function () {
  const AUTH_USER_KEY = 'shopvista-current-user';
  const USERS_KEY = 'shopvista-users';
  const OTP_KEY = 'shopvista-auth-otp';
  const ORDER_STATUSES = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];
  let authModal = null;
  let activeTab = 'login';
  let pendingOtp = '';

  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch (error) {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function getCurrentUser() {
    try {
      const value = localStorage.getItem(AUTH_USER_KEY);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      return null;
    }
  }

  function setCurrentUser(user) {
    if (user) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
    renderAuthButtons();
  }

  function logoutUser() {
    setCurrentUser(null);
    showAuthMessage('You have been logged out.', 'success');
    if (authModal) {
      closeAuthModal();
    }
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function isMobile(value) {
    return /^\d{10}$/.test(value);
  }

  function generateOtp() {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    sessionStorage.setItem(OTP_KEY, otp);
    pendingOtp = otp;
    return otp;
  }

  function showAuthMessage(message, type = 'info') {
    const messageEl = document.getElementById('authMessage');
    if (!messageEl) return;
    messageEl.textContent = message;
    messageEl.className = `auth-message ${type}`;
  }

  function renderAuthButtons() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    let actions = document.querySelector('.auth-actions');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'auth-actions';
      const cartButton = navbar.querySelector('.cart-btn');
      if (cartButton) {
        navbar.insertBefore(actions, cartButton);
      } else {
        navbar.appendChild(actions);
      }
    }

    const user = getCurrentUser();
    actions.innerHTML = user
      ? `
        <button class="btn secondary" type="button" data-auth-profile>Profile</button>
        <button class="btn secondary" type="button" data-auth-logout>Logout</button>
      `
      : `
        <button class="btn secondary" type="button" data-auth-open="login">Login</button>
        <button class="btn secondary" type="button" data-auth-open="signup">Sign Up</button>
      `;
  }

  function ensureAuthModal() {
    if (authModal) return authModal;

    authModal = document.createElement('div');
    authModal.className = 'auth-modal-overlay';
    authModal.id = 'authModalOverlay';
    authModal.setAttribute('aria-hidden', 'true');
    authModal.innerHTML = `
      <div class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="authModalTitle">
        <button type="button" class="auth-modal-close" id="authModalClose" aria-label="Close">×</button>
        <h3 id="authModalTitle">Login</h3>
        <div class="auth-tabs">
          <button type="button" class="auth-tab active" data-auth-tab="login">Login</button>
          <button type="button" class="auth-tab" data-auth-tab="signup">Sign Up</button>
          <button type="button" class="auth-tab" data-auth-tab="forgot">Forgot Password</button>
        </div>

        <div class="auth-tab-pane active" data-auth-pane="login">
          <form id="loginForm" class="auth-form">
            <label>
              Mobile Number or Email
              <input id="authIdentifier" name="identifier" placeholder="Enter mobile or email" required />
            </label>
            <label>
              Password or OTP
              <input id="authPassword" name="password" placeholder="Enter password or OTP" required />
            </label>
            <div class="auth-row">
              <button type="button" class="btn secondary" data-send-otp>Send OTP</button>
              <button type="submit" class="btn primary">Login</button>
            </div>
          </form>
        </div>

        <div class="auth-tab-pane" data-auth-pane="signup">
          <form id="signupForm" class="auth-form">
            <label>
              Full Name
              <input name="name" placeholder="Enter your name" required />
            </label>
            <label>
              Email Address
              <input type="email" name="email" placeholder="you@example.com" required />
            </label>
            <label>
              Mobile Number
              <input name="mobile" placeholder="10-digit mobile number" required />
            </label>
            <label>
              Password
              <input type="password" name="password" placeholder="Minimum 6 characters" minlength="6" required />
            </label>
            <button type="submit" class="btn primary">Create Account</button>
          </form>
        </div>

        <div class="auth-tab-pane" data-auth-pane="forgot">
          <form id="forgotForm" class="auth-form">
            <label>
              Mobile Number or Email
              <input name="identifier" placeholder="Registered mobile or email" required />
            </label>
            <label>
              New Password
              <input type="password" name="newPassword" placeholder="Set a new password" minlength="6" required />
            </label>
            <button type="submit" class="btn primary">Reset Password</button>
          </form>
        </div>

        <div id="authMessage" class="auth-message"></div>
      </div>
    `;

    document.body.appendChild(authModal);
    authModal.addEventListener('click', (event) => {
      if (event.target === authModal) {
        closeAuthModal();
      }
    });

    document.addEventListener('click', (event) => {
      if (event.target.matches('[data-auth-tab]')) {
        const nextTab = event.target.getAttribute('data-auth-tab');
        setActiveTab(nextTab);
      }

      if (event.target.matches('[data-send-otp]')) {
        const identifier = document.getElementById('authIdentifier')?.value?.trim();
        if (!identifier) {
          showAuthMessage('Enter your mobile number to receive an OTP.', 'error');
          return;
        }
        if (!isMobile(identifier)) {
          showAuthMessage('Please enter a valid 10-digit mobile number for OTP.', 'error');
          return;
        }
        const otp = generateOtp();
        showAuthMessage(`OTP sent successfully. Use ${otp} to log in.`, 'success');
      }

      if (event.target.matches('[data-auth-open]')) {
        const mode = event.target.getAttribute('data-auth-open');
        openAuthModal(mode);
      }

      if (event.target.matches('[data-auth-profile]')) {
        showProfileModal();
      }

      if (event.target.matches('[data-auth-logout]')) {
        logoutUser();
      }
    });

    document.addEventListener('submit', (event) => {
      if (event.target.id === 'loginForm') {
        event.preventDefault();
        handleLogin(event.target);
      }

      if (event.target.id === 'signupForm') {
        event.preventDefault();
        handleSignup(event.target);
      }

      if (event.target.id === 'forgotForm') {
        event.preventDefault();
        handleForgotPassword(event.target);
      }
    });

    document.getElementById('authModalClose')?.addEventListener('click', closeAuthModal);
    return authModal;
  }

  function setActiveTab(tab) {
    activeTab = tab;
    const tabs = document.querySelectorAll('.auth-tab');
    const panes = document.querySelectorAll('.auth-tab-pane');
    tabs.forEach((btn) => btn.classList.toggle('active', btn.getAttribute('data-auth-tab') === tab));
    panes.forEach((pane) => pane.classList.toggle('active', pane.getAttribute('data-auth-pane') === tab));
    const title = document.getElementById('authModalTitle');
    if (title) {
      title.textContent = tab === 'signup' ? 'Create Account' : tab === 'forgot' ? 'Reset Password' : 'Login';
    }
  }

  function openAuthModal(mode = 'login') {
    const modal = ensureAuthModal();
    activeTab = mode;
    setActiveTab(mode);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    showAuthMessage('', 'info');
  }

  function closeAuthModal() {
    if (!authModal) return;
    authModal.classList.remove('open');
    authModal.setAttribute('aria-hidden', 'true');
  }

  function handleLogin(form) {
    const identifier = form.identifier.value.trim();
    const enteredValue = form.password.value.trim();

    if (!identifier || !enteredValue) {
      showAuthMessage('Please fill in both fields to log in.', 'error');
      return;
    }

    const users = getUsers();
    const matchingUser = users.find((user) => user.email === identifier || user.mobile === identifier);

    if (!matchingUser) {
      showAuthMessage('No account found for that email or mobile number.', 'error');
      return;
    }

    const otpValue = sessionStorage.getItem(OTP_KEY) || pendingOtp;
    const validLogin = isEmail(identifier)
      ? enteredValue === matchingUser.password
      : enteredValue === matchingUser.password || enteredValue === otpValue;

    if (!validLogin) {
      showAuthMessage('The password or OTP you entered is incorrect.', 'error');
      return;
    }

    setCurrentUser({
      id: matchingUser.id,
      name: matchingUser.name,
      email: matchingUser.email,
      mobile: matchingUser.mobile
    });
    showAuthMessage(`Welcome back, ${matchingUser.name}!`, 'success');
    setTimeout(closeAuthModal, 600);
  }

  function handleSignup(form) {
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const mobile = form.mobile.value.trim();
    const password = form.password.value.trim();

    if (!name || !email || !mobile || !password) {
      showAuthMessage('Please complete every field to create an account.', 'error');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthMessage('Please enter a valid email address.', 'error');
      return;
    }

    if (!/^\d{10}$/.test(mobile)) {
      showAuthMessage('Please enter a valid 10-digit mobile number.', 'error');
      return;
    }

    if (password.length < 6) {
      showAuthMessage('Password must be at least 6 characters long.', 'error');
      return;
    }

    const users = getUsers();
    const exists = users.some((user) => user.email === email || user.mobile === mobile);
    if (exists) {
      showAuthMessage('An account with this email or mobile already exists.', 'error');
      return;
    }

    const createdUser = {
      id: 'user-' + Date.now(),
      name,
      email,
      mobile,
      password
    };

    users.push(createdUser);
    saveUsers(users);
    setCurrentUser({ id: createdUser.id, name, email, mobile });
    showAuthMessage(`Account created successfully for ${name}.`, 'success');
    form.reset();
    setTimeout(closeAuthModal, 600);
  }

  function handleForgotPassword(form) {
    const identifier = form.identifier.value.trim();
    const newPassword = form.newPassword.value.trim();

    if (!identifier || !newPassword) {
      showAuthMessage('Please enter your registered mobile/email and a new password.', 'error');
      return;
    }

    if (newPassword.length < 6) {
      showAuthMessage('New password must be at least 6 characters long.', 'error');
      return;
    }

    const users = getUsers();
    const userIndex = users.findIndex((user) => user.email === identifier || user.mobile === identifier);

    if (userIndex === -1) {
      showAuthMessage('We could not find an account for that email or mobile number.', 'error');
      return;
    }

    users[userIndex].password = newPassword;
    saveUsers(users);
    showAuthMessage('Password updated successfully. You can sign in with your new password.', 'success');
    form.reset();
    setActiveTab('login');
  }

  function showProfileModal() {
    const user = getCurrentUser();
    const modal = ensureAuthModal();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    const title = document.getElementById('authModalTitle');
    if (title) {
      title.textContent = 'Your Profile';
    }

    const tabs = document.querySelectorAll('.auth-tab');
    const panes = document.querySelectorAll('.auth-tab-pane');
    tabs.forEach((btn) => btn.classList.remove('active'));
    panes.forEach((pane) => pane.classList.remove('active'));

    const profileContent = document.createElement('div');
    profileContent.className = 'profile-card';
    profileContent.innerHTML = user
      ? `
        <h4>${user.name}</h4>
        <p><strong>Email:</strong> ${user.email}</p>
        <p><strong>Mobile:</strong> ${user.mobile}</p>
        <div class="auth-row">
          <button type="button" class="btn primary" data-auth-logout>Logout</button>
        </div>
      `
      : '<p>Please log in to view your profile.</p>';

    const messageEl = document.getElementById('authMessage');
    if (messageEl) {
      messageEl.innerHTML = '';
      messageEl.appendChild(profileContent);
      messageEl.className = 'auth-message';
    }
  }

  function init() {
    renderAuthButtons();
    ensureAuthModal();
    window.addEventListener('storage', (event) => {
      if (event.key === AUTH_USER_KEY || event.key === USERS_KEY) {
        renderAuthButtons();
      }
    });
  }

  init();

  window.shopvistaAuth = {
    getCurrentUser,
    openAuthModal,
    closeAuthModal,
    logoutUser,
    orderStatuses: ORDER_STATUSES,
    isAuthenticated: () => Boolean(getCurrentUser())
  };
})();
