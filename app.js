// ============================================
// STATE
// ============================================
var _u=[];var _c=null;var _e=null;var _l=false;

// Map to real names
var allUsers=_u;
var currentUser=_c;
var editingUserId=_e;
var isLoggedIn=_l;

// ============================================
// LOGIN
// ============================================
function doLogin() {
    var email = document.getElementById(
        'loginEmail').value.trim();
    var pass = document.getElementById(
        'loginPassword').value.trim();
    var btn = document.getElementById(
        'loginBtn');

    if (!email || !pass) {
        showLoginError(
            'Please enter email and password');
        return;
    }

    btn.textContent = 'Signing in...';
    btn.disabled = true;

    setTimeout(function() {
        if (email === CONFIG.MASTER_EMAIL
                && pass === CONFIG.MASTER_PASSWORD) {
            sessionStorage.setItem('_s', 'y');
            sessionStorage.setItem('_t',
                Date.now().toString());
            document.getElementById('loginPage')
                .classList.add('hidden');
            document.getElementById('mainApp')
                .classList.remove('hidden');
            isLoggedIn = true;
            loadData();
        } else {
            showLoginError(
                '❌ Invalid email or password');
            btn.textContent = 'Sign In →';
            btn.disabled = false;
        }
    }, 800);
}

function showLoginError(msg) {
    var el = document.getElementById(
        'loginError');
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(function() {
        el.classList.add('hidden');
    }, 3000);
}

function togglePassword() {
    var i = document.getElementById(
        'loginPassword');
    i.type = i.type === 'password' ?
        'text' : 'password';
}

function logout() {
    sessionStorage.clear();
    isLoggedIn = false;
    document.getElementById('mainApp')
        .classList.add('hidden');
    document.getElementById('loginPage')
        .classList.remove('hidden');
    document.getElementById('loginEmail')
        .value = '';
    document.getElementById('loginPassword')
        .value = '';
}

document.addEventListener('keypress',
    function(e) {
        if (e.key === 'Enter' && !isLoggedIn) {
            doLogin();
        }
    });

// ============================================
// SESSION
// ============================================
window.addEventListener('load', function() {
    var s = sessionStorage.getItem('_s');
    var t = sessionStorage.getItem('_t');
    if (s === 'y' && t) {
        var mins =
            (Date.now() - parseInt(t)) / 60000;
        if (mins < CONFIG.SESSION_TIMEOUT) {
            document.getElementById('loginPage')
                .classList.add('hidden');
            document.getElementById('mainApp')
                .classList.remove('hidden');
            isLoggedIn = true;
            loadData();
            return;
        }
    }
    document.getElementById('loginPage')
        .classList.remove('hidden');
    document.getElementById('mainApp')
        .classList.add('hidden');
});

// ============================================
// SIDEBAR
// ============================================
function toggleSidebar() {
    document.getElementById('sidebar')
        .classList.toggle('open');
    document.getElementById('sidebarOverlay')
        .classList.toggle('active');
}

// ============================================
// PAGE NAVIGATION
// ============================================
function showPage(page) {
    document.querySelectorAll('.content-page')
        .forEach(function(p) {
            p.classList.remove('active');
            p.classList.add('hidden');
        });

    var target = document.getElementById(
        page + 'Page');
    if (target) {
        target.classList.add('active');
        target.classList.remove('hidden');
    }

    document.querySelectorAll('.nav-item')
        .forEach(function(item) {
            item.classList.remove('active');
        });

    switch(page) {
        case 'users':
            renderAllUsers();
            break;
        case 'appids':
            renderAppIds();
            break;
        case 'dashboard':
            renderDashboard();
            break;
        case 'adminusers':
            renderAdminUsers();
            break;
    }

    document.getElementById('sidebar')
        .classList.remove('open');
    document.getElementById('sidebarOverlay')
        .classList.remove('active');
}

// ============================================
// DATA
// ============================================
async function loadData() {
    showLoading(true);
    try {
        var r = await fetch(
            'https://api.jsonbin.io/v3/b/'
            + CONFIG.JSONBIN_BIN_ID
            + '/latest',
            {headers:{
                'X-Master-Key':
                    CONFIG.JSONBIN_API_KEY
            }});
        if (!r.ok) throw new Error('fail');
        var d = await r.json();
        allUsers = d.record.users || [];
    } catch(e) {
        if (allUsers.length === 0) {
            allUsers = [];
        }
    }
    showLoading(false);
    renderDashboard();
}

async function saveData() {
    try {
        var r = await fetch(
            'https://api.jsonbin.io/v3/b/'
            + CONFIG.JSONBIN_BIN_ID,
            {
                method: 'PUT',
                headers:{
                    'Content-Type':
                        'application/json',
                    'X-Master-Key':
                        CONFIG.JSONBIN_API_KEY
                },
                body: JSON.stringify({
                    users: allUsers
                })
            });
        if (!r.ok) throw new Error('fail');
        return true;
    } catch(e) {
        showToast('❌ Failed to save', 'error');
        return false;
    }
}

// ============================================
// DASHBOARD
// ============================================
function renderDashboard() {
    var total = allUsers.length;
    var active = allUsers.filter(
        function(u){return u.allowed;}).length;
    var blocked = allUsers.filter(
        function(u){return !u.allowed;}).length;

    document.getElementById(
        'totalUsers').textContent = total;
    document.getElementById(
        'activeUsers').textContent = active;
    document.getElementById(
        'blockedUsers').textContent = blocked;
    document.getElementById(
        'totalAppIds').textContent = total;

    var recent = allUsers.slice()
        .sort(function(a,b){
            return new Date(b.created)
                - new Date(a.created);
        }).slice(0, 6);

    var c = document.getElementById(
        'recentUsersList');
    c.innerHTML = '';

    if (recent.length === 0) {
        c.innerHTML =
            '<div class="empty-state">'
            + '<div class="empty-icon">👥</div>'
            + '<p>No users yet. Create your'
            + ' first admin user.</p></div>';
        return;
    }

    recent.forEach(function(user) {
        c.appendChild(createUserCard(user));
    });
}

// ============================================
// USER CARDS
// ============================================
function createUserCard(user) {
    var card = document.createElement('div');
    card.className = 'user-card '
        + (user.allowed ? '' : 'blocked');
    card.onclick = function() {
        openUserModal(user);
    };

    var initial = user.name ?
        user.name.charAt(0).toUpperCase() : '?';
    var date = user.created ?
        new Date(user.created)
            .toLocaleDateString() : 'Unknown';

    card.innerHTML =
        '<div class="user-card-header">'
        + '<div style="display:flex;'
        + 'align-items:center;gap:12px">'
        + '<div class="user-avatar">'
        + initial + '</div>'
        + '<div><div class="user-name">'
        + (user.name || 'Unknown') + '</div>'
        + '<div class="user-email">'
        + (user.email || '') + '</div>'
        + '</div></div>'
        + '<span class="badge '
        + (user.allowed ? 'active' : 'blocked')
        + '">'
        + (user.allowed ?
            '✅ Active' : '🔒 Blocked')
        + '</span></div>'
        + '<div class="user-card-footer">'
        + '<span class="app-id-chip" title="'
        + user.app_id + '">🔑 '
        + user.app_id + '</span>'
        + '<span class="user-date">'
        + date + '</span></div>';

    return card;
}

function renderAllUsers() {
    var c = document.getElementById(
        'allUsersList');
    c.innerHTML = '';
    if (allUsers.length === 0) {
        c.innerHTML =
            '<div class="empty-state">'
            + '<div class="empty-icon">👥</div>'
            + '<p>No admin users yet.</p>'
            + '<button class="btn-primary small"'
            + ' onclick="showPage(\'create\')"'
            + ' style="margin-top:16px">'
            + '➕ Create First User'
            + '</button></div>';
        return;
    }
    allUsers.forEach(function(user) {
        c.appendChild(createUserCard(user));
    });
}

function searchUsers() {
    var q = document.getElementById(
        'searchUsers').value.toLowerCase();
    var c = document.getElementById(
        'allUsersList');
    c.innerHTML = '';

    var f = allUsers.filter(function(u) {
        return (u.name||'').toLowerCase()
                .includes(q)
            || (u.email||'').toLowerCase()
                .includes(q)
            || (u.app_id||'').toLowerCase()
                .includes(q);
    });

    if (f.length === 0) {
        c.innerHTML =
            '<div class="empty-state">'
            + '<div class="empty-icon">🔍</div>'
            + '<p>No users found.</p></div>';
        return;
    }
    f.forEach(function(user) {
        c.appendChild(createUserCard(user));
    });
}

// ============================================
// ADMIN USERS PAGE
// ============================================
function renderAdminUsers() {
    var c = document.getElementById(
        'adminUsersList');
    if (!c) return;
    c.innerHTML = '';

    if (allUsers.length === 0) {
        c.innerHTML =
            '<div class="empty-state">'
            + '<div class="empty-icon">👥</div>'
            + '<p>No admin users yet.</p>'
            + '<button class="btn-primary small"'
            + ' onclick="showPage(\'create\')"'
            + ' style="margin-top:16px">'
            + '➕ Create First User'
            + '</button></div>';
        return;
    }

    allUsers.forEach(function(user) {
        var card = document.createElement('div');
        card.className = 'glass-card';
        card.style.cssText =
            'padding:20px;margin-bottom:16px;'
            + 'border-radius:16px;';

        var initial = user.name ?
            user.name.charAt(0).toUpperCase()
            : '?';

        card.innerHTML =
            '<div style="display:flex;'
            + 'align-items:center;'
            + 'justify-content:space-between;'
            + 'margin-bottom:16px;'
            + 'flex-wrap:wrap;gap:10px">'
            + '<div style="display:flex;'
            + 'align-items:center;gap:14px">'
            + '<div style="width:46px;height:46px;'
            + 'border-radius:50%;'
            + 'background:linear-gradient('
            + '135deg,#7c3aed,#c44dff);'
            + 'display:flex;align-items:center;'
            + 'justify-content:center;'
            + 'font-size:20px;font-weight:700;'
            + 'color:#fff;flex-shrink:0">'
            + initial + '</div>'
            + '<div>'
            + '<div style="font-size:16px;'
            + 'font-weight:600;color:#fff;'
            + 'margin-bottom:3px">'
            + (user.name || 'Unknown') + '</div>'
            + '<div style="font-size:12px;'
            + 'color:rgba(255,255,255,0.5)">'
            + (user.email || '') + '</div>'
            + '</div></div>'
            + '<span class="badge '
            + (user.allowed ? 'active':'blocked')
            + '">'
            + (user.allowed ?
                '✅ Active':'🔒 Blocked')
            + '</span></div>'

            + '<div style="display:grid;'
            + 'grid-template-columns:1fr 1fr;'
            + 'gap:10px;margin-bottom:16px">'

            + '<div style="background:rgba('
            + '255,255,255,0.05);padding:10px;'
            + 'border-radius:8px">'
            + '<div style="font-size:10px;'
            + 'color:rgba(255,255,255,0.4);'
            + 'margin-bottom:4px;'
            + 'text-transform:uppercase;'
            + 'letter-spacing:0.5px">App ID</div>'
            + '<div style="font-size:12px;'
            + 'color:#C44DFF;font-family:monospace;'
            + 'word-break:break-all">'
            + (user.app_id || '') + '</div></div>'

            + '<div style="background:rgba('
            + '255,255,255,0.05);padding:10px;'
            + 'border-radius:8px">'
            + '<div style="font-size:10px;'
            + 'color:rgba(255,255,255,0.4);'
            + 'margin-bottom:4px;'
            + 'text-transform:uppercase;'
            + 'letter-spacing:0.5px">Password</div>'
            + '<div style="font-size:12px;'
            + 'color:#fff;font-family:monospace">'
            + (user.password || '') + '</div></div>'

            + '<div style="background:rgba('
            + '255,255,255,0.05);padding:10px;'
            + 'border-radius:8px">'
            + '<div style="font-size:10px;'
            + 'color:rgba(255,255,255,0.4);'
            + 'margin-bottom:4px;'
            + 'text-transform:uppercase;'
            + 'letter-spacing:0.5px">Created</div>'
            + '<div style="font-size:12px;'
            + 'color:#fff">'
            + (user.created ?
                new Date(user.created)
                    .toLocaleDateString()
                : 'Unknown')
            + '</div></div>'

            + '<div style="background:rgba('
            + '255,255,255,0.05);padding:10px;'
            + 'border-radius:8px">'
            + '<div style="font-size:10px;'
            + 'color:rgba(255,255,255,0.4);'
            + 'margin-bottom:4px;'
            + 'text-transform:uppercase;'
            + 'letter-spacing:0.5px">Notes</div>'
            + '<div style="font-size:12px;'
            + 'color:#fff">'
            + (user.notes || 'None')
            + '</div></div></div>'

            + '<div style="display:flex;'
            + 'gap:8px;flex-wrap:wrap">'

            + '<button onclick="openUserModal('
            + 'allUsers.find(function(u){'
            + 'return u.id===\''
            + user.id + '\'}))"'
            + ' style="flex:1;min-width:70px;'
            + 'background:rgba(124,58,237,0.3);'
            + 'border:1px solid rgba(124,58,237,0.5);'
            + 'border-radius:8px;padding:9px 6px;'
            + 'color:#fff;font-size:12px;'
            + 'cursor:pointer">✏️ Edit</button>'

            + '<button onclick="quickBlock(\''
            + user.id + '\','
            + user.allowed + ')"'
            + ' style="flex:1;min-width:70px;'
            + 'background:rgba('
            + (user.allowed ?
                '255,82,82':'0,230,118')
            + ',0.2);border:1px solid rgba('
            + (user.allowed ?
                '255,82,82':'0,230,118')
            + ',0.4);border-radius:8px;'
            + 'padding:9px 6px;color:'
            + (user.allowed ?
                '#FF5252':'#00E676')
            + ';font-size:12px;cursor:pointer">'
            + (user.allowed ?
                '🔒 Block':'🔓 Unblock')
            + '</button>'

            + '<button onclick="copyText(\''
            + user.app_id + '\')"'
            + ' style="flex:1;min-width:70px;'
            + 'background:rgba(255,255,255,0.08);'
            + 'border:1px solid rgba(255,255,255,0.15);'
            + 'border-radius:8px;padding:9px 6px;'
            + 'color:#fff;font-size:12px;'
            + 'cursor:pointer">📋 Copy ID</button>'

            + '<button onclick="quickDelete(\''
            + user.id + '\',\''
            + (user.name||'').replace(/'/g,"")
            + '\')"'
            + ' style="flex:1;min-width:70px;'
            + 'background:rgba(255,82,82,0.1);'
            + 'border:1px solid rgba(255,82,82,0.25);'
            + 'border-radius:8px;padding:9px 6px;'
            + 'color:#FF5252;font-size:12px;'
            + 'cursor:pointer">🗑️ Delete</button>'

            + '</div>';

        c.appendChild(card);
    });
}

async function quickBlock(userId,
        currentAllowed) {
    var idx = allUsers.findIndex(
        function(u){return u.id===userId;});
    if (idx === -1) return;
    allUsers[idx].allowed = !currentAllowed;
    var saved = await saveData();
    if (saved) {
        showToast(
            allUsers[idx].allowed ?
            '✅ User unblocked' :
            '🔒 User blocked',
            allUsers[idx].allowed ?
            'success' : 'error');
        renderAdminUsers();
        renderDashboard();
    }
}

async function quickDelete(userId, name) {
    if (!confirm('Delete "' + name
            + '"?\nThis cannot be undone!')) {
        return;
    }
    allUsers = allUsers.filter(
        function(u){return u.id!==userId;});
    var saved = await saveData();
    if (saved) {
        showToast('🗑️ User deleted', 'success');
        renderAdminUsers();
        renderDashboard();
        renderAllUsers();
    }
}

// ============================================
// APP IDs
// ============================================
function renderAppIds() {
    var c = document.getElementById(
        'appIdsList');
    c.innerHTML = '';
    if (allUsers.length === 0) {
        c.innerHTML =
            '<div class="empty-state">'
            + '<div class="empty-icon">🔑</div>'
            + '<p>No App IDs yet.</p></div>';
        return;
    }
    allUsers.forEach(function(user) {
        var card = document.createElement('div');
        card.className = 'appid-card';
        card.innerHTML =
            '<div class="appid-code">'
            + user.app_id + '</div>'
            + '<div class="appid-user">👤 '
            + (user.name || 'Unknown') + '</div>'
            + '<div class="appid-date">Created: '
            + (user.created ?
                new Date(user.created)
                    .toLocaleDateString()
                : 'Unknown')
            + '</div>'
            + '<div style="margin-top:12px;'
            + 'display:flex;gap:8px">'
            + '<button class="btn-tiny"'
            + ' onclick="copyText(\''
            + user.app_id + '\')">'
            + '📋 Copy ID</button>'
            + '<button class="btn-tiny"'
            + ' onclick="openUserModal('
            + 'allUsers.find(function(u){'
            + 'return u.id===\''
            + user.id + '\'}))">'
            + '✏️ Edit</button></div>';
        c.appendChild(card);
    });
}

// ============================================
// CREATE USER
// ============================================
function generateAppId() {
    var name = document.getElementById(
        'newName').value.trim()
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '')
        .substring(0, 10);

    var ts = Date.now().toString(36);
    var rnd = Math.random().toString(36)
        .substring(2, 7);

    var appId = name ?
        name + '_' + ts + rnd :
        'app_' + ts + rnd;

    var el = document.getElementById('newAppId');
    el.value = appId;
    el.style.color = '#00E676';
}

function generatePassword() {
    var ch =
        'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
    var nm = '23456789';
    var sp = '@#$!';
    var pass = '';
    pass += ch.charAt(
        Math.floor(Math.random()*ch.length));
    pass += sp.charAt(
        Math.floor(Math.random()*sp.length));
    pass += nm.charAt(
        Math.floor(Math.random()*nm.length));
    for (var i=0;i<7;i++) {
        var all = ch+nm;
        pass += all.charAt(
            Math.floor(Math.random()*all.length));
    }
    pass = pass.split('')
        .sort(function(){
            return Math.random()-0.5;
        }).join('');
    document.getElementById(
        'newPassword').value = pass;
}

function generateEditPassword() {
    var ch =
        'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$!';
    var pass = '';
    for (var i=0;i<10;i++) {
        pass += ch.charAt(
            Math.floor(Math.random()*ch.length));
    }
    document.getElementById(
        'editPassword').value = pass;
}

async function createUser() {
    var name = document.getElementById(
        'newName').value.trim();
    var appId = document.getElementById(
        'newAppId').value.trim();
    var email = document.getElementById(
        'newEmail').value.trim();
    var password = document.getElementById(
        'newPassword').value.trim();
    var notes = document.getElementById(
        'newNotes').value.trim();

    if (!name||!appId||!email||!password) {
        showToast(
            '❌ Fill all required fields',
            'error');
        return;
    }
    if (password.length < 6) {
        showToast(
            '❌ Password min 6 characters',
            'error');
        return;
    }
    if (allUsers.find(function(u){
            return u.app_id===appId;})) {
        showToast(
            '❌ App ID already exists.',
            'error');
        return;
    }

    var newUser = {
        id: generateId(),
        name: name,
        app_id: appId,
        email: email,
        password: password,
        allowed: true,
        notes: notes,
        created: new Date().toISOString()
    };

    allUsers.push(newUser);
    var saved = await saveData();
    if (saved) {
        document.getElementById(
            'infoAppId').textContent = appId;
        document.getElementById(
            'infoEmail').textContent = email;
        document.getElementById(
            'infoPassword').textContent = password;
        document.getElementById('newUserInfo')
            .classList.remove('hidden');
        showToast(
            '✅ User created successfully!',
            'success');
        renderDashboard();
        renderAdminUsers();
    }
}

function copyUserInfo() {
    var appId = document.getElementById(
        'infoAppId').textContent;
    var email = document.getElementById(
        'infoEmail').textContent;
    var password = document.getElementById(
        'infoPassword').textContent;
    copyText('App ID: '+appId+'\nEmail: '
        +email+'\nPassword: '+password);
}

function clearCreateForm() {
    ['newName','newAppId','newEmail',
     'newPassword','newNotes'].forEach(
        function(id) {
            document.getElementById(id)
                .value = '';
        });
    document.getElementById('newUserInfo')
        .classList.add('hidden');
}

// ============================================
// USER MODAL
// ============================================
function openUserModal(user) {
    if (!user) return;
    currentUser = user;
    editingUserId = user.id;

    document.getElementById('modalUserName')
        .textContent = user.name || 'Unknown';
    document.getElementById('modalAppId')
        .textContent = user.app_id || '';
    document.getElementById('modalCreated')
        .textContent = user.created ?
        new Date(user.created)
            .toLocaleDateString() : 'Unknown';
    document.getElementById('modalNotes')
        .textContent = user.notes || 'None';

    var s = document.getElementById(
        'modalStatus');
    s.textContent = user.allowed ?
        '✅ Active' : '🔒 Blocked';
    s.className = 'badge '
        + (user.allowed ? 'active' : 'blocked');

    var bb = document.getElementById('blockBtn');
    bb.textContent = user.allowed ?
        '🔒 Block User' : '🔓 Unblock User';
    bb.className = user.allowed ?
        'btn-danger' : 'btn-primary';

    document.getElementById('editEmail')
        .value = user.email || '';
    document.getElementById('editPassword')
        .value = '';
    document.getElementById('editNotes')
        .value = user.notes || '';
    document.getElementById('modalMsg')
        .classList.add('hidden');
    document.getElementById('userModal')
        .classList.remove('hidden');
}

function closeModal() {
    document.getElementById('userModal')
        .classList.add('hidden');
    currentUser = null;
    editingUserId = null;
}

function copyAppId() {
    copyText(document.getElementById(
        'modalAppId').textContent);
}

async function saveUserChanges() {
    var newEmail = document.getElementById(
        'editEmail').value.trim();
    var newPass = document.getElementById(
        'editPassword').value.trim();
    var newNotes = document.getElementById(
        'editNotes').value.trim();

    var idx = allUsers.findIndex(
        function(u){return u.id===editingUserId;});
    if (idx === -1) return;

    if (newEmail) allUsers[idx].email = newEmail;
    if (newPass) {
        if (newPass.length < 6) {
            showToast(
                '❌ Password min 6 characters',
                'error');
            return;
        }
        allUsers[idx].password = newPass;
    }
    allUsers[idx].notes = newNotes;

    var saved = await saveData();
    if (saved) {
        currentUser = allUsers[idx];
        var msg = document.getElementById(
            'modalMsg');
        msg.textContent =
            '✅ Changes saved successfully!';
        msg.classList.remove('hidden');
        setTimeout(function() {
            msg.classList.add('hidden');
        }, 3000);
        showToast('✅ User updated!', 'success');
        renderDashboard();
        renderAllUsers();
        renderAdminUsers();
    }
}

async function toggleBlock() {
    var idx = allUsers.findIndex(
        function(u){return u.id===editingUserId;});
    if (idx === -1) return;

    allUsers[idx].allowed =
        !allUsers[idx].allowed;

    var saved = await saveData();
    if (saved) {
        currentUser = allUsers[idx];
        var blocked = !allUsers[idx].allowed;

        var bb = document.getElementById(
            'blockBtn');
        bb.textContent = blocked ?
            '🔓 Unblock User' : '🔒 Block User';
        bb.className = blocked ?
            'btn-primary' : 'btn-danger';

        var s = document.getElementById(
            'modalStatus');
        s.textContent = blocked ?
            '🔒 Blocked' : '✅ Active';
        s.className = 'badge '
            + (blocked ? 'blocked' : 'active');

        showToast(
            blocked ?
            '🔒 User blocked' :
            '✅ User unblocked',
            blocked ? 'error' : 'success');

        renderDashboard();
        renderAllUsers();
        renderAdminUsers();
    }
}

async function deleteUser() {
    if (!confirm('Delete "'
            + (currentUser
                ? currentUser.name : '')
            + '"?\nThis cannot be undone!')) {
        return;
    }
    allUsers = allUsers.filter(
        function(u){return u.id!==editingUserId;});
    var saved = await saveData();
    if (saved) {
        closeModal();
        showToast('🗑️ User deleted', 'success');
        renderDashboard();
        renderAllUsers();
        renderAdminUsers();
    }
}

// ============================================
// UTILITIES
// ============================================
function generateId() {
    return Date.now().toString(36)
        + Math.random().toString(36)
            .substr(2, 9);
}

function copyText(text) {
    navigator.clipboard.writeText(text)
        .then(function() {
            showToast('📋 Copied!', 'success');
        })
        .catch(function() {
            var el =
                document.createElement(
                    'textarea');
            el.value = text;
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            document.body.removeChild(el);
            showToast('📋 Copied!', 'success');
        });
}

function showLoading(show) {
    var el = document.getElementById(
        'loadingState');
    if (show) {
        el.classList.add('active');
    } else {
        el.classList.remove('active');
    }
}

function showToast(message, type) {
    type = type || 'success';
    document.querySelectorAll('.toast')
        .forEach(function(t){t.remove();});
    var toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(function() {
        toast.style.animation =
            'slideIn 0.3s ease reverse';
        setTimeout(function() {
            toast.remove();
        }, 300);
    }, 3000);
}

document.addEventListener('keydown',
    function(e) {
        if (e.key === 'Escape') closeModal();
    });