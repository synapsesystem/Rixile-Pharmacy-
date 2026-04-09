/* ════════════════════════════════════════════
   Rixile Pharmacy — script.js
   Built by Synapse Systems · pjsynapse.netlify.app
════════════════════════════════════════════ */

/* ════ SCROLL REVEAL
   Defined first — renderReviews() depends on it
════ */
const revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });

/* ════════════════════════════════════════════
   REVIEWS SYSTEM
   - Max 4 approved reviews shown at once
   - New submissions go into a pending queue
   - Admin must approve before they appear
   - Data stored in localStorage
════════════════════════════════════════════ */

var MAX_REVIEWS = 4;
var ADMIN_PASS  = 'rixile2026'; // change this to your password

/* ── Seed approved reviews ── */
var seedReviews = [
  { id:1, name:'Thandi Mokoena',   rating:5, text:'Excellent service! The pharmacist was very helpful and explained my medication clearly. I always feel well taken care of at Rixile Pharmacy.', service:'Chronic Medication',      date:'March 2026',    color:'#0070C9', initials:'TM' },
  { id:2, name:'Sipho Dlamini',    rating:5, text:'Very professional team. I booked online and when I arrived everything was ready. No waiting at all — highly recommend!',                      service:'Prescription Medication', date:'February 2026', color:'#00897B', initials:'SD' },
  { id:3, name:'Nomsa Nkosi',      rating:5, text:'Vusi is an amazing pharmacist. He took time to explain my diabetes medication and what I need to watch out for. So caring!',                  service:'Health Consultation',     date:'February 2026', color:'#7C3AED', initials:'NN' },
  { id:4, name:'Johannes Sithole', rating:5, text:'Best pharmacy in Dwarsloop. Professional, quick and they actually care about your health. Thank you Rixile Pharmacy!',                        service:'Prescription Medication', date:'December 2025', color:'#059669', initials:'JS' }
];

/* ── Load from localStorage or use seed ── */
function loadApproved() {
  try {
    var stored = localStorage.getItem('rx_approved');
    return stored ? JSON.parse(stored) : seedReviews;
  } catch(e) { return seedReviews; }
}
function loadPending() {
  try {
    var stored = localStorage.getItem('rx_pending');
    return stored ? JSON.parse(stored) : [];
  } catch(e) { return []; }
}
function saveApproved(arr) {
  try { localStorage.setItem('rx_approved', JSON.stringify(arr)); } catch(e) {}
}
function savePending(arr) {
  try { localStorage.setItem('rx_pending', JSON.stringify(arr)); } catch(e) {}
}

var approvedReviews = loadApproved();
var pendingReviews  = loadPending();
var selectedRating  = 0;
var nextId = approvedReviews.length + pendingReviews.length + 10;

/* ── Render approved (max 4) ── */
function renderReviews() {
  var grid = document.getElementById('reviewsGrid');
  if (!grid) return;
  grid.innerHTML = '';
  var toShow = approvedReviews.slice(0, MAX_REVIEWS);
  toShow.forEach(function (r) {
    var stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
    var card  = document.createElement('div');
    card.className = 'review-card reveal';
    card.innerHTML =
      '<div class="rc-stars">' + stars + '</div>' +
      '<div class="rc-text">\u201c' + r.text + '\u201d</div>' +
      '<div class="rc-author">' +
        '<div class="rc-av" style="background:' + r.color + ';">' + r.initials + '</div>' +
        '<div><div class="rc-name">' + r.name + '</div><div class="rc-date">' + r.date + '</div></div>' +
      '</div>' +
      '<div class="rc-badge">&#10003; ' + r.service + '</div>';
    grid.appendChild(card);
    revealObserver.observe(card);
  });
}
renderReviews();

/* ── Star picker ── */
document.querySelectorAll('.wr-star').forEach(function (star) {
  star.addEventListener('click', function () {
    selectedRating = parseInt(this.getAttribute('data-val'));
    document.querySelectorAll('.wr-star').forEach(function (s, i) {
      s.classList.toggle('active', i < selectedRating);
    });
  });
  star.addEventListener('mouseover', function () {
    var hval = parseInt(this.getAttribute('data-val'));
    document.querySelectorAll('.wr-star').forEach(function (s, i) {
      s.style.color = i < hval ? 'var(--gold)' : '#d1d5db';
    });
  });
});
var starPicker = document.getElementById('starPicker');
if (starPicker) {
  starPicker.addEventListener('mouseleave', function () {
    document.querySelectorAll('.wr-star').forEach(function (s, i) {
      s.style.color = i < selectedRating ? 'var(--gold)' : '#d1d5db';
    });
  });
}

/* ── Submit review → goes to PENDING ── */
function submitReview() {
  var name    = document.getElementById('wrName').value.trim();
  var text    = document.getElementById('wrText').value.trim();
  var service = document.getElementById('wrService').value;
  if (!name)            { showToast('Please enter your name.',       false); return; }
  if (!selectedRating)  { showToast('Please select a star rating.', false); return; }
  if (text.length < 10) { showToast('Please write a longer review.',false); return; }
  var initials = name.split(' ').map(function(w){ return w[0]; }).join('').substring(0,2).toUpperCase();
  var colors   = ['#0070C9','#00897B','#7C3AED','#D97706','#DC2626','#059669'];
  var newReview = {
    id: ++nextId,
    name: name,
    rating: selectedRating,
    text: text,
    service: service,
    date: new Date().toLocaleDateString('en-ZA', { month:'long', year:'numeric' }),
    color: colors[Math.floor(Math.random() * colors.length)],
    initials: initials
  };
  pendingReviews.push(newReview);
  savePending(pendingReviews);
  document.getElementById('wrName').value = '';
  document.getElementById('wrText').value = '';
  selectedRating = 0;
  document.querySelectorAll('.wr-star').forEach(function(s){
    s.classList.remove('active'); s.style.color = '#d1d5db';
  });
  showToast('✅ Review submitted! It will appear after approval.', true);
}

/* ════════════════════════════════════════════
   ADMIN PANEL
   Access: click footer credit 5 times quickly
   or call openAdminPanel() from console
════════════════════════════════════════════ */
var adminTaps = 0, adminTimer = null;

/* Secret tap trigger on footer credit */
document.addEventListener('DOMContentLoaded', function() {
  var credit = document.querySelector('.footer-credit');
  if (credit) {
    credit.style.cursor = 'pointer';
    credit.addEventListener('click', function() {
      adminTaps++;
      clearTimeout(adminTimer);
      if (adminTaps >= 5) { adminTaps = 0; openAdminPanel(); return; }
      adminTimer = setTimeout(function(){ adminTaps = 0; }, 2000);
    });
  }
});

function openAdminPanel() {
  var pass = prompt('🔐 Admin password:');
  if (pass !== ADMIN_PASS) { if(pass !== null) showToast('❌ Wrong password.', false); return; }
  renderAdminPanel();
  document.getElementById('adminPanel').classList.add('open');
}

function renderAdminPanel() {
  updatePendingBadge();
  /* pending list */
  var pList = document.getElementById('adminPending');
  if (!pList) return;
  pList.innerHTML = '';
  if (pendingReviews.length === 0) {
    pList.innerHTML = '<div style="color:var(--muted);font-size:14px;padding:16px 0;">No pending reviews.</div>';
  } else {
    pendingReviews.forEach(function(r) {
      var stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      var div = document.createElement('div');
      div.className = 'admin-review-item';
      div.innerHTML =
        '<div class="ari-top">' +
          '<div class="rc-av" style="background:' + r.color + ';width:36px;height:36px;font-size:13px;">' + r.initials + '</div>' +
          '<div style="flex:1;">' +
            '<div style="font-size:14px;font-weight:700;">' + r.name + ' <span style="color:var(--gold);font-size:12px;">' + stars + '</span></div>' +
            '<div style="font-size:11px;color:var(--muted);">' + r.service + ' · ' + r.date + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ari-text">"' + r.text + '"</div>' +
        '<div class="ari-actions">' +
          '<button class="ari-approve" onclick="approveReview(' + r.id + ')">✅ Approve</button>' +
          '<button class="ari-reject"  onclick="rejectReview('  + r.id + ')">🗑️ Reject</button>' +
        '</div>';
      pList.appendChild(div);
    });
  }
  /* approved list */
  var aList = document.getElementById('adminApproved');
  if (!aList) return;
  aList.innerHTML = '';
  approvedReviews.slice(0, MAX_REVIEWS).forEach(function(r) {
    var div = document.createElement('div');
    div.className = 'admin-review-item approved';
    div.innerHTML =
      '<div class="ari-top">' +
        '<div class="rc-av" style="background:' + r.color + ';width:36px;height:36px;font-size:13px;">' + r.initials + '</div>' +
        '<div style="flex:1;">' +
          '<div style="font-size:14px;font-weight:700;">' + r.name + '</div>' +
          '<div style="font-size:11px;color:var(--muted);">' + r.service + ' · ' + r.date + '</div>' +
        '</div>' +
        '<button class="ari-remove" onclick="removeReview(' + r.id + ')">Remove</button>' +
      '</div>';
    pList.parentElement; // just reference
    aList.appendChild(div);
  });
}

function approveReview(id) {
  var idx = pendingReviews.findIndex(function(r){ return r.id === id; });
  if (idx === -1) return;
  var review = pendingReviews.splice(idx, 1)[0];
  /* if already 4, replace the oldest (last) */
  if (approvedReviews.length >= MAX_REVIEWS) { approvedReviews.pop(); }
  approvedReviews.unshift(review);
  saveApproved(approvedReviews);
  savePending(pendingReviews);
  renderReviews();
  renderAdminPanel();
  showToast('✅ Review approved and published!', true);
}

function rejectReview(id) {
  pendingReviews = pendingReviews.filter(function(r){ return r.id !== id; });
  savePending(pendingReviews);
  renderAdminPanel();
  showToast('🗑️ Review rejected.', false);
}

function removeReview(id) {
  approvedReviews = approvedReviews.filter(function(r){ return r.id !== id; });
  saveApproved(approvedReviews);
  renderReviews();
  renderAdminPanel();
  showToast('Review removed from site.', false);
}

function switchAdminTab(tab, el) {
  document.querySelectorAll('.admin-tab').forEach(function(t){ t.classList.remove('active'); });
  document.querySelectorAll('.admin-tab-content').forEach(function(t){ t.classList.remove('active'); });
  el.classList.add('active');
  document.getElementById('tab-' + tab).classList.add('active');
}

function updatePendingBadge() {
  var badge = document.getElementById('pendingBadge');
  if (badge) {
    badge.textContent = pendingReviews.length;
    badge.style.display = pendingReviews.length > 0 ? 'flex' : 'none';
  }
}

function closeAdminPanel() {
  document.getElementById('adminPanel').classList.remove('open');
}

/* ════ GLOBAL BOOKING STORE ════ */
var currentBooking = {};

/* ════ BUILD WHATSAPP MESSAGE ════ */
function buildWAMessage(b) {
  return (
    'Hello Rixile Pharmacy 👋\n\n' +
    'I would like to confirm my appointment booking:\n\n' +
    '👤 *Name:* ' + b.fullName + '\n' +
    '📞 *Contact:* ' + b.phone + '\n' +
    '💊 *Service:* ' + b.service + '\n' +
    '📅 *Date:* ' + b.dateFormatted + '\n' +
    '🕐 *Time:* ' + b.time + '\n' +
    (b.notes ? '📝 *Notes:* ' + b.notes + '\n' : '') +
    '\nPlease confirm my booking. Thank you!'
  );
}

/* ════ UPDATE WA BUTTON LINK ════ */
function updateWAButton() {
  var msg = buildWAMessage(currentBooking);
  var url = 'https://wa.me/27827157715?text=' + encodeURIComponent(msg);
  var btn = document.getElementById('modalWABtn');
  if (btn) btn.href = url;
}

/* ════ BOOKING — FULL FORM ════ */
function submitBooking() {
  var first   = document.getElementById('bfFirst').value.trim();
  var last    = document.getElementById('bfLast').value.trim();
  var phone   = document.getElementById('bfPhone').value.trim();
  var service = document.getElementById('bfService').value;
  var date    = document.getElementById('bfDate').value;
  var time    = document.getElementById('bfTime').value;
  var notes   = document.getElementById('bfNotes').value.trim();
  if (!first)   { showToast('Please enter your first name.',    false); return; }
  if (!phone)   { showToast('Please enter your phone number.',  false); return; }
  if (!service) { showToast('Please select a service.',         false); return; }
  if (!date)    { showToast('Please select a date.',            false); return; }

  currentBooking = {
    fullName: first + (last ? ' ' + last : ''),
    phone, service, notes,
    date, dateFormatted: formatDate(date), time
  };

  document.getElementById('modalName').textContent    = first;
  document.getElementById('modalService').textContent = service;
  document.getElementById('modalSummary').innerHTML   =
    '📅 <strong>Date:</strong> ' + formatDate(date) + '<br>' +
    '🕐 <strong>Time:</strong> ' + time + '<br>' +
    '💊 <strong>Service:</strong> ' + service + '<br>' +
    '📞 <strong>Contact:</strong> ' + phone;
  updateWAButton();
  document.getElementById('bookingModal').classList.add('open');
  ['bfFirst','bfLast','bfPhone','bfEmail','bfNotes'].forEach(function (id) {
    document.getElementById(id).value = '';
  });
  document.getElementById('bfService').selectedIndex = 0;
  document.getElementById('bfDate').value = '';
}

/* ════ MODAL ════ */
function closeModal() {
  document.getElementById('bookingModal').classList.remove('open');
}
document.getElementById('bookingModal').addEventListener('click', function (e) {
  if (e.target === this) closeModal();
});

/* ════ FORMAT DATE ════ */
function formatDate(dateStr) {
  if (!dateStr) return 'Not specified';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-ZA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

/* ════ TOAST ════ */
function showToast(msg, success) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = 'toast' + (success ? ' success' : '') + ' show';
  setTimeout(function () { t.className = 'toast'; }, 3500);
}

/* ════ NAVIGATION ════ */
const mainNav = document.getElementById('mainNav');
window.addEventListener('scroll', function () {
  mainNav.classList.toggle('scrolled', window.scrollY > 10);
  const sections = document.querySelectorAll('section[id]');
  let current = '';
  sections.forEach(function (s) {
    if (window.scrollY >= s.offsetTop - 90) current = s.id;
  });
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    a.classList.toggle('active', a.getAttribute('href') === '#' + current);
  });
}, { passive: true });

function toggleMenu() {
  document.getElementById('mobileMenu').classList.toggle('open');
}
function closeMenu() {
  document.getElementById('mobileMenu').classList.remove('open');
}
function scrollToBooking() {
  closeMenu();
  const el = document.getElementById('booking');
  if (el) window.scrollTo({ top: el.offsetTop - 72, behavior: 'smooth' });
}

/* ════ TODAY HIGHLIGHT ════ */
const days  = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const today = days[new Date().getDay()];
document.querySelectorAll('#hoursTable tr').forEach(function (row) {
  if (row.cells[0] && row.cells[0].textContent.trim() === today) {
    row.classList.add('today');
  }
});

/* ════ OBSERVE ALL REVEAL ELEMENTS ════ */
document.querySelectorAll('.reveal').forEach(function (el) {
  revealObserver.observe(el);
});

/* ════ SET MIN DATE ════ */
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const minDate = tomorrow.toISOString().split('T')[0];
const bfDate = document.getElementById('bfDate');
if (bfDate) bfDate.min = minDate;
