/**
 * useas - Admin Portal Application Script (admin.js)
 * Complete Admin Authentication, Profile/Photo/Password Editor, Course CRUD, Lesson Manager, & Student List.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Admin Auth Gate Elements
    const adminLoginGate = document.getElementById('adminLoginGate');
    const adminLoginForm = document.getElementById('adminLoginForm');
    const adminLoginEmailInput = document.getElementById('adminLoginEmailInput');
    const adminLoginPasswordInput = document.getElementById('adminLoginPasswordInput');
    const adminLoginError = document.getElementById('adminLoginError');
    const adminFirstRunNotice = document.getElementById('adminFirstRunNotice');
    const adminLoginSubmitBtn = document.getElementById('adminLoginSubmitBtn');
    const adminMainContent = document.getElementById('adminMainContent');
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');

    // Admin Profile & Settings Elements
    const openAdminSettingsBtn = document.getElementById('openAdminSettingsBtn');
    const adminSettingsModal = document.getElementById('adminSettingsModal');
    const closeAdminSettingsBtn = document.getElementById('closeAdminSettingsBtn');
    const cancelAdminSettingsBtn = document.getElementById('cancelAdminSettingsBtn');
    const adminSettingsForm = document.getElementById('adminSettingsForm');
    const adminEmailSettingInput = document.getElementById('adminEmailSettingInput');
    const adminNameSettingInput = document.getElementById('adminNameSettingInput');
    const adminNewPasswordInput = document.getElementById('adminNewPasswordInput');
    const adminConfirmPasswordInput = document.getElementById('adminConfirmPasswordInput');
    const adminPhotoFileInput = document.getElementById('adminPhotoFileInput');
    const adminPhotoUrlInput = document.getElementById('adminPhotoUrlInput');
    const removeAdminPhotoBtn = document.getElementById('removeAdminPhotoBtn');

    // Dashboard Stats Elements
    const statTotalCourses = document.getElementById('statTotalCourses');
    const statTotalLessons = document.getElementById('statTotalLessons');
    const statTotalCategories = document.getElementById('statTotalCategories');
    const statTotalRegistrations = document.getElementById('statTotalRegistrations');
    const adminCoursesTableBody = document.getElementById('adminCoursesTableBody');
    const adminRegistrationsTableBody = document.getElementById('adminRegistrationsTableBody');
    const adminRegSearchInput = document.getElementById('adminRegSearchInput');

    // Buttons & View Switcher Tabs
    const openAddCourseBtn = document.getElementById('openAddCourseBtn');
    const resetDemoBtn = document.getElementById('resetDemoBtn');
    const tabAllCoursesBtn = document.getElementById('tabAllCoursesBtn');
    const tabRegistrationsBtn = document.getElementById('tabRegistrationsBtn');
    const adminCoursesSection = document.getElementById('adminCoursesSection');
    const adminRegistrationsSection = document.getElementById('adminRegistrationsSection');
    const tabCoursesCount = document.getElementById('tabCoursesCount');
    const tabRegistrationsCount = document.getElementById('tabRegistrationsCount');

    // Course Modal Elements
    const courseModal = document.getElementById('courseModal');
    const courseModalTitle = document.getElementById('courseModalTitle');
    const closeCourseModalBtn = document.getElementById('closeCourseModalBtn');
    const cancelCourseBtn = document.getElementById('cancelCourseBtn');
    const courseForm = document.getElementById('courseForm');
    const courseIdInput = document.getElementById('courseIdInput');
    const courseTitleInput = document.getElementById('courseTitleInput');
    const courseCategoryInput = document.getElementById('courseCategoryInput');
    const courseLevelInput = document.getElementById('courseLevelInput');
    const courseThumbInput = document.getElementById('courseThumbInput');
    const courseThumbFileInput = document.getElementById('courseThumbFileInput');
    const courseDescInput = document.getElementById('courseDescInput');
    const courseIsTopInput = document.getElementById('courseIsTopInput');
    const courseIsScrollingInput = document.getElementById('courseIsScrollingInput');
    const courseIsPublishedInput = document.getElementById('courseIsPublishedInput');

    // Admin Abhyas Lookup Elements
    const adminAbhyasLookupForm = document.getElementById('adminAbhyasLookupForm');
    const adminAbhyasSucInput = document.getElementById('adminAbhyasSucInput');
    const adminAbhyasFetchBtn = document.getElementById('adminAbhyasFetchBtn');
    const adminAbhyasErrorBox = document.getElementById('adminAbhyasErrorBox');
    const adminAbhyasResultCard = document.getElementById('adminAbhyasResultCard');
    const adminAbhyasName = document.getElementById('adminAbhyasName');
    const adminAbhyasSuc = document.getElementById('adminAbhyasSuc');
    const adminAbhyasEmail = document.getElementById('adminAbhyasEmail');
    const adminAbhyasGroup = document.getElementById('adminAbhyasGroup');

    // Lessons Modal Elements
    const lessonsModal = document.getElementById('lessonsModal');
    const manageCourseTitle = document.getElementById('manageCourseTitle');
    const manageCourseCategory = document.getElementById('manageCourseCategory');
    const closeLessonsModalBtn = document.getElementById('closeLessonsModalBtn');
    const lessonForm = document.getElementById('lessonForm');
    const lessonIdInput = document.getElementById('lessonIdInput');
    const lessonTitleInput = document.getElementById('lessonTitleInput');
    const lessonUrlInput = document.getElementById('lessonUrlInput');
    const lessonDurationInput = document.getElementById('lessonDurationInput');
    const lessonDescInput = document.getElementById('lessonDescInput');
    const previewBtn = document.getElementById('previewBtn');
    const videoPreviewWrap = document.getElementById('videoPreviewWrap');
    const previewIframe = document.getElementById('previewIframe');
    const lessonsTableContainer = document.getElementById('lessonsTableContainer');
    const adminLessonsTotalBadge = document.getElementById('adminLessonsTotalBadge');
    const adminLessonSearchInput = document.getElementById('adminLessonSearchInput');
    const adminLessonJumpInput = document.getElementById('adminLessonJumpInput');
    const bulkVideoFileInput = document.getElementById('bulkVideoFileInput');
    const bulkVideoTextInput = document.getElementById('bulkVideoTextInput');
    const bulkImportStatus = document.getElementById('bulkImportStatus');
    const bulkImportBtn = document.getElementById('bulkImportBtn');

    // Toast Container
    const toastContainer = document.getElementById('toastContainer');

    // State
    let activeManagingCourseId = null;
    let regSearchQuery = '';
    let tempAdminPhotoData = '';
    let adminRequiresClaim = false;
    let adminLessonVirtualizer = null;
    let adminFilteredLessons = [];
    let pendingBulkFile = null;

    // Initialize Admin Console
    initAdminAuth();
    initAdmin();

    async function refreshAdminAuthStatus() {
        try {
            const headers = {};
            const existingToken = window.UseasStore ? window.UseasStore.getAdminToken() : '';
            if (existingToken) headers.Authorization = 'Bearer ' + existingToken;

            const verifyResp = await fetch('/api/admin/verify', {
                cache: 'no-store',
                credentials: 'same-origin',
                headers
            });
            if (verifyResp.ok) {
                const verifyData = await verifyResp.json().catch(() => ({}));
                if (verifyData && verifyData.valid && verifyData.token && window.UseasStore) {
                    window.UseasStore.setAdminToken(verifyData.token);
                    if (verifyData.profile) {
                        window.UseasStore.updateAdminProfile(verifyData.profile);
                    }
                    checkAdminSession();
                    renderAdminDashboard();
                    renderAdminRegistrations();
                }
            } else if (existingToken && window.UseasStore) {
                window.UseasStore.logoutAdmin();
                checkAdminSession();
            }
        } catch (err) {}

        try {
            const resp = await fetch('/api/admin/status', { cache: 'no-store' });
            if (!resp.ok) return;
            const status = await resp.json();
            adminRequiresClaim = Boolean(!status.passwordConfigured && !status.claimed);

            if (adminFirstRunNotice) {
                adminFirstRunNotice.style.display = adminRequiresClaim ? 'block' : 'none';
            }
            if (adminLoginEmailInput && !adminLoginEmailInput.value && status.defaultEmail) {
                adminLoginEmailInput.value = status.defaultEmail;
            }
            if (adminLoginPasswordInput) {
                adminLoginPasswordInput.placeholder = adminRequiresClaim
                    ? 'Create admin password (min 6 characters)'
                    : 'Enter admin password';
            }
            if (adminLoginSubmitBtn) {
                adminLoginSubmitBtn.innerHTML = adminRequiresClaim
                    ? '<i class="fa-solid fa-shield-halved"></i> Set Password & Unlock Console'
                    : '<i class="fa-solid fa-right-to-bracket"></i> Unlock Admin Console';
            }
        } catch (err) {}
    }

    function initAdminAuth() {
        checkAdminSession();
        refreshAdminAuthStatus();

        if (adminLoginForm) {
            adminLoginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (adminLoginError) adminLoginError.style.display = 'none';

                const emailOrName = adminLoginEmailInput ? adminLoginEmailInput.value.trim() : '';
                const password = adminLoginPasswordInput ? adminLoginPasswordInput.value : '';

                if (adminRequiresClaim && password.length < 6) {
                    if (adminLoginError) {
                        adminLoginError.textContent = 'Please choose an admin password with at least 6 characters.';
                        adminLoginError.style.display = 'block';
                    }
                    return;
                }

                if (adminLoginSubmitBtn) {
                    adminLoginSubmitBtn.disabled = true;
                    adminLoginSubmitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';
                }

                try {
                    const endpoint = adminRequiresClaim ? '/api/admin/claim' : '/api/admin/login';
                    const resp = await fetch(endpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ identifier: emailOrName, password })
                    });
                    const data = await resp.json().catch(() => ({}));

                    if (resp.ok && data.success && data.token) {
                        adminRequiresClaim = false;
                        if (adminFirstRunNotice) adminFirstRunNotice.style.display = 'none';
                        window.UseasStore.setAdminToken(data.token);
                        if (data.profile) {
                            window.UseasStore.updateAdminProfile(data.profile);
                        }
                        adminLoginForm.reset();
                        checkAdminSession();
                        renderAdminDashboard();
                        renderAdminRegistrations();
                        showToast('Welcome to the Admin Console!', 'success');
                    } else {
                        if (adminLoginError) {
                            adminLoginError.textContent = data.error || 'Invalid administrator credentials.';
                            adminLoginError.style.display = 'block';
                        }
                        await refreshAdminAuthStatus();
                    }
                } catch (err) {
                    if (adminLoginError) {
                        adminLoginError.textContent = 'Unable to reach authentication server.';
                        adminLoginError.style.display = 'block';
                    }
                } finally {
                    if (adminLoginSubmitBtn) {
                        adminLoginSubmitBtn.disabled = false;
                        adminLoginSubmitBtn.innerHTML = adminRequiresClaim
                            ? '<i class="fa-solid fa-shield-halved"></i> Set Password & Unlock Console'
                            : '<i class="fa-solid fa-right-to-bracket"></i> Unlock Admin Console';
                    }
                }
            });
        }

        if (adminLogoutBtn) {
            adminLogoutBtn.addEventListener('click', () => {
                const token = window.UseasStore.getAdminToken();
                fetch('/api/admin/logout', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'X-Requested-With': 'UseasAdmin',
                        ...(token ? { 'Authorization': 'Bearer ' + token } : {})
                    }
                }).catch(() => {});
                window.UseasStore.logoutAdmin();
                checkAdminSession();
                refreshAdminAuthStatus();
                showToast('Admin session locked.', 'info');
            });
        }
    }

    function checkAdminSession() {
        const isAuth = window.UseasStore.isAdminAuthenticated();
        if (isAuth) {
            if (adminLoginGate) {
                adminLoginGate.classList.remove('active');
                adminLoginGate.style.display = 'none';
            }
            if (adminMainContent) adminMainContent.style.display = 'block';
            updateAdminHeaderProfile();
        } else {
            if (adminLoginGate) {
                adminLoginGate.style.display = 'flex';
                adminLoginGate.classList.add('active');
            }
            if (adminMainContent) adminMainContent.style.display = 'none';
        }
    }

    function updateAdminHeaderProfile() {
        const profile = window.UseasStore.getAdminProfile();
        const navAdminPhoto = document.getElementById('navAdminPhoto');
        const navAdminAvatarFallback = document.getElementById('navAdminAvatarFallback');
        const navAdminNameText = document.getElementById('navAdminNameText');

        const displayName = profile.name || profile.email || 'Admin';
        const initial = displayName.charAt(0).toUpperCase();

        if (navAdminNameText) navAdminNameText.textContent = displayName;
        if (navAdminAvatarFallback) navAdminAvatarFallback.textContent = initial;

        if (profile.photo && navAdminPhoto) {
            navAdminPhoto.src = profile.photo;
            navAdminPhoto.style.display = 'block';
            if (navAdminAvatarFallback) navAdminAvatarFallback.style.display = 'none';
        } else {
            if (navAdminPhoto) navAdminPhoto.style.display = 'none';
            if (navAdminAvatarFallback) navAdminAvatarFallback.style.display = 'flex';
        }
    }

    function renderAbhyasLoginPublishBar() {
        const btn = document.getElementById('adminToggleAbhyasLoginBtn');
        const statusText = document.getElementById('adminAbhyasLoginStatusText');
        const isPublished = Boolean(
            window.UseasStore &&
            typeof window.UseasStore.getSiteSettings === 'function' &&
            window.UseasStore.getSiteSettings().showAbhyasLogin
        );

        if (statusText) {
            statusText.textContent = isPublished
                ? 'Published — "Login with Abhyas SUC" button is currently visible to customers.'
                : 'Hidden — "Login with Abhyas SUC" button is hidden from customers. Click Publish to show it.';
        }

        if (btn) {
            if (isPublished) {
                btn.className = 'btn btn-success btn-sm';
                btn.innerHTML = '<i class="fa-solid fa-eye"></i> Published to Customer (Click to Hide)';
            } else {
                btn.className = 'btn btn-primary btn-sm';
                btn.innerHTML = '<i class="fa-solid fa-globe"></i> Publish to Customer';
            }
        }
    }

    function renderSucFieldControlBar() {
        const btn = document.getElementById('adminToggleSucFieldBtn');
        const statusText = document.getElementById('adminSucFieldStatusText');
        const isVisible = Boolean(
            window.UseasStore &&
            typeof window.UseasStore.getSiteSettings === 'function' &&
            window.UseasStore.getSiteSettings().showStudentSucField
        );

        if (statusText) {
            statusText.textContent = isVisible
                ? 'Visible — Student SUC Code field is currently shown on Login, Sign Up & Course Registration forms.'
                : 'Hidden — Students log in with Email or Student Name & Password. Click Show to enable SUC Code input.';
        }

        if (btn) {
            if (isVisible) {
                btn.className = 'btn btn-success btn-sm';
                btn.innerHTML = '<i class="fa-solid fa-eye-slash"></i> SUC Code Visible (Click to Hide)';
            } else {
                btn.className = 'btn btn-primary btn-sm';
                btn.innerHTML = '<i class="fa-solid fa-eye"></i> Show SUC Code on Login';
            }
        }
    }

    function initAdmin() {
        renderAdminDashboard();
        renderAdminRegistrations();
        renderAbhyasLoginPublishBar();
        renderSucFieldControlBar();
        setupAdminEventListeners();
        setupAdminSettingsHandlers();

        window.addEventListener('courses-updated', () => renderAdminDashboard());
        window.addEventListener('registrations-updated', () => renderAdminRegistrations());
        window.addEventListener('student-auth-changed', () => renderAdminRegistrations());
        window.addEventListener('admin-profile-updated', () => updateAdminHeaderProfile());
        window.addEventListener('site-settings-updated', () => {
            renderAbhyasLoginPublishBar();
            renderSucFieldControlBar();
        });
        window.addEventListener('storage', (e) => {
            if (e.key === 'useas_courses_v1') renderAdminDashboard();
            if (e.key === 'useas_registrations_v1' || e.key === 'useas_students_v1') renderAdminRegistrations();
            if (e.key === 'useas_admin_profile_v1') updateAdminHeaderProfile();
            if (e.key === 'useas_site_settings_v1') {
                renderAbhyasLoginPublishBar();
                renderSucFieldControlBar();
            }
        });

        const adminToggleAbhyasLoginBtn = document.getElementById('adminToggleAbhyasLoginBtn');
        if (adminToggleAbhyasLoginBtn) {
            adminToggleAbhyasLoginBtn.addEventListener('click', () => {
                if (!window.UseasStore || typeof window.UseasStore.getSiteSettings !== 'function') return;
                const current = Boolean(window.UseasStore.getSiteSettings().showAbhyasLogin);
                const nextState = !current;
                window.UseasStore.updateSiteSettings({ showAbhyasLogin: nextState });
                renderAbhyasLoginPublishBar();
                showToast(
                    nextState
                        ? 'Abhyas Login button published to Customer Portal!'
                        : 'Abhyas Login button hidden from Customer Portal.',
                    nextState ? 'success' : 'info'
                );
            });
        }

        const adminToggleSucFieldBtn = document.getElementById('adminToggleSucFieldBtn');
        if (adminToggleSucFieldBtn) {
            adminToggleSucFieldBtn.addEventListener('click', () => {
                if (!window.UseasStore || typeof window.UseasStore.getSiteSettings !== 'function') return;
                const current = Boolean(window.UseasStore.getSiteSettings().showStudentSucField);
                const nextState = !current;
                window.UseasStore.updateSiteSettings({ showStudentSucField: nextState });
                renderSucFieldControlBar();
                showToast(
                    nextState
                        ? 'Student SUC Code field is now visible on Login & Sign Up pages.'
                        : 'Student SUC Code field hidden. Students use Email or Name + Password.',
                    nextState ? 'success' : 'info'
                );
            });
        }

        if (adminRegSearchInput) {
            adminRegSearchInput.addEventListener('input', (e) => {
                regSearchQuery = e.target.value.toLowerCase().trim();
                renderAdminRegistrations();
            });
        }

        if (tabAllCoursesBtn) {
            tabAllCoursesBtn.addEventListener('click', () => switchAdminView('courses'));
        }
        if (tabRegistrationsBtn) {
            tabRegistrationsBtn.addEventListener('click', () => switchAdminView('registrations'));
        }
        switchAdminView('courses');
    }

    function switchAdminView(tabName) {
        const showCourses = tabName !== 'registrations';
        if (adminCoursesSection) adminCoursesSection.style.display = showCourses ? 'block' : 'none';
        if (adminRegistrationsSection) adminRegistrationsSection.style.display = showCourses ? 'none' : 'block';

        if (tabAllCoursesBtn) {
            tabAllCoursesBtn.classList.toggle('active', showCourses);
            tabAllCoursesBtn.setAttribute('aria-selected', showCourses ? 'true' : 'false');
        }
        if (tabRegistrationsBtn) {
            tabRegistrationsBtn.classList.toggle('active', !showCourses);
            tabRegistrationsBtn.setAttribute('aria-selected', !showCourses ? 'true' : 'false');
        }

        if (!showCourses) {
            renderAdminRegistrations();
        }
    }

    function setupAdminSettingsHandlers() {
        const updatePhotoPreview = (photoSrc, nameText) => {
            const previewImg = document.getElementById('settingsAdminPhotoPreview');
            const fallbackDiv = document.getElementById('settingsAdminAvatarFallback');
            const initial = (nameText || 'A').trim().charAt(0).toUpperCase();

            if (fallbackDiv) fallbackDiv.textContent = initial;

            if (photoSrc) {
                if (previewImg) {
                    previewImg.src = photoSrc;
                    previewImg.style.display = 'block';
                }
                if (fallbackDiv) fallbackDiv.style.display = 'none';
                if (removeAdminPhotoBtn) removeAdminPhotoBtn.style.display = 'inline-flex';
            } else {
                if (previewImg) {
                    previewImg.src = '';
                    previewImg.style.display = 'none';
                }
                if (fallbackDiv) fallbackDiv.style.display = 'flex';
                if (removeAdminPhotoBtn) removeAdminPhotoBtn.style.display = 'none';
            }
        };

        if (openAdminSettingsBtn) {
            openAdminSettingsBtn.addEventListener('click', () => {
                const profile = window.UseasStore.getAdminProfile();
                adminEmailSettingInput.value = profile.email || 'ssrdevelopers@gmail.com';
                adminNameSettingInput.value = profile.name || 'SSR Developers Admin';
                adminNewPasswordInput.value = '';
                adminConfirmPasswordInput.value = '';
                tempAdminPhotoData = profile.photo || '';
                adminPhotoUrlInput.value = (profile.photo && !profile.photo.startsWith('data:')) ? profile.photo : '';
                updatePhotoPreview(tempAdminPhotoData, profile.name || profile.email);

                adminSettingsModal.classList.add('active');
                document.body.style.overflow = 'hidden';
            });
        }

        const closeSettings = () => {
            adminSettingsModal.classList.remove('active');
            document.body.style.overflow = 'auto';
        };

        if (closeAdminSettingsBtn) closeAdminSettingsBtn.addEventListener('click', closeSettings);
        if (cancelAdminSettingsBtn) cancelAdminSettingsBtn.addEventListener('click', closeSettings);

        if (adminSettingsModal) {
            adminSettingsModal.addEventListener('click', (e) => {
                if (e.target === adminSettingsModal) closeSettings();
            });
        }

        if (adminPhotoFileInput) {
            adminPhotoFileInput.addEventListener('change', async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                try {
                    if (window.UseasUtils && typeof window.UseasUtils.compressImageFile === 'function') {
                        tempAdminPhotoData = await window.UseasUtils.compressImageFile(file, 320, 320, 0.85);
                    } else {
                        tempAdminPhotoData = await new Promise((resolve, reject) => {
                            const reader = new FileReader();
                            reader.onload = (ev) => resolve(ev.target.result);
                            reader.onerror = () => reject(new Error('Read failed'));
                            reader.readAsDataURL(file);
                        });
                    }
                    adminPhotoUrlInput.value = '';
                    updatePhotoPreview(tempAdminPhotoData, adminNameSettingInput.value);
                    showToast('Profile photo compressed and ready to save.', 'info');
                } catch (err) {
                    showToast('Could not read the selected image file.', 'danger');
                }
            });
        }

        if (adminPhotoUrlInput) {
            adminPhotoUrlInput.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                tempAdminPhotoData = val;
                updatePhotoPreview(tempAdminPhotoData, adminNameSettingInput.value);
            });
        }

        if (removeAdminPhotoBtn) {
            removeAdminPhotoBtn.addEventListener('click', () => {
                tempAdminPhotoData = '';
                adminPhotoUrlInput.value = '';
                adminPhotoFileInput.value = '';
                updatePhotoPreview('', adminNameSettingInput.value);
            });
        }

        if (adminSettingsForm) {
            adminSettingsForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const newEmail = adminEmailSettingInput.value.trim();
                const newName = adminNameSettingInput.value.trim();
                const newPass = adminNewPasswordInput.value;
                const confirmPass = adminConfirmPasswordInput.value;

                if (!newEmail || !newName) {
                    showToast('Admin email and display name are required.', 'danger');
                    return;
                }

                if (newPass || confirmPass) {
                    if (newPass.length < 6) {
                        showToast('Password must be at least 6 characters long.', 'danger');
                        return;
                    }
                    if (newPass !== confirmPass) {
                        showToast('New passwords do not match!', 'danger');
                        return;
                    }
                }

                const token = window.UseasStore.getAdminToken();
                try {
                    const resp = await fetch('/api/admin/profile', {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Requested-With': 'UseasAdmin',
                            ...(token ? { 'Authorization': 'Bearer ' + token } : {})
                        },
                        body: JSON.stringify({
                            email: newEmail,
                            name: newName,
                            password: newPass || undefined,
                            photo: tempAdminPhotoData
                        })
                    });

                    if (resp.status === 401) {
                        window.UseasStore.logoutAdmin();
                        closeSettings();
                        checkAdminSession();
                        refreshAdminAuthStatus();
                        showToast('Admin session expired. Please sign in again.', 'danger');
                        return;
                    }

                    const data = await resp.json().catch(() => ({}));
                    if (!resp.ok || !data.success) {
                        showToast(data.error || 'Could not update admin settings.', 'danger');
                        return;
                    }
                } catch (err) {
                    showToast('Unable to save admin settings to server.', 'danger');
                    return;
                }

                window.UseasStore.updateAdminProfile({
                    email: newEmail,
                    name: newName,
                    photo: tempAdminPhotoData
                });

                updateAdminHeaderProfile();
                closeSettings();
                showToast('Admin profile, photo & password saved!', 'success');
            });
        }
    }

    function setupAdminEventListeners() {
        if (openAddCourseBtn) {
            openAddCourseBtn.addEventListener('click', openAddCourseModal);
        }

        if (resetDemoBtn) {
            let resetConfirmTimer = null;
            resetDemoBtn.addEventListener('click', () => {
                if (resetDemoBtn.dataset.confirmReset !== 'true') {
                    resetDemoBtn.dataset.confirmReset = 'true';
                    resetDemoBtn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Click Again to Confirm';
                    showToast('Click "Confirm" within 4 seconds to clear all courses.', 'warning');
                    clearTimeout(resetConfirmTimer);
                    resetConfirmTimer = setTimeout(() => {
                        resetDemoBtn.dataset.confirmReset = 'false';
                        resetDemoBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Clear All Courses';
                    }, 4000);
                    return;
                }
                clearTimeout(resetConfirmTimer);
                resetDemoBtn.dataset.confirmReset = 'false';
                resetDemoBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Clear All Courses';
                window.UseasStore.resetToDefault();
                renderAdminDashboard();
                renderAdminRegistrations();
                showToast('All courses cleared.', 'danger');
            });
        }

        if (closeCourseModalBtn) closeCourseModalBtn.addEventListener('click', closeCourseModal);
        if (cancelCourseBtn) cancelCourseBtn.addEventListener('click', closeCourseModal);

        if (courseModal) {
            courseModal.addEventListener('click', (e) => {
                if (e.target === courseModal) closeCourseModal();
            });
        }

        // Course Form Submit & Direct Button Click Fallback
        if (courseForm) {
            courseForm.addEventListener('submit', handleCourseSubmit);
            const saveCourseSubmitBtn = courseForm.querySelector('button[type="submit"]');
            if (saveCourseSubmitBtn) {
                saveCourseSubmitBtn.addEventListener('click', (e) => {
                    if (courseForm.checkValidity()) {
                        e.preventDefault();
                        handleCourseSubmit(e);
                    }
                });
            }
        }

        if (closeLessonsModalBtn) {
            closeLessonsModalBtn.addEventListener('click', closeLessonsModal);
        }

        if (lessonsModal) {
            lessonsModal.addEventListener('click', (e) => {
                if (e.target === lessonsModal) closeLessonsModal();
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeCourseModal();
                closeLessonsModal();
                if (adminSettingsModal) adminSettingsModal.classList.remove('active');
            }
        });

        if (lessonForm) {
            lessonForm.addEventListener('submit', handleLessonSubmit);
        }

        if (previewBtn) {
            previewBtn.addEventListener('click', handleVideoPreview);
        }

        if (courseThumbFileInput) {
            courseThumbFileInput.addEventListener('change', async (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                try {
                    const compressed = (window.UseasUtils && typeof window.UseasUtils.compressImageFile === 'function')
                        ? await window.UseasUtils.compressImageFile(file, 960, 540, 0.82)
                        : await new Promise((resolve, reject) => {
                            const r = new FileReader();
                            r.onload = (ev) => resolve(ev.target.result);
                            r.onerror = () => reject(new Error('Read failed'));
                            r.readAsDataURL(file);
                        });
                    if (courseThumbInput) courseThumbInput.value = compressed;
                    showToast('Thumbnail image compressed & attached!', 'success');
                } catch (err) {
                    showToast('Could not process selected thumbnail image.', 'danger');
                } finally {
                    courseThumbFileInput.value = '';
                }
            });
        }

        if (adminLessonSearchInput) {
            adminLessonSearchInput.addEventListener('input', () => {
                if (!activeManagingCourseId) return;
                const course = window.UseasStore.getCourseById(activeManagingCourseId);
                if (course) renderLessonsTable(course);
            });
        }

        if (adminLessonJumpInput) {
            const jumpAdminStep = () => {
                const raw = parseInt(adminLessonJumpInput.value, 10);
                if (!raw || raw < 1 || adminFilteredLessons.length === 0) return;
                const targetPos = adminFilteredLessons.findIndex(item => (item.originalIndex + 1) === raw);
                const idx = targetPos >= 0 ? targetPos : Math.min(raw - 1, adminFilteredLessons.length - 1);
                if (adminLessonVirtualizer) adminLessonVirtualizer.scrollToIndex(idx);
            };
            adminLessonJumpInput.addEventListener('change', jumpAdminStep);
            adminLessonJumpInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    jumpAdminStep();
                }
            });
        }

        if (bulkVideoFileInput) {
            bulkVideoFileInput.addEventListener('change', async (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                pendingBulkFile = file;
                const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
                if (file.size <= 200 * 1024) {
                    try {
                        const text = await file.text();
                        if (bulkVideoTextInput) bulkVideoTextInput.value = text;
                        if (bulkImportStatus) {
                            bulkImportStatus.textContent = `Loaded "${file.name}" (${(file.size / 1024).toFixed(1)} KB). Click "Import Videos to Course".`;
                        }
                    } catch (err) {
                        showToast('Could not read uploaded file.', 'danger');
                    }
                } else {
                    if (bulkVideoTextInput) bulkVideoTextInput.value = '';
                    if (bulkImportStatus) {
                        bulkImportStatus.textContent = `Heavy file ready: "${file.name}" (${sizeMb} MB). Click "Import Videos to Course" to stream-import smoothly.`;
                    }
                }
            });
        }

        if (bulkImportBtn) {
            bulkImportBtn.addEventListener('click', handleBulkVideoImport);
        }

        if (adminAbhyasLookupForm) {
            adminAbhyasLookupForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (adminAbhyasErrorBox) {
                    adminAbhyasErrorBox.style.display = 'none';
                    adminAbhyasErrorBox.textContent = '';
                }
                const digitsOnly = (adminAbhyasSucInput ? adminAbhyasSucInput.value : '').replace(/\D/g, '');
                if (digitsOnly.length < 10) {
                    if (adminAbhyasErrorBox) {
                        adminAbhyasErrorBox.textContent = 'Please enter a valid 10-digit Abhyas SUC number.';
                        adminAbhyasErrorBox.style.display = 'block';
                    }
                    return;
                }
                const sucCode = digitsOnly.slice(-10);
                if (adminAbhyasSucInput) adminAbhyasSucInput.value = sucCode;

                if (adminAbhyasFetchBtn) {
                    adminAbhyasFetchBtn.disabled = true;
                    adminAbhyasFetchBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Fetching...';
                }

                try {
                    let s = null;
                    let errorMsg = '';

                    try {
                        const response = await fetch(`/api/abhyas/student/${encodeURIComponent(sucCode)}`);
                        const contentType = response.headers.get('content-type') || '';
                        if (contentType.includes('application/json')) {
                            const json = await response.json();
                            if (response.ok && json.status === 'success' && json.data) {
                                s = json.data;
                            } else if (response.status === 404 || response.status === 400) {
                                errorMsg = json.message || '';
                            }
                        }
                    } catch (proxyErr) {}

                    if (!s && !errorMsg) {
                        const fetchDirect = async (url) => {
                            try {
                                const r = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
                                if (!r.ok) return null;
                                return await r.json();
                            } catch (err) {
                                return null;
                            }
                        };
                        const [regPayload, msPayload] = await Promise.all([
                            fetchDirect(`https://analysis.aditya.ac.in/aep/api/studentreg/getbyid/${encodeURIComponent(sucCode)}`),
                            fetchDirect(`https://touchstone.aditya.ac.in/degree/v23/touchstoneapi/milestones/${encodeURIComponent(sucCode)}`)
                        ]);

                        let name = '';
                        let suc = '';
                        let email = '';
                        let group = '';

                        const regRec = Array.isArray(regPayload) ? regPayload[0] : (regPayload && typeof regPayload === 'object' ? regPayload : null);
                        if (regRec) {
                            const info = Array.isArray(regRec.studentinfo) && regRec.studentinfo[0] ? regRec.studentinfo[0] : {};
                            name = String(info.student_name || regRec.studentname || regRec.student_name || regRec.name || '').trim();
                            suc = String(info.student_no || regRec.suc || regRec.student_no || '').trim();
                            email = String(info.email || regRec.studentemail || regRec.email || '').trim().toLowerCase();
                            group = String(info.section_name || info.section || regRec.section_name || regRec.section || info.group || regRec.group || info.course_name || '').trim();
                        }

                        const msRec = Array.isArray(msPayload) ? msPayload[0] : (msPayload && typeof msPayload === 'object' ? msPayload : null);
                        if (msRec) {
                            if (!name) name = String(msRec.studentname || msRec.student_name || msRec.name || '').trim();
                            if (!suc) suc = String(msRec.suc || msRec.student_no || '').trim();
                            if (!email) email = String(msRec.studentemail || msRec.email || '').trim().toLowerCase();
                            if (!group) group = String(msRec.section || msRec.section_name || msRec.group || '').trim();
                        }

                        if (name || suc || email || group) {
                            s = { name, sucCode: suc || sucCode, email, group };
                        }
                    }

                    if (s) {
                        if (adminAbhyasName) adminAbhyasName.textContent = s.name || 'N/A';
                        if (adminAbhyasSuc) adminAbhyasSuc.textContent = s.sucCode || sucCode;
                        if (adminAbhyasEmail) adminAbhyasEmail.textContent = s.email || 'Not provided';
                        if (adminAbhyasGroup) adminAbhyasGroup.textContent = s.group || 'N/A';
                        if (adminAbhyasResultCard) adminAbhyasResultCard.style.display = 'grid';

                        if (window.UseasStore && typeof window.UseasStore.loginOrRegisterAbhyasStudent === 'function') {
                            // Keep student directory updated without altering active student session
                            const prevCurrent = window.UseasStore.getCurrentStudent();
                            window.UseasStore.loginOrRegisterAbhyasStudent({
                                name: s.name || 'Abhyas Student',
                                email: s.email || '',
                                group: s.group || '',
                                sucCode: s.sucCode || sucCode
                            });
                            if (!prevCurrent) {
                                window.UseasStore.logoutStudent();
                            } else if (prevCurrent.sucCode !== (s.sucCode || sucCode)) {
                                window.UseasStore.currentStudent = prevCurrent;
                                window.UseasStore.persistData('useas_current_student_v1', prevCurrent);
                            }
                            renderAdminRegistrations();
                        }
                    } else {
                        if (adminAbhyasResultCard) adminAbhyasResultCard.style.display = 'none';
                        if (adminAbhyasErrorBox) {
                            adminAbhyasErrorBox.textContent = errorMsg || `No student record found for SUC Code ${sucCode}.`;
                            adminAbhyasErrorBox.style.display = 'block';
                        }
                    }
                } catch (err) {
                    if (adminAbhyasResultCard) adminAbhyasResultCard.style.display = 'none';
                    if (adminAbhyasErrorBox) {
                        adminAbhyasErrorBox.textContent = 'Unable to reach student lookup service right now.';
                        adminAbhyasErrorBox.style.display = 'block';
                    }
                } finally {
                    if (adminAbhyasFetchBtn) {
                        adminAbhyasFetchBtn.disabled = false;
                        adminAbhyasFetchBtn.innerHTML = '<i class="fa-solid fa-search"></i> Fetch Details';
                    }
                }
            });
        }

        if (adminCoursesTableBody) {
            adminCoursesTableBody.addEventListener('click', (e) => {
                const togglePublishBtn = e.target.closest('.toggle-publish-btn');
                if (togglePublishBtn) {
                    const courseId = togglePublishBtn.getAttribute('data-id');
                    const course = window.UseasStore ? window.UseasStore.getCourseById(courseId) : null;
                    if (course && window.UseasStore) {
                        const currentlyPublished = course.isPublished !== false;
                        const nextState = !currentlyPublished;
                        window.UseasStore.updateCourseDisplayFlags(courseId, { isPublished: nextState });
                        renderAdminDashboard();
                        showToast(
                            nextState ? `"${course.title}" published to users (Abhyas login active).` : `"${course.title}" unpublished from user portal.`,
                            nextState ? 'success' : 'info'
                        );
                    }
                    return;
                }

                const toggleTopBtn = e.target.closest('.toggle-top-btn');
                if (toggleTopBtn) {
                    const courseId = toggleTopBtn.getAttribute('data-id');
                    const course = window.UseasStore ? window.UseasStore.getCourseById(courseId) : null;
                    if (course && window.UseasStore) {
                        const nextState = !course.isTop;
                        window.UseasStore.updateCourseDisplayFlags(courseId, { isTop: nextState });
                        renderAdminDashboard();
                        showToast(
                            nextState ? `"${course.title}" pinned to Top Courses.` : `"${course.title}" removed from Top Courses.`,
                            'success'
                        );
                    }
                    return;
                }

                const toggleScrollBtn = e.target.closest('.toggle-scroll-btn');
                if (toggleScrollBtn) {
                    const courseId = toggleScrollBtn.getAttribute('data-id');
                    const course = window.UseasStore ? window.UseasStore.getCourseById(courseId) : null;
                    if (course && window.UseasStore) {
                        const currentlyScrolling = course.isScrolling !== false;
                        const nextState = !currentlyScrolling;
                        window.UseasStore.updateCourseDisplayFlags(courseId, { isScrolling: nextState });
                        renderAdminDashboard();
                        showToast(
                            nextState ? `"${course.title}" added to Scrolling Banner.` : `"${course.title}" hidden from Scrolling Banner.`,
                            'info'
                        );
                    }
                    return;
                }

                const manageBtn = e.target.closest('.manage-lessons-btn');
                if (manageBtn) {
                    const courseId = manageBtn.getAttribute('data-id');
                    openManageVideosModal(courseId);
                    return;
                }

                const editBtn = e.target.closest('.edit-course-btn');
                if (editBtn) {
                    const courseId = editBtn.getAttribute('data-id');
                    openEditCourseModal(courseId);
                    return;
                }

                const deleteBtn = e.target.closest('.delete-course-btn');
                if (deleteBtn) {
                    const courseId = deleteBtn.getAttribute('data-id');
                    handleCourseDelete(courseId, deleteBtn);
                    return;
                }
            });
        }
    }

    function renderAdminDashboard() {
        const courses = window.UseasStore ? window.UseasStore.getCourses() : [];

        const totalCourses = courses.length;
        let totalLessons = 0;
        const categoriesSet = new Set();

        courses.forEach(c => {
            if (c.lessons) totalLessons += c.lessons.length;
            if (c.category) categoriesSet.add(c.category);
        });

        if (statTotalCourses) statTotalCourses.textContent = totalCourses;
        if (tabCoursesCount) tabCoursesCount.textContent = totalCourses;
        if (statTotalLessons) statTotalLessons.textContent = totalLessons;
        if (statTotalCategories) statTotalCategories.textContent = categoriesSet.size;

        if (!adminCoursesTableBody) return;

        if (courses.length === 0) {
            adminCoursesTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state" style="padding: 2rem;">
                        <i class="fa-solid fa-folder-open" style="font-size: 2rem; margin-bottom: 0.5rem;"></i>
                        <p>No courses found. Click "+ Add New Course" to get started.</p>
                    </td>
                </tr>
            `;
            return;
        }

        adminCoursesTableBody.innerHTML = courses.map(course => {
            const lessonCount = course.lessons ? course.lessons.length : 0;
            const isTop = Boolean(course.isTop);
            const isScrolling = course.isScrolling !== false;
            const isPublished = course.isPublished !== false;

            return `
                <tr>
                    <td>
                        <img src="${course.thumbnail}" alt="${course.title}" class="table-thumb" onerror="this.onerror=null;this.src='/src/assets/images/hero_learning_studio_1795867330698.jpg'">
                    </td>
                    <td>
                        <strong style="color: var(--text-main); font-weight: 600;">${course.title}</strong>
                        <div style="font-size: 0.78rem; color: var(--text-dim); text-overflow: ellipsis; overflow: hidden; max-width: 260px; white-space: nowrap;">
                            ${course.description}
                        </div>
                    </td>
                    <td>
                        <span class="badge-category" style="position: static; white-space: nowrap;">${course.category || 'General'}</span>
                    </td>
                    <td><span style="color: var(--text-muted); white-space: nowrap;">${course.level || 'All Levels'}</span></td>
                    <td>
                        <span class="btn-sm" style="background: rgba(99, 102, 241, 0.1); color: var(--primary-dark); border: 1px solid rgba(99, 102, 241, 0.2); white-space: nowrap; display: inline-flex; align-items: center; gap: 0.35rem;">
                            <i class="fa-solid fa-video"></i> ${lessonCount} Lessons
                        </span>
                    </td>
                    <td>
                        <div class="admin-display-toggles">
                            <button type="button" class="admin-flag-btn toggle-publish-btn ${isPublished ? 'active-publish' : ''}" data-id="${course.id}" title="Publish or unpublish this course for users">
                                <i class="fa-solid fa-globe"></i> ${isPublished ? 'Published' : 'Publish'}
                            </button>
                            <button type="button" class="admin-flag-btn toggle-top-btn ${isTop ? 'active-top' : ''}" data-id="${course.id}" title="Toggle Top Course placement">
                                <i class="fa-solid fa-fire"></i> ${isTop ? 'Top On' : 'Set Top'}
                            </button>
                            <button type="button" class="admin-flag-btn toggle-scroll-btn ${isScrolling ? 'active-scroll' : ''}" data-id="${course.id}" title="Toggle Scrolling Banner visibility">
                                <i class="fa-solid fa-film"></i> ${isScrolling ? 'Scroll On' : 'Scroll Off'}
                            </button>
                        </div>
                    </td>
                    <td>
                        <div style="display: flex; gap: 0.4rem;">
                            <button class="btn btn-secondary btn-sm manage-lessons-btn" data-id="${course.id}" title="Add/Edit Lessons">
                                <i class="fa-solid fa-list-check"></i> Lessons
                            </button>
                            <button class="btn btn-secondary btn-sm edit-course-btn" data-id="${course.id}" title="Edit Course Details">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                            <button class="btn btn-danger btn-sm delete-course-btn" data-id="${course.id}" title="Delete Course">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderAdminRegistrations() {
        const regs = window.UseasStore ? window.UseasStore.getCourseRegistrations() : [];
        const students = window.UseasStore ? window.UseasStore.getStudents() : [];

        const combinedRows = [...regs];
        students.forEach(st => {
            const alreadyInRegs = regs.some(r =>
                (r.sucCode && st.sucCode && r.sucCode.toLowerCase() === st.sucCode.toLowerCase()) ||
                (r.email && st.email && r.email.toLowerCase() === st.email.toLowerCase())
            );
            if (!alreadyInRegs) {
                combinedRows.push({
                    fullName: st.fullName,
                    sucCode: st.sucCode,
                    collegeName: st.collegeName || 'Portal Account',
                    email: st.email,
                    presentStudy: st.presentStudy || st.group || 'Student Member',
                    courseTitle: 'Account Registered (No Course Yet)',
                    registeredAt: st.createdAt
                });
            }
        });

        if (statTotalRegistrations) {
            statTotalRegistrations.textContent = combinedRows.length;
        }
        if (tabRegistrationsCount) {
            tabRegistrationsCount.textContent = combinedRows.length;
        }

        if (!adminRegistrationsTableBody) return;

        const filteredRegs = combinedRows.filter(r => {
            if (!regSearchQuery) return true;
            return (r.fullName || '').toLowerCase().includes(regSearchQuery) ||
                   (r.sucCode || '').toLowerCase().includes(regSearchQuery) ||
                   (r.collegeName || '').toLowerCase().includes(regSearchQuery) ||
                   (r.email || '').toLowerCase().includes(regSearchQuery) ||
                   (r.presentStudy || '').toLowerCase().includes(regSearchQuery) ||
                   (r.courseTitle || '').toLowerCase().includes(regSearchQuery);
        });

        if (filteredRegs.length === 0) {
            adminRegistrationsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state" style="padding: 2rem; text-align: center;">
                        <i class="fa-solid fa-folder-open" style="font-size: 2rem; margin-bottom: 0.5rem; color: var(--text-dim);"></i>
                        <p>No student users or course registrations found yet.</p>
                    </td>
                </tr>
            `;
            return;
        }

        adminRegistrationsTableBody.innerHTML = filteredRegs.map(reg => {
            const dateStr = reg.registeredAt ? new Date(reg.registeredAt).toLocaleDateString(undefined, {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            }) : 'N/A';

            return `
                <tr>
                    <td>
                        <strong style="color: var(--text-main); font-weight: 700;">${reg.fullName || 'N/A'}</strong>
                    </td>
                    <td>
                        <span style="background: rgba(99, 102, 241, 0.12); color: var(--primary-dark); font-weight: 700; padding: 0.25rem 0.65rem; border-radius: var(--radius-full); font-size: 0.82rem;">
                            ${reg.sucCode || 'N/A'}
                        </span>
                    </td>
                    <td>${reg.collegeName || 'N/A'}</td>
                    <td><a href="mailto:${reg.email}" style="color: var(--primary); font-weight: 600; text-decoration: none;">${reg.email || 'N/A'}</a></td>
                    <td><span style="font-size: 0.85rem; color: var(--text-muted);">${reg.presentStudy || 'N/A'}</span></td>
                    <td>
                        <strong style="color: var(--primary-dark);">${reg.courseTitle || 'Course'}</strong>
                    </td>
                    <td style="font-size: 0.8rem; color: var(--text-dim);">${dateStr}</td>
                </tr>
            `;
        }).join('');
    }

    function openAddCourseModal() {
        courseForm.reset();
        courseIdInput.value = '';
        if (courseIsTopInput) courseIsTopInput.checked = false;
        if (courseIsScrollingInput) courseIsScrollingInput.checked = true;
        if (courseIsPublishedInput) courseIsPublishedInput.checked = true;
        const initialVideoGroup = document.getElementById('initialVideoGroup');
        const initialVideoUrlInput = document.getElementById('initialVideoUrlInput');
        if (initialVideoGroup) initialVideoGroup.style.display = 'block';
        if (initialVideoUrlInput) initialVideoUrlInput.value = '';

        courseModalTitle.textContent = 'Add New Course';
        courseModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function openEditCourseModal(courseId) {
        const course = window.UseasStore.getCourseById(courseId);
        if (!course) return;

        courseIdInput.value = course.id;
        courseTitleInput.value = course.title || '';
        courseCategoryInput.value = course.category || '';
        courseLevelInput.value = course.level || 'All Levels';
        courseThumbInput.value = course.thumbnail || '';
        courseDescInput.value = course.description || '';
        if (courseIsTopInput) courseIsTopInput.checked = Boolean(course.isTop);
        if (courseIsScrollingInput) courseIsScrollingInput.checked = course.isScrolling !== false;
        if (courseIsPublishedInput) courseIsPublishedInput.checked = course.isPublished !== false;

        const initialVideoGroup = document.getElementById('initialVideoGroup');
        if (initialVideoGroup) initialVideoGroup.style.display = 'none';

        courseModalTitle.textContent = 'Edit Course Details';
        courseModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeCourseModal() {
        courseModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }

    function handleCourseSubmit(e) {
        if (e) e.preventDefault();

        const titleVal = courseTitleInput ? courseTitleInput.value.trim() : '';
        const categoryVal = courseCategoryInput ? courseCategoryInput.value.trim() : '';
        const descVal = courseDescInput ? courseDescInput.value.trim() : '';

        if (!titleVal || !categoryVal || !descVal) {
            showToast('Please fill in Course Title, Category, and Description.', 'danger');
            return;
        }

        const isNewCourse = !courseIdInput.value;
        const targetCourseId = courseIdInput.value || ('course-' + Date.now());
        const initialVideoUrlInput = document.getElementById('initialVideoUrlInput');
        const initialVideoUrl = initialVideoUrlInput ? initialVideoUrlInput.value.trim() : '';

        const coursePayload = {
            id: targetCourseId,
            title: titleVal,
            category: categoryVal,
            level: courseLevelInput ? courseLevelInput.value : 'All Levels',
            isTop: courseIsTopInput ? Boolean(courseIsTopInput.checked) : false,
            isScrolling: courseIsScrollingInput ? Boolean(courseIsScrollingInput.checked) : true,
            isPublished: courseIsPublishedInput ? Boolean(courseIsPublishedInput.checked) : true,
            thumbnail: (courseThumbInput && courseThumbInput.value.trim()) || '/src/assets/images/hero_learning_studio_1795867330698.jpg',
            description: descVal
        };

        if (window.UseasStore) {
            window.UseasStore.saveCourse(coursePayload);

            if (isNewCourse && initialVideoUrl) {
                const videoId = window.UseasStore.extractYoutubeId(initialVideoUrl);
                if (videoId) {
                    window.UseasStore.saveLesson(targetCourseId, {
                        type: 'video',
                        title: '1. ' + coursePayload.title + ' - Lesson 1',
                        videoUrl: initialVideoUrl,
                        videoId: videoId,
                        duration: '10 mins',
                        description: 'Initial video lesson.'
                    });
                } else {
                    showToast('Course saved, but YouTube URL format was invalid.', 'warning');
                }
            }
        } else {
            const existing = JSON.parse(localStorage.getItem('useas_courses_v1') || '[]');
            const newCourse = { ...coursePayload, lessons: [] };
            if (initialVideoUrl) {
                const match = initialVideoUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/);
                const vid = match ? match[1] : initialVideoUrl;
                newCourse.lessons.push({
                    id: 'les-' + Date.now(),
                    type: 'video',
                    title: '1. ' + coursePayload.title + ' - Lesson 1',
                    videoUrl: initialVideoUrl,
                    videoId: vid,
                    duration: '10 mins',
                    description: 'Initial video lesson.'
                });
            }
            existing.unshift(newCourse);
            localStorage.setItem('useas_courses_v1', JSON.stringify(existing));
        }

        closeCourseModal();
        renderAdminDashboard();

        if (isNewCourse) {
            showToast('Course & video saved! Opening Lesson Manager...', 'success');
            setTimeout(() => {
                openManageVideosModal(targetCourseId);
            }, 250);
        } else {
            showToast('Course details updated & saved!', 'success');
        }
    }

    let pendingCourseDeleteId = null;
    let pendingCourseDeleteTimer = null;

    function handleCourseDelete(courseId, triggerBtn = null) {
        const course = window.UseasStore.getCourseById(courseId);
        if (!course) return;

        if (pendingCourseDeleteId !== courseId) {
            pendingCourseDeleteId = courseId;
            if (triggerBtn) {
                triggerBtn.dataset.confirmDelete = 'true';
                triggerBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
                triggerBtn.title = 'Click again within 4s to confirm delete';
            }
            showToast(`Click delete again on "${course.title}" within 4s to confirm.`, 'warning');
            clearTimeout(pendingCourseDeleteTimer);
            pendingCourseDeleteTimer = setTimeout(() => {
                pendingCourseDeleteId = null;
                if (triggerBtn && triggerBtn.isConnected) {
                    triggerBtn.dataset.confirmDelete = 'false';
                    triggerBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
                    triggerBtn.title = 'Delete Course';
                }
            }, 4000);
            return;
        }

        clearTimeout(pendingCourseDeleteTimer);
        pendingCourseDeleteId = null;
        window.UseasStore.deleteCourse(courseId);
        renderAdminDashboard();
        showToast('Course deleted.', 'danger');
    }

    let currentLessonType = 'video';
    let currentExamQuestions = [];

    const typeButtons = document.querySelectorAll('.lesson-type-btn');
    const videoGroup = document.getElementById('videoFieldsGroup');
    const textGroup = document.getElementById('textFieldsGroup');
    const examGroup = document.getElementById('examFieldsGroup');
    const lessonTypeInput = document.getElementById('lessonTypeInput');
    const lessonTextInput = document.getElementById('lessonTextInput');
    const examInstructionsInput = document.getElementById('examInstructionsInput');
    const addQuestionBtn = document.getElementById('addQuestionBtn');
    const questionsContainer = document.getElementById('questionsContainer');

    function setLessonType(type) {
        currentLessonType = type || 'video';
        if (lessonTypeInput) lessonTypeInput.value = currentLessonType;

        typeButtons.forEach(btn => {
            if (btn.getAttribute('data-type') === currentLessonType) {
                btn.classList.add('active');
                btn.style.background = 'var(--primary)';
                btn.style.color = '#fff';
            } else {
                btn.classList.remove('active');
                btn.style.background = 'transparent';
                btn.style.color = 'var(--text-main)';
            }
        });

        if (videoGroup) videoGroup.style.display = (currentLessonType === 'video') ? 'block' : 'none';
        if (textGroup) textGroup.style.display = (currentLessonType === 'text') ? 'block' : 'none';
        if (examGroup) examGroup.style.display = (currentLessonType === 'test') ? 'block' : 'none';
        if (previewBtn) previewBtn.style.display = (currentLessonType === 'video') ? 'inline-flex' : 'none';
    }

    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            setLessonType(btn.getAttribute('data-type'));
        });
    });

    if (addQuestionBtn) {
        addQuestionBtn.addEventListener('click', () => {
            currentExamQuestions.push({
                id: 'q-' + Date.now() + '-' + Math.floor(Math.random()*100),
                question: '',
                options: ['', '', '', ''],
                correctAnswer: 0
            });
            renderQuestionsBuilder();
        });
    }

    function renderQuestionsBuilder() {
        if (!questionsContainer) return;
        if (currentExamQuestions.length === 0) {
            questionsContainer.innerHTML = `
                <div style="font-size: 0.82rem; color: var(--text-dim); text-align: center; padding: 0.75rem;">
                    No questions added yet. Click "+ Add Question" to create test questions.
                </div>
            `;
            return;
        }

        questionsContainer.innerHTML = currentExamQuestions.map((q, idx) => `
            <div style="background: #fff; border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.85rem; font-size: 0.85rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <strong style="color: var(--primary-dark);">Question ${idx + 1}</strong>
                    <button type="button" class="btn btn-danger btn-sm remove-q-btn" data-q-idx="${idx}" style="padding: 0.15rem 0.4rem; font-size: 0.75rem;">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
                <input type="text" class="form-control q-title-input" data-q-idx="${idx}" placeholder="Enter question prompt..." value="${q.question || ''}" style="margin-bottom: 0.5rem; font-size: 0.85rem;">
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem;">
                    ${[0, 1, 2, 3].map(optIdx => `
                        <div style="display: flex; align-items: center; gap: 0.3rem;">
                            <input type="radio" name="correct_q_${idx}" data-q-idx="${idx}" value="${optIdx}" ${q.correctAnswer === optIdx ? 'checked' : ''}>
                            <input type="text" class="form-control q-opt-input" data-q-idx="${idx}" data-opt-idx="${optIdx}" placeholder="Option ${String.fromCharCode(65 + optIdx)}" value="${(q.options && q.options[optIdx]) || ''}" style="font-size: 0.8rem; padding: 0.25rem 0.5rem;">
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');

        questionsContainer.querySelectorAll('.q-title-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.getAttribute('data-q-idx'), 10);
                if (currentExamQuestions[idx]) currentExamQuestions[idx].question = e.target.value;
            });
        });

        questionsContainer.querySelectorAll('.q-opt-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.getAttribute('data-q-idx'), 10);
                const optIdx = parseInt(e.target.getAttribute('data-opt-idx'), 10);
                if (currentExamQuestions[idx]) {
                    if (!currentExamQuestions[idx].options) currentExamQuestions[idx].options = ['', '', '', ''];
                    currentExamQuestions[idx].options[optIdx] = e.target.value;
                }
            });
        });

        questionsContainer.querySelectorAll('input[type="radio"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const idx = parseInt(e.target.getAttribute('data-q-idx'), 10);
                const val = parseInt(e.target.value, 10);
                if (currentExamQuestions[idx]) currentExamQuestions[idx].correctAnswer = val;
            });
        });

        questionsContainer.querySelectorAll('.remove-q-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-q-idx'), 10);
                currentExamQuestions.splice(idx, 1);
                renderQuestionsBuilder();
            });
        });
    }

    async function parseBulkVideosStream(rawText, fileObj) {
        const parsed = [];
        const extractId = (val) => window.UseasStore ? window.UseasStore.extractYoutubeId(val) : '';

        const processChunkLines = (lines, baseOffset) => {
            for (let i = 0; i < lines.length; i++) {
                const rawLine = lines[i].trim();
                if (!rawLine) continue;
                let title = '';
                let url = '';
                let duration = '10 mins';

                if (rawLine.includes('|')) {
                    const parts = rawLine.split('|');
                    title = (parts[0] || '').trim();
                    url = (parts[1] || '').trim();
                    if (parts[2]) duration = parts[2].trim();
                } else if (rawLine.includes(',')) {
                    const parts = rawLine.split(',');
                    if (parts.length >= 2 && /youtu|^[a-zA-Z0-9_-]{11}$/.test(parts[1].trim())) {
                        title = parts[0].trim().replace(/^"|"$/g, '');
                        url = parts[1].trim().replace(/^"|"$/g, '');
                        if (parts[2]) duration = parts[2].trim().replace(/^"|"$/g, '') || '10 mins';
                    } else if (/title/i.test(parts[0]) && /url|link|video/i.test(parts[1] || '')) {
                        continue;
                    } else {
                        url = rawLine;
                    }
                } else {
                    const wsUrlMatch = rawLine.match(/^(.*?)\s+(https?:\/\/\S*(?:youtu\.be|youtube\.com)\S+)$/i);
                    if (wsUrlMatch) {
                        title = wsUrlMatch[1].trim();
                        url = wsUrlMatch[2].trim();
                    } else {
                        url = rawLine;
                    }
                }

                const videoId = extractId(url);
                if (!videoId || videoId.length < 5) continue;
                const stepNum = baseOffset + parsed.length + 1;
                parsed.push({
                    type: 'video',
                    title: title || `Video Lesson ${stepNum}`,
                    videoUrl: url,
                    videoId,
                    duration
                });
            }
        };

        const existingCount = (() => {
            const c = window.UseasStore.getCourseById(activeManagingCourseId);
            return c && Array.isArray(c.lessons) ? c.lessons.length : 0;
        })();

        if (fileObj && (!rawText || !rawText.trim())) {
            const fileName = (fileObj.name || '').toLowerCase();
            if (fileName.endsWith('.json')) {
                const jsonText = await fileObj.text();
                const arr = JSON.parse(jsonText);
                if (Array.isArray(arr)) {
                    for (let i = 0; i < arr.length; i++) {
                        const item = arr[i];
                        if (!item) continue;
                        const url = typeof item === 'string' ? item : (item.videoUrl || item.url || item.videoId || '');
                        const videoId = extractId(url);
                        if (!videoId) continue;
                        parsed.push({
                            type: 'video',
                            title: (typeof item === 'object' && item.title) ? String(item.title).trim() : `Video Lesson ${existingCount + parsed.length + 1}`,
                            videoUrl: url,
                            videoId,
                            duration: (typeof item === 'object' && item.duration) ? String(item.duration).trim() : '10 mins',
                            description: (typeof item === 'object' && item.description) ? String(item.description) : ''
                        });
                        if (i > 0 && i % 10000 === 0) {
                            if (bulkImportStatus) bulkImportStatus.textContent = `Parsing JSON: ${parsed.length.toLocaleString()} videos...`;
                            await new Promise(r => setTimeout(r, 0));
                        }
                    }
                    return parsed;
                }
            }

            // Stream file in 2MB slices so up to 1M+ rows never freeze UI
            const SLICE_SIZE = 2 * 1024 * 1024;
            let offset = 0;
            let leftover = '';
            while (offset < fileObj.size) {
                const slice = fileObj.slice(offset, offset + SLICE_SIZE);
                const chunkText = leftover + await slice.text();
                const isLast = (offset + SLICE_SIZE) >= fileObj.size;
                const lines = chunkText.split(/\r?\n/);
                leftover = isLast ? '' : (lines.pop() || '');
                processChunkLines(lines, existingCount);
                offset += SLICE_SIZE;
                if (bulkImportStatus) {
                    const pct = Math.min(99, Math.round((offset / fileObj.size) * 100));
                    bulkImportStatus.textContent = `Streaming playlist (${pct}%): ${parsed.length.toLocaleString()} videos parsed...`;
                }
                await new Promise(r => setTimeout(r, 0));
            }
            if (leftover.trim()) {
                processChunkLines([leftover], existingCount);
            }
            return parsed;
        }

        const trimmed = (rawText || '').trim();
        if (!trimmed) return [];

        if (trimmed.startsWith('[')) {
            try {
                const arr = JSON.parse(trimmed);
                if (Array.isArray(arr)) {
                    for (let i = 0; i < arr.length; i++) {
                        const item = arr[i];
                        if (!item) continue;
                        const url = typeof item === 'string' ? item : (item.videoUrl || item.url || item.videoId || '');
                        const videoId = extractId(url);
                        if (!videoId) continue;
                        parsed.push({
                            type: 'video',
                            title: (typeof item === 'object' && item.title) ? String(item.title).trim() : `Video Lesson ${existingCount + parsed.length + 1}`,
                            videoUrl: url,
                            videoId,
                            duration: (typeof item === 'object' && item.duration) ? String(item.duration).trim() : '10 mins'
                        });
                    }
                    return parsed;
                }
            } catch (e) {}
        }

        const allLines = trimmed.split(/\r?\n/);
        const CHUNK = 10000;
        for (let i = 0; i < allLines.length; i += CHUNK) {
            processChunkLines(allLines.slice(i, i + CHUNK), existingCount);
            if (i + CHUNK < allLines.length) {
                if (bulkImportStatus) bulkImportStatus.textContent = `Parsed ${parsed.length.toLocaleString()} videos...`;
                await new Promise(r => setTimeout(r, 0));
            }
        }
        return parsed;
    }

    async function handleBulkVideoImport() {
        if (!activeManagingCourseId || !window.UseasStore) return;
        const rawText = bulkVideoTextInput ? bulkVideoTextInput.value : '';
        if (!pendingBulkFile && (!rawText || !rawText.trim())) {
            showToast('Paste YouTube URLs or upload a .txt / .csv / .json file first.', 'warning');
            return;
        }

        if (bulkImportBtn) {
            bulkImportBtn.disabled = true;
            bulkImportBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Importing...';
        }

        try {
            const batch = await parseBulkVideosStream(rawText, pendingBulkFile);
            if (!batch || batch.length === 0) {
                showToast('No valid YouTube URLs or Video IDs found to import.', 'danger');
                if (bulkImportStatus) bulkImportStatus.textContent = 'No valid YouTube entries found.';
                return;
            }

            if (bulkImportStatus) {
                bulkImportStatus.textContent = `Saving ${batch.length.toLocaleString()} videos to storage...`;
            }
            await new Promise(r => setTimeout(r, 0));

            const added = window.UseasStore.saveLessonsBatch(activeManagingCourseId, batch);
            pendingBulkFile = null;
            if (bulkVideoFileInput) bulkVideoFileInput.value = '';
            if (bulkVideoTextInput) bulkVideoTextInput.value = '';

            const updatedCourse = window.UseasStore.getCourseById(activeManagingCourseId);
            if (updatedCourse) {
                renderLessonsTable(updatedCourse, true);
            }
            renderAdminDashboard();

            if (bulkImportStatus) {
                bulkImportStatus.textContent = `Imported ${added.toLocaleString()} videos smoothly!`;
            }
            showToast(`${added.toLocaleString()} videos added to course!`, 'success');
        } catch (err) {
            showToast('Bulk import failed: ' + (err && err.message ? err.message : 'Invalid file format'), 'danger');
            if (bulkImportStatus) bulkImportStatus.textContent = 'Bulk import error. Check file formatting.';
        } finally {
            if (bulkImportBtn) {
                bulkImportBtn.disabled = false;
                bulkImportBtn.innerHTML = '<i class="fa-solid fa-layer-group"></i> Import Videos to Course';
            }
        }
    }

    function openManageVideosModal(courseId) {
        activeManagingCourseId = courseId;
        const course = window.UseasStore.getCourseById(courseId);
        if (!course) return;

        manageCourseTitle.textContent = course.title;
        manageCourseCategory.textContent = course.category || 'General';

        lessonForm.reset();
        lessonIdInput.value = '';
        currentExamQuestions = [];
        setLessonType('video');
        renderQuestionsBuilder();

        pendingBulkFile = null;
        if (bulkVideoFileInput) bulkVideoFileInput.value = '';
        if (bulkVideoTextInput) bulkVideoTextInput.value = '';
        if (bulkImportStatus) bulkImportStatus.textContent = 'Supports large playlist files & instant virtualized scrolling.';
        if (adminLessonSearchInput) adminLessonSearchInput.value = '';
        if (adminLessonJumpInput) adminLessonJumpInput.value = '';

        if (videoPreviewWrap) videoPreviewWrap.style.display = 'none';
        if (previewIframe) previewIframe.src = '';

        if (adminLessonVirtualizer) {
            adminLessonVirtualizer.destroy();
            adminLessonVirtualizer = null;
        }
        renderLessonsTable(course);
        lessonsModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeLessonsModal() {
        lessonsModal.classList.remove('active');
        if (previewIframe) previewIframe.src = '';
        if (adminLessonVirtualizer) {
            adminLessonVirtualizer.destroy();
            adminLessonVirtualizer = null;
        }
        activeManagingCourseId = null;
        pendingBulkFile = null;
        document.body.style.overflow = 'auto';
        renderAdminDashboard();
    }

    function renderLessonsTable(course, scrollToEnd = false) {
        if (!lessonsTableContainer) return;

        const lessons = course.lessons || [];
        if (adminLessonsTotalBadge) {
            adminLessonsTotalBadge.textContent = lessons.length.toLocaleString();
        }

        const query = adminLessonSearchInput ? adminLessonSearchInput.value.trim().toLowerCase() : '';
        adminFilteredLessons = [];
        for (let i = 0; i < lessons.length; i++) {
            const les = lessons[i];
            if (!les) continue;
            if (!query ||
                (les.title && les.title.toLowerCase().includes(query)) ||
                (les.videoId && les.videoId.toLowerCase().includes(query)) ||
                String(i + 1) === query) {
                adminFilteredLessons.push({ lesson: les, originalIndex: i });
            }
        }

        if (adminFilteredLessons.length === 0) {
            if (adminLessonVirtualizer) {
                adminLessonVirtualizer.destroy();
                adminLessonVirtualizer = null;
            }
            lessonsTableContainer.innerHTML = `
                <div style="text-align: center; padding: 1.5rem; color: var(--text-dim); background: rgba(99,102,241,0.03); border-radius: var(--radius-md);">
                    ${lessons.length === 0
                        ? 'No content steps added to this course yet. Use the form above or bulk import to add lessons!'
                        : 'No lesson steps match your filter.'}
                </div>
            `;
            return;
        }

        const esc = (window.UseasUtils && window.UseasUtils.escapeHtml)
            ? window.UseasUtils.escapeHtml
            : (s => String(s == null ? '' : s));

        let viewport = lessonsTableContainer.querySelector('.admin-lessons-viewport');
        if (!viewport) {
            if (adminLessonVirtualizer) {
                adminLessonVirtualizer.destroy();
                adminLessonVirtualizer = null;
            }
            lessonsTableContainer.innerHTML = '';
            viewport = document.createElement('div');
            viewport.className = 'admin-lessons-viewport';
            lessonsTableContainer.appendChild(viewport);
        }

        const renderRow = (filteredIdx) => {
            const entry = adminFilteredLessons[filteredIdx];
            if (!entry || !entry.lesson) return '';
            const les = entry.lesson;
            const idx = entry.originalIndex;
            const type = les.type || 'video';
            let typeBadge = '';
            let detailsHtml = '';

            if (type === 'video') {
                typeBadge = `<span style="background: rgba(2,132,199,0.12); color: var(--accent-cyan); font-weight:700; padding:0.15rem 0.5rem; border-radius:4px; font-size:0.74rem; white-space:nowrap;"><i class="fa-solid fa-video"></i> Video</span>`;
                detailsHtml = `<code style="color: var(--primary-dark); background: rgba(99,102,241,0.1); padding: 0.15rem 0.4rem; border-radius: 4px; font-size:0.76rem;">ID: ${esc(les.videoId || 'N/A')}</code>`;
            } else if (type === 'text') {
                typeBadge = `<span style="background: rgba(16,185,129,0.12); color: var(--accent-green); font-weight:700; padding:0.15rem 0.5rem; border-radius:4px; font-size:0.74rem; white-space:nowrap;"><i class="fa-solid fa-file-lines"></i> Article</span>`;
                detailsHtml = `<span style="color: var(--text-muted); font-size:0.78rem;">Text (${(les.textContent || '').length} chars)</span>`;
            } else if (type === 'test') {
                const qCount = (les.examData && les.examData.questions) ? les.examData.questions.length : 0;
                typeBadge = `<span style="background: rgba(168,85,247,0.12); color: var(--secondary); font-weight:700; padding:0.15rem 0.5rem; border-radius:4px; font-size:0.74rem; white-space:nowrap;"><i class="fa-solid fa-clipboard-check"></i> Exam</span>`;
                detailsHtml = `<span style="color: var(--secondary); font-weight:600; font-size:0.78rem;">${qCount} Questions</span>`;
            }

            return `
                <div class="admin-lesson-vrow">
                    <div class="admin-lesson-step">#${idx + 1}</div>
                    <div class="admin-lesson-title-cell" title="${esc(les.title)}">${esc(les.title)}</div>
                    <div class="vrow-hide-sm">${typeBadge}</div>
                    <div class="vrow-hide-sm">${detailsHtml}</div>
                    <div class="vrow-hide-sm" style="font-size:0.8rem; color:var(--text-muted); white-space:nowrap;">${esc(les.duration || 'N/A')}</div>
                    <div style="display:flex; gap:0.3rem; justify-content:flex-end;">
                        <button type="button" class="btn btn-secondary btn-sm edit-lesson-btn" data-lesson-id="${esc(les.id)}" title="Edit Lesson Step">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" class="btn btn-danger btn-sm delete-lesson-btn" data-lesson-id="${esc(les.id)}" title="Delete Lesson Step">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        };

        if (window.UseasUtils && typeof window.UseasUtils.createVirtualList === 'function') {
            if (!adminLessonVirtualizer || !viewport.querySelector('.virtual-scroll-spacer')) {
                if (adminLessonVirtualizer) adminLessonVirtualizer.destroy();
                adminLessonVirtualizer = window.UseasUtils.createVirtualList({
                    container: viewport,
                    totalCount: adminFilteredLessons.length,
                    rowHeight: 60,
                    overscan: 8,
                    renderRow
                });
            } else {
                adminLessonVirtualizer.update(adminFilteredLessons.length);
            }
            if (scrollToEnd && adminFilteredLessons.length > 0 && adminLessonVirtualizer) {
                adminLessonVirtualizer.scrollToIndex(adminFilteredLessons.length - 1);
            }
        } else {
            let html = '';
            const limit = Math.min(adminFilteredLessons.length, 500);
            for (let i = 0; i < limit; i++) html += renderRow(i);
            viewport.innerHTML = html;
        }
    }

    if (lessonsTableContainer) {
        lessonsTableContainer.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit-lesson-btn');
            if (editBtn) {
                const lessonId = editBtn.getAttribute('data-lesson-id');
                const course = window.UseasStore.getCourseById(activeManagingCourseId);
                const lesson = course && (course.lessons || []).find(l => l.id === lessonId);
                if (lesson) {
                    lessonIdInput.value = lesson.id;
                    lessonTitleInput.value = lesson.title || '';
                    lessonDurationInput.value = lesson.duration || '';
                    lessonDescInput.value = lesson.description || '';
                    
                    const type = lesson.type || 'video';
                    setLessonType(type);

                    if (type === 'video') {
                        lessonUrlInput.value = lesson.videoUrl || lesson.videoId || '';
                        if (previewBtn) previewBtn.click();
                    } else if (type === 'text') {
                        if (lessonTextInput) lessonTextInput.value = lesson.textContent || '';
                    } else if (type === 'test') {
                        if (examInstructionsInput) examInstructionsInput.value = (lesson.examData && lesson.examData.instructions) || '';
                        currentExamQuestions = (lesson.examData && lesson.examData.questions) ? JSON.parse(JSON.stringify(lesson.examData.questions)) : [];
                        renderQuestionsBuilder();
                    }
                }
                return;
            }

            const deleteBtn = e.target.closest('.delete-lesson-btn');
            if (deleteBtn) {
                const lessonId = deleteBtn.getAttribute('data-lesson-id');
                window.UseasStore.deleteLesson(activeManagingCourseId, lessonId);
                const updatedCourse = window.UseasStore.getCourseById(activeManagingCourseId);
                renderLessonsTable(updatedCourse);
                showToast('Lesson step removed.', 'danger');
                return;
            }
        });
    }

    function handleLessonSubmit(e) {
        e.preventDefault();
        if (!activeManagingCourseId) return;

        const type = currentLessonType || 'video';
        const isEditing = Boolean(lessonIdInput.value);

        let lessonPayload = {
            id: lessonIdInput.value || undefined,
            type: type,
            title: lessonTitleInput.value.trim(),
            duration: lessonDurationInput.value.trim() || '10 mins',
            description: lessonDescInput.value.trim()
        };

        if (type === 'video') {
            const videoUrl = lessonUrlInput.value.trim();
            const extractedId = window.UseasStore.extractYoutubeId(videoUrl);
            if (!extractedId) {
                showToast('Please enter a valid YouTube URL or Video ID.', 'danger');
                return;
            }
            lessonPayload.videoUrl = videoUrl;
            lessonPayload.videoId = extractedId;
        } else if (type === 'text') {
            const textContent = lessonTextInput ? lessonTextInput.value.trim() : '';
            if (!textContent) {
                showToast('Please enter article content for text page.', 'danger');
                return;
            }
            lessonPayload.textContent = textContent;
        } else if (type === 'test') {
            const instructions = examInstructionsInput ? examInstructionsInput.value.trim() : '';
            lessonPayload.examData = {
                durationMins: parseInt(lessonPayload.duration, 10) || 15,
                passPercentage: 60,
                instructions: instructions || 'No cheating allowed. Camera & microphone MUST be on. Switching tabs is strictly monitored.',
                questions: currentExamQuestions
            };
        }

        window.UseasStore.saveLesson(activeManagingCourseId, lessonPayload);
        
        lessonForm.reset();
        lessonIdInput.value = '';
        currentExamQuestions = [];
        setLessonType('video');
        renderQuestionsBuilder();

        if (videoPreviewWrap) videoPreviewWrap.style.display = 'none';

        const updatedCourse = window.UseasStore.getCourseById(activeManagingCourseId);
        renderLessonsTable(updatedCourse, !isEditing);
        showToast(isEditing ? 'Lesson step updated!' : 'New lesson step saved to course!', 'success');
    }

    function handleVideoPreview() {
        const videoUrl = lessonUrlInput.value.trim();
        const videoId = window.UseasStore.extractYoutubeId(videoUrl);

        if (!videoId) {
            showToast('Please enter a YouTube video URL or ID first.', 'warning');
            return;
        }

        previewIframe.src = `https://www.youtube.com/embed/${videoId}`;
        videoPreviewWrap.style.display = 'block';
    }

    function showToast(message, type = 'info') {
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconClass = 'fa-circle-info';
        if (type === 'success') iconClass = 'fa-circle-check';
        else if (type === 'warning') iconClass = 'fa-triangle-exclamation';
        else if (type === 'danger' || type === 'error') iconClass = 'fa-circle-xmark';

        toast.innerHTML = `
            <div class="toast-icon-wrapper">
                <i class="fa-solid ${iconClass}"></i>
            </div>
            <span>${message}</span>
        `;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('toast-hiding');
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    }
});
