
/* Wisdom Library Payment Manager Login + License Gate */
(function () {
  'use strict';

  const firebaseConfig = {
    apiKey: "AIzaSyCStpHWLHFqYq3QcSoiBNtW-ja5o58oxdc",
    authDomain: "wisdom-library-1480b.firebaseapp.com",
    projectId: "wisdom-library-1480b",
    storageBucket: "wisdom-library-1480b.firebasestorage.app",
    messagingSenderId: "757213612817",
    appId: "1:757213612817:web:44180d96fa8a2aa252dab0",
    measurementId: "G-M52SY22B8X"
  };

  const ADMIN_UID = "mV3gTCz1tDfEZhLEakdRJM6S9Wy1";

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  const auth = firebase.auth();
  const db = firebase.firestore();

  const gate = document.getElementById('licenseGate');
  const form = document.getElementById('customerLoginForm');
  const message = document.getElementById('licenseMessage');
  const loginButton = document.getElementById('customerLoginBtn');
  const logoutButton = document.getElementById('licenseLogoutBtn');
  const appShell = document.getElementById('mainApp');

  function showMessage(text) {
    message.textContent = text;
    message.style.display = 'block';
  }

  function showGate(text) {
    if (appShell) appShell.style.display = 'none';
    gate.style.display = 'flex';
    if (text) showMessage(text);
  }

  async function validateLicense(user) {
    if (!user || user.uid === ADMIN_UID) {
      throw new Error('यह Customer Login है।');
    }

    const ref = db.collection('userLicenses').doc(user.uid);
    const snap = await ref.get();

    if (!snap.exists) {
      throw new Error('आपका License नहीं मिला।');
    }

    const data = snap.data() || {};

    if (data.role !== 'customer') {
      throw new Error('यह Customer Account नहीं है।');
    }

    if (data.active !== true) {
      throw new Error('आपका License बंद है। Admin से संपर्क करें।');
    }

    if (
      !data.expiryAt ||
      typeof data.expiryAt.toDate !== 'function' ||
      data.expiryAt.toDate().getTime() <= Date.now()
    ) {
      throw new Error('आपका License Expire हो गया है।');
    }

    return data;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    message.style.display = 'none';
    loginButton.disabled = true;
    loginButton.textContent = 'Checking License...';

    try {
      const email = document.getElementById('customerLoginEmail').value.trim();
      const password = document.getElementById('customerLoginPassword').value;

      await auth.signInWithEmailAndPassword(email, password);
    } catch (err) {
      showMessage(err.message || 'Login नहीं हो पाया।');
      loginButton.disabled = false;
      loginButton.textContent = 'Login to Payment Manager';
    }
  });

  if (logoutButton) {
    logoutButton.addEventListener('click', async function () {
      if (appShell) appShell.style.display = 'none';
      showGate('आप सफलतापूर्वक Logout हो गए हैं।');
      await auth.signOut();
    });
  }

  auth.onAuthStateChanged(async function (user) {
    if (!user) {
      showGate();
      loginButton.disabled = false;
      loginButton.textContent = 'Login to Payment Manager';
      if (logoutButton) logoutButton.style.display = 'none';
      return;
    }

    loginButton.disabled = true;
    loginButton.textContent = 'Checking License...';

    try {
      await validateLicense(user);

      const profileSnap = await db
        .collection('libraryProfiles')
        .doc(user.uid)
        .get();

      const profile = profileSnap.exists ? profileSnap.data() : {};

      window.WisdomBranding = {
        uid: user.uid,
        libraryName: profile.libraryName || 'Wisdom Library',
        tagline: profile.tagline || '',
        photo: profile.photo || '',
        isNew: !profileSnap.exists
      };

      const libraryName = window.WisdomBranding.libraryName;

      document.title = libraryName + ' | Payment Manager';

      const heading = appShell.querySelector('h1');
      if (heading) heading.textContent = libraryName;

      gate.style.display = 'none';
      appShell.style.display = 'block';

      if (logoutButton) logoutButton.style.display = 'inline-block';
window.dispatchEvent(new Event('wisdomCustomerReady'));

    } catch (err) {
      await auth.signOut();
      showGate(err.message || 'License Verification Failed.');
      loginButton.disabled = false;
      loginButton.textContent = 'Login to Payment Manager';
      if (logoutButton) logoutButton.style.display = 'none';
    }
  });

})();
