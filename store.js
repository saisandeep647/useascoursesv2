/**
 * useas - Data Store & State Management Module (store.js)
 * Safely merges LocalStorage + Firebase Realtime Database so newly created courses & videos never get overwritten.
 */

const STORAGE_KEYS = {
    COURSES: 'useas_courses_v1',
    PROGRESS: 'useas_progress_v1',
    STUDENTS: 'useas_students_v1',
    CURRENT_STUDENT: 'useas_current_student_v1',
    REGISTRATIONS: 'useas_registrations_v1',
    ADMIN_PROFILE: 'useas_admin_profile_v1',
    SITE_SETTINGS: 'useas_site_settings_v1'
};

const DEFAULT_SITE_SETTINGS = {
    showAbhyasLogin: false,
    showStudentSucField: false
};

const DEFAULT_ADMIN_PROFILE = {
    email: 'ssrdevelopers@gmail.com',
    name: 'SSR Developers Admin',
    photo: ''
};

// Lightweight IndexedDB wrapper for multi-gigabyte / 1,000,000+ lesson persistence
const IDB_NAME = 'UseasLargeStore_v1';
const IDB_STORE = 'kv';
let _idbPromise = null;

function openUseasIDB() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (_idbPromise) return _idbPromise;
    _idbPromise = new Promise((resolve) => {
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch (err) {
            resolve(null);
        }
    });
    return _idbPromise;
}

async function idbGet(key) {
    const db = await openUseasIDB();
    if (!db) return undefined;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const store = tx.objectStore(IDB_STORE);
            const req = store.get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(undefined);
        } catch (err) {
            resolve(undefined);
        }
    });
}

async function idbSet(key, value) {
    const db = await openUseasIDB();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const store = tx.objectStore(IDB_STORE);
            const req = store.put(value, key);
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
        } catch (err) {
            resolve(false);
        }
    });
}

const DEFAULT_COURSES = [
    {
        id: 'course-101',
        title: 'Full-Stack Web Development Bootcamp',
        category: 'Web Development',
        level: 'Beginner',
        isTop: true,
        isScrolling: true,
        isPublished: true,
        thumbnail: '/src/assets/images/course_fullstack_web_1795867329836.jpg',
        description: 'Learn HTML, CSS, JavaScript, React, and Node.js to build modern web applications from scratch.',
        lessons: [
            {
                id: 'les-101-1',
                type: 'video',
                title: '1. HTML5 & CSS3 Masterclass (Video)',
                videoUrl: 'https://www.youtube.com/watch?v=G3e-cpL7ofc',
                videoId: 'G3e-cpL7ofc',
                duration: '15 mins',
                description: 'Introduction to document structures, semantic markup, CSS Grid and Flexbox.'
            },
            {
                id: 'les-101-2',
                type: 'test',
                title: '2. HTML & Web Architecture Proctored Test (Exam)',
                duration: '15 mins',
                description: 'Proctored online examination on HTML5 semantics and modern web browser architecture.',
                examData: {
                    durationMins: 15,
                    passPercentage: 60,
                    instructions: 'Rules: No cheating allowed. Camera & microphone MUST be active throughout the test. Tab switching is strictly monitored and flagged.',
                    questions: [
                        {
                            id: 'q1',
                            question: 'What does HTML stand for?',
                            options: [
                                'Hyper Text Markup Language',
                                'High Tech Modern Language',
                                'Hyperlink Text Machine Language',
                                'Home Tool Markup Language'
                            ],
                            correctAnswer: 0
                        },
                        {
                            id: 'q2',
                            question: 'Which HTML element is used for the largest heading?',
                            options: ['<heading>', '<h6>', '<h1>', '<head>'],
                            correctAnswer: 2
                        },
                        {
                            id: 'q3',
                            question: 'What is the correct HTML element for inserting a line break?',
                            options: ['<break>', '<br>', '<lb>', '<newline>'],
                            correctAnswer: 1
                        }
                    ]
                }
            },
            {
                id: 'les-101-3',
                type: 'text',
                title: '3. Modern Frontend Architecture Notes (Article)',
                duration: '5 mins',
                description: 'Essential reading on Component-Based Architecture and State Management.',
                textContent: '### Modern Web Architecture Overview\n\nModern frontend web applications rely on key principles:\n\n1. **Component-Driven Architecture**: Building user interfaces using small, isolated, and reusable component blocks.\n2. **Declarative State Management**: Keeping state localized or central while automatically re-rendering target DOM trees.\n3. **Single Page Applications (SPAs)**: Routing client-side without full page reloads to maximize user experience speed.'
            }
        ]
    },
    {
        id: 'course-102',
        title: 'Python Programming Essentials',
        category: 'Programming',
        level: 'All Levels',
        isTop: false,
        isScrolling: true,
        isPublished: true,
        thumbnail: '/src/assets/images/course_python_essentials_1795867330752.jpg',
        description: 'Master Python fundamentals, data structures, object-oriented programming, and automation scripts.',
        lessons: [
            {
                id: 'les-102-1',
                type: 'video',
                title: '1. Python Installation & Fundamentals',
                videoUrl: 'https://www.youtube.com/watch?v=rfscVS0vtbw',
                videoId: 'rfscVS0vtbw',
                duration: '12 mins',
                description: 'Setting up Python environment, variables, data types, and basic operations.'
            },
            {
                id: 'les-102-2',
                type: 'test',
                title: '2. Python Core Knowledge Test',
                duration: '10 mins',
                description: 'Assess your knowledge of Python variables, data structures, and loop statements.',
                examData: {
                    durationMins: 10,
                    passPercentage: 60,
                    instructions: 'Camera and microphone must be enabled. No switching tabs or opening external search tools.',
                    questions: [
                        {
                            id: 'py-q1',
                            question: 'What keyword is used to define a function in Python?',
                            options: ['func', 'def', 'function', 'create'],
                            correctAnswer: 1
                        },
                        {
                            id: 'py-q2',
                            question: 'Which data type is mutable in Python?',
                            options: ['Tuple', 'String', 'List', 'Integer'],
                            correctAnswer: 2
                        }
                    ]
                }
            }
        ]
    }
];

class StoreManager {
    constructor() {
        this.courses = [];
        this.progress = {};
        this.students = [];
        this.registrations = [];
        this.currentStudent = null;
        this.adminProfile = { ...DEFAULT_ADMIN_PROFILE };
        this.siteSettings = { ...DEFAULT_SITE_SETTINGS };
        this.firebaseAttached = false;
        this.deletedCourseIds = new Set();
        this._idSeq = 0;
        this._quotaExceededKeys = new Set();
        this._idbHydrated = false;

        this.initStore();
        this.hydrateFromIndexedDB();
        this.setupCrossTabSync();
        this.setupFirebaseSync();
    }

    generateUniqueId(prefix = 'id') {
        this._idSeq = (this._idSeq + 1) % 1000000;
        return `${prefix}-${Date.now()}-${this._idSeq}-${Math.random().toString(36).slice(2, 6)}`;
    }

    persistData(storageKey, data) {
        idbSet(storageKey, data);
        try {
            const serialized = JSON.stringify(data);
            localStorage.setItem(storageKey, serialized);
            this._quotaExceededKeys.delete(storageKey);
        } catch (e) {
            // Large datasets (e.g. 100k–1M lessons) exceed 5MB localStorage; IndexedDB + memory remain authoritative
            this._quotaExceededKeys.add(storageKey);
            try {
                localStorage.removeItem(storageKey);
            } catch (ignore) {}
        }
    }

    setupCrossTabSync() {
        if (typeof window === 'undefined') return;
        window.addEventListener('storage', (e) => {
            if (!e.key || !e.newValue) return;
            try {
                if (e.key === STORAGE_KEYS.COURSES) {
                    const parsed = JSON.parse(e.newValue);
                    if (Array.isArray(parsed)) {
                        this.courses = parsed.filter(c => c && typeof c === 'object' && c.id);
                        window.dispatchEvent(new CustomEvent('courses-updated'));
                    }
                } else if (e.key === STORAGE_KEYS.PROGRESS) {
                    this.progress = JSON.parse(e.newValue) || {};
                    window.dispatchEvent(new CustomEvent('progress-updated'));
                } else if (e.key === STORAGE_KEYS.STUDENTS) {
                    this.students = JSON.parse(e.newValue) || [];
                    window.dispatchEvent(new CustomEvent('student-auth-changed'));
                } else if (e.key === STORAGE_KEYS.REGISTRATIONS) {
                    this.registrations = JSON.parse(e.newValue) || [];
                    window.dispatchEvent(new CustomEvent('registrations-updated'));
                } else if (e.key === STORAGE_KEYS.SITE_SETTINGS) {
                    this.siteSettings = { ...DEFAULT_SITE_SETTINGS, ...(JSON.parse(e.newValue) || {}) };
                    window.dispatchEvent(new CustomEvent('site-settings-updated'));
                }
            } catch (err) {}
        });
    }

    async hydrateFromIndexedDB() {
        try {
            const [idbCourses, idbProgress, idbStudents, idbRegs, idbSettings] = await Promise.all([
                idbGet(STORAGE_KEYS.COURSES),
                idbGet(STORAGE_KEYS.PROGRESS),
                idbGet(STORAGE_KEYS.STUDENTS),
                idbGet(STORAGE_KEYS.REGISTRATIONS),
                idbGet(STORAGE_KEYS.SITE_SETTINGS)
            ]);

            this._idbHydrated = true;
            let coursesChanged = false;
            let progressChanged = false;
            let studentsChanged = false;
            let regsChanged = false;

            if (Array.isArray(idbCourses)) {
                const valid = idbCourses.filter(c => c && typeof c === 'object' && c.id);
                const idbLessonsTotal = valid.reduce((sum, c) => sum + (Array.isArray(c.lessons) ? c.lessons.length : 0), 0);
                const memLessonsTotal = this.courses.reduce((sum, c) => sum + (Array.isArray(c.lessons) ? c.lessons.length : 0), 0);
                if (!this._coursesFromLocalStorage || this._quotaExceededKeys.has(STORAGE_KEYS.COURSES) || valid.length > this.courses.length || idbLessonsTotal > memLessonsTotal) {
                    this.courses = valid;
                    coursesChanged = true;
                }
            } else if (!this._coursesFromLocalStorage && this.courses.length > 0) {
                // Truly first run with empty IndexedDB and empty localStorage
                this.persistData(STORAGE_KEYS.COURSES, this.courses);
            }

            if (idbProgress && typeof idbProgress === 'object' && Object.keys(idbProgress).length > Object.keys(this.progress).length) {
                this.progress = { ...this.progress, ...idbProgress };
                progressChanged = true;
            }

            if (Array.isArray(idbStudents) && idbStudents.length > this.students.length) {
                this.students = idbStudents;
                studentsChanged = true;
            }

            if (Array.isArray(idbRegs) && idbRegs.length > this.registrations.length) {
                this.registrations = idbRegs;
                regsChanged = true;
            }

            if (idbSettings && typeof idbSettings === 'object') {
                this.siteSettings = { ...DEFAULT_SITE_SETTINGS, ...idbSettings };
            }

            if (typeof window !== 'undefined') {
                if (coursesChanged) window.dispatchEvent(new CustomEvent('courses-updated'));
                if (progressChanged) window.dispatchEvent(new CustomEvent('progress-updated'));
                if (studentsChanged) window.dispatchEvent(new CustomEvent('student-auth-changed'));
                if (regsChanged) window.dispatchEvent(new CustomEvent('registrations-updated'));
            }
        } catch (err) {}
    }

    initStore() {
        this._coursesFromLocalStorage = false;
        try {
            try {
                this._adminBearerToken = sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) || '';
            } catch (err) {
                this._adminBearerToken = '';
            }

            const savedSettings = localStorage.getItem(STORAGE_KEYS.SITE_SETTINGS);
            if (savedSettings) {
                this.siteSettings = { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(savedSettings) };
            } else {
                this.siteSettings = { ...DEFAULT_SITE_SETTINGS };
                this.persistData(STORAGE_KEYS.SITE_SETTINGS, this.siteSettings);
            }

            const savedAdmin = localStorage.getItem(STORAGE_KEYS.ADMIN_PROFILE);
            if (savedAdmin) {
                const parsedAdmin = JSON.parse(savedAdmin);
                if (parsedAdmin && typeof parsedAdmin === 'object') {
                    delete parsedAdmin.password;
                    this.adminProfile = { ...DEFAULT_ADMIN_PROFILE, ...parsedAdmin };
                }
            } else {
                this.adminProfile = { ...DEFAULT_ADMIN_PROFILE };
                this.persistData(STORAGE_KEYS.ADMIN_PROFILE, this.adminProfile);
            }

            const savedCourses = localStorage.getItem(STORAGE_KEYS.COURSES);
            if (savedCourses !== null) {
                this._coursesFromLocalStorage = true;
                const parsed = JSON.parse(savedCourses);
                const defaultThumbMap = new Map(DEFAULT_COURSES.map(dc => [dc.id, dc.thumbnail]));
                this.courses = Array.isArray(parsed)
                    ? parsed
                        .filter(c => c && typeof c === 'object' && c.id)
                        .map(c => {
                            if (defaultThumbMap.has(c.id) && typeof c.thumbnail === 'string' && c.thumbnail.includes('images.unsplash.com')) {
                                return { ...c, thumbnail: defaultThumbMap.get(c.id) };
                            }
                            return c;
                        })
                    : [];
            } else {
                // Keep defaults in memory until hydrateFromIndexedDB checks if large data exists in IndexedDB
                this.courses = [...DEFAULT_COURSES];
            }

            const savedProgress = localStorage.getItem(STORAGE_KEYS.PROGRESS);
            this.progress = savedProgress ? JSON.parse(savedProgress) : {};

            const savedStudents = localStorage.getItem(STORAGE_KEYS.STUDENTS);
            this.students = savedStudents ? JSON.parse(savedStudents) : [];

            const savedCurrentStudent = localStorage.getItem(STORAGE_KEYS.CURRENT_STUDENT);
            this.currentStudent = savedCurrentStudent ? JSON.parse(savedCurrentStudent) : null;

            const savedRegistrations = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
            this.registrations = savedRegistrations ? JSON.parse(savedRegistrations) : [];
        } catch (e) {
            console.error('Store initialization error:', e);
            this.courses = [...DEFAULT_COURSES];
            this.progress = {};
            this.students = [];
            this.currentStudent = null;
            this.registrations = [];
            this.adminProfile = { ...DEFAULT_ADMIN_PROFILE };
            this.siteSettings = { ...DEFAULT_SITE_SETTINGS };
        }
    }

    setupFirebaseSync() {
        const attachListeners = () => {
            if (this.firebaseAttached || typeof window === 'undefined' || !window.UseasFirebase) return;
            this.firebaseAttached = true;

            if (typeof window.UseasFirebase.listenAdminProfile === 'function') {
                window.UseasFirebase.listenAdminProfile((cloudAdmin) => {
                    if (cloudAdmin && typeof cloudAdmin === 'object' && cloudAdmin.email) {
                        this.adminProfile = { ...DEFAULT_ADMIN_PROFILE, ...cloudAdmin };
                        localStorage.setItem(STORAGE_KEYS.ADMIN_PROFILE, JSON.stringify(this.adminProfile));
                        window.dispatchEvent(new CustomEvent('admin-profile-updated'));
                    } else {
                        window.UseasFirebase.saveAdminProfileToCloud(this.adminProfile);
                    }
                });
            }

            // Merge cloud courses with local courses so newly created local courses are never overwritten
            window.UseasFirebase.listenCourses((cloudCourses) => {
                const localCourses = this.getCourses();

                if (cloudCourses === null) {
                    if (localCourses.length > 0) {
                        window.UseasFirebase.syncCoursesToCloud(localCourses);
                    }
                } else if (Array.isArray(cloudCourses)) {
                    const validCloud = cloudCourses.filter(c => c && typeof c === 'object' && c.id && !this.deletedCourseIds.has(c.id));
                    const mergedMap = new Map();

                    validCloud.forEach(c => mergedMap.set(c.id, c));
                    localCourses.forEach(localC => {
                        const cloudC = mergedMap.get(localC.id);
                        if (!cloudC || (localC.updatedAt || 0) >= (cloudC.updatedAt || 0)) {
                            mergedMap.set(localC.id, localC);
                        }
                    });

                    this.courses = Array.from(mergedMap.values());
                    this.persistData(STORAGE_KEYS.COURSES, this.courses);
                }

                window.dispatchEvent(new CustomEvent('courses-updated'));
            });

            window.UseasFirebase.listenProgress((cloudProgress) => {
                if (cloudProgress && typeof cloudProgress === 'object') {
                    this.progress = { ...this.progress, ...cloudProgress };
                    this.persistData(STORAGE_KEYS.PROGRESS, this.progress);
                    window.dispatchEvent(new CustomEvent('progress-updated'));
                }
            });

            window.UseasFirebase.listenStudents((cloudStudents) => {
                if (Array.isArray(cloudStudents) && cloudStudents.length > 0) {
                    const validStudents = cloudStudents.filter(s => s && typeof s === 'object' && (s.id || s.sucCode));
                    if (validStudents.length > 0) {
                        const mergedMap = new Map();
                        this.getStudents().forEach(s => mergedMap.set(s.id || s.sucCode, s));
                        validStudents.forEach(s => mergedMap.set(s.id || s.sucCode, s));
                        this.students = Array.from(mergedMap.values());
                        this.persistData(STORAGE_KEYS.STUDENTS, this.students);

                        if (this.currentStudent) {
                            const updated = this.students.find(s =>
                                s.id === this.currentStudent.id ||
                                (s.sucCode && this.currentStudent.sucCode && s.sucCode.toLowerCase() === this.currentStudent.sucCode.toLowerCase())
                            );
                            if (updated) {
                                this.currentStudent = updated;
                                this.persistData(STORAGE_KEYS.CURRENT_STUDENT, updated);
                            }
                        }
                        window.dispatchEvent(new CustomEvent('student-auth-changed'));
                    }
                } else if (this.getStudents().length > 0) {
                    window.UseasFirebase.syncStudentsToCloud(this.getStudents());
                }
            });

            window.UseasFirebase.listenRegistrations((cloudRegistrations) => {
                if (Array.isArray(cloudRegistrations) && cloudRegistrations.length > 0) {
                    const validRegs = cloudRegistrations.filter(r => r && typeof r === 'object');
                    const mergedMap = new Map();
                    this.getCourseRegistrations().forEach(r => mergedMap.set(r.id || `${r.courseId}_${r.sucCode}`, r));
                    validRegs.forEach(r => mergedMap.set(r.id || `${r.courseId}_${r.sucCode}`, r));
                    this.registrations = Array.from(mergedMap.values());
                    this.persistData(STORAGE_KEYS.REGISTRATIONS, this.registrations);
                    window.dispatchEvent(new CustomEvent('registrations-updated'));
                } else if (this.getCourseRegistrations().length > 0) {
                    window.UseasFirebase.syncRegistrationsToCloud(this.getCourseRegistrations());
                }
            });
            if (typeof window.UseasFirebase.listenSiteSettings === 'function') {
                window.UseasFirebase.listenSiteSettings((cloudSettings) => {
                    if (cloudSettings && typeof cloudSettings === 'object') {
                        this.siteSettings = { ...DEFAULT_SITE_SETTINGS, ...cloudSettings };
                        try {
                            localStorage.setItem(STORAGE_KEYS.SITE_SETTINGS, JSON.stringify(this.siteSettings));
                        } catch (e) {}
                        window.dispatchEvent(new CustomEvent('site-settings-updated'));
                    } else {
                        window.UseasFirebase.saveSiteSettingsToCloud(this.siteSettings);
                    }
                });
            }
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('firebase-ready', attachListeners);
            if (window.UseasFirebase) attachListeners();
        }
    }

    // ==================== SITE SETTINGS METHODS ====================
    getSiteSettings() {
        try {
            const saved = localStorage.getItem(STORAGE_KEYS.SITE_SETTINGS);
            if (saved) {
                this.siteSettings = { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(saved) };
            }
        } catch (e) {}
        return { ...DEFAULT_SITE_SETTINGS, ...(this.siteSettings || {}) };
    }

    updateSiteSettings(updates) {
        const current = this.getSiteSettings();
        this.siteSettings = {
            ...current,
            ...(updates && typeof updates === 'object' ? updates : {})
        };
        if (updates && updates.showAbhyasLogin !== undefined) {
            this.siteSettings.showAbhyasLogin = Boolean(updates.showAbhyasLogin);
        }
        if (updates && updates.showStudentSucField !== undefined) {
            this.siteSettings.showStudentSucField = Boolean(updates.showStudentSucField);
        }

        try {
            localStorage.setItem(STORAGE_KEYS.SITE_SETTINGS, JSON.stringify(this.siteSettings));
        } catch (e) {}

        if (typeof window !== 'undefined' && window.UseasFirebase && typeof window.UseasFirebase.saveSiteSettingsToCloud === 'function') {
            window.UseasFirebase.saveSiteSettingsToCloud(this.siteSettings);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('site-settings-updated'));
        }
        return this.siteSettings;
    }

    // ==================== ADMIN METHODS ====================
    getAdminProfile() {
        try {
            const saved = localStorage.getItem(STORAGE_KEYS.ADMIN_PROFILE);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && typeof parsed === 'object') {
                    delete parsed.password;
                    this.adminProfile = { ...DEFAULT_ADMIN_PROFILE, ...parsed };
                }
            }
        } catch (e) {}
        return { ...DEFAULT_ADMIN_PROFILE, ...(this.adminProfile || {}) };
    }

    setAdminToken(token) {
        this._adminBearerToken = token || '';
    }

    getAdminToken() {
        return this._adminBearerToken || '';
    }

    isAdminAuthenticated() {
        return Boolean(this.getAdminToken());
    }

    logoutAdmin() {
        this._adminBearerToken = '';
    }

    updateAdminProfile(updates) {
        const current = this.getAdminProfile();
        this.adminProfile = {
            ...current,
            email: (updates.email !== undefined && updates.email.trim() !== '') ? updates.email.trim() : current.email,
            name: (updates.name !== undefined && updates.name.trim() !== '') ? updates.name.trim() : current.name,
            photo: updates.photo !== undefined ? updates.photo : current.photo
        };

        this.persistData(STORAGE_KEYS.ADMIN_PROFILE, this.adminProfile);

        if (typeof window !== 'undefined' && window.UseasFirebase && typeof window.UseasFirebase.saveAdminProfileToCloud === 'function') {
            window.UseasFirebase.saveAdminProfileToCloud(this.adminProfile);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('admin-profile-updated'));
        }
        return this.adminProfile;
    }

    // ==================== YOUTUBE PARSER ====================
    extractYoutubeId(urlOrId) {
        if (!urlOrId) return '';
        const trimmed = urlOrId.trim();
        if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
            return trimmed;
        }
        const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/);
        if (match && match[1]) {
            return match[1];
        }
        const fallback = trimmed.match(/([a-zA-Z0-9_-]{11})/);
        return fallback ? fallback[1] : trimmed;
    }

    // ==================== COURSE METHODS ====================
    getCourses() {
        if (!this._quotaExceededKeys.has(STORAGE_KEYS.COURSES) && (!this.courses || this.courses.length === 0)) {
            try {
                const saved = localStorage.getItem(STORAGE_KEYS.COURSES);
                if (saved !== null) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed)) {
                        this.courses = parsed.filter(c => c && typeof c === 'object' && c.id);
                    }
                }
            } catch (e) {}
        }
        return (this.courses || []).filter(c => c && typeof c === 'object' && c.id);
    }

    getCourseById(courseId) {
        return this.getCourses().find(c => c.id === courseId) || null;
    }

    saveCourse(courseData) {
        const currentCourses = this.getCourses();
        const existingIndex = currentCourses.findIndex(c => c && c.id === courseData.id);
        const now = Date.now();
        
        let targetCourse;
        if (existingIndex >= 0) {
            const existingCourse = currentCourses[existingIndex];
            const resolvedIsTop = courseData.isTop !== undefined ? Boolean(courseData.isTop) : Boolean(existingCourse.isTop);
            const resolvedIsScrolling = courseData.isScrolling !== undefined
                ? Boolean(courseData.isScrolling)
                : (existingCourse.isScrolling !== undefined ? Boolean(existingCourse.isScrolling) : true);
            const resolvedIsPublished = courseData.isPublished !== undefined
                ? Boolean(courseData.isPublished)
                : (existingCourse.isPublished !== undefined ? Boolean(existingCourse.isPublished) : true);

            currentCourses[existingIndex] = {
                lessons: [],
                ...existingCourse,
                ...courseData,
                isTop: resolvedIsTop,
                isScrolling: resolvedIsScrolling,
                isPublished: resolvedIsPublished,
                updatedAt: now
            };
            targetCourse = currentCourses[existingIndex];
        } else {
            targetCourse = {
                id: courseData.id || this.generateUniqueId('course'),
                lessons: [],
                ...courseData,
                isTop: Boolean(courseData.isTop),
                isScrolling: courseData.isScrolling !== undefined ? Boolean(courseData.isScrolling) : true,
                isPublished: courseData.isPublished !== undefined ? Boolean(courseData.isPublished) : true,
                updatedAt: now
            };
            currentCourses.unshift(targetCourse);
        }

        this.deletedCourseIds.delete(targetCourse.id);
        this.courses = currentCourses.filter(c => c && typeof c === 'object' && c.id);

        this.persistData(STORAGE_KEYS.COURSES, this.courses);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveCourseToCloud(targetCourse);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('courses-updated'));
        }
        return targetCourse;
    }

    updateCourseDisplayFlags(courseId, updates) {
        const existing = this.getCourseById(courseId);
        if (!existing || !updates || typeof updates !== 'object') return null;

        return this.saveCourse({
            id: existing.id,
            isTop: updates.isTop !== undefined ? Boolean(updates.isTop) : Boolean(existing.isTop),
            isScrolling: updates.isScrolling !== undefined
                ? Boolean(updates.isScrolling)
                : (existing.isScrolling !== undefined ? Boolean(existing.isScrolling) : true),
            isPublished: updates.isPublished !== undefined
                ? Boolean(updates.isPublished)
                : (existing.isPublished !== undefined ? Boolean(existing.isPublished) : true)
        });
    }

    deleteCourse(courseId) {
        this.deletedCourseIds.add(courseId);
        this.courses = this.getCourses().filter(c => c && c.id !== courseId);
        
        if (this.progress[courseId]) {
            delete this.progress[courseId];
        }

        this.persistData(STORAGE_KEYS.COURSES, this.courses);
        this.persistData(STORAGE_KEYS.PROGRESS, this.progress);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.deleteCourseFromCloud(courseId);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('courses-updated'));
            window.dispatchEvent(new CustomEvent('progress-updated'));
        }
    }

    saveLesson(courseId, lessonData) {
        const currentCourses = this.getCourses();
        const course = currentCourses.find(c => c.id === courseId);
        if (!course) return false;

        if (!course.lessons) course.lessons = [];

        const type = lessonData.type || 'video';
        const videoId = type === 'video' ? this.extractYoutubeId(lessonData.videoUrl || lessonData.videoId) : '';

        const lessonPayload = {
            id: lessonData.id || this.generateUniqueId('les'),
            type: type,
            title: lessonData.title || 'Untitled Lesson',
            videoUrl: lessonData.videoUrl || '',
            videoId: videoId,
            duration: lessonData.duration || '10 mins',
            description: lessonData.description || '',
            textContent: lessonData.textContent || '',
            examData: lessonData.examData || null
        };

        const existingIdx = course.lessons.findIndex(l => l && l.id === lessonPayload.id);
        if (existingIdx >= 0) {
            course.lessons[existingIdx] = lessonPayload;
        } else {
            course.lessons.push(lessonPayload);
        }

        course.updatedAt = Date.now();
        this.courses = currentCourses;

        this.persistData(STORAGE_KEYS.COURSES, this.courses);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveCourseToCloud(course);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('courses-updated'));
        }
        return lessonPayload;
    }

    saveLessonsBatch(courseId, lessonsArray) {
        const currentCourses = this.getCourses();
        const course = currentCourses.find(c => c.id === courseId);
        if (!course || !Array.isArray(lessonsArray) || lessonsArray.length === 0) return 0;

        if (!course.lessons) course.lessons = [];
        const baseTs = Date.now();
        let added = 0;

        for (let i = 0; i < lessonsArray.length; i++) {
            const item = lessonsArray[i];
            if (!item) continue;
            const type = item.type || 'video';
            const videoId = type === 'video' ? this.extractYoutubeId(item.videoUrl || item.videoId) : '';
            if (type === 'video' && !videoId) continue;
            this._idSeq = (this._idSeq + 1) % 10000000;
            course.lessons.push({
                id: item.id || `les-${baseTs}-${this._idSeq}`,
                type,
                title: item.title || `Lesson ${course.lessons.length + 1}`,
                videoUrl: item.videoUrl || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : ''),
                videoId,
                duration: item.duration || '10 mins',
                description: item.description || '',
                textContent: item.textContent || '',
                examData: item.examData || null
            });
            added++;
        }

        course.updatedAt = Date.now();
        this.courses = currentCourses;
        this.persistData(STORAGE_KEYS.COURSES, this.courses);

        if (typeof window !== 'undefined' && window.UseasFirebase && course.lessons.length <= 5000) {
            window.UseasFirebase.saveCourseToCloud(course);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('courses-updated'));
        }
        return added;
    }

    deleteLesson(courseId, lessonId) {
        const currentCourses = this.getCourses();
        const course = currentCourses.find(c => c.id === courseId);
        if (!course) return false;

        course.lessons = (course.lessons || []).filter(l => l && l.id !== lessonId);
        course.updatedAt = Date.now();
        this.courses = currentCourses;

        this.toggleLessonComplete(courseId, lessonId, false);

        this.persistData(STORAGE_KEYS.COURSES, this.courses);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveCourseToCloud(course);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('courses-updated'));
        }
        return true;
    }

    // ==================== PROGRESS METHODS ====================
    getProgressKey(courseId) {
        const student = this.getCurrentStudent();
        if (student && student.id) {
            return `${student.id}_${courseId}`;
        }
        return courseId;
    }

    saveExamResult(courseId, lessonId, scoreData) {
        const key = this.getProgressKey(courseId);
        if (!this.progress[key]) {
            this.progress[key] = { completedLessons: [], lastWatchedLessonId: lessonId, timestamps: {}, examResults: {} };
        }
        if (!this.progress[key].examResults) {
            this.progress[key].examResults = {};
        }

        this.progress[key].examResults[lessonId] = {
            score: scoreData.score || 0,
            totalQuestions: scoreData.totalQuestions || 0,
            percentage: scoreData.percentage || 0,
            passed: scoreData.passed || false,
            attemptedAt: Date.now()
        };

        if (scoreData.passed) {
            if (!this.progress[key].completedLessons.includes(lessonId)) {
                this.progress[key].completedLessons.push(lessonId);
            }
        }

        this.persistData(STORAGE_KEYS.PROGRESS, this.progress);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveProgressToCloud(key, this.progress[key]);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('progress-updated'));
        }

        return this.progress[key].examResults[lessonId];
    }

    getExamResult(courseId, lessonId) {
        const key = this.getProgressKey(courseId);
        const courseProgress = this.progress[key] || this.progress[courseId];
        if (courseProgress && courseProgress.examResults && courseProgress.examResults[lessonId]) {
            return courseProgress.examResults[lessonId];
        }
        return null;
    }

    getAllProgress() {
        return this.progress || {};
    }

    getCourseProgress(courseId) {
        const key = this.getProgressKey(courseId);
        const courseProgress = this.progress[key] || this.progress[courseId] || { completedLessons: [], lastWatchedLessonId: null, timestamps: {} };
        const course = this.getCourseById(courseId);
        
        if (!course || !course.lessons || course.lessons.length === 0) {
            return {
                completedCount: 0,
                totalLessons: 0,
                percentage: 0,
                completedLessons: [],
                lastWatchedLessonId: null,
                timestamps: courseProgress.timestamps || {}
            };
        }

        const totalLessons = course.lessons.length;
        const lessonIdSet = new Set();
        for (let i = 0; i < totalLessons; i++) {
            if (course.lessons[i]) lessonIdSet.add(course.lessons[i].id);
        }
        const validCompleted = (courseProgress.completedLessons || []).filter(id => lessonIdSet.has(id));
        const completedCount = validCompleted.length;
        const percentage = Math.round((completedCount / totalLessons) * 100);

        return {
            completedCount,
            totalLessons,
            percentage,
            completedLessons: validCompleted,
            lastWatchedLessonId: courseProgress.lastWatchedLessonId || (course.lessons[0] ? course.lessons[0].id : null),
            timestamps: courseProgress.timestamps || {}
        };
    }

    toggleLessonComplete(courseId, lessonId, forceState = null) {
        const key = this.getProgressKey(courseId);
        if (!this.progress[key]) {
            this.progress[key] = { completedLessons: [], lastWatchedLessonId: lessonId, timestamps: {} };
        }

        let completed = this.progress[key].completedLessons || [];
        const isAlreadyComplete = completed.includes(lessonId);

        let newState = forceState !== null ? forceState : !isAlreadyComplete;

        if (newState && !isAlreadyComplete) {
            completed.push(lessonId);
        } else if (!newState && isAlreadyComplete) {
            completed = completed.filter(id => id !== lessonId);
        }

        this.progress[key].completedLessons = completed;
        this.progress[key].lastWatchedLessonId = lessonId;

        this.persistData(STORAGE_KEYS.PROGRESS, this.progress);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveProgressToCloud(key, this.progress[key]);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('progress-updated'));
        }

        return this.getCourseProgress(courseId);
    }

    setLastWatched(courseId, lessonId) {
        const key = this.getProgressKey(courseId);
        if (!this.progress[key]) {
            this.progress[key] = { completedLessons: [], lastWatchedLessonId: lessonId, timestamps: {} };
        } else {
            this.progress[key].lastWatchedLessonId = lessonId;
        }

        this.persistData(STORAGE_KEYS.PROGRESS, this.progress);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveProgressToCloud(key, this.progress[key]);
        }
    }

    saveLessonTimestamp(courseId, lessonId, timeInSeconds) {
        if (!courseId || !lessonId || isNaN(timeInSeconds) || timeInSeconds < 0) return;
        const key = this.getProgressKey(courseId);

        if (!this.progress[key]) {
            this.progress[key] = { completedLessons: [], lastWatchedLessonId: lessonId, timestamps: {}, notes: {} };
        }
        if (!this.progress[key].timestamps) {
            this.progress[key].timestamps = {};
        }

        const existing = this.progress[key].timestamps[lessonId] || 0;
        const floorTime = Math.floor(timeInSeconds);

        if (Math.abs(existing - floorTime) < 2) return;

        this.progress[key].timestamps[lessonId] = floorTime;
        this.progress[key].lastWatchedLessonId = lessonId;

        this.persistData(STORAGE_KEYS.PROGRESS, this.progress);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveProgressToCloud(key, this.progress[key]);
        }
    }

    getLessonTimestamp(courseId, lessonId) {
        if (!courseId || !lessonId) return 0;
        const key = this.getProgressKey(courseId);
        const courseProgress = this.progress[key] || this.progress[courseId];
        if (courseProgress && courseProgress.timestamps && courseProgress.timestamps[lessonId]) {
            return courseProgress.timestamps[lessonId] || 0;
        }
        return 0;
    }

    saveLessonNotes(courseId, lessonId, notesText) {
        if (!courseId || !lessonId) return;
        const key = this.getProgressKey(courseId);

        if (!this.progress[key]) {
            this.progress[key] = { completedLessons: [], lastWatchedLessonId: lessonId, timestamps: {}, notes: {} };
        }
        if (!this.progress[key].notes) {
            this.progress[key].notes = {};
        }

        this.progress[key].notes[lessonId] = typeof notesText === 'string' ? notesText : '';

        this.persistData(STORAGE_KEYS.PROGRESS, this.progress);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveProgressToCloud(key, this.progress[key]);
        }
    }

    getLessonNotes(courseId, lessonId) {
        if (!courseId || !lessonId) return '';
        const key = this.getProgressKey(courseId);
        const courseProgress = this.progress[key] || this.progress[courseId];
        if (courseProgress && courseProgress.notes && typeof courseProgress.notes[lessonId] === 'string') {
            return courseProgress.notes[lessonId];
        }
        return '';
    }

    // ==================== STUDENT AUTH METHODS ====================
    getStudents() {
        if (!this._quotaExceededKeys.has(STORAGE_KEYS.STUDENTS) && (!this.students || this.students.length === 0)) {
            try {
                const saved = localStorage.getItem(STORAGE_KEYS.STUDENTS);
                if (saved) this.students = JSON.parse(saved);
            } catch (e) {}
        }
        return this.students || [];
    }

    getCurrentStudent() {
        try {
            const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_STUDENT);
            if (saved) this.currentStudent = JSON.parse(saved);
        } catch (e) {}
        return this.currentStudent;
    }

    registerStudent({ fullName, sucCode, email, password }) {
        const allStudents = this.getStudents();
        const normSuc = (sucCode || '').trim().toLowerCase();
        const normEmail = (email || '').trim().toLowerCase();

        if (normSuc) {
            const sucExists = allStudents.some(s => s.sucCode && s.sucCode.toLowerCase() === normSuc);
            if (sucExists) {
                return { error: 'This Student SUC Code is already registered. Please log in.' };
            }
        }
        const emailExists = allStudents.some(s => s.email && s.email.toLowerCase() === normEmail);
        if (emailExists) {
            return { error: 'This Student Email is already registered. Please log in.' };
        }

        const newStudent = {
            id: 'std-' + Date.now(),
            fullName: fullName.trim(),
            sucCode: normSuc ? normSuc.toUpperCase() : '',
            email: normEmail,
            password: password,
            createdAt: Date.now()
        };

        allStudents.push(newStudent);
        this.students = allStudents;
        this.currentStudent = newStudent;

        this.persistData(STORAGE_KEYS.STUDENTS, this.students);
        this.persistData(STORAGE_KEYS.CURRENT_STUDENT, newStudent);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveStudentToCloud(newStudent);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('student-auth-changed'));
        }
        return { success: true, student: newStudent };
    }

    loginStudent(identifier, password) {
        const allStudents = this.getStudents();
        const normId = (identifier || '').trim().toLowerCase();

        const found = allStudents.find(s => 
            (s.email && s.email.trim().toLowerCase() === normId) ||
            (s.fullName && s.fullName.trim().toLowerCase() === normId) ||
            (s.sucCode && s.sucCode.trim().toLowerCase() === normId)
        );

        if (!found) {
            return { error: 'No student account found with this Email or Student Name.' };
        }

        if (found.password !== password) {
            return { error: 'Incorrect password. Please check and try again.' };
        }

        this.currentStudent = found;

        try {
            localStorage.setItem(STORAGE_KEYS.CURRENT_STUDENT, JSON.stringify(found));
        } catch (e) {}

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('student-auth-changed'));
        }
        return { success: true, student: found };
    }

    loginOrRegisterAbhyasStudent({ name, email, group, sucCode, password }) {
        const allStudents = this.getStudents();
        const normSuc = (sucCode || '').trim().toUpperCase();
        const normEmail = (email || '').trim().toLowerCase();

        let found = allStudents.find(s => 
            (s.sucCode && s.sucCode.toUpperCase() === normSuc) || 
            (s.email && s.email.toLowerCase() === normEmail)
        );

        if (!found) {
            found = {
                id: 'std-abhyas-' + Date.now(),
                fullName: name || 'Abhyas Student',
                sucCode: normSuc,
                email: normEmail,
                group: group || '',
                presentStudy: group || '',
                isAbhyas: true,
                createdAt: Date.now()
            };
            if (password) found.password = password;
            allStudents.push(found);
        } else {
            found.fullName = name || found.fullName;
            found.email = normEmail || found.email;
            found.group = group || found.group;
            found.presentStudy = group || found.presentStudy || found.group || '';
            found.sucCode = normSuc || found.sucCode;
            found.isAbhyas = true;
            if (password) found.password = password;
        }

        this.students = allStudents;
        this.currentStudent = found;
        this.persistData(STORAGE_KEYS.STUDENTS, this.students);
        this.persistData(STORAGE_KEYS.CURRENT_STUDENT, found);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveStudentToCloud(found);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('student-auth-changed'));
        }
        return { success: true, student: found };
    }

    getStudentBySucOrEmail(sucCode, email) {
        const allStudents = this.getStudents();
        const normSuc = (sucCode || '').trim().toUpperCase();
        const normEmail = (email || '').trim().toLowerCase();

        return allStudents.find(s => 
            (s.sucCode && s.sucCode.toUpperCase() === normSuc) || 
            (s.email && s.email.toLowerCase() === normEmail)
        ) || null;
    }

    logoutStudent() {
        this.currentStudent = null;
        try {
            localStorage.removeItem(STORAGE_KEYS.CURRENT_STUDENT);
        } catch (e) {}

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('student-auth-changed'));
        }
    }

    // ==================== COURSE REGISTRATION METHODS ====================
    getCourseRegistrations() {
        if (!this._quotaExceededKeys.has(STORAGE_KEYS.REGISTRATIONS) && (!this.registrations || this.registrations.length === 0)) {
            try {
                const saved = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
                if (saved) this.registrations = JSON.parse(saved);
            } catch (e) {}
        }
        return this.registrations || [];
    }

    isStudentRegisteredForCourse(courseId, student) {
        if (!student) return false;
        const regs = this.getCourseRegistrations();
        const studentIdentifier = (student.sucCode || student.email || student.id || '').toLowerCase();
        return regs.some(r => 
            r.courseId === courseId && (
                (r.sucCode && r.sucCode.toLowerCase() === studentIdentifier) ||
                (r.email && r.email.toLowerCase() === studentIdentifier) ||
                (r.studentId && r.studentId === student.id)
            )
        );
    }

    registerCourse(regData) {
        const allRegs = this.getCourseRegistrations();
        const newReg = {
            id: 'reg-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
            courseId: regData.courseId,
            courseTitle: regData.courseTitle || '',
            studentId: regData.studentId || '',
            fullName: (regData.fullName || '').trim(),
            sucCode: (regData.sucCode || '').trim().toUpperCase(),
            collegeName: (regData.collegeName || '').trim(),
            email: (regData.email || '').trim().toLowerCase(),
            presentStudy: (regData.presentStudy || '').trim(),
            registeredAt: Date.now()
        };

        const existingIdx = allRegs.findIndex(r => r.courseId === newReg.courseId && (
            (r.sucCode && r.sucCode === newReg.sucCode) || 
            (r.email && r.email === newReg.email)
        ));

        if (existingIdx >= 0) {
            allRegs[existingIdx] = newReg;
        } else {
            allRegs.push(newReg);
        }

        this.registrations = allRegs;

        this.persistData(STORAGE_KEYS.REGISTRATIONS, this.registrations);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.saveRegistrationToCloud(newReg);
        }

        const currentStudent = this.getCurrentStudent();
        if (currentStudent && (newReg.collegeName || newReg.presentStudy)) {
            currentStudent.collegeName = newReg.collegeName || currentStudent.collegeName || '';
            currentStudent.presentStudy = newReg.presentStudy || currentStudent.presentStudy || '';

            const allStudents = this.getStudents();
            const sIdx = allStudents.findIndex(s => s.id === currentStudent.id || s.sucCode === currentStudent.sucCode);
            if (sIdx >= 0) {
                allStudents[sIdx] = currentStudent;
                this.students = allStudents;
                this.persistData(STORAGE_KEYS.STUDENTS, this.students);
                this.persistData(STORAGE_KEYS.CURRENT_STUDENT, currentStudent);

                if (typeof window !== 'undefined' && window.UseasFirebase) {
                    window.UseasFirebase.saveStudentToCloud(currentStudent);
                }
            }
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('registrations-updated'));
        }

        return { success: true, registration: newReg };
    }

    resetToDefault() {
        this.getCourses().forEach(c => this.deletedCourseIds.add(c.id));
        this.courses = [];
        this.progress = {};
        this.registrations = [];

        this.persistData(STORAGE_KEYS.COURSES, []);
        this.persistData(STORAGE_KEYS.PROGRESS, {});
        this.persistData(STORAGE_KEYS.REGISTRATIONS, []);

        if (typeof window !== 'undefined' && window.UseasFirebase) {
            window.UseasFirebase.resetCoursesInCloud();
            window.UseasFirebase.syncProgressToCloud({});
            window.UseasFirebase.syncRegistrationsToCloud([]);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('courses-updated'));
            window.dispatchEvent(new CustomEvent('progress-updated'));
            window.dispatchEvent(new CustomEvent('registrations-updated'));
        }
    }
}

if (typeof window !== 'undefined') {
    window.UseasStore = new StoreManager();

    window.UseasUtils = {
        escapeHtml(str) {
            return String(str == null ? '' : str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        compressImageFile(file, maxWidth = 800, maxHeight = 600, quality = 0.8) {
            return new Promise((resolve, reject) => {
                if (!file) return reject(new Error('No file'));
                const reader = new FileReader();
                reader.onerror = () => reject(new Error('Could not read file'));
                reader.onload = (ev) => {
                    const img = new Image();
                    img.onerror = () => resolve(ev.target.result);
                    img.onload = () => {
                        let w = img.width || maxWidth;
                        let h = img.height || maxHeight;
                        const scale = Math.min(1, maxWidth / w, maxHeight / h);
                        w = Math.max(1, Math.round(w * scale));
                        h = Math.max(1, Math.round(h * scale));
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) return resolve(ev.target.result);
                        ctx.drawImage(img, 0, 0, w, h);
                        try {
                            resolve(canvas.toDataURL('image/jpeg', quality));
                        } catch (e) {
                            resolve(ev.target.result);
                        }
                    };
                    img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
            });
        },

        /**
         * High-scale virtual scroller supporting up to 1,000,000+ rows smoothly at 60fps.
         * Scales virtual track height below browser max (~4,000,000px) so scrollbar drag
         * and wheel scrolling remain smooth at any list length.
         */
        createVirtualList({ container, totalCount, rowHeight = 68, overscan = 6, renderRow, onRowsRendered }) {
            if (!container) return null;
            const MAX_DOM_HEIGHT = 4000000;
            let count = Math.max(0, totalCount | 0);
            let rafId = null;
            let destroyed = false;

            const inner = document.createElement('div');
            inner.className = 'virtual-scroll-spacer';
            inner.style.position = 'relative';
            inner.style.width = '100%';

            const viewport = document.createElement('div');
            viewport.className = 'virtual-scroll-viewport';
            viewport.style.position = 'absolute';
            viewport.style.left = '0';
            viewport.style.right = '0';
            viewport.style.top = '0';
            viewport.style.willChange = 'transform';

            inner.appendChild(viewport);
            container.innerHTML = '';
            container.appendChild(inner);

            function getMetrics() {
                const rawTotalHeight = count * rowHeight;
                const trackHeight = Math.min(rawTotalHeight, MAX_DOM_HEIGHT);
                const clientH = container.clientHeight || 420;
                const maxScroll = Math.max(1, trackHeight - clientH);
                const maxRealScroll = Math.max(0, rawTotalHeight - clientH);
                return { rawTotalHeight, trackHeight, clientH, maxScroll, maxRealScroll };
            }

            function renderNow() {
                rafId = null;
                if (destroyed) return;
                const { trackHeight, clientH, maxScroll, maxRealScroll } = getMetrics();
                inner.style.height = trackHeight + 'px';

                if (count === 0) {
                    viewport.innerHTML = '';
                    if (onRowsRendered) onRowsRendered(0, 0);
                    return;
                }

                const scrollTop = Math.max(0, Math.min(container.scrollTop, maxScroll));
                const progress = maxScroll > 0 ? (scrollTop / maxScroll) : 0;
                const virtualTop = progress * maxRealScroll;

                const startIdx = Math.max(0, Math.floor(virtualTop / rowHeight) - overscan);
                const visibleCount = Math.ceil(clientH / rowHeight) + overscan * 2;
                const endIdx = Math.min(count, startIdx + visibleCount);

                const offsetWithinTrack = scrollTop - (virtualTop - startIdx * rowHeight);
                viewport.style.transform = `translate3d(0, ${Math.round(offsetWithinTrack)}px, 0)`;

                let html = '';
                for (let i = startIdx; i < endIdx; i++) {
                    html += renderRow(i);
                }
                viewport.innerHTML = html;
                if (onRowsRendered) onRowsRendered(startIdx, endIdx);
            }

            function scheduleRender() {
                if (destroyed || rafId !== null) return;
                rafId = requestAnimationFrame(renderNow);
            }

            const onScroll = () => scheduleRender();
            container.addEventListener('scroll', onScroll, { passive: true });
            const onResize = () => scheduleRender();
            window.addEventListener('resize', onResize, { passive: true });

            renderNow();

            return {
                update(newCount) {
                    count = Math.max(0, newCount | 0);
                    const { maxScroll } = getMetrics();
                    if (count === 0) {
                        container.scrollTop = 0;
                    } else if (container.scrollTop > maxScroll) {
                        container.scrollTop = maxScroll;
                    }
                    renderNow();
                },
                scrollToIndex(index) {
                    const clamped = Math.max(0, Math.min(count - 1, index | 0));
                    const { maxScroll, maxRealScroll } = getMetrics();
                    if (maxRealScroll <= 0) {
                        container.scrollTop = 0;
                    } else {
                        const targetRealTop = clamped * rowHeight;
                        const ratio = Math.min(1, targetRealTop / maxRealScroll);
                        container.scrollTop = Math.round(ratio * maxScroll);
                    }
                    renderNow();
                },
                refresh() {
                    renderNow();
                },
                destroy() {
                    destroyed = true;
                    if (rafId !== null) cancelAnimationFrame(rafId);
                    container.removeEventListener('scroll', onScroll);
                    window.removeEventListener('resize', onResize);
                }
            };
        }
    };
}
