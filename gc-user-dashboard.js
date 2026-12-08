
        // =========================================================
        // GURU CONNECT USER DASHBOARD
        // =========================================================
        // Put the supplied blue verified-tick image in the same GitHub
        // folder as index.html using this filename, or replace this
        // value with its raw GitHub URL.
        const VERIFIED_TICK_LOGO_URL = "gc-embedded-94424026ff1184b2.png";

        function escapeHtml(value) {
            return String(value ?? "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }

        function formatRegistrationDate(value) {
            if (!value) return new Date().toLocaleDateString('en-IN');
            const d = new Date(value);
            return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
        }

        function readImageDataUrl(file, maxSize = 500) {
            return new Promise((resolve) => {
                if (!file || !file.type || !file.type.startsWith('image/')) {
                    resolve('');
                    return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                    const img = new Image();
                    img.onload = () => {
                        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                        const canvas = document.createElement('canvas');
                        canvas.width = Math.max(1, Math.round(img.width * scale));
                        canvas.height = Math.max(1, Math.round(img.height * scale));
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                        resolve(canvas.toDataURL('image/jpeg', 0.82));
                    };
                    img.onerror = () => resolve('');
                    img.src = reader.result;
                };
                reader.onerror = () => resolve('');
                reader.readAsDataURL(file);
            });
        }

        function getCurrentUserProfile() { const phone = localStorage.getItem('active_user_phone') || ''; const role = localStorage.getItem('active_user_role') || ''; if (!phone || !['student', 'tutor'].includes(role)) return null; if (window.__gcLoggedInProfile && window.__gcLoggedInProfile.registrationRole === role) return window.__gcLoggedInProfile; const list = role === 'student' ? studentDirectoryList : tutorDirectoryList; return list.find(x => String(x.phone || '').replace(/\D/g, '') === phone.replace(/\D/g, '') && x.isDummy === false) || null; } function verifiedTickHtml(tutor, size = 'large') {
            if (!tutor || !tutor.verified) return '';
            const imageBox = size === 'large'
                ? 'w-20 h-20 sm:w-24 sm:h-24'
                : 'w-8 h-8';
            return `
                <div class="flex flex-col items-center gap-1.5 shrink-0" title="Verified Tutor">
                    <div class="${imageBox} rounded-2xl bg-white border-2 border-blue-500 shadow-lg flex items-center justify-center overflow-hidden">
                        <img src="${VERIFIED_TICK_LOGO_URL}" alt="Verified Tutor" class="w-full h-full object-cover"
                             onerror="this.style.display='none'; this.parentElement.innerHTML='<span class=&quot;w-full h-full bg-blue-600 text-white flex items-center justify-center font-black text-2xl&quot;><i class=&quot;fa-solid fa-check&quot;></i></span>';">
                    </div>
                    ${size === 'large' ? '<span class="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-blue-700 text-center">Verified Tutor</span>' : ''}
                </div>`;
        }

        function profilePhotoHtml(photoData, name, role) {
            if (photoData) {
                return `<img src="${photoData}" alt="${escapeHtml(name)}" class="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl object-cover border-4 border-white shadow-xl">`;
            }
            const icon = role === 'tutor' ? 'fa-chalkboard-user' : 'fa-user-graduate';
            return `<div class="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-slate-100 border-4 border-white shadow-xl flex items-center justify-center text-slate-400 text-4xl"><i class="fa-solid ${icon}"></i></div>`;
        }

        function dashboardField(label, value, icon = 'fa-circle-info') {
            return `
                <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                    <div class="flex items-center gap-2 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-500">
                        <i class="fa-solid ${icon} text-brand-blue"></i>${escapeHtml(label)}
                    </div>
                    <div class="mt-2 text-sm sm:text-[15px] font-bold text-brand-dark break-words">${escapeHtml(value || 'Not provided')}</div>
                </div>`;
        }

        function openUserDashboard() {
            const profile = getCurrentUserProfile();
            if (!profile) {
                openLoginModal();
                return;
            }
            const section = document.getElementById('userDashboardSection');
            if (!section) return;
            section.classList.remove('hidden');
            renderUserDashboard(profile);
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        function closeUserDashboard() {
            const section = document.getElementById('userDashboardSection');
            if (section) section.classList.add('hidden');
        }

        function getStudentPrivacy(student) {
            return {
                showContactToConnectedTutors: student?.privacy?.showContactToConnectedTutors !== false,
                showDetailsToConnectedTutors: student?.privacy?.showDetailsToConnectedTutors !== false
            };
        }

        function saveStudentPrivacy(student, privacy) {
            if (!student || student.isDummy) return;
            student.privacy = { ...getStudentPrivacy(student), ...privacy };
            saveRegisteredDirectories();
            renderUserDashboard(student);
        }

        function toggleStudentPrivacy(field) {
            const student = getCurrentUserProfile();
            if (!student || student.registrationRole !== 'student') return;
            const current = getStudentPrivacy(student);
            saveStudentPrivacy(student, { [field]: !current[field] });
        }

        function studentHasConnectedToTutor(studentId, tutorId) {
            const requests = JSON.parse(localStorage.getItem('gc_connection_requests') || '[]');
            return requests.some(r => r.fromRole === 'student' && String(r.fromStudentId || '') === String(studentId) && String(r.targetId) === String(tutorId));
        }

        function renderUserDashboard(profile) {
            const content = document.getElementById('userDashboardContent');
            if (!content || !profile) return;

            const role = profile.registrationRole || localStorage.getItem('active_user_role') || 'student';
            const heading = document.getElementById('dashboardHeading');
            const badge = document.getElementById('dashboardRoleBadge');
            const sub = document.getElementById('dashboardSubheading');

            if (role === 'tutor') {
                badge.innerHTML = '<i class="fa-solid fa-chalkboard-user"></i> Tutor Dashboard';
                heading.textContent = 'Tutor Profile Showcase';
                sub.textContent = 'Your public-facing tutor profile, qualifications and verification status.';
                const helplineText = profile.paidStatus === 'PAID' ? 'Active / Paid Tutor Listing' : 'Listing status: Pending payment verification';

                content.innerHTML = `
                    <div class="grid grid-cols-1 lg:grid-cols-[auto_1fr_auto] gap-6 items-start">
                        <div class="flex justify-center lg:justify-start">${profilePhotoHtml(profile.photoData, profile.name, 'tutor')}</div>
                        <div>
                            <div class="flex flex-wrap items-center gap-3">
                                <h3 class="text-2xl sm:text-3xl font-black text-brand-dark">${escapeHtml(profile.name)}</h3>
                                ${profile.verified ? '<span class="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 rounded-full px-3 py-1.5 text-xs font-black"><i class="fa-solid fa-circle-check"></i> VERIFIED TUTOR</span>' : ''}
                            </div>
                            <p class="text-brand-blue font-black text-sm sm:text-base mt-1">${escapeHtml(profile.subject || 'Junior College Tutor')} • ${escapeHtml(profile.stream || '')}</p>
                            <p class="text-slate-600 text-xs sm:text-sm mt-2">${escapeHtml(profile.experience || '')} ${profile.price ? '• ' + escapeHtml(profile.price) : ''}</p>
                        </div>
                        ${verifiedTickHtml(profile, 'large')}
                    </div>

                    <div class="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        ${dashboardField('Educational Qualification', profile.qualification, 'fa-graduation-cap')}
                        ${dashboardField('Teaching College', profile.teachingCollege || profile.college, 'fa-school')}
                        ${dashboardField('Residential Address', profile.address, 'fa-location-dot')}
                        ${dashboardField('Subject Expertise', profile.subject, 'fa-book-open')}
                        ${dashboardField('Experience', profile.experience, 'fa-briefcase')}
                        ${dashboardField('Rate / Hour', profile.price, 'fa-indian-rupee-sign')}
                        ${dashboardField('Listing / Subscription', helplineText, 'fa-id-card')}
                        ${dashboardField('Availability', profile.availability, 'fa-calendar-days')} ${dashboardField('Registration Date', formatRegistrationDate(profile.registrationDate), 'fa-calendar-days')}
                    </div>

                    <div class="mt-5 bg-gradient-to-br from-blue-50 to-white border border-blue-200 rounded-3xl p-5 sm:p-6">
                        <div class="flex items-center gap-2 text-brand-blue font-black uppercase tracking-wider text-xs">
                            <i class="fa-solid fa-user-tie"></i> About Me
                        </div>
                        <p class="mt-3 text-sm sm:text-base text-slate-700 leading-7 whitespace-pre-line">${escapeHtml(profile.aboutMe || 'No About Me information added yet.')}</p>
                    </div>

                    <div class="mt-5 flex flex-wrap gap-3 text-xs font-bold">
                        <span class="bg-slate-100 text-slate-700 px-3 py-2 rounded-xl"><i class="fa-solid fa-file-shield mr-1 text-brand-blue"></i>College ID: ${escapeHtml(profile.collegeIdName || 'Not uploaded')}</span>
                        <span class="bg-slate-100 text-slate-700 px-3 py-2 rounded-xl"><i class="fa-solid fa-id-card mr-1 text-brand-blue"></i>Aadhaar: ${escapeHtml(profile.aadhaarName || 'Not uploaded')}</span>
                    </div>

                    <div class="mt-6 bg-brand-dark text-white rounded-3xl p-5 sm:p-6">
                        <div class="flex items-center gap-2 font-black"><i class="fa-solid fa-bullhorn text-blue-300"></i> Tutor Showcase</div>
                        <p class="text-slate-300 text-xs sm:text-sm mt-2 leading-6">This profile is designed as your professional showcase so students, parents and coaching classes can understand your expertise and connect with you.</p>
                    </div>`;
            } else {
                badge.innerHTML = '<i class="fa-solid fa-user-graduate"></i> Student Dashboard';
                heading.textContent = 'Student Profile';
                sub.textContent = 'Your academic profile, Helpline subscription and learning requirements.';
                const h = profile.helpline || { registered: false };
                const hStatus = h.registered ? `Subscribed • ${h.plan || 'Plan'} • ₹${Number(h.amount || 0).toLocaleString('en-IN')}` : 'Not subscribed to Helpline Service';

                content.innerHTML = `
                    <div class="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-6 items-start">
                        <div class="flex justify-center lg:justify-start">${profilePhotoHtml(profile.photoData, profile.name, 'student')}</div>
                        <div>
                            <h3 class="text-2xl sm:text-3xl font-black text-brand-dark">${escapeHtml(profile.name)}</h3>
                            <p class="text-brand-blue font-black text-sm sm:text-base mt-1">${escapeHtml(profile.course || ((profile.std || '') + ' ' + (profile.stream || '')))}</p>
                            <p class="text-slate-600 text-xs sm:text-sm mt-2">${escapeHtml(profile.college || 'College not provided')}</p>
                        </div>
                    </div>

                    <div class="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        ${dashboardField('Name', profile.name, 'fa-user')}
                        ${dashboardField('Course in Which Studying', profile.course, 'fa-graduation-cap')}
                        ${dashboardField('Name of the College', profile.college, 'fa-school')}
                        ${dashboardField('Class', profile.std, 'fa-layer-group')}
                        ${dashboardField('Division', profile.division, 'fa-users')}
                        ${dashboardField('Roll Number', profile.rollNumber, 'fa-hashtag')}
                        ${dashboardField('Availability', profile.availability, 'fa-calendar-days')} ${dashboardField('Date of Registration', formatRegistrationDate(profile.registrationDate), 'fa-calendar-days')}
                        ${dashboardField('Helpline Subscription', hStatus, 'fa-headset')}
                        ${dashboardField('College ID / Testimonial', profile.testimonialDocumentName || profile.collegeIdName, 'fa-file-circle-check')}
                    </div>

                    <div class="mt-5 bg-gradient-to-br from-blue-50 to-white border border-blue-200 rounded-3xl p-5 sm:p-6">
                        <div class="flex items-center gap-2 text-brand-blue font-black uppercase tracking-wider text-xs">
                            <i class="fa-solid fa-lightbulb"></i> Learning Requirement
                        </div>
                        <p class="mt-3 text-sm sm:text-base text-slate-700 leading-7 whitespace-pre-line">${escapeHtml(profile.learningRequirement || 'No learning requirement has been added yet.')}</p>
                    </div>

                    <div class="mt-5 bg-slate-50 border border-slate-200 rounded-3xl p-5 sm:p-6">
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h4 class="font-black text-brand-dark text-sm sm:text-base">Profile Privacy Controls</h4>
                                <p class="text-[11px] sm:text-xs text-slate-500 mt-1">These settings apply only to registered tutors after you initiate a connection with them.</p>
                            </div>
                        </div>
                        <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            ${(() => { const pv = getStudentPrivacy(profile); return `
                                <button onclick="toggleStudentPrivacy('showContactToConnectedTutors')" class="flex items-center justify-between gap-3 text-left bg-white border border-slate-200 rounded-2xl p-4 hover:border-brand-blue transition">
                                    <span><span class="block font-black text-xs text-brand-dark">CONTACT DETAILS</span><span class="block text-[11px] text-slate-500 mt-1">${pv.showContactToConnectedTutors ? 'Visible to connected tutors' : 'Hidden from connected tutors'}</span></span>
                                    <span class="shrink-0 px-3 py-1.5 rounded-full text-[10px] font-black ${pv.showContactToConnectedTutors ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}">${pv.showContactToConnectedTutors ? 'VISIBLE' : 'HIDDEN'}</span>
                                </button>
                                <button onclick="toggleStudentPrivacy('showDetailsToConnectedTutors')" class="flex items-center justify-between gap-3 text-left bg-white border border-slate-200 rounded-2xl p-4 hover:border-brand-blue transition">
                                    <span><span class="block font-black text-xs text-brand-dark">OTHER PROFILE DETAILS</span><span class="block text-[11px] text-slate-500 mt-1">${pv.showDetailsToConnectedTutors ? 'Visible to connected tutors' : 'Hidden from connected tutors'}</span></span>
                                    <span class="shrink-0 px-3 py-1.5 rounded-full text-[10px] font-black ${pv.showDetailsToConnectedTutors ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}">${pv.showDetailsToConnectedTutors ? 'VISIBLE' : 'HIDDEN'}</span>
                                </button>`; })()}
                        </div>
                    </div>

                    <div class="mt-5 bg-slate-50 border border-slate-200 rounded-3xl p-5 sm:p-6">
                        <h4 class="font-black text-brand-dark text-sm sm:text-base">Helpline Subscription Details</h4>
                        <div class="mt-3 text-xs sm:text-sm text-slate-600 leading-6">
                            ${h.registered ? `
                                <p><strong>Plan:</strong> ${escapeHtml(h.plan)}</p>
                                <p><strong>Course:</strong> ${escapeHtml(h.course)}</p>
                                <p><strong>Subject:</strong> ${escapeHtml(h.subject)}</p>
                                <p><strong>Number of Subjects:</strong> ${escapeHtml(h.subjectCount)}</p>
                                <p><strong>Total Amount:</strong> ₹${Number(h.amount || 0).toLocaleString('en-IN')}</p>
                            ` : '<p>Student is currently registered without a Helpline Service subscription.</p>'}
                        </div>
                    </div>`;
            }
        }

        const EMAILJS_SERVICE_ID = "service_vsaryin";
        const EMAILJS_OTP_TEMPLATE_ID = "template_614awwn";
        const EMAILJS_WELCOME_TEMPLATE_ID = "template_soaa79s";

        let pendingEmailOtps = { student: "", tutor: "" };

        // Junior College subject rules. Every displayed profile is kept inside these stream-specific subjects.
        const JC_SUBJECTS = {
            Arts: ["English", "Hindi", "Marathi", "Economics", "Logic", "Philosophy", "History", "Geography"],
            Science: ["Physics", "Chemistry", "Biology", "English", "Hindi", "Marathi", "Economics", "Geography", "Maths"],
            Commerce: ["B.K.", "O.C.M.", "S.P.", "Economics", "English", "Hindi", "Marathi"]
        };
        const JC_STREAMS = ["Arts", "Science", "Commerce"];

        function deterministicIndex(seed, length) {
            let x = Math.abs(Number(seed) || 1);
            x = (x * 9301 + 49297) % 233280;
            return Math.floor((x / 233280) * length);
        }

        function validSubjectForStream(stream, subject, seed = 1) {
            const subjects = JC_SUBJECTS[stream] || JC_SUBJECTS.Commerce;
            const raw = String(subject || "").trim();
            const exact = subjects.find(x => x.toLowerCase() === raw.toLowerCase());
            if (exact) return exact;
            return subjects[deterministicIndex(seed, subjects.length)];
        }

        function inferTutorStream(subject, seed = 1) {
            const raw = String(subject || "").trim().toLowerCase();
            for (const stream of JC_STREAMS) {
                if ((JC_SUBJECTS[stream] || []).some(x => x.toLowerCase() === raw)) return stream;
            }
            return JC_STREAMS[deterministicIndex(seed, JC_STREAMS.length)];
        }

        function sanitizeStudentProfile(student, seed = 1) {
            const stream = JC_STREAMS.includes(student.stream) ? student.stream : JC_STREAMS[deterministicIndex(seed, JC_STREAMS.length)];
            return { ...student, stream, subject: validSubjectForStream(stream, student.subject, seed) };
        }

        function sanitizeTutorProfile(tutor, seed = 1) {
            const stream = JC_STREAMS.includes(tutor.stream) ? tutor.stream : inferTutorStream(tutor.subject, seed);
            return { ...tutor, stream, subject: validSubjectForStream(stream, tutor.subject, seed) };
        }

        // Illustrative Junior College student directory. Subjects are randomly varied but always valid for the displayed stream.
        let studentDirectoryList = [];
        // 1,000 UNIQUE illustrative student profiles.
        const GC_STUDENT_FIRST_NAMES = [
            "Aarav","Aditi","Aditya","Akanksha","Akash","Alisha","Aman","Ameya","Ananya","Aniket",
            "Anjali","Arjun","Arnav","Arya","Ashish","Avni","Ayush","Bhavya","Chaitanya","Diya",
            "Esha","Farhan","Gauri","Ishaan","Isha","Jai","Janhavi","Kajal","Karan","Kavya",
            "Khushi","Krishna","Manas","Manya","Meera","Mihir","Mira","Mohit","Myra","Nandini",
            "Nikhil","Nisha","Om","Palak","Parth","Pihu","Pranav","Prisha","Rahul","Riya",
            "Rohan","Rohit","Rudra","Saanvi","Sakshi","Samarth","Sana","Sanika","Sara","Shivam",
            "Shreya","Simran","Sneha","Soham","Tanay","Tanvi","Tanya","Tejas","Ved","Vansh",
            "Varun","Veda","Vihaan","Vikas","Vikram","Yash","Yashvi","Zara","Zoya","Ayesha"
        ];
        const GC_STUDENT_LAST_NAMES = [
            "Sharma","Verma","Patil","Kulkarni","Deshmukh","Joshi","Pillai","Mehta","Shinde","Gupta",
            "Jadhav","Chavan","More","Pawar","Bhosale","Kale","Sawant","Naik","Mishra","Tiwari",
            "Singh","Yadav","Rathod","Gaikwad","Thakur","Kadam","Salunkhe","Dixit","Nair","Iyer",
            "Reddy","Rao","Menon","Kapoor","Malhotra","Saxena","Sinha","Das","Banerjee","Mukherjee",
            "Chatterjee","Ghosh","Basu","Dutta","Sen","Roy","Bhat","Shetty","Hegde","Pai",
            "Desai","Vora","Shah","Trivedi","Pandey","Tripathi","Srivastava","Agrawal","Jain","Khatri",
            "Arora","Bansal","Sethi","Ahuja","Sodhi","Bhatt","Gawande","Wagh","Thombre","Mhatre",
            "Kamble","Borkar","Kharat","Gore","Inamdar","Mane","Kshirsagar","Vaidya","Bhujbal","Londhe"
        ];

        for(let i=1; i<=500; i++) {
            const first = GC_STUDENT_FIRST_NAMES[(i - 1) % GC_STUDENT_FIRST_NAMES.length];
            const lastA = GC_STUDENT_LAST_NAMES[(i - 1) % GC_STUDENT_LAST_NAMES.length];
            const lastB = GC_STUDENT_LAST_NAMES[(Math.floor((i - 1) / GC_STUDENT_LAST_NAMES.length) * 17 + i * 7) % GC_STUDENT_LAST_NAMES.length];
            const last = lastA.toLowerCase() === lastB.toLowerCase() ? GC_STUDENT_LAST_NAMES[(i + 31) % GC_STUDENT_LAST_NAMES.length] : `${lastA}-${lastB}`;
            const uniqueName = `${first} ${last}`;
            const stream = JC_STREAMS[deterministicIndex(i * 17, JC_STREAMS.length)];
            const subject = validSubjectForStream(stream, "", i * 31);

            studentDirectoryList.push({
                id: "GC-STU-" + String(1000 + i),
                name: uniqueName,
                std: i % 3 === 0 ? "FYJC (11th)" : "SYJC (12th)",
                stream,
                subject,
                course: "Junior College",
                learningRequirement: `Looking for guidance in ${subject}`,
                phone: "",
                location: "Maharashtra",
                memberSince: "Jan 2026",
                isDummy: true,
                registrationStatus: "illustrative"
            });
        }
        let currentStudentPage = 1;
        const studentsPerPage = 9;

        const GC_DEFAULT_AVATAR = "gc-embedded-9ba21bd3d713e079.jpg";

        const GC_TUTOR_DEFAULT_AVATAR = "gc-embedded-2621df231cda306a.svg";
        const GC_STUDENT_DEFAULT_AVATAR = "gc-embedded-01992f701c193903.svg";

        function renderStudentDirectory() {
            const container = document.getElementById('studentGridContainer');
            if (!container) return;
            container.innerHTML = "";

            const start = (currentStudentPage - 1) * studentsPerPage;
            const end = start + studentsPerPage;
            const pageItems = studentDirectoryList.slice(start, end);

            pageItems.forEach(stu => {
                const photo = stu.photo || stu.image || stu.avatar || stu.profileImage || "";
                const initials = String(stu.name || "Student").split(/\s+/).slice(0, 2)
                    .map(x => x[0] || "").join("").toUpperCase();

                const photoMarkup = photo
                    ? `<img src="${photo}" alt="${stu.name}" class="w-full h-full object-cover gc-user-photo" onerror="this.onerror=null;this.src=GC_STUDENT_DEFAULT_AVATAR;this.classList.add('gc-default-avatar-img')">`
                    : `<img src="${GC_STUDENT_DEFAULT_AVATAR}" alt="Default student avatar" class="w-full h-full object-cover gc-default-avatar-img">`;

                const location = stu.location || "Maharashtra";
                const memberSince = stu.memberSince || "Jun 2025";
                const rating = stu.rating || "4.5";
                const reviews = Number(stu.reviewCount || stu.reviewsCount || 0);
                const subjectsCount = stu.subjectsCount || "241+";
                const gcId = stu.id || "GC-STU";

                container.innerHTML += `
                <article class="gc-profile-card gc-student-card gc-navy-student-card">
                    <div class="gc-card-dots"></div>
                    <div class="gc-card-orbit gc-orbit-a"></div>
                    <div class="gc-card-orbit gc-orbit-b"></div>

                    <div class="gc-card-top">
                        <span class="gc-role-pill gc-purple-pill">
                            <span class="gc-role-icon"><i class="fa-solid fa-user"></i></span>
                            STUDENT
                        </span>
                        <span class="gc-card-brand"><img src="gc-embedded-dd4997509856d027.png" alt="GURU CONNECT — Partners in Positive Change"></span>
                    </div>

                    <div class="gc-chip-row">
                        <span class="gc-chip">
                            <span></span><span></span><span></span><span></span>
                        </span>
                        <i class="fa-solid fa-wifi gc-contactless"></i>
                    </div>

                    <div class="gc-profile-identity">
                        <div class="gc-photo-wrap">${photoMarkup}</div>
                        <div class="gc-name-area">
                            <div class="gc-name-patch">
                                <h3>${stu.name}</h3>
                            </div>
                            <div class="gc-subtitle"><span></span><strong>Junior College Student</strong><span></span></div>
                        </div>
                    </div>

                    <div class="gc-info-grid">
                        <div class="gc-info-box">
                            <span class="gc-info-icon"><i class="fa-solid fa-book-open"></i></span>
                            <div><small>CLASS &amp; STREAM</small><strong>${stu.std || "FYJC (11th)"}<br>${stu.stream || "Science"}</strong></div>
                        </div>
                        <div class="gc-info-box">
                            <span class="gc-info-icon"><i class="fa-regular fa-id-card"></i></span>
                            <div><small>GC ID</small><strong>${gcId}</strong></div>
                        </div>
                        <div class="gc-info-box">
                            <span class="gc-info-icon"><i class="fa-solid fa-book-open"></i></span>
                            <div><small>SUBJECT</small><strong>${stu.subject || '—'}</strong></div>
                        </div>
                    </div>
                    <div class="gc-student-contact-strip">
                        <button type="button" onclick="handleStudentPhoneClick('${stu.id}')" class="gc-student-contact-cell gc-phone-cell" title="Protected phone number">
                            <i class="fa-solid fa-phone"></i>
                            <div><small>PHONE</small><strong>${maskPhoneNumber(stu.phone)}</strong></div>
                        </button>
                    </div>

<div class="gc-tutor-coins-strip">
    <i class="fa-solid fa-coins"></i>
    <span>GURU COINS</span>
    <strong class="gc-tutor-coin-balance"
            data-tutor-profile-id="${t.id}"
            data-tutor-user-id="${t.userId || ''}">Loading...</strong>
</div>

                    <div class="gc-action-row">
                        <button onclick="openStudentProfile('${stu.id}')" class="gc-view-btn">VIEW PROFILE</button>
                        <button onclick="connectWithStudent('${stu.id}')" class="gc-connect-btn">CONNECT</button>
                    </div>
                </article>`;
            });

            document.getElementById('totalPagesText').textContent = "/ " + Math.ceil(studentDirectoryList.length / studentsPerPage);
            document.getElementById('pageJumpInput').value = currentStudentPage;
            document.getElementById('pageJumpInput').max = Math.ceil(studentDirectoryList.length / studentsPerPage);
            renderPaginationNumbers();
        }

        function renderPaginationNumbers() {
            const numContainer = document.getElementById('paginationNumbers');
            if(!numContainer) return;
            numContainer.innerHTML = "";
            const totalPages = Math.ceil(studentDirectoryList.length / studentsPerPage);
            
            for(let i=1; i<=Math.min(5, totalPages); i++) {
                const btn = document.createElement('button');
                btn.textContent = i;
                btn.className = `w-8 h-8 rounded-lg text-xs font-bold transition ${i === currentStudentPage ? 'bg-brand-blue text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`;
                btn.onclick = () => { currentStudentPage = i; renderStudentDirectory(); };
                numContainer.appendChild(btn);
            }
        }

        function changePage(direction) {
            const totalPages = Math.ceil(studentDirectoryList.length / studentsPerPage);
            currentStudentPage += direction;
            if(currentStudentPage < 1) currentStudentPage = 1;
            if(currentStudentPage > totalPages) currentStudentPage = totalPages;
            renderStudentDirectory();
        }

        function jumpToPageInput(val) {
            const p = parseInt(val);
            const totalPages = Math.ceil(studentDirectoryList.length / studentsPerPage);
            if(p >= 1 && p <= totalPages) {
                currentStudentPage = p;
                renderStudentDirectory();
            }
        }

        // Mock Tutors Directory Data & Renderer. Subjects are restricted to the same JC stream rules.
        let tutorDirectoryList = [];
        const tutorNamesData = [
            { name: "Kavita Mehta", subject: "B.K.", rate: "₹650/hr", exp: "8 Years", verified: false, stream: "Commerce" },
            { name: "Vikram Pillai", subject: "Chemistry", rate: "₹700/hr", exp: "9 Years", verified: false, stream: "Science" },
            { name: "Sanjay Verma", subject: "Maths", rate: "₹800/hr", exp: "11 Years", verified: true, stream: "Science" },
            { name: "Dr. Rajesh Sharma", subject: "Physics", rate: "₹750/hr", exp: "10 Years", verified: true, stream: "Science" },
            { name: "Anjali Deshmukh", subject: "History", rate: "₹600/hr", exp: "6 Years", verified: false, stream: "Arts" },
            { name: "Meera Joshi", subject: "Economics", rate: "₹620/hr", exp: "7 Years", verified: false, stream: "Arts" },
            { name: "Rakesh Patil", subject: "O.C.M.", rate: "₹680/hr", exp: "8 Years", verified: true, stream: "Commerce" },
            { name: "Pooja Kulkarni", subject: "English", rate: "₹580/hr", exp: "5 Years", verified: false, stream: "Arts" }
        ];

        // 1,000 UNIQUE illustrative tutor profiles.
        // Names are generated from separate first/last-name pools so no illustrative
        // tutor card is a duplicate of another tutor card.
        const GC_TUTOR_FIRST_NAMES = [
            "Aarav","Aditi","Aditya","Akanksha","Akash","Alok","Amrita","Ananya","Aniket","Anjali",
            "Arjun","Arpita","Aryan","Ashish","Asmita","Atul","Bhavna","Chetan","Deepa","Deepak",
            "Dev","Diya","Esha","Gaurav","Isha","Ishaan","Jatin","Kajal","Karan","Kavita",
            "Kiran","Komal","Kunal","Lakshmi","Madhuri","Manish","Meera","Mihir","Mohit","Monika",
            "Naina","Naksh","Namita","Neeraj","Neha","Nikhil","Nisha","Pallavi","Pankaj","Pooja",
            "Pradeep","Pragya","Priya","Rahul","Raj","Rajat","Rajesh","Rakesh","Rhea","Rishi",
            "Ritu","Rohan","Rohit","Sachin","Sakshi","Sameer","Sanjay","Sarika","Shivam","Shreya",
            "Sneha","Sonali","Sonal","Sourabh","Tanvi","Tarun","Tanya","Tejas","Uday","Vaishali",
            "Varun","Vikas","Vikram","Vinay","Vishal","Yash","Yogesh","Zoya"
        ];
        const GC_TUTOR_LAST_NAMES = [
            "Sharma","Verma","Patil","Kulkarni","Deshmukh","Joshi","Pillai","Mehta","Shinde","Gupta",
            "Jadhav","Chavan","More","Pawar","Bhosale","Kale","Sawant","Naik","Mishra","Tiwari",
            "Singh","Yadav","Rathod","Gaikwad","Thakur","Kadam","Salunkhe","Dixit","Nair","Iyer",
            "Reddy","Rao","Menon","Kapoor","Malhotra","Saxena","Sinha","Das","Banerjee","Mukherjee",
            "Chatterjee","Ghosh","Basu","Dutta","Sen","Roy","Bhat","Shetty","Hegde","Pai",
            "Desai","Vora","Shah","Trivedi","Pandey","Tripathi","Srivastava","Agrawal","Jain","Gupta",
            "Khatri","Arora","Bansal","Sethi","Ahuja","Sodhi","Bhatt","Joshi","Gawande","Wagh",
            "Thombre","Mhatre","Kamble","Borkar","Kharat","Gore","Inamdar","Mane","Kshirsagar","Vaidya",
            "Bhujbal","Londhe","Dabhade","Koli","Sutar","Pote","Moghe","Bhave","Ranade","Apte",
            "Limaye","Phadke","Gokhale","Lele","Oke","Tambe","Vartak","Karnik","Godbole","Kelkar"
        ];

        for(let j=1; j<=500; j++) {
            const first = GC_TUTOR_FIRST_NAMES[(j - 1) % GC_TUTOR_FIRST_NAMES.length];
            const lastA = GC_TUTOR_LAST_NAMES[(j - 1) % GC_TUTOR_LAST_NAMES.length];
            const lastB = GC_TUTOR_LAST_NAMES[(Math.floor((j - 1) / GC_TUTOR_LAST_NAMES.length) * 19 + j * 11 + 7) % GC_TUTOR_LAST_NAMES.length];
            const last = lastA.toLowerCase() === lastB.toLowerCase() ? GC_TUTOR_LAST_NAMES[(j + 43) % GC_TUTOR_LAST_NAMES.length] : `${lastA}-${lastB}`;
            const uniqueName = `${first} ${last}`;
            const stream = JC_STREAMS[deterministicIndex(j * 17, JC_STREAMS.length)];
            const subject = validSubjectForStream(stream, "", j * 31);
            const verified = (j % 4 === 0 || j % 11 === 0);
            const experienceYears = 2 + (j % 14);
            const rate = 450 + ((j * 37) % 651);

            tutorDirectoryList.push({
                id: "GC-TUT-" + String(j).padStart(4, "0"),
                name: uniqueName,
                subject,
                stream,
                price: `₹${rate}/hr`,
                experience: `${experienceYears} Years`,
                college: "Junior College Faculty",
                teachingCollege: "Junior College Faculty",
                qualification: `${stream} Graduate / Post Graduate`,
                address: "Maharashtra",
                aboutMe: `Illustrative ${stream} tutor profile for GURU CONNECT. Available for Junior College ${subject} guidance.`,
                verified,
                phone: "98" + String(10000000 + j).slice(-8),
                utr: "100000" + String(j).padStart(6, "0"),
                paidStatus: verified ? "PAID" : "PENDING",
                rating: (4.2 + ((j * 7) % 9) / 10).toFixed(1),
                reviewCount: 20 + ((j * 13) % 481),
                students: `${50 + ((j * 17) % 451)}+`,
                location: "Maharashtra",
                memberSince: "Jan 2026",
                isDummy: true,
                registrationStatus: "illustrative"
            });
        }
        // Real registrations are persisted locally so the connection rules survive refreshes.
        try {
            const savedStudents = JSON.parse(localStorage.getItem('gc_registered_students') || '[]');
            const savedTutors = JSON.parse(localStorage.getItem('gc_registered_tutors') || '[]');
            if (Array.isArray(savedStudents)) {
                savedStudents.forEach((s, idx) => {
                    s = sanitizeStudentProfile(s, idx + 101);
                    s.isDummy = false; s.registrationStatus = 'registered';
                    studentDirectoryList.unshift(s);
                });
            }
            if (Array.isArray(savedTutors)) {
                savedTutors.forEach((t, idx) => {
                    t = sanitizeTutorProfile(t, idx + 201);
                    t.isDummy = false; t.registrationStatus = 'registered';
                    tutorDirectoryList.unshift(t);
                });
            }
        } catch (e) { console.warn('Saved directory data could not be loaded.', e); }

        function saveRegisteredDirectories() {
            try {
                localStorage.setItem('gc_registered_students', JSON.stringify(studentDirectoryList.filter(s => s.isDummy === false)));
                localStorage.setItem('gc_registered_tutors', JSON.stringify(tutorDirectoryList.filter(t => t.isDummy === false)));
            } catch (e) { console.warn('Directory persistence unavailable.', e); }
        }

        let currentTutorPage = 1;
        const tutorsPerPage = 6;

        function renderTutorDirectory() {
            const container = document.getElementById('tutorGrid');
            if (!container) return;
            container.innerHTML = "";

            const start = (currentTutorPage - 1) * tutorsPerPage;
            const end = start + tutorsPerPage;
            const pageItems = tutorDirectoryList.slice(start, end);

            pageItems.forEach(t => {
                const verified = !!t.verified;
                const photo = t.photo || t.image || t.avatar || t.profileImage || "";
                const initials = String(t.name || "Tutor").split(/\s+/).slice(0, 2)
                    .map(x => x[0] || "").join("").toUpperCase();

                const photoMarkup = photo
                    ? `<img src="${photo}" alt="${t.name}" class="w-full h-full object-cover gc-user-photo" onerror="this.onerror=null;this.src=GC_TUTOR_DEFAULT_AVATAR;this.classList.add('gc-default-avatar-img')">`
                    : `<img src="${GC_TUTOR_DEFAULT_AVATAR}" alt="Default tutor avatar" class="w-full h-full object-cover gc-default-avatar-img">`;

                const location = t.location || "Maharashtra";
                const memberSince = t.memberSince || (t.registrationStatus === "registered" ? "Registered" : "Jan 2026");
                const rating = t.rating || "4.5";
                const reviews = Number(t.reviewCount || t.reviewsCount || 0);
                const students = t.students || "315+";

                container.innerHTML += `
                <article class="gc-profile-card gc-tutor-card ${verified ? 'gc-verified-card' : (t.registrationStatus === 'registered' ? 'gc-registered-card' : 'gc-unregistered-tutor-card')}">
                    <div class="gc-card-dots"></div>
                    <div class="gc-card-orbit gc-orbit-a"></div>
                    <div class="gc-card-orbit gc-orbit-b"></div>

                    <div class="gc-card-top">
                        <span class="gc-role-pill ${verified ? 'gc-indigo-pill' : 'gc-sky-pill'}">
                            <span class="gc-role-icon"><i class="fa-solid fa-user-tie"></i></span>
                            ${verified ? 'VERIFIED TUTOR' : 'TUTOR'}
                        </span>
                        <span class="gc-card-brand"><img src="gc-embedded-dd4997509856d027.png" alt="GURU CONNECT — Partners in Positive Change"></span>
                    </div>

                    <div class="gc-chip-row">
                        <span class="gc-chip">
                            <span></span><span></span><span></span><span></span>
                        </span>
                        <i class="fa-solid fa-wifi gc-contactless"></i>
                    </div>

                    <div class="gc-profile-identity">
                        <div class="gc-photo-wrap">${photoMarkup}</div>
                        <div class="gc-name-area ${verified ? 'gc-verified-name-area' : ''}">
                            <div class="gc-name-patch">
                                <h3>${t.name}</h3>
                                ${verified ? `<img src="${VERIFIED_TICK_LOGO_URL}" alt="Verified" class="gc-blue-tick">` : ''}
                            </div>
                            <div class="gc-tutor-id-badge"><span>GURU CONNECT ID</span><strong>${t.id || '—'}</strong></div>
                            ${t.premiumBadgeOverride === true ? '<div class="gc-premium-tutor-badge"><i class="fa-solid fa-crown gc-premium-crown-icon" aria-hidden="true"></i> PREMIUM MEMBER</div>' : ''}
                            <div class="gc-subtitle"><span></span><strong>Junior College Faculty</strong><span></span></div>
                        </div>
                    </div>

                    <div class="gc-info-grid">
                        <div class="gc-info-box">
                            <span class="gc-info-icon"><i class="fa-solid fa-briefcase"></i></span>
                            <div><small>EXPERIENCE</small><strong>${t.experience || "—"}</strong></div>
                        </div>
                        <div class="gc-info-box">
                            <span class="gc-info-icon"><i class="fa-solid fa-indian-rupee-sign"></i></span>
                            <div><small>RATE</small><strong>${t.price || "—"}</strong></div>
                        </div>
                        <div class="gc-info-box">
                            <span class="gc-info-icon"><i class="fa-solid fa-book-open"></i></span>
                            <div><small>SUBJECT</small><strong>${t.subject || "—"}</strong></div>
                        </div>
                    </div>

                    <div class="gc-rating-strip">
                        <div>
                            <i class="fa-solid fa-star"></i>
                            <div><small>RATING</small><strong>${rating}</strong></div>
                        </div>
                        <b></b>
                        <div>
                            <i class="fa-solid fa-user-group"></i>
                            <div><small>STUDENTS</small><strong>${students}</strong></div>
                        </div>
                    </div>

                    <div class="gc-action-row">
                        <button onclick="openPublicTutorProfile('${t.id}')" class="gc-view-btn">VIEW PROFILE</button>
                        <button onclick="connectWithTutor(${t.id})" class="gc-connect-btn">CONNECT</button>
                    </div>
                </article>`;
            });

            document.getElementById('tutorTotalPagesText').textContent = "/ " + Math.ceil(tutorDirectoryList.length / tutorsPerPage);
            document.getElementById('tutorPageJumpInput').value = currentTutorPage;
            document.getElementById('tutorPageJumpInput').max = Math.ceil(tutorDirectoryList.length / tutorsPerPage);
            renderTutorPaginationNumbers();
        }

        function renderTutorPaginationNumbers() {
            const numContainer = document.getElementById('tutorPaginationNumbers');
            if(!numContainer) return;
            numContainer.innerHTML = "";
            const totalPages = Math.ceil(tutorDirectoryList.length / tutorsPerPage);
            
            for(let i=1; i<=Math.min(5, totalPages); i++) {
                const btn = document.createElement('button');
                btn.textContent = i;
                btn.className = `w-8 h-8 rounded-lg text-xs font-bold transition ${i === currentTutorPage ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`;
                btn.onclick = () => { currentTutorPage = i; renderTutorDirectory(); };
                numContainer.appendChild(btn);
            }
        }

        function changeTutorPage(direction) {
            const totalPages = Math.ceil(tutorDirectoryList.length / tutorsPerPage);
            currentTutorPage += direction;
            if(currentTutorPage < 1) currentTutorPage = 1;
            if(currentTutorPage > totalPages) currentTutorPage = totalPages;
            renderTutorDirectory();
        }

        function jumpToTutorPageInput(val) {
            const p = parseInt(val);
            const totalPages = Math.ceil(tutorDirectoryList.length / tutorsPerPage);
            if(p >= 1 && p <= totalPages) {
                currentTutorPage = p;
                renderTutorDirectory();
            }
        }

        function filterTutors() {
            renderTutorDirectory();
        }

        // UPI QR Code Modal & Native Intent Invocation (verizon@upi fixed)
        function openUpiQrModal(amount) {
            document.getElementById('modalPayAmountText').textContent = "₹" + amount;
            const upiId = "verizon@upi"; 
            const name = "GuruConnect";
            
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=${upiId}&pn=${name}&am=${amount}&cu=INR`;
            document.getElementById('dynamicQrImg').src = qrUrl;
            document.getElementById('upiQrModal').classList.remove('hidden');

            const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
            if (isMobile) {
                const upiDeepLink = `upi://pay?pa=${upiId}&pn=${name}&am=${amount}&cu=INR`;
                window.location.href = upiDeepLink;
            }
        }

        function closeUpiQrModal() {
            document.getElementById('upiQrModal').classList.add('hidden');
        }

        async function sendEmailOtp(type) {
            const nameInput = document.getElementById(type === 'student' ? 'stu_name' : 't_name');
            const emailInput = document.getElementById(type === 'student' ? 'stu_email' : 't_email');
            const name = nameInput.value.trim();
            const email = emailInput.value.trim();

            if (!name) { alert('Please enter your Name first.'); return; }
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                alert('Please enter a valid email address.'); return;
            }

            const otp = String(Math.floor(10000000 + Math.random() * 90000000));
            pendingEmailOtps[type] = otp;
            const button = document.querySelector(`button[onclick="sendEmailOtp('\${type}\')"]`);
            if (button) { button.disabled = true; button.textContent = 'Sending...'; }

            const templateParams = {
                name: name,
                email: email,
                to_email: email,
                recipient_email: email,
                reply_to: email,
                otp_code: otp
            };

            try {
                const response = await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_OTP_TEMPLATE_ID, templateParams);
                console.log('EmailJS OTP response:', response.status, response.text);
                if (response.status === 200) {
                    alert('OTP sent to your entered Email Please verify');
                    document.getElementById(type === 'student' ? 'stuOtpBox' : 'tutorOtpBox').classList.remove('hidden');
                } else {
                    throw new Error(`EmailJS returned ${response.status}: ${response.text}`);
                }
            } catch (error) {
                console.error('EmailJS OTP error:', error);
                const detail = error && (error.text || error.message) ? (error.text || error.message) : JSON.stringify(error);
                alert(`OTP could not be sent. EmailJS error: ${detail}`);
                pendingEmailOtps[type] = '';
            } finally {
                if (button) { button.disabled = false; button.textContent = 'Send OTP'; }
            }
        }

        async function verifyEmailOtp(type) {
            const nameInput = document.getElementById(type === 'student' ? 'stu_name' : 't_name');
            const emailInput = document.getElementById(type === 'student' ? 'stu_email' : 't_email');
            const entered = (document.getElementById(type === 'student' ? 'stuEnteredOtp' : 'tutorEnteredOtp')?.value || '').replace(/\D/g,'').slice(0,8);
            
            if (entered === pendingEmailOtps[type] && entered !== "") {
                alert('Email verified successfully.');
                
                const welcomeParams = {
                    name: nameInput.value.trim(),
                    email: emailInput.value.trim()
                };
                
                try {
                    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_WELCOME_TEMPLATE_ID, welcomeParams);
                } catch(err) {
                    console.error("Welcome email error:", err);
                }

                if (type === 'student') {
                    document.getElementById('stuOtpBox').classList.add('hidden');
                    const btn = document.getElementById('stuSubmitBtn');
                    btn.disabled = false;
                    btn.className = "w-full bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-700 hover:from-blue-700 hover:to-cyan-600 text-white font-black py-3.5 sm:py-4 rounded-xl transition shadow-lg text-sm sm:text-base tracking-wider mt-2 ring-2 ring-blue-200";
                    btn.textContent = "REGISTER STUDENT PROFILE";
                } else {
                    document.getElementById('tutorOtpBox').classList.add('hidden');
                    const btn = document.getElementById('tutorSubmitBtn');
                    btn.disabled = false;
                    btn.className = "w-full bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-700 hover:from-blue-700 hover:to-cyan-600 text-white font-black py-3.5 sm:py-4 rounded-xl transition shadow-lg text-sm sm:text-base tracking-wider mt-2 ring-2 ring-blue-200";
                    btn.textContent = "SUBMIT TUTOR APPLICATION";
                }
            } else {
                alert('Invalid OTP code. Please enter the correct code.');
            }
        }

        function openHelplineModal() { document.getElementById('helplineModal').classList.remove('hidden'); }
        function closeHelplineModal() { document.getElementById('helplineModal').classList.add('hidden'); }
        function openAboutModal() { document.getElementById('aboutModal').classList.remove('hidden'); }
        function closeAboutModal() { document.getElementById('aboutModal').classList.add('hidden'); }
        function openContactModal() { document.getElementById('contactModal').classList.remove('hidden'); }
        function closeContactModal() { document.getElementById('contactModal').classList.add('hidden'); }
        function toggleNavMenu(e) {
            if (e) e.stopPropagation();
            const menu = document.getElementById('publicNavbarLinks');
            if (!menu) return;
            // Close every other open menu/panel first.
            document.querySelectorAll('[data-gc-open-menu="true"]').forEach(el => {
                if (el !== menu) {
                    el.classList.add('hidden');
                    el.removeAttribute('data-gc-open-menu');
                }
            });
            const willOpen = menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !willOpen);
            if (willOpen) menu.setAttribute('data-gc-open-menu','true');
            else menu.removeAttribute('data-gc-open-menu');
        }
        function closeNavMenu() {
            const menu = document.getElementById('publicNavbarLinks');
            if (menu) {
                menu.classList.add('hidden');
                menu.removeAttribute('data-gc-open-menu');
            }
        }

        function switchTab(tab) {
            // Hide all registration/request cards first
            document.getElementById('studentFormCard').classList.add('hidden');
            document.getElementById('tutorFormCard').classList.add('hidden');
            document.getElementById('requirementFormCard').classList.add('hidden');

            // Reset all registration tab buttons to their inactive style
            const tabButtons = [
                document.getElementById('tabStudentBtn'),
                document.getElementById('tabTutorBtn'),
                document.getElementById('tabRequirementBtn')
            ];

            tabButtons.forEach(btn => {
                if (!btn) return;
                btn.classList.remove('bg-brand-blue', 'text-white', 'shadow');
                btn.classList.add('text-slate-600', 'hover:text-brand-dark', 'hover:bg-slate-200');
            });

            // Show the selected card and make the selected tab BLUE
            if (tab === 'student') {
                document.getElementById('studentFormCard').classList.remove('hidden');
                const btn = document.getElementById('tabStudentBtn');
                btn.classList.remove('text-slate-600', 'hover:text-brand-dark', 'hover:bg-slate-200');
                btn.classList.add('bg-brand-blue', 'text-white', 'shadow');
            } else if (tab === 'tutor') {
                document.getElementById('tutorFormCard').classList.remove('hidden');
                const btn = document.getElementById('tabTutorBtn');
                btn.classList.remove('text-slate-600', 'hover:text-brand-dark', 'hover:bg-slate-200');
                btn.classList.add('bg-brand-blue', 'text-white', 'shadow');
            } else if (tab === 'requirement') {
                document.getElementById('requirementFormCard').classList.remove('hidden');
                const btn = document.getElementById('tabRequirementBtn');
                btn.classList.remove('text-slate-600', 'hover:text-brand-dark', 'hover:bg-slate-200');
                btn.classList.add('bg-brand-blue', 'text-white', 'shadow');
                checkUserLoginState();
            }
        }


        function checkUserLoginState() {
            const active = localStorage.getItem('active_user_name');
            const role = localStorage.getItem('active_user_role');
            const alertBox = document.getElementById('notLoggedInAlert');
            const protectedForm = document.getElementById('protectedReqForm');
            if (active && role === 'student') {
                if (alertBox) alertBox.classList.add('hidden');
                if (protectedForm) protectedForm.classList.remove('hidden');
                const nameDisplay = document.getElementById('activeStudentNameDisplay');
                if (nameDisplay) nameDisplay.textContent = active;
            } else {
                if (alertBox) alertBox.classList.remove('hidden');
                if (protectedForm) protectedForm.classList.add('hidden');
            }
        }

        function openLoginModal() { document.getElementById('loginModal').classList.remove('hidden'); }
        function closeLoginModal() { document.getElementById('loginModal').classList.add('hidden'); }
        
        let activeSimulatedOtp = "";

        function getActiveViewer() {
            const phone = localStorage.getItem('active_user_phone') || '';
            const role = localStorage.getItem('active_user_role') || '';
            const name = localStorage.getItem('active_user_name') || '';
            const isRegistered = !!phone && (role === 'student' || role === 'tutor');
            return { phone, role, name, isRegistered };
        }

        function sendSimulatedOtp() {
            const phone = document.getElementById('loginPhoneInput').value.trim();
            const role = document.getElementById('loginRoleInput').value;
            if (phone.length < 10) { alert('Enter valid number'); return; }
            activeSimulatedOtp = '1234';
            document.getElementById('generatedOtpDisplay').textContent = activeSimulatedOtp;
            document.getElementById('otpStep1').classList.add('hidden');
            document.getElementById('otpStep2').classList.remove('hidden');
            localStorage.setItem('pending_login_role', role);
            localStorage.setItem('pending_login_phone', phone);
        }

        function verifySimulatedOtp() {
            if (document.getElementById('otpCodeInput').value.trim() !== activeSimulatedOtp) {
                alert('Wrong OTP'); return;
            }
            const phone = localStorage.getItem('pending_login_phone') || '';
            const role = localStorage.getItem('pending_login_role') || 'student';
            const list = role === 'student' ? studentDirectoryList : tutorDirectoryList;
            const user = list.find(x => String(x.phone || '').replace(/\D/g, '') === phone.replace(/\D/g, '') && x.isDummy === false);
            if (!user) {
                closeLoginModal();
                showProtectedPopup('YOU ARE NOT ALLOWED TO ACCESS THIS INFORMATION', 'Please register on GURU CONNECT first to use protected profile and connection features.', 'fa-lock');
                return;
            }
            localStorage.setItem('active_user_name', user.name);
            localStorage.setItem('active_user_phone', user.phone);
            localStorage.setItem('active_user_role', role);
            localStorage.setItem('active_user_profile_id', user.id);
            localStorage.setItem('active_user_id', user.user_id || user.id || '');
            alert('Login successful!');
            closeLoginModal();
            updateAuthBadge();
            setTimeout(() => openUserDashboard(), 250);
        }

        function updateAuthBadge() { const active = localStorage.getItem('active_user_name'); const role = localStorage.getItem('active_user_role'); const badge = document.getElementById('currentUserBadge'); const loginBtn = document.getElementById('navLoginBtn'); const nameEl = document.getElementById('navLoggedName'); const roleEl = document.getElementById('navLoggedRole'); if (active && (role === 'student' || role === 'tutor')) { if (badge) { badge.classList.remove('hidden'); badge.classList.add('gc-auth-visible'); } if (loginBtn) loginBtn.classList.add('hidden'); if (nameEl) nameEl.textContent = active; if (roleEl) roleEl.textContent = role === 'tutor' ? 'TUTOR • LOGGED IN' : 'STUDENT • LOGGED IN'; } else { if (badge) { badge.classList.add('hidden'); badge.classList.remove('gc-auth-visible'); } if (loginBtn) loginBtn.classList.remove('hidden'); } } async function logoutUser() {
  ['active_user_name','active_user_phone','active_user_email','active_user_profile_id','active_user_id','active_user_role','is_staff_logged','gc_staff_supabase_auth'].forEach(k=>{try{localStorage.removeItem(k)}catch(_){}});
  try{sessionStorage.clear()}catch(_){ }
  try{ if(window.gcSupabase?.auth) await window.gcSupabase.auth.signOut({scope:'global'}); }catch(_){ }
  window.__gcLoggedInProfile=null;
  location.replace('./index.html?logged_out=1&logout='+Date.now());
} function closeConnectionModal() {
            const m = document.getElementById('connectionModal');
            m.classList.add('hidden');
            m.classList.remove('flex');
        }

        function showProtectedPopup(title, message, icon='fa-shield-halved', actionHtml='') {
            const m = document.getElementById('connectionModal');
            const header = document.getElementById('connectionModalHeader');
            if (header) {
                const theme = header.dataset.accessTheme || 'default';
                header.className = theme === 'student'
                    ? 'p-7 text-white text-center bg-gradient-to-r from-[#70B52F] via-[#9FD84E] to-[#C4EA72]'
                    : theme === 'tutor'
                        ? 'p-7 text-white text-center bg-gradient-to-r from-[#0878C9] via-[#2196E0] to-[#42B8F5]'
                        : 'bg-gradient-to-r from-brand-blue to-indigo-700 p-7 text-white text-center';
                delete header.dataset.accessTheme;
            }
            document.getElementById('connectionModalTitle').textContent = title;
            document.getElementById('connectionModalMessage').textContent = message;
            document.getElementById('connectionModalIcon').innerHTML = `<i class="fa-solid ${icon}"></i>`;
            document.getElementById('connectionModalAction').innerHTML = actionHtml || '';
            m.classList.remove('hidden');
            m.classList.add('flex');
        }

        function normalizeSubjects(value) {
            return String(value || '').toLowerCase().split(/[,/&|]+/).map(x => x.trim()).filter(Boolean);
        }

        function subjectsMatch(student, tutor) {
            const studentSubjects = normalizeSubjects(student.subject);
            const tutorSubjects = normalizeSubjects(tutor.subject);
            return studentSubjects.some(ss => tutorSubjects.some(ts => ss === ts || ss.includes(ts) || ts.includes(ss)));
        }


        function closePublicTutorProfile() {
            const modal = document.getElementById('publicTutorProfileModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        }


        function tutorContactHtml(tutor) {
            if (!tutor) return '';
            return `<div class="mt-5 rounded-3xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
                <div class="flex items-center gap-2 text-emerald-800 font-black text-xs sm:text-sm uppercase tracking-wider"><i class="fa-solid fa-shield-halved"></i> Contact Details Protected</div>
                <p class="mt-3 text-xs sm:text-sm font-semibold leading-relaxed text-slate-700">Send a CONNECT request first. The Tutor’s registered phone number and WhatsApp contact become available only after the Tutor accepts your connection request.</p>
            </div>`;
        }

        function closePrelistedTutorBusyModal() {
            const modal = document.getElementById('prelistedTutorBusyModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        }

        function showPrelistedTutorBusyModal() {
            const modal = document.getElementById('prelistedTutorBusyModal');
            if (modal) {
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        }

        function openPublicTutorProfile(tutorId) {
            const tutor = tutorDirectoryList.find(t => String(t.id) === String(tutorId));
            if (!tutor) return;

            const viewer = getActiveViewer();

            // Visitors and tutors cannot browse tutor profiles.
            if (!viewer.isRegistered || viewer.role !== 'student') {
                if (typeof openLoginModal === 'function') openLoginModal();
                return;
            }

            // Prelisted / illustrative tutors are intentionally not treated as
            // organically registered tutors. They remain visible in the directory
            // as showcase examples but cannot be opened or connected to.
            if (tutor.isDummy !== false) {
                showPrelistedTutorBusyModal();
                return;
            }

            const modal = document.getElementById('publicTutorProfileModal');
            const content = document.getElementById('publicTutorProfileContent');
            if (!modal || !content) return;

            const verified = tutor.verified === true;
            const canConnect = !tutor.connectionDisabled;

            const theme = verified ? {
                shell: 'bg-gradient-to-br from-blue-50 via-white to-indigo-50',
                hero: 'bg-gradient-to-br from-blue-950 via-blue-800 to-indigo-700',
                accent: 'text-blue-700',
                soft: 'bg-blue-50 border-blue-200',
                button: 'bg-blue-700 hover:bg-blue-800',
                badge: 'bg-white/15 border-white/25 text-blue-50',
                ring: 'ring-blue-400/50'
            } : {
                shell: 'bg-gradient-to-br from-slate-50 via-white to-slate-100',
                hero: 'bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900',
                accent: 'text-slate-700',
                soft: 'bg-slate-50 border-slate-200',
                button: 'bg-slate-800 hover:bg-slate-900',
                badge: 'bg-white/10 border-white/20 text-slate-100',
                ring: 'ring-slate-300/60'
            };

            content.innerHTML = `
                <div class="${theme.shell}">
                    <div class="${theme.hero} text-white relative overflow-hidden p-5 sm:p-7">
                        <div class="absolute -top-20 -right-20 w-52 h-52 rounded-full bg-white/10 blur-2xl"></div>
                        <div class="absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-blue-400/10 blur-3xl"></div>

                        <div class="relative flex items-start justify-between gap-3">
                            <div>
                                <span class="inline-flex items-center gap-2 ${theme.badge} border rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-wider">
                                    <i class="fa-solid fa-chalkboard-user"></i>
                                    ${verified ? 'Verified Tutor Profile' : 'Tutor Profile Showcase'}
                                </span>
                                <h3 class="text-2xl sm:text-3xl font-black mt-3">${escapeHtml(tutor.name)}</h3>
                                <p class="text-white/80 text-xs sm:text-sm mt-1">${escapeHtml(tutor.subject || 'Junior College Tutor')} • ${escapeHtml(tutor.stream || '')}</p>
                            </div>
                            <button onclick="closePublicTutorProfile()" class="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center shrink-0">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <div class="relative mt-6 flex flex-col sm:flex-row items-center sm:items-end gap-5">
                            <div class="relative">
                                ${profilePhotoHtml(tutor.photoData, tutor.name, 'tutor')}
                                ${verified ? `<div class="absolute -bottom-3 -right-3 bg-white rounded-2xl p-1.5 shadow-xl ring-2 ${theme.ring}">
                                    <img src="${VERIFIED_TICK_LOGO_URL}" alt="Verified Tutor" class="w-11 h-11 rounded-xl object-cover">
                                </div>` : ''}
                            </div>
                            <div class="text-center sm:text-left flex-1">
                                <div class="flex flex-wrap justify-center sm:justify-start items-center gap-2">
                                    <span class="bg-white/15 border border-white/20 px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-black">${escapeHtml(tutor.experience || 'Tutor')}</span>
                                    <span class="bg-white/15 border border-white/20 px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-black">${escapeHtml(tutor.price || '')}</span>
                                    ${verified ? '<span class="bg-white text-blue-700 px-3 py-1.5 rounded-full text-[10px] font-black"><i class="fa-solid fa-circle-check mr-1"></i> VERIFIED</span>' : '<span class="bg-white/10 text-white px-3 py-1.5 rounded-full text-[10px] font-black">REGISTERED TUTOR</span>'}
                                </div>
                                <p class="text-white/70 text-xs mt-3">${escapeHtml(tutor.teachingCollege || tutor.college || '')}</p>
                            </div>
                        </div>
                    </div>

                    <div class="p-5 sm:p-7">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            ${dashboardField('Educational Qualification', tutor.qualification, 'fa-graduation-cap')}
                            ${dashboardField('College in Which Teaching', tutor.teachingCollege || tutor.college, 'fa-school')}
                            ${dashboardField('Residential Address', tutor.address, 'fa-location-dot')}
                            ${dashboardField('Subject Expertise', tutor.subject, 'fa-book-open')}
                            ${dashboardField('Experience', tutor.experience, 'fa-briefcase')}
                            ${dashboardField('Rate / Hour', tutor.price, 'fa-indian-rupee-sign')}
                        </div>

                        <div class="mt-5 ${theme.soft} border rounded-3xl p-5">
                            <h4 class="${theme.accent} font-black text-sm uppercase tracking-wider">
                                <i class="fa-solid fa-user-tie mr-1"></i> About Me
                            </h4>
                            <p class="mt-3 text-sm sm:text-base text-slate-700 leading-7 whitespace-pre-line">${escapeHtml(tutor.aboutMe || 'This tutor has not added an About Me description yet.')}</p>
                        </div>

                        ${tutorContactHtml(tutor)}

                        <div class="mt-5 flex flex-wrap gap-2 text-[10px] sm:text-xs font-bold">
                            <span class="bg-white border border-slate-200 text-slate-600 px-3 py-2 rounded-xl">
                                <i class="fa-solid fa-calendar-days mr-1 ${theme.accent}"></i>
                                Registered: ${escapeHtml(formatRegistrationDate(tutor.registrationDate))}
                            </span>
                            ${verified ? '<span class="bg-blue-50 border border-blue-200 text-blue-700 px-3 py-2 rounded-xl"><i class="fa-solid fa-shield-halved mr-1"></i> Identity Verified</span>' : ''}
                        </div>

                        <div class="mt-6 flex flex-col sm:flex-row gap-3">
                            ${canConnect ? `<button onclick="closePublicTutorProfile(); connectWithTutor('${tutor.id}')" class="flex-1 ${theme.button} text-white font-black py-3.5 rounded-xl text-sm shadow-lg">
                                <i class="fa-solid fa-link mr-1"></i> CONNECT WITH TUTOR
                            </button>` : ''}
                            <button onclick="closePublicTutorProfile()" class="${canConnect ? 'sm:w-40' : 'w-full'} bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-black py-3.5 rounded-xl text-sm">
                                CLOSE PROFILE
                            </button>
                        </div>
                    </div>
                </div>`;

            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }

        function openStudentProfile(studentId) {
            const student = studentDirectoryList.find(s => String(s.id) === String(studentId));
            if (!student) return;
            const viewer = getActiveViewer();

            if (!viewer.isRegistered) {
                showProtectedPopup('STUDENT PROFILE PROTECTED', 'Student profiles are private. Only a registered tutor can view a student profile after that student has initiated a connection request.', 'fa-user-shield');
                return;
            }

            if (viewer.role === 'student' && String(viewer.phone).replace(/\D/g,'') === String(student.phone || '').replace(/\D/g,'')) {
                openUserDashboard();
                return;
            }

            if (student.isDummy) {
                showProtectedPopup('PROTECTED STUDENT PROFILE', 'Illustrative student profiles do not expose personal information. Genuine student profiles are visible only to registered tutors after the student initiates a connection.', 'fa-user-shield');
                return;
            }

            const viewerTutor = tutorDirectoryList.find(t => t.isDummy === false && String(t.phone).replace(/\D/g,'') === String(viewer.phone).replace(/\D/g,''));
            if (viewer.role !== 'tutor' || !viewerTutor) {
                showProtectedPopup('REGISTERED TUTOR ACCESS ONLY', 'Only a genuine registered Tutor can view a Student Profile, and only after the student has initiated a connection.', 'fa-lock');
                return;
            }

            if (!studentHasConnectedToTutor(student.id, viewerTutor.id)) {
                showProtectedPopup('STUDENT PROFILE IS PRIVATE', 'This student has not initiated a connection with you. Their profile remains hidden until the student chooses to connect with you.', 'fa-user-lock');
                return;
            }

            const privacy = getStudentPrivacy(student);
            const visibleDetails = privacy.showDetailsToConnectedTutors;
            const visibleContact = privacy.showContactToConnectedTutors;
            const detailHtml = visibleDetails ? `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
                    ${dashboardField('Course', student.course || ((student.std || '') + ' ' + (student.stream || '')), 'fa-graduation-cap')}
                    ${dashboardField('College', student.college, 'fa-school')}
                    ${dashboardField('Class', student.std, 'fa-layer-group')}
                    ${dashboardField('Division', student.division, 'fa-users')}
                    ${dashboardField('Roll Number', student.rollNumber, 'fa-hashtag')}
                    ${dashboardField('Learning Requirement', student.learningRequirement, 'fa-lightbulb')}
                </div>` : `<div class="mt-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-500"><i class="fa-solid fa-eye-slash mr-1"></i> Student has hidden additional profile details.</div>`;
            const contactHtml = `<div class="mt-4 bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                <div class="text-[10px] font-black uppercase tracking-wider text-emerald-700"><i class="fa-solid fa-shield-halved mr-1"></i> Contact Details Protected</div>
                <p class="mt-2 text-xs sm:text-sm font-semibold leading-relaxed text-slate-700">The Student’s phone number and email are not shown on profile pages. Send a CONNECT request and wait for the Student to ACCEPT it. Then use CHAT ON WHATSAPP from your dashboard.</p>
            </div>`;

            showProtectedPopup('CONNECTED STUDENT PROFILE', 'This student has initiated a connection with you. Only the information allowed by the student privacy settings is shown below.', 'fa-user-check', `<div class="text-left">
                <div class="flex items-center gap-4">${profilePhotoHtml(student.photoData, student.name, 'student')}<div><h3 class="text-xl font-black text-brand-dark">${escapeHtml(student.name)}</h3><p class="text-xs text-brand-blue font-bold mt-1">Student • ${escapeHtml(student.stream || '')}</p></div></div>
                ${detailHtml}${contactHtml}
                <div class="mt-4 text-[10px] text-slate-400">Profile access granted because this student initiated a connection with you.</div>
            </div>`);
        }

        function maskPhoneNumber(phone) {
            const digits = String(phone || '').replace(/\D/g, '');
            if (!digits) return 'HIDDEN';
            if (digits.length <= 4) return '••••';
            const prefix = digits.slice(0, 2);
            const suffix = digits.slice(-2);
            return `${prefix}••••••${suffix}`;
        }

        function hasStudentLearningRequirement(student) {
            return !!student && student.isDummy === false && String(student.learningRequirement || '').trim().length > 0;
        }

        function requirementMatchesTutor(student, tutor) {
            if (!hasStudentLearningRequirement(student) || !tutor) return false;
            const req = String(student.learningRequirement || '').toLowerCase();
            const subject = String(tutor.subject || '').toLowerCase().trim();
            if (!subject) return true;
            return req.includes(subject) || subjectsMatch({subject: student.subject || ''}, tutor) ||
                   normalizeSubjects(req).some(x => subject.includes(x) || x.includes(subject));
        }

        function studentAccessTheme() {
            const header = document.getElementById('connectionModalHeader');
            if (header) header.dataset.accessTheme = 'student';
        }

        function tutorAccessTheme() {
            const header = document.getElementById('connectionModalHeader');
            if (header) header.dataset.accessTheme = 'tutor';
        }

        function handleStudentPhoneClick(studentId) {
            const student = studentDirectoryList.find(s => String(s.id) === String(studentId));
            if (!student) return;
            const viewer = getActiveViewer();

            if (!viewer.isRegistered) {
                studentAccessTheme();
                showProtectedPopup('YOU ARE NOT AUTHORIZED TO VIEW THIS CONTENT', 'Student contact information is protected. Please register and log in to access authorized student information.', 'fa-lock');
                return;
            }

            if (viewer.role === 'student' && String(viewer.phone).replace(/\D/g,'') === String(student.phone || '').replace(/\D/g,'')) {
                openUserDashboard();
                return;
            }

            if (viewer.role !== 'tutor') {
                studentAccessTheme();
                showProtectedPopup('TUTOR ACCESS REQUIRED', 'Student contact information can only be accessed by a registered Tutor through the authorized connection process.', 'fa-user-tie');
                return;
            }

            if (!hasStudentLearningRequirement(student)) {
                tutorAccessTheme();
                showProtectedPopup('NO CURRENT LEARNING REQUIREMENT', 'This Currently student doesnt have any subject requirement - keep checking the Learning Requirements of students.', 'fa-book-open');
                return;
            }

            tutorAccessTheme();
            showProtectedPopup('CONTACT PROTECTED', 'This student has an active learning requirement. Use CONNECT to request access to the student contact details.', 'fa-shield-halved', `<button onclick="closeConnectionModal(); connectWithStudent('${student.id}')" class="w-full bg-blue-700 hover:bg-blue-800 text-white font-black py-3.5 rounded-xl text-xs">CONNECT WITH STUDENT</button>`);
        }

        function connectWithStudent(studentId) {
            const student = studentDirectoryList.find(s => String(s.id) === String(studentId));
            if (!student) return;
            const viewer = getActiveViewer();

            if (!viewer.isRegistered) {
                studentAccessTheme();
                showProtectedPopup('YOU ARE NOT AUTHORIZED TO VIEW THIS CONTENT', 'Please register and log in before accessing student contact details.', 'fa-lock');
                return;
            }
            if (viewer.role !== 'tutor') {
                studentAccessTheme();
                showProtectedPopup('TUTOR ACCESS REQUIRED', 'Only a registered Tutor can connect with a student from the Learning Requirements directory.', 'fa-user-tie');
                return;
            }
            if (student.isDummy !== false) {
                tutorAccessTheme();
                showProtectedPopup('LEARNING REQUIREMENT NOT AVAILABLE', 'This is an illustrative student profile. Real student contact details are available only for organically registered students.', 'fa-user-shield');
                return;
            }
            if (!hasStudentLearningRequirement(student)) {
                tutorAccessTheme();
                showProtectedPopup('NO CURRENT LEARNING REQUIREMENT', 'This Currently student doesnt have any subject requirement - keep checking the Learning Requirements of students.', 'fa-book-open');
                return;
            }

            const privacy = getStudentPrivacy(student);
            if (privacy.showContactToConnectedTutors === false) {
                tutorAccessTheme();
                showProtectedPopup('CONTACT DETAILS HIDDEN', 'This student currently keeps contact details hidden from connected Tutors. Please continue checking the Learning Requirements of students.', 'fa-eye-slash');
                return;
            }

            tutorAccessTheme();
            showProtectedPopup('CONNECTION REQUEST REQUIRED', 'The Student’s registered phone number and email stay hidden until the Student accepts your connection request. Use CONNECT to send the request. After acceptance, open CHAT ON WHATSAPP from your dashboard.', 'fa-shield-halved', `<div class="text-left bg-sky-50 border border-sky-200 rounded-2xl p-4"><div class="text-[10px] font-black uppercase tracking-wider text-blue-700">Learning Requirement</div><div class="mt-2 text-sm font-bold text-slate-800">${escapeHtml(student.learningRequirement || 'Active learning requirement')}</div></div>`);
        }

        function connectWithTutor(tutorId) {
            const targetTutor = tutorDirectoryList.find(t => String(t.id) === String(tutorId));
            if (targetTutor && targetTutor.isDummy !== false) {
                showPrelistedTutorBusyModal();
                return;
            }

            const tutor = tutorDirectoryList.find(t => String(t.id) === String(tutorId));
            if (!tutor) return;
            const viewer = getActiveViewer();
            if (!viewer.isRegistered) {
                showProtectedPopup('YOU ARE NOT ALLOWED TO ACCESS THIS INFORMATION', 'Please register and log in before connecting with a tutor.', 'fa-lock');
                return;
            }
            if (viewer.role !== 'student') {
                showProtectedPopup('STUDENT ACCESS REQUIRED', 'Only a registered student can send a connection request to a tutor.', 'fa-user-graduate');
                return;
            }
            if (tutor.isDummy) {
                showProtectedPopup('TUTOR CURRENTLY UNAVAILABLE', 'ALREADY TOO BUSY - NO TIME FOR NEW ASSIGNMENT', 'fa-clock');
                return;
            }
            const student = studentDirectoryList.find(s => s.isDummy === false && String(s.phone) === String(viewer.phone));
            if (!student) {
                showProtectedPopup('YOU ARE NOT ALLOWED TO ACCESS THIS INFORMATION', 'Your registered student profile could not be found. Please register again.', 'fa-lock');
                return;
            }
            if (!subjectsMatch(student, tutor)) {
                showProtectedPopup('NO CURRENT MATCH', "This tutor is not currently a match for your learning requirement. Please choose a tutor matching your subject.", 'fa-book-open');
                return;
            }
            showProtectedPopup('CONNECTION AVAILABLE', `${tutor.name} is a registered tutor matching your learning requirement.`, 'fa-link', `<button onclick="sendConnectionRequest('student','${tutor.id}')" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-xl text-xs">SEND CONNECTION REQUEST</button>`);
        }

        function sendConnectionRequest(fromRole, targetId) {
            if (fromRole === 'student' && typeof window.connectWithTutor === 'function') return window.connectWithTutor(String(targetId));
            if (fromRole === 'tutor' && typeof window.connectWithStudent === 'function') return window.connectWithStudent(String(targetId));
            showProtectedPopup('CONNECTION UNAVAILABLE', 'Please log in as the correct Student or Tutor role and try again.', 'fa-shield-halved');
        }

        // ===== STAFF ADMIN DASHBOARD =====
        function openStaffLoginModal() {
            document.getElementById('staffLoginModal').classList.remove('hidden');
        }

        function closeStaffLoginModal() {
            document.getElementById('staffLoginModal').classList.add('hidden');
        }

        function handleStaffLogin(e) {
            e.preventDefault();
            const u = document.getElementById('staffUserInput').value.trim();
            const p = document.getElementById('staffPassInput').value.trim();

            if (u.toLowerCase() === 'guruconnect.in@gmail.com' && p === '') {
                localStorage.setItem('is_staff_logged', 'true');
                closeStaffLoginModal();
                checkStaffSessionState();
                alert('Staff Login Successful!');
            } else {
                alert('Invalid Staff Credentials. Please check username and password.');
            }
        }

        function logoutStaff() {
            localStorage.removeItem('is_staff_logged');
            checkStaffSessionState();
            renderTutorDirectory();
            renderStudentDirectory();
            alert('Exited Staff Admin Mode.');
        }

        function checkStaffSessionState() {
            const isStaff = localStorage.getItem('is_staff_logged') === 'true';
            const dash = document.getElementById('staffAdminDashboard');
            const publicContent = document.getElementById('publicWebsiteContent');
            const publicMenuWrapper = document.getElementById('publicMenuWrapper');
            const navStaffBtn = document.getElementById('navStaffBtn');
            const stickyLogout = document.getElementById('stickyAdminLogout');

            if (isStaff) {
                dash.classList.remove('hidden');
                publicContent.classList.add('hidden');
                if (publicMenuWrapper) publicMenuWrapper.classList.add('hidden');
                if (navStaffBtn) navStaffBtn.classList.add('hidden');
                if (stickyLogout) stickyLogout.classList.remove('hidden');
                renderAdminQueue();
            } else {
                dash.classList.add('hidden');
                publicContent.classList.remove('hidden');
                if (publicMenuWrapper) publicMenuWrapper.classList.remove('hidden');
                if (navStaffBtn) navStaffBtn.classList.remove('hidden');
                if (stickyLogout) stickyLogout.classList.add('hidden');
            }
        }

        function switchAdminTab(tab) {
            const tutorSec = document.getElementById('adminTutorSection');
            const studentSec = document.getElementById('adminStudentSection');
            const tutorBtn = document.getElementById('adminTabTutorsBtn');
            const studentBtn = document.getElementById('adminTabStudentsBtn');

            if (tab === 'tutors') {
                tutorSec.classList.remove('hidden');
                studentSec.classList.add('hidden');
                tutorBtn.className = 'w-full sm:w-auto justify-center bg-brand-blue text-white font-bold text-sm px-6 py-3 rounded-xl border border-blue-700 shadow flex items-center gap-2';
                studentBtn.className = 'w-full sm:w-auto justify-center bg-slate-100 text-slate-600 hover:bg-slate-200 font-bold text-sm px-6 py-3 rounded-xl border border-slate-200 flex items-center gap-2';
            } else {
                tutorSec.classList.add('hidden');
                studentSec.classList.remove('hidden');
                studentBtn.className = 'w-full sm:w-auto justify-center bg-brand-blue text-white font-bold text-sm px-6 py-3 rounded-xl border border-slate-200 flex items-center gap-2';
                tutorBtn.className = 'w-full sm:w-auto justify-center bg-slate-100 text-slate-600 hover:bg-slate-200 font-bold text-sm px-6 py-3 rounded-xl border border-slate-200 flex items-center gap-2';
            }
        }

        let currentEditingTutorId = null;
        let currentEditingStudentId = null;

        function adminEditTutor(tutorId) {
            const t = tutorDirectoryList.find(item => item.id === tutorId);
            if (!t) return;
            currentEditingTutorId = tutorId;
            document.getElementById('editTutorName').value = t.name || '';
            document.getElementById('editTutorSubject').value = t.subject || '';
            document.getElementById('editTutorPrice').value = t.price || '';
            document.getElementById('editTutorExp').value = t.experience || '';
            document.getElementById('editTutorPhone').value = t.phone || '';
            document.getElementById('editTutorUtr').value = t.utr || '';
            document.getElementById('editTutorQualification').value = t.qualification || '';
            document.getElementById('editTutorCollege').value = t.teachingCollege || t.college || '';
            document.getElementById('editTutorAbout').value = t.aboutMe || '';
            const pf=document.getElementById('editTutorPhoto'); if(pf) pf.value='';
            document.getElementById('adminEditTutorModal').classList.remove('hidden');
        }

        function closeAdminEditTutorModal() { document.getElementById('adminEditTutorModal').classList.add('hidden'); currentEditingTutorId = null; }

        async function saveTutorEdit(e) {
            e.preventDefault();
            if (currentEditingTutorId === null) return;
            const t = tutorDirectoryList.find(item => item.id === currentEditingTutorId);
            if (!t) return;
            const name=document.getElementById('editTutorName').value.trim()||t.name;
            const subject=document.getElementById('editTutorSubject').value.trim()||t.subject;
            const price=document.getElementById('editTutorPrice').value.trim()||t.price;
            const experience=document.getElementById('editTutorExp').value.trim()||t.experience;
            const phone=document.getElementById('editTutorPhone').value.trim();
            const utr=document.getElementById('editTutorUtr').value.trim();
            const qualification=document.getElementById('editTutorQualification').value.trim();
            const teachingCollege=document.getElementById('editTutorCollege').value.trim();
            const aboutMe=document.getElementById('editTutorAbout').value.trim();
            let photo=t.photoData||t.photo||'';
            const file=document.getElementById('editTutorPhoto')?.files?.[0];
            if(file && typeof readImageDataUrl==='function') photo=await readImageDataUrl(file);
            try{
              if(window.GC_ADMIN_CLOUD?.updateTutor && t.user_id){
                await window.GC_ADMIN_CLOUD.updateTutor(t.user_id,{name,subject,price,experience,phone,utr,qualification,teaching_college:teachingCollege,about_me:aboutMe,photo_url:photo});
              }
            }catch(err){alert('Supabase sync failed: '+(err.message||err));return;}
            Object.assign(t,{name,subject,price,experience,phone,utr,qualification,teachingCollege,aboutMe,photoData:photo,photo, isCloud:t.isCloud||!!t.user_id});
            saveDirs(); renderTutorDirectory(); renderAdminQueue(); closeAdminEditTutorModal(); showSuccessPopup('Tutor profile updated and synced to Supabase successfully.');
        }

        function adminEditStudent(studentId) {
            const s = studentDirectoryList.find(item => item.id === studentId);
            if (!s) return;
            currentEditingStudentId = studentId;
            document.getElementById('editStudentName').value = s.name || '';
            document.getElementById('editStudentStd').value = s.std || '';
            document.getElementById('editStudentStream').value = s.stream || '';
            document.getElementById('editStudentSubject').value = s.subject || '';
            document.getElementById('editStudentPhone').value = s.phone || '';
            document.getElementById('editStudentCourse').value = s.course || '';
            document.getElementById('editStudentCollege').value = s.college || '';
            document.getElementById('editStudentRequirement').value = s.learningRequirement || '';
            document.getElementById('editStudentAbout').value = s.aboutMe || '';
            const pf=document.getElementById('editStudentPhoto'); if(pf) pf.value='';
            document.getElementById('adminEditStudentModal').classList.remove('hidden');
        }

        function closeAdminEditStudentModal() { document.getElementById('adminEditStudentModal').classList.add('hidden'); currentEditingStudentId = null; }

        async function saveStudentEdit(e) {
            e.preventDefault();
            if (currentEditingStudentId === null) return;
            const s = studentDirectoryList.find(item => item.id === currentEditingStudentId);
            if (!s) return;
            const name=document.getElementById('editStudentName').value.trim()||s.name;
            const std=document.getElementById('editStudentStd').value.trim()||s.std;
            const stream=document.getElementById('editStudentStream').value.trim()||s.stream;
            const subject=document.getElementById('editStudentSubject').value.trim()||s.subject;
            const phone=document.getElementById('editStudentPhone').value.trim();
            const course=document.getElementById('editStudentCourse').value.trim();
            const college=document.getElementById('editStudentCollege').value.trim();
            const learningRequirement=document.getElementById('editStudentRequirement').value.trim();
            const aboutMe=document.getElementById('editStudentAbout').value.trim();
            let photo=s.photoData||s.photo||'';
            const file=document.getElementById('editStudentPhoto')?.files?.[0];
            if(file && typeof readImageDataUrl==='function') photo=await readImageDataUrl(file);
            try{
              if(window.GC_ADMIN_CLOUD?.updateStudent && s.user_id){
                await window.GC_ADMIN_CLOUD.updateStudent(s.user_id,{name,standard:std,stream,subject,phone,course,college,learning_requirement:learningRequirement,about_me:aboutMe,photo_url:photo});
              }
            }catch(err){alert('Supabase sync failed: '+(err.message||err));return;}
            Object.assign(s,{name,std,stream,subject,phone,course,college,learningRequirement,aboutMe,photoData:photo,photo,isCloud:s.isCloud||!!s.user_id});
            saveDirs(); renderStudentDirectory(); renderAdminQueue(); closeAdminEditStudentModal(); showSuccessPopup('Student profile updated and synced to Supabase successfully.');
        }

        async function gcAdminPermanentDelete(record, label) {
            const uid = String(record?.user_id || record?.userId || record?.auth_user_id || '').trim();
            if (!uid) throw new Error('This profile is not linked to a Supabase Auth user ID, so permanent deletion was blocked.');
            if (!window.GC_ADMIN_CLOUD?.deleteUser) throw new Error('Permanent delete service is not installed. Run the supplied GURU_CONNECT_PERMANENT_FIX.sql in Supabase first.');
            await window.GC_ADMIN_CLOUD.deleteUser(uid);
            return uid;
        }

        async function adminDeleteTutor(tutorId) {
            const tutor = tutorDirectoryList.find(t => String(t.id) === String(tutorId));
            if (!tutor) return;
            if (!confirm(`PERMANENTLY delete tutor "${tutor.name || 'this tutor'}"?

This removes the Auth account and linked tutor/profile records from Supabase. This cannot be undone.`)) return;
            try {
                await gcAdminPermanentDelete(tutor, 'tutor');
                const deletedUid = String(tutor.user_id || tutor.userId || tutor.auth_user_id || '').trim();
                tutorDirectoryList = tutorDirectoryList.filter(t => String(t.id) !== String(tutorId) && (!deletedUid || String(t.user_id || t.userId || t.auth_user_id || '') !== deletedUid));
                studentDirectoryList = studentDirectoryList.filter(s => String(s.id) !== String(tutorId) && (!deletedUid || String(s.user_id || s.userId || s.auth_user_id || '') !== deletedUid));
                try{window.gcPageCache?.clear?.()}catch(_){}
                try{localStorage.removeItem('gc_tutor_directory_cache');localStorage.removeItem('gc_student_directory_cache')}catch(_){}
                saveRegisteredDirectories();
                renderTutorDirectory();
                renderAdminQueue();
                if (typeof window.gcV4Popup === 'function') window.gcV4Popup('TUTOR DELETED SUCCESSFULLY', `${tutor.name || 'Tutor'} has been permanently deleted. The directory and admin records are being refreshed.`, 'success');
                try { await gcLoadCloudDirectories(currentTutorPage || 1, currentStudentPage || 1); } catch (_) {}
                // Re-apply the deletion locally after refresh; if the database still returns it,
                // the next reload will reveal that the server-side delete did not persist.
                if (deletedUid) tutorDirectoryList = tutorDirectoryList.filter(t => String(t.user_id || '') !== deletedUid);
                tutorDirectoryList = tutorDirectoryList.filter(t => String(t.id) !== String(tutorId));
                saveRegisteredDirectories(); renderTutorDirectory(); renderAdminQueue();
            } catch (err) {
                console.error('Permanent tutor deletion failed:', err);
                alert('DELETE FAILED — tutor was NOT removed.\n\n' + (err?.message || String(err)));
            }
        }

        async function adminDeleteStudent(studentId) {
            const student = studentDirectoryList.find(s => String(s.id) === String(studentId));
            if (!student) return;
            if (!confirm(`PERMANENTLY delete student "${student.name || 'this student'}"?

This removes the Auth account and linked student/profile records from Supabase. This cannot be undone.`)) return;
            try {
                await gcAdminPermanentDelete(student, 'student');
                const deletedUid = String(student.user_id || student.userId || student.auth_user_id || '').trim();
                studentDirectoryList = studentDirectoryList.filter(s => String(s.id) !== String(studentId) && (!deletedUid || String(s.user_id || s.userId || s.auth_user_id || '') !== deletedUid));
                tutorDirectoryList = tutorDirectoryList.filter(t => !deletedUid || String(t.user_id || t.userId || t.auth_user_id || '') !== deletedUid);
                try{window.gcPageCache?.clear?.()}catch(_){}
                try{localStorage.removeItem('gc_tutor_directory_cache');localStorage.removeItem('gc_student_directory_cache')}catch(_){}
                saveRegisteredDirectories();
                renderStudentDirectory();
                renderAdminQueue();
                if (typeof window.gcV4Popup === 'function') window.gcV4Popup('STUDENT DELETED SUCCESSFULLY', `${student.name || 'Student'} has been permanently deleted. The directory and admin records are being refreshed.`, 'success');
                try { await gcLoadCloudDirectories(currentTutorPage || 1, currentStudentPage || 1); } catch (_) {}
                if (deletedUid) studentDirectoryList = studentDirectoryList.filter(s => String(s.user_id || '') !== deletedUid);
                studentDirectoryList = studentDirectoryList.filter(s => String(s.id) !== String(studentId));
                saveRegisteredDirectories(); renderStudentDirectory(); renderAdminQueue();
            } catch (err) {
                console.error('Permanent student deletion failed:', err);
                alert('DELETE FAILED — student was NOT removed.\n\n' + (err?.message || String(err)));
            }
        }

        // Global cache invalidator used by legacy admin handlers.
        // The authoritative directory layer keeps its own private clearCaches() function.
        window.clearCaches = window.clearCaches || function(){
            try { window.gcPageCache?.clear?.(); } catch (_) {}
            try { localStorage.removeItem('gc_tutor_directory_cache'); } catch (_) {}
            try { localStorage.removeItem('gc_student_directory_cache'); } catch (_) {}
        };

        async function gcAdminSetTutorApproval(tutorId, changes, successText){
            const t = tutorDirectoryList.find(item => String(item.id) === String(tutorId));
            if (!t) return;
            const uid = String(t.user_id || '').trim();
            if (!uid) { alert('This tutor is not linked to a Supabase Auth user.'); return; }

            const previous = {paidStatus:t.paidStatus, verified:t.verified};
            Object.assign(t, changes);
            try {
                const cloud = window.GC_ADMIN_CLOUD;
                if (!cloud?.setTutorApproval) throw new Error('Secure Admin approval service is not installed. Run the supplied final SQL migration first.');
                const saved = await cloud.setTutorApproval(uid, {
                    paid_status: t.paidStatus === 'PAID' ? 'PAID' : 'PENDING',
                    verified: t.verified === true
                });
                if (saved && saved.ok === false) throw new Error(saved.error || 'Supabase rejected the admin update.');
                window.clearCaches();
                saveRegisteredDirectories();
                renderTutorDirectory();
                renderAdminQueue();
                if (typeof window.gcV4Popup === 'function') {
                    const isVerified = Object.prototype.hasOwnProperty.call(changes, 'verified');
                    const isPaid = Object.prototype.hasOwnProperty.call(changes, 'paidStatus');
                    const title = isVerified && changes.verified === true ? 'VERIFIED TICK GRANTED' : isVerified && changes.verified === false ? 'VERIFIED TICK REVOKED' : isPaid && changes.paidStatus === 'PAID' ? 'PAYMENT MARKED PAID' : 'PAID STATUS REVOKED';
                    window.gcV4Popup(title, successText || 'Tutor status updated successfully.', 'success');
                } else { alert(successText || 'Tutor status updated successfully.'); }
            } catch (e) {
                Object.assign(t, previous);
                renderTutorDirectory();
                renderAdminQueue();
                alert('Admin action was NOT saved.\n\n' + (e?.message || String(e)));
            }
        }

        async function adminVerifyTutorPaid(tutorId) {
            const t = tutorDirectoryList.find(item => String(item.id) === String(tutorId));
            if (!t) return;
            await gcAdminSetTutorApproval(tutorId,{paidStatus:'PAID'},`Tutor ${t.name || ''} marked PAID successfully.`);
        }

        async function adminGrantVerifiedTick(tutorId) {
            const t = tutorDirectoryList.find(item => String(item.id) === String(tutorId));
            if (!t) return;
            await gcAdminSetTutorApproval(tutorId,{verified:true,paidStatus:'PAID'},`Verified Tick granted to ${t.name || ''} successfully.`);
        }

        async function adminRevokeTutorPaid(tutorId) {
            const t = tutorDirectoryList.find(item => String(item.id) === String(tutorId));
            if (!t || !confirm("Are you sure you want to revoke this tutor's PAID status?")) return;
            await gcAdminSetTutorApproval(tutorId,{paidStatus:'PENDING'},`PAID status for ${t.name || ''} has been revoked.`);
        }

        async function adminRevokeVerifiedTick(tutorId) {
            const t = tutorDirectoryList.find(item => String(item.id) === String(tutorId));
            if (!t || !confirm("Are you sure you want to revoke this tutor's Verified Tick?")) return;
            await gcAdminSetTutorApproval(tutorId,{verified:false},`Verified Tick for ${t.name || ''} has been revoked.`);
        }

        function renderAdminQueue() {
            const tutorTbody = document.getElementById('adminTutorQueueTable');
            const studentTbody = document.getElementById('adminStudentQueueTable');
            const tutorCount = document.getElementById('adminTutorCount');
            const studentCount = document.getElementById('adminStudentCount');

            if (tutorCount) tutorCount.textContent = tutorDirectoryList.length;
            if (studentCount) studentCount.textContent = studentDirectoryList.length;

            if (tutorTbody) {
                tutorTbody.innerHTML = '';
                tutorDirectoryList.slice(0, 50).forEach(t => {
                    const badgeStatus = t.verified
                        ? '<span class="bg-blue-100 text-blue-700 text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-1 sm:py-1.5 rounded">Verified Tick Active</span>'
                        : '<span class="bg-slate-100 text-slate-700 text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-1 sm:py-1.5 rounded">Standard Plan</span>';
                    const paidBadge = t.paidStatus === 'PAID'
                        ? '<span class="bg-emerald-100 text-emerald-700 text-[9px] sm:text-xs font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded ml-1">PAID</span>'
                        : '<span class="bg-red-100 text-red-700 text-[9px] sm:text-xs font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded ml-1">PENDING</span>';

                    tutorTbody.innerHTML += `
                        <tr class="border-b border-slate-200 hover:bg-slate-50 text-slate-700">
                            <td class="p-3 sm:p-4 font-bold text-brand-dark">${t.name}</td>
                            <td class="p-3 sm:p-4">${t.subject}</td>
                            <td class="p-3 sm:p-4 font-mono">${t.phone || 'N/A'}</td>
                            <td class="p-3 sm:p-4 font-mono text-amber-600 font-bold">${t.utr || 'N/A'} ${paidBadge}</td>
                            <td class="p-3 sm:p-4">${badgeStatus}</td>
                            <td class="p-3 sm:p-4 text-right space-x-1 min-w-[280px]">
                                ${t.paidStatus !== 'PAID' ? `<button onclick="adminVerifyTutorPaid('${t.id}')" class="bg-emerald-600 hover:bg-emerald-700 text-white px-2 sm:px-2.5 py-1.5 rounded text-[10px] sm:text-xs font-bold shadow-sm">Mark PAID</button>` : `<button onclick="adminRevokeTutorPaid('${t.id}')" class="bg-slate-600 hover:bg-slate-700 text-white px-2 py-1.5 rounded text-[10px] font-bold shadow-sm">Revoke Paid</button>`}
                                ${!t.verified ? `<button onclick="adminGrantVerifiedTick('${t.id}')" class="bg-brand-blue hover:bg-blue-700 text-white px-2 sm:px-2.5 py-1.5 rounded text-[10px] sm:text-xs font-bold shadow-sm">Grant Tick</button>` : `<button onclick="adminRevokeVerifiedTick('${t.id}')" class="bg-slate-600 hover:bg-slate-700 text-white px-2 py-1.5 rounded text-[10px] font-bold shadow-sm">Revoke Tick</button>`}
                                <button onclick="adminEditTutor('${t.id}')" class="bg-amber-500 hover:bg-amber-600 text-white px-2 sm:px-2.5 py-1.5 rounded text-[10px] sm:text-xs shadow-sm"><i class="fa-solid fa-pen-to-square"></i></button>
                                <button onclick="adminDeleteTutor('${t.id}')" class="bg-red-600 hover:bg-red-700 text-white px-2 sm:px-2.5 py-1.5 rounded text-[10px] sm:text-xs shadow-sm"><i class="fa-solid fa-trash"></i></button>
                            </td>
                        </tr>`;
                });
            }

            if (studentTbody) {
                studentTbody.innerHTML = '';
                studentDirectoryList.slice(0, 50).forEach(s => {
                    studentTbody.innerHTML += `
                        <tr class="border-b border-slate-200 hover:bg-slate-50 text-slate-700">
                            <td class="p-3 sm:p-4 font-mono text-blue-600 font-bold">${s.id}</td>
                            <td class="p-3 sm:p-4 font-bold text-brand-dark">${s.name}</td>
                            <td class="p-3 sm:p-4">${s.std} • ${s.stream}</td>
                            <td class="p-3 sm:p-4 text-slate-600">${s.subject}</td>
                            <td class="p-3 sm:p-4 text-right space-x-1 sm:space-x-2">
                                <button onclick="adminEditStudent('${s.id}')" class="bg-amber-500 hover:bg-amber-600 text-white px-2.5 sm:px-3 py-1.5 rounded text-[10px] sm:text-xs shadow-sm"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
                                <button onclick="adminDeleteStudent('${s.id}')" class="bg-red-600 hover:bg-red-700 text-white px-2.5 sm:px-3 py-1.5 rounded text-[10px] sm:text-xs shadow-sm"><i class="fa-solid fa-trash"></i> Delete</button>
                            </td>
                        </tr>`;
                });
            }
        }

        const STUDENT_HELPLINE_PLAN_PRICES = {
            "FREE": 0,
            "PRIME": 5000,
            "PRO": 300,
            "PREMIUM": 6000,
            "GENX": 1000,
            "GENX PRO": 3000
        };

        const STUDENT_HELPLINE_PLAN_DETAILS = {
            "FREE": "Ask any 1 question on 1 particular topic from 1 chapter of 1 subject. Available only once per applicant.",
            "PRIME": "Regular weekly classes (1 topic per week) with systematic syllabus coverage for the academic year.",
            "PRO": "Guaranteed 25–30 minute session for 1 Question of 1 Topic of 1 Chapter.",
            "PREMIUM": "Guaranteed weekly 1 session for your preferred Question/Topic/Chapter/Subject.",
            "GENX": "Includes 5 PRO sessions and all Pro Plan features.",
            "GENX PRO": "Includes 15 PRO sessions and all Pro Plan features."
        };


        function syncStudentCourseFields() {
            const course = document.getElementById('stu_course')?.value || '';
            const std = document.getElementById('stu_std');
            const stream = document.getElementById('stu_stream');
            if (!course || !std || !stream) return;
            const parts = course.split(' ');
            const classPart = parts[0];
            const streamPart = parts.slice(1).join(' ');
            std.value = classPart === 'XI' ? 'FYJC (11th)' : 'SYJC (12th)';
            stream.value = streamPart.charAt(0) + streamPart.slice(1).toLowerCase();
        }

        function syncStudentCourseFromStandardStream() {
            const std = document.getElementById('stu_std')?.value || '';
            const stream = document.getElementById('stu_stream')?.value || '';
            const course = document.getElementById('stu_course');
            if (!course || !std || !stream) return;
            const cls = std.includes('11') ? 'XI' : 'XII';
            course.value = `${cls} ${stream.toUpperCase()}`;
        }

        function syncStudentHelplineCourseToRegistration() {
            const course = document.getElementById('stuHelplineCourse')?.value || '';
            const std = document.getElementById('stu_std');
            const stream = document.getElementById('stu_stream');
            if (!course || !std || !stream) return;

            const parts = course.split(' ');
            const classPart = parts[0];
            const streamPart = parts.slice(1).join(' ');
            std.value = classPart === 'XI' ? 'FYJC (11th)' : 'SYJC (12th)';
            stream.value = streamPart.charAt(0) + streamPart.slice(1).toLowerCase();
        }

        function toggleStudentHelpline() {
            const choice = document.getElementById('stuHelplineRegister')?.value;
            const details = document.getElementById('studentHelplineDetails');
            const plan = document.getElementById('stuHelplinePlan');
            const course = document.getElementById('stuHelplineCourse');
            const subject = document.getElementById('stuHelplineSubject');
            const count = document.getElementById('stuHelplineSubjectCount');

            if (!details) return;

            const enabled = choice === 'yes';
            details.classList.toggle('hidden', !enabled);

            [plan, course, subject, count].forEach(el => {
                if (el) el.required = enabled;
            });

            const existingSubject = document.getElementById('stu_subject');
            if (existingSubject) {
                existingSubject.required = !enabled;
                if (enabled) {
                    const helplineSubject = document.getElementById('stuHelplineSubject')?.value.trim() || '';
                    if (helplineSubject) existingSubject.value = helplineSubject;
                }
            }

            if (enabled) syncStudentHelplineCourseToRegistration();

            if (!enabled) {
                if (plan) plan.value = '';
                if (course) course.value = '';
                if (subject) subject.value = '';
                if (count) count.value = '';
                updateStudentHelplinePricing();
            }
        }

        function updateStudentHelplinePricing() {
            const plan = document.getElementById('stuHelplinePlan')?.value || '';
            const count = parseInt(document.getElementById('stuHelplineSubjectCount')?.value || '0', 10);
            const pricePerSubject = STUDENT_HELPLINE_PLAN_PRICES[plan] ?? 0;
            const total = plan && count ? pricePerSubject * count : 0;

            const summary = document.getElementById('selectedHelplinePlanSummary');
            const title = document.getElementById('selectedHelplinePlanTitle');
            const detail = document.getElementById('selectedHelplinePlanText');
            const calculation = document.getElementById('studentHelplineCalculation');
            const calculationText = document.getElementById('studentHelplineCalculationText');
            const qr = document.getElementById('studentHelplineQr');
            const qrNote = document.getElementById('studentHelplineQrNote');

            if (summary && title && detail) {
                if (plan) {
                    summary.classList.remove('hidden');
                    const optionText = document.querySelector(`#stuHelplinePlan option[value="${CSS.escape(plan)}"]`)?.textContent || plan;
                    title.textContent = optionText;
                    detail.textContent = STUDENT_HELPLINE_PLAN_DETAILS[plan] || '';
                } else {
                    summary.classList.add('hidden');
                }
            }

            if (calculation) calculation.textContent = `₹${total.toLocaleString('en-IN')}`;
            if (calculationText) {
                calculationText.textContent = plan && count
                    ? `${plan} plan: ₹${pricePerSubject.toLocaleString('en-IN')} × ${count} subject${count > 1 ? 's' : ''}`
                    : 'Choose a plan and number of subjects.';
            }

            if (qr) {
                if (plan && count && total > 0) {
                    const upiUri = `upi://pay?pa=verizon@upi&pn=GuruConnect&am=${total}&cu=INR`;
                    qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiUri)}`;
                    qrNote.textContent = `Scan to pay ₹${total.toLocaleString('en-IN')} to Verizon@UPI.`;
                } else {
                    qr.removeAttribute('src');
                    qrNote.textContent = plan === 'FREE'
                        ? 'FREE PLAN selected — no payment is required.'
                        : 'Select a paid plan and number of subjects to generate the payment QR.';
                }
            }
        }

        function payStudentHelplineViaUpi() {
            const plan = document.getElementById('stuHelplinePlan')?.value || '';
            const count = parseInt(document.getElementById('stuHelplineSubjectCount')?.value || '0', 10);
            const pricePerSubject = STUDENT_HELPLINE_PLAN_PRICES[plan] ?? 0;
            const amount = pricePerSubject * count;

            if (!plan || !count) {
                alert('Please select a Helpline Plan and number of subjects first.');
                return;
            }

            if (amount <= 0) {
                alert('FREE PLAN selected. No payment is required.');
                return;
            }

            const upiUri = `upi://pay?pa=verizon@upi&pn=GuruConnect&am=${amount}&cu=INR`;
            const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

            if (isMobile) {
                // Native UPI intent. This lets the phone choose an installed UPI app.
                window.location.href = upiUri;
            } else {
                // Desktop fallback: open the existing QR modal with the calculated amount.
                openUpiQrModal(amount);
            }
        }

        async function handleStudentFormSubmit(e) {
            e.preventDefault();

            const name = document.getElementById('stu_name').value.trim();
            const email = document.getElementById('stu_email').value.trim();
            const phone = document.getElementById('stu_phone').value.trim();
            const standard = document.getElementById('stu_std').value;
            const stream = document.getElementById('stu_stream').value;
            const course = document.getElementById('stu_course')?.value || `${standard.includes('11') ? 'XI' : 'XII'} ${stream.toUpperCase()}`;
            const requestedSubject = document.getElementById('stu_subject').value.trim();
            const subject = validSubjectForStream(stream, requestedSubject, Date.now());

            const helplineChoice = document.getElementById('stuHelplineRegister')?.value || 'no';
            let helplineData = {
                registered: false,
                plan: '',
                course: '',
                subject: '',
                subjectCount: 0,
                amount: 0
            };

            if (helplineChoice === 'yes') {
                const helplinePlan = document.getElementById('stuHelplinePlan')?.value || '';
                const helplineCourse = document.getElementById('stuHelplineCourse')?.value || '';
                const helplineSubject = document.getElementById('stuHelplineSubject')?.value.trim() || '';
                const helplineCount = parseInt(document.getElementById('stuHelplineSubjectCount')?.value || '0', 10);

                if (!helplinePlan || !helplineCourse || !helplineSubject || !helplineCount) {
                    alert('Please complete the Helpline Plan, Course, Subject and Number of Subjects fields.');
                    return;
                }

                const pricePerSubject = STUDENT_HELPLINE_PLAN_PRICES[helplinePlan] ?? 0;
                helplineData = {
                    registered: true,
                    plan: helplinePlan,
                    course: helplineCourse,
                    subject: helplineSubject,
                    subjectCount: helplineCount,
                    amount: pricePerSubject * helplineCount
                };
            }

            const photoFile = document.getElementById('stu_photo')?.files?.[0];
            const photoData = await readImageDataUrl(photoFile);
            const collegeIdFile = document.getElementById('stu_college_id')?.files?.[0];
            const aadhaarFile = document.getElementById('stu_aadhaar')?.files?.[0];
            const helplinePhoto = document.getElementById('stu_helpline_photo')?.files?.[0]?.name || '';
            const helplineCollegeId = document.getElementById('stu_helpline_college_id')?.files?.[0]?.name || '';
            const helplineAadhaar = document.getElementById('stu_helpline_aadhaar')?.files?.[0]?.name || '';

            const registrationDate = new Date().toISOString();
            const division = document.getElementById('stu_division')?.value.trim() || '';
            const rollNumber = document.getElementById('stu_roll')?.value.trim() || '';
            const college = document.getElementById('stu_college')?.value.trim() || '';
            const learningRequirement = document.getElementById('stu_learning_requirement')?.value.trim() || '';

            studentDirectoryList.unshift({
                id: `GC-STU-${Date.now().toString().slice(-6)}`,
                name,
                email,
                phone,
                std: standard,
                stream,
                course,
                college,
                division,
                rollNumber,
                subject,
                photoData,
                collegeIdName: collegeIdFile?.name || helplineCollegeId || '',
                aadhaarName: aadhaarFile?.name || helplineAadhaar || '',
                testimonialDocumentName: collegeIdFile?.name || helplineCollegeId || '',
                learningRequirement,
                registrationDate,
                helpline: helplineData,
                helplineDocuments: {
                    photo: helplinePhoto,
                    collegeId: helplineCollegeId,
                    aadhaar: helplineAadhaar
                },
                privacy: {
                    showContactToConnectedTutors: true,
                    showDetailsToConnectedTutors: true
                },
                isDummy: false,
                registrationStatus: 'registered',
                registrationRole: 'student'
            });

            saveRegisteredDirectories();
            renderStudentDirectory();
            if (localStorage.getItem('is_staff_logged') === 'true') renderAdminQueue();

            localStorage.setItem('active_user_name', name);
            localStorage.setItem('active_user_phone', phone);
            localStorage.setItem('active_user_role', 'student');
            updateAuthBadge();
            alert(`Student Registration Successful for ${name}!`);
            closeUserDashboard();
            switchTab('requirement');
        }

        async function handleTutorFormSubmit(e) {
            e.preventDefault();

            const name = document.getElementById('t_name').value.trim();
            const email = document.getElementById('t_email').value.trim();
            const phone = document.getElementById('t_phone').value.trim();
            const requestedSubject = document.getElementById('t_subject').value.trim();
            const tutorStream = inferTutorStream(requestedSubject, Date.now());
            const subject = validSubjectForStream(tutorStream, requestedSubject, Date.now());
            const price = document.getElementById('t_price').value.trim();
            const exp = document.getElementById('t_exp').value.trim();
            const utrInput = document.getElementById('txnIdInput');
            const utr = utrInput ? utrInput.value.trim() : '';

            const photoFile = document.getElementById('t_photo')?.files?.[0];
            const photoData = await readImageDataUrl(photoFile);
            const collegeIdFile = document.getElementById('t_college_id')?.files?.[0];
            const aadhaarFile = document.getElementById('t_aadhaar')?.files?.[0];

            const newTutor = {
                id: Date.now(),
                name,
                email,
                subject,
                stream: tutorStream,
                price: price.includes('/') ? price : price + '/hr',
                experience: exp,
                college: document.getElementById('t_college')?.value.trim() || 'Junior College Faculty',
                teachingCollege: document.getElementById('t_teaching_college')?.value.trim() || document.getElementById('t_college')?.value.trim() || '',
                qualification: document.getElementById('t_qualification')?.value.trim() || '',
                address: document.getElementById('t_address')?.value.trim() || '',
                aboutMe: document.getElementById('t_about')?.value.trim() || '',
                photoData,
                collegeIdName: collegeIdFile?.name || '',
                aadhaarName: aadhaarFile?.name || '',
                verified: false,
                phone,
                utr,
                paidStatus: 'PENDING',
                registrationDate: new Date().toISOString(),
                isDummy: false,
                registrationStatus: 'registered',
                registrationRole: 'tutor'
            };

            tutorDirectoryList.unshift(newTutor);
            saveRegisteredDirectories();
            renderTutorDirectory();
            if (localStorage.getItem('is_staff_logged') === 'true') renderAdminQueue();

            localStorage.setItem('active_user_name', name);
            localStorage.setItem('active_user_phone', phone);
            localStorage.setItem('active_user_role', 'tutor');
            updateAuthBadge();

            const form = document.getElementById('tutorRegForm');
            if (form) form.classList.add('hidden');

            openUserDashboard();
        }

        function handleRequirementSubmit(e) {
            e.preventDefault();
            alert('Learning request posted successfully!');
            e.target.reset();
        }

        window.addEventListener('load', function() {
            const dateInput = document.getElementById('stu_registration_date');
            if (dateInput) dateInput.value = new Date().toLocaleDateString('en-IN');
            updateAuthBadge();
            checkStaffSessionState();
        });
        
        /* ===== FINAL CARD DESIGN + EXCEL STUDENT DIRECTORY ===== */
        const GC_EXCEL_STUDENTS = [{"id":"GC-ROLL-0001","recordNo":"1","name":"AHMAD MOHD FAISAL MOHD FAIYYAZ AHMAD ASHIYABANO","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0002","recordNo":"2","name":"ANSARI MARIYAM RIYASATALI KHUSHNUDA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0003","recordNo":"3","name":"ANSARI SAIF SHAHEED SALMA PARWEEN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0004","recordNo":"4","name":"BIZAL SUNEERA RIYAZ AYESHA BIZAL","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0005","recordNo":"5","name":"FERNANDES JOHNATHIN JOEL JOYCE","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0006","recordNo":"6","name":"HASAN YASSER NA PERVEEN QUAISER","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0007","recordNo":"7","name":"JANJOTED DIYA RAKESH MINAKSHI","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0008","recordNo":"8","name":"KHAN ANAMTA YUSUF FARHIN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0009","recordNo":"9","name":"KHAN FURKAN AFSAR NASREEN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0010","recordNo":"10","name":"KHAN LAYBA BANO NASEEBDAR NAFEESA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0011","recordNo":"11","name":"KHAN MANTASHA NAIM NAFISA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0012","recordNo":"12","name":"KHAN MISBAN SAFDAR ARJUMAND SHAHIN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0013","recordNo":"13","name":"KHETAWAT ANITA LAMBIYA PARVATI","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0014","recordNo":"14","name":"LAD RISHIKESH RAMAKANT AARTI LAD","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0015","recordNo":"15","name":"LAKHANI SIAN KARIM SHEROON","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0016","recordNo":"16","name":"MANSURI SHIMAYL MOHD RAFIQ SHAMIM BANO","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0017","recordNo":"17","name":"MOMIN SAIMA JAVED NASREEN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0018","recordNo":"18","name":"NARPALI AKSHA JAHAN YUSUF NARPALI ANISA YUSUF","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0019","recordNo":"19","name":"NAWAB ALIZA ABDUL SATTAR SHENAZ","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0020","recordNo":"20","name":"PALEKAR KIRTI SANTOSH SHWETA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0021","recordNo":"21","name":"QURESHI SUMAIYA AKIL AHMED MUMTAZ","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0022","recordNo":"22","name":"RAO SHIVANK OMKAR NAMRATA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0023","recordNo":"23","name":"RATH PREETISH GAUTAM SARITA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0024","recordNo":"24","name":"SAYED SAMIAA SHAFI SHABANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0025","recordNo":"25","name":"SAYYAD AYMAAN KAMIL FAZILA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0026","recordNo":"26","name":"SAYYED MOHAMED BILAL NAWAB AKHTAR NAWAB YASMIN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0027","recordNo":"27","name":"SHAIKH ALAFIYA SHAKIL ASMA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0028","recordNo":"28","name":"SHAIKH LARAIB JUNAID AHMED FARHEEN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0029","recordNo":"29","name":"SHAIKH MAHENOOR AJAZ NIKAT","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0030","recordNo":"30","name":"SHAIKH MANTASHA RIYAZ MEHJABEEN RIYAZ SHAIKH","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0031","recordNo":"31","name":"SHAIKH MOHAMMAD SAHIL MOHAMMAD HAKIM MADINA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0032","recordNo":"32","name":"SHAIKH SUHANA SHABBIR SHABANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0033","recordNo":"33","name":"SHAIKH ZOYA FATIMA SAJJAD HUSSAIN UZMA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0034","recordNo":"34","name":"SHARMA PAVAN UMESH PREMA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0035","recordNo":"35","name":"SHEIKH AMIRUNNISSA KADIM AATIKA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0036","recordNo":"36","name":"SHEIKH IBRAHIM IRSHAD SHARMIN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0037","recordNo":"37","name":"SHELKE JOY PANKAJ TAHIRA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0038","recordNo":"38","name":"SHETTY ANANYAA KISHORE KUMAR AARTI","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0039","recordNo":"39","name":"SOPARIWALA ABBAS IMRAN AFROZA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0040","recordNo":"40","name":"YADAV SHIVAM SINGH RAM ACHAL SUNITA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0041","recordNo":"41","name":"CALCUTTAWALA SARAH MOIZ RASHIDA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0042","recordNo":"42","name":"ANSARI IQRA PARVEEN MOHAMMED IRSHAD SHAHANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0043","recordNo":"43","name":"KHAN DANIA AYYUB MEHJABEEN KHAN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0044","recordNo":"44","name":"KHAN AFSANA REHMAT RIZWANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0045","recordNo":"45","name":"KHAN HORAIYAA JAVED AFSANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0046","recordNo":"46","name":"KHAN KEHKASHA SALAMAT NILOFER","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0047","recordNo":"47","name":"KHAN UMME AIMAN RIYAZ AHMED ROSHAN JAHAN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0048","recordNo":"48","name":"MIRZA AAISHA HAJI BAIG SAKINA MIRZA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0049","recordNo":"49","name":"SHAIKH RESHMA MOHAMMED ZAHOOR SHABANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0050","recordNo":"50","name":"KADAM KRUTIKA ANAND SHAILAJA KADAM","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0051","recordNo":"51","name":"MAYEKAR AARYA SHARAD SNEHA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0052","recordNo":"52","name":"MISHRA SHARUL RAKESH MARIYA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0053","recordNo":"53","name":"PADAVE RIYA MANGESH SANJANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0054","recordNo":"54","name":"SHAIKH SAHINA MUQTAR MANWARA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0055","recordNo":"55","name":"SHINDE GOVIND UDAY VANDANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0056","recordNo":"56","name":"ANSARI JASMIN MEHBOOB SHABNAM","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0057","recordNo":"57","name":"ANSARI RAFINA IRFAN PARVEEN RUKSANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0058","recordNo":"58","name":"HUSSAIN MUQUADDAS TASMIN MOHD  SAJID HUSSAIN TRANNUM PARWEEN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0059","recordNo":"59","name":"JADHAV DIKSHA VIJAY VAISHALI","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0060","recordNo":"60","name":"KHAN AFREEN IQRAR AFSANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0061","recordNo":"61","name":"KHAN SAHEEM MOHAMMAD SAYARA BANO","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0062","recordNo":"62","name":"KHAN SHAMILA PARVEZ LUBNA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0063","recordNo":"63","name":"MALI VIJAY HUKUMCHAND SAYARI DEVI","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0064","recordNo":"64","name":"NA SAHBAZ MOHD BASIR CHAAND BIBI","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0065","recordNo":"65","name":"NEEDHIAPPAN MICHELLE VINCENT ROSELINE","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0066","recordNo":"66","name":"QURESHI SHOAIB SHAKIL SUFIYA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0067","recordNo":"67","name":"SALMANI ALEENA ALIM HUSSAIN SHANNO PARVEEN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0068","recordNo":"68","name":"SAYED AMAN SAMEER TANNU","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0069","recordNo":"69","name":"SHAH ALBAKSH MAQBOOL KANIZ FATIMA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0070","recordNo":"70","name":"SHAIKH ANNAM AHESAN SALIHA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0071","recordNo":"71","name":"SHAIKH ARSHI HAZURALAM KAUSAR BABU KHAN","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0072","recordNo":"72","name":"SHAIKH SAMAIRA GAUS MOHIDDIN RUKSHANA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0073","recordNo":"73","name":"BHANDE DITYA SAGAR SNEHA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0074","recordNo":"74","name":"DHANVE FARUL SUDHIR JYOTI","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0075","recordNo":"75","name":"ANSARI TAMANNA MOHAMMED NASEEM BIBI AASMA","std":"SYJC (12th)","stream":"Arts","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0076","recordNo":"1","name":"AGA FALAK NAAZ ASIF HAMIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0077","recordNo":"2","name":"ANSARI BUSHRA BANO ABDUL HAKEEM ANISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0078","recordNo":"3","name":"ANSARI MOHAMMED ARSALAN SHABNAM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0079","recordNo":"4","name":"ANSARI MOHD ZAID SABIR ALI FARZANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0080","recordNo":"5","name":"GUPTA SIDDHANT PANNALAL SUMAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0081","recordNo":"6","name":"HUSSAIN MD TAHSEEN QAMAR KAUSAR REHANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0082","recordNo":"7","name":"KHAN ANAM KALAMUDDIN AMBIA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0083","recordNo":"8","name":"KHAN ERAM FATIMA TAYYAB ALI TAMANNA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0084","recordNo":"9","name":"KHAN HASSAN SAMI YASMEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0085","recordNo":"10","name":"KHAN MD AMAN  AFZAL HUSAIN NUSRAT FATIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0086","recordNo":"11","name":"KHAN MOHAMMAD KAIF AKIL SABYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0087","recordNo":"12","name":"KHAN MOHAMMED AMAN KHAWAJA NADIA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0088","recordNo":"13","name":"KHAN MOHD SHAAD JAVED KISHWAR","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0089","recordNo":"14","name":"KHAN MUBASHSHIRA MUSHTAQUE RIZWANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0090","recordNo":"15","name":"KHAN SAIMA MAJID NAFISA KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0091","recordNo":"16","name":"KHAN TASKIN SHARIF ZUFI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0092","recordNo":"17","name":"KHAN YASIR ALAMDAR TAYYABA KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0093","recordNo":"18","name":"KHAN ZOYA AKBAR JAHIDA AKBAR KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0094","recordNo":"19","name":"KUMAR SURYA SUNIL MINIMOL","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0095","recordNo":"20","name":"QURESHI ALINA FAIYAZ SHABINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0096","recordNo":"21","name":"SALUNKHE OMKAR RAMCHANDRA RANJANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0097","recordNo":"22","name":"SATAM ATHARVA AJIT ANUJA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0098","recordNo":"23","name":"SAYYED AHMAD RAZA MAHMOODUL HAQUE SEEMA BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0099","recordNo":"24","name":"SAYYED ASGAR ABBAS SAMREEN FATIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0100","recordNo":"25","name":"SAYYED MAHENOOR FIROZ TARANNUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0101","recordNo":"26","name":"SAYYED WALI HAIDER ABBASI FATIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0102","recordNo":"27","name":"SHAIKH AALIYA HANIF SEEMEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0103","recordNo":"28","name":"SHAIKH ADIL NAZIR ZUBEDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0104","recordNo":"29","name":"SHAIKH ARMAAN QAMRUDDIN FAHMIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0105","recordNo":"30","name":"SHAIKH AYESHA MOHD AZAD RESHMA BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0106","recordNo":"31","name":"SHAIKH FAZIL FAYAZ ARSHINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0107","recordNo":"32","name":"SHAIKH FEROZ SAJID RUBINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0108","recordNo":"33","name":"SHAIKH MOHD NASAR MOHD KAUSAR NUZHATFATIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0109","recordNo":"34","name":"SHAIKH RESHAD KALIMUDDIN NAJMUNISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0110","recordNo":"35","name":"SHAIKH RICKY RAVI REENA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0111","recordNo":"36","name":"SHAIKH SAMIULLAH MOHD JUHI RUBI PARVEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0112","recordNo":"37","name":"SHAIKH SIDRA ISHAQ FATIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0113","recordNo":"38","name":"SHAIKH TASLIMUNNISA ABDUL KADIR ROSHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0114","recordNo":"39","name":"SHAIKH WASEEF ANWAR SAJIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0115","recordNo":"40","name":"SHAIKH ZIDANE ISMAIL RESHMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0116","recordNo":"41","name":"SOLANKI MOHAMMED AHMED HANIF SHEHNAZ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0117","recordNo":"42","name":"SYED ZAID ASHRAF SHAMIM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0118","recordNo":"43","name":"YERALKAR MUAAZ FEROZ TABASSUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0119","recordNo":"44","name":"SHAIKH MOHD UZER NAFIS SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0120","recordNo":"45","name":". SARA MUSHTAQUE AHMED BILQUES TARANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0121","recordNo":"46","name":"ALI MD SAIF MD BADRE ALAM REHANA KHATOON","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0122","recordNo":"47","name":"ANSARI ABDUL WAHID SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0123","recordNo":"48","name":"ANSARI AYAN ABRAR AFSANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0124","recordNo":"49","name":"ANSARI HUMA DASTAGIR AFSANA ANSARI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0125","recordNo":"50","name":"ANSARI IKRA NAZ NAHID KHATOON","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0126","recordNo":"51","name":"ANSARI MOHD AMAN ALAM ANJUMNISSA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0127","recordNo":"52","name":"ANSARI SHANEASGAR FURKANAHMED KAYNATBANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0128","recordNo":"53","name":"ANSARI SUMAIYA MOHAMMAD ARIF SHABNAM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0129","recordNo":"54","name":"ANSARI TABREZ AHMED MUKHTAR AHMED SHAINAZ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0130","recordNo":"55","name":"ANSARI TAUSIF RAGHIB AKRAM NAZIA KHATOON","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0131","recordNo":"56","name":"ANSARI UMERA MOHAMMAD RAFIQUE ASMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0132","recordNo":"57","name":"ANSARI YASRIN MOHAMMED AYUB YASMEEN BEGAM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0133","recordNo":"58","name":"BAIG ALVEERA JAVED JAHANARA BAIG","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0134","recordNo":"59","name":"BANDA RANATH MADHU MADHAVI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0135","recordNo":"60","name":"BARUDGAR NABIL NADEEM FARHANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0136","recordNo":"61","name":"BHANUSHALI JAY KAMLESH SHITAL","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0137","recordNo":"62","name":"CHOUBEY ROHIT PANDIT PREMA DEVI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0138","recordNo":"63","name":"CHOUDHARY AHAD AHMED MOHAMMED FEROZ SANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0139","recordNo":"64","name":"DEVENDRA ISHWARI KRISHNA SUMITRA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0140","recordNo":"65","name":"GAURI YASEEN MOHD YUSUF MUMTAJ BANO GAURI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0141","recordNo":"66","name":"GHOSI MOHD FAIZ IRFAN SHABINA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0142","recordNo":"67","name":"HASHMI ABDUL QALAM ABDUL ARMAN PARVEEN BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0143","recordNo":"68","name":"IDRISI FIRDOUS AZAD YASMIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0144","recordNo":"69","name":"JAISWAR SHWETA BABULAL RENU","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0145","recordNo":"70","name":"KAZMI MOHAMMED IMRAN KANEEZ FIZZA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0146","recordNo":"71","name":"KHAN AAFRAN JAHIDALI SAJIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0147","recordNo":"72","name":"KHAN ABDUL FARMAN BABAN SHABANA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0148","recordNo":"73","name":"KHAN AJAJUDDIN MOBIN ANWARI BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0149","recordNo":"74","name":"KHAN ARMAN AJAZ MRS.SHAMIM KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0150","recordNo":"75","name":"KHAN AYAZ FAIYAZ SULTANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0151","recordNo":"76","name":"KHAN BASIMAZHAR IQBALAHMAD KHALIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0152","recordNo":"77","name":"KHAN FAIZ NAIM PARVEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0153","recordNo":"78","name":"KHAN FARHAN NASIR SABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0154","recordNo":"79","name":"KHAN IQRAA NOOR MOHD FAHMIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0155","recordNo":"80","name":"KHAN MAHEK ASLAM SHEHNAZ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0156","recordNo":"81","name":"KHAN MD. IMDADULLAH SHAFIULLAH NASIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0157","recordNo":"82","name":"KHAN MERAJ MOHD EJAZ ABIDA KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0158","recordNo":"83","name":"KHAN MOHAMMAD OWAIS SHER MOHAMMAD KHAN NAFISA BANU","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0159","recordNo":"84","name":"KHAN MOHD AZHAR CHANDUSMAN SANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0160","recordNo":"85","name":"KHAN MOHD ZAID ABDUL MUGEES SHAHIDA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0161","recordNo":"86","name":"KHAN NADIM ABDUL ATIK ZAINAB","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0162","recordNo":"87","name":"KHAN NASHRAH MOHAMMED SALIM TABASSUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0163","recordNo":"88","name":"KHAN RUBAINA KHALID SUGRA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0164","recordNo":"89","name":"KHAN SALIM SAMIR ZULEKHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0165","recordNo":"90","name":"KHAN SUFIYA MOHD TAJDAR FATIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0166","recordNo":"91","name":"KHAN SUHANA JAMAL SANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0167","recordNo":"92","name":"KORI RATANLAL PANNALAL SHAKUNTALA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0168","recordNo":"93","name":"MALIK ISRA HASHIM SHAHEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0169","recordNo":"94","name":"MALLICK SEHNAJ SELIM ALEYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0170","recordNo":"1","name":"ANSARI MOHD SAMEER MOHD SAEED AALIYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0171","recordNo":"2","name":"BIND ANJALI SURENDRAKUMAR LAXMI BIND","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0172","recordNo":"3","name":"DAWKER MOHAMMED YUNUS FAZAL MEHMOOD NASREEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0173","recordNo":"4","name":"KHAN ABDUL WAHID ABDUL RUB KHALIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0174","recordNo":"5","name":"KHAN AMREEN NAUSHAD SABRUNNISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0175","recordNo":"6","name":"KHAN ASHIF MOHAMMED SHAHEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0176","recordNo":"7","name":"KHAN MOHAD ZOHAIB ASAZ NAZNEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0177","recordNo":"8","name":"KHAN MOHAMMED KAIF AZARUDDIN JAMILA KHATOON","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0178","recordNo":"9","name":"KHAN SUFIYAN RIZWAN SANOBARJAHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0179","recordNo":"10","name":"KHATOON NAJIYA AFTAB ANSARI SAHBUN NISHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0180","recordNo":"11","name":"MANDAL ALKAMA NASIRUDDIN TUHINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0181","recordNo":"12","name":"MANSOORI FIHAN IMRAN NASRIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0182","recordNo":"13","name":"MHALSEKAR PREKSHA PRASAD PRATIKSHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0183","recordNo":"14","name":"MOHD.OMAIR SIDDIQUI HUSSAIN KAMAR JAHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0184","recordNo":"15","name":"MOURYA YASHRAJ RITURAJ SUNITA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0185","recordNo":"16","name":"MUJAWAR INAAYA ZARMEEN ABDUL KADAR UMME SUMIYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0186","recordNo":"17","name":"MULLA FAHIM ABDUL MAJID SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0187","recordNo":"18","name":"NADAF MD REHAN MD ADNAN NOORI PARWENN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0188","recordNo":"19","name":"NAJJAR ISARAFIL AHMAD JAMEEL AHMAD TASHRIFUNNISHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0189","recordNo":"20","name":"NIRMAL AMAN ASHOK MANISHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0190","recordNo":"21","name":"PANLEKAR MOHD ARMAN SHAHNAWAZ PANLEKAR RUBINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0191","recordNo":"22","name":"PANLEKAR REHAN IMTIYAZ ANJUM ARA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0192","recordNo":"23","name":"PATEL MOHAMMAD ZIYA RAJ MOHAMMAD SAJEDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0193","recordNo":"24","name":"PATEL ROSHANBEE AFSAR SARDARBEE","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0194","recordNo":"25","name":"PATHAN NIDAFATIMA RIZWAN YASMIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0195","recordNo":"26","name":"PRASAD SEJAL ANIL MEENA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0196","recordNo":"27","name":"QURAISHI WAKAR AHMED SAFIYA KAISHER","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0197","recordNo":"28","name":"QURESHI AMMARA AIJAZ FABIHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0198","recordNo":"29","name":"QURESHI MOHAMMED AKHTAR MOHD. IZHAR NURUNIHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0199","recordNo":"30","name":"QURESHI MUHAMMAD MAAZ SHAMSAID NAZER RUBINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0200","recordNo":"31","name":"QURESHI RINAD KHAWAJA HUSAIN SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0201","recordNo":"32","name":"QURESHI SIDRA FAROOQ SUFIYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0202","recordNo":"33","name":"RABBANI OWAIS ALAMGIR ANWARI BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0203","recordNo":"34","name":"RAKHANGI MOHAMMAD SAIF IMTIYAZ SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0204","recordNo":"35","name":"RANGWALA NAMIR JAVED MUSARAT","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0205","recordNo":"36","name":"RAO KISHAN INDERJEET USHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0206","recordNo":"37","name":"RATHOD AJAY UMESH KAVITA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0207","recordNo":"38","name":"RIZVI ALHAM HASNAIN NISHI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0208","recordNo":"39","name":"SADDAL NAMAN SINGH AJEET SINGH INDERJEET KAUR","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0209","recordNo":"40","name":"SAH KHUSHI SANJAY BABITA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0210","recordNo":"41","name":"SAYYED MOHAMMED ZAMAN ASIF IQBAL SAYYED NAAZ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0211","recordNo":"42","name":"SHAH AASIYA SAGIR ANARKALI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0212","recordNo":"43","name":"SHAH ARSH MAHTAB SHAMA PARVEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0213","recordNo":"44","name":"SHAIKH ABDUR RAFE TARIK RUKSAR","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0214","recordNo":"45","name":"SHAIKH ADIL AZHAR SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0215","recordNo":"46","name":"SHAIKH AFSHEEN AEJAZ SHIRIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0216","recordNo":"47","name":"SHAIKH AKMAL MATIN SHAHNAZ BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0217","recordNo":"48","name":"SHAIKH ALIYA MOHAMAD SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0218","recordNo":"49","name":"SHAIKH ALMAAS AZIM MUMTAZ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0219","recordNo":"50","name":"SHAIKH ANAS ZAKARIYA SHABANABI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0220","recordNo":"51","name":"SHAIKH ANEEQUA ANJUM AHMED REHANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0221","recordNo":"52","name":"SHAIKH ARINA ASADUL SELIMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0222","recordNo":"53","name":"SHAIKH ARMAAN SHAUKAT ALI SHAMIM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0223","recordNo":"54","name":"SHAIKH AYAAN VASIM SHAHEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0224","recordNo":"55","name":"SHAIKH FIZA MAKSUD ALI MAISAR JAHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0225","recordNo":"56","name":"SHAIKH AQSHEIRAM MOHD SHAKIL TARANNUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0226","recordNo":"57","name":"SHAIKH HAMZA LAIQUE AHMED NASRIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0227","recordNo":"58","name":"SHAIKH HUSSAID UMAR RAFIYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0228","recordNo":"59","name":"SHAIKH IQRA MOHD ARIF SHAMABI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0229","recordNo":"60","name":"SHAIKH KHUSHNUMA SHAKEELUDDIN FARZANA SHAKEELUDDIN SHAIKH","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0230","recordNo":"61","name":"SHAIKH KHUSNUMA LAYAKALI KISMATUL NISHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0231","recordNo":"62","name":"SHAIKH MANTASHA ZAHEER FARZANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0232","recordNo":"63","name":"SHAIKH MD ANAS ATIQ AHMED NAZNI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0233","recordNo":"64","name":"SHAIKH MOHAMMAD ABOOUMAR MOHAMMAD NAUSHAD NASIMA KHATUN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0234","recordNo":"65","name":"SHAIKH MOHAMMED JABIR SULEMAN RIZWANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0235","recordNo":"66","name":"SHAIKH MOHAMMED KAIF MOHD NAZMA ISMAIL SHAIKH","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0236","recordNo":"67","name":"SHAIKH MOHD REHAAN MOHD HANIF RUKSANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0237","recordNo":"68","name":"SHAIKH MOHD YAHYA MOHD KHATEEB YASMEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0238","recordNo":"69","name":"SHAIKH MOHD ZIDAN MOHD ZAKIR PARVEEN SHAIKH","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0239","recordNo":"70","name":"SHAIKH MOINUDDIN SHAMSUDDIN ANISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0240","recordNo":"71","name":"SHAIKH NASIR HUSSAIN MOHD SAMIR AFSANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0241","recordNo":"72","name":"SHAIKH QAINAT JUNAID FARZANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0242","recordNo":"73","name":"SHAIKH RAZA NASIR RUBINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0243","recordNo":"74","name":"SHAIKH SADIYA SAJJANALI KULSUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0244","recordNo":"75","name":"SHAIKH SAMAD SALIM SHAISTA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0245","recordNo":"76","name":"SHAIKH SAMIA MUSTAFA REHANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0246","recordNo":"77","name":"SHAIKH SIDRA BANO JAMIL AHMED NASREEN BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0247","recordNo":"78","name":"SHAIKH TAMANNA HIDAYATULLA MAHABUBA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0248","recordNo":"79","name":"SHAIKH TANAAZ ABDUL BASHIR AMINA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0249","recordNo":"80","name":"SHAIKH ZAINAB ASLAM MOHAMMADI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0250","recordNo":"81","name":"SHAIKH ZIDANE TABREZ NAZNEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0251","recordNo":"82","name":"SHAIKH ZUYAN HUSSAIN KHALID HUSSAIN NILOFER","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0252","recordNo":"83","name":"SHAKH ZARA MOHAMMED AYUB KHAJISTA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0253","recordNo":"84","name":"SHARIF ARSHAD GOUSE ALMAS","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0254","recordNo":"85","name":"SINGH NIHAL KRISHNA RITADEVI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0255","recordNo":"86","name":"SINGH PIYUSH DILIP SAVITRI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0256","recordNo":"87","name":"VIRANI ZAINAB ZULPHIKAR NASRIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0257","recordNo":"88","name":"VISHWAKARMA DIVYA SANTOSH JALSA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0258","recordNo":"89","name":"YADAV ADARSH ARVIND SANGEETA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0259","recordNo":"90","name":"YADAV DEEPIKA CHANDRALAL GAYATRI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0260","recordNo":"91","name":"YADAV KRISHNA SONU SHOBHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0261","recordNo":"92","name":"YADAV SUCHI DINESH PRIYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0262","recordNo":"93","name":"ANSARI ARSHI SHOEB ANSARI REHANA MOHD SHOEB","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0263","recordNo":"94","name":"ANSARI BUSHRAKHATOON MOHD TASEER FARIDA KHATOON","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0264","recordNo":"95","name":"ANSARI MD SHAHID NAEEM SAFIYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0265","recordNo":"96","name":"ANSARI SADIQEN ANARUL YASMIN PARVEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0266","recordNo":"97","name":"ANSARI TAMANNA RAFI AHMED SHAHEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0267","recordNo":"98","name":"HAQUE SABA PARVEEN ZIYAUL RUBINA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0268","recordNo":"99","name":"IDRISI KEHKASHA MOHD SHAFIQ SAFIYA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0269","recordNo":"100","name":"IDRISI MOHAMMED ZEESHAN MOHAMMED SHAHID NASRIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0270","recordNo":"101","name":"KALBURGI SHABANA MAULA ALI SHAMAHAD","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0271","recordNo":"102","name":"KHAN FAIZIYA ABDUL AZIZ SABERA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0272","recordNo":"103","name":"KHAN HARIS MOHAMMAD KALEEM SAHNOOR","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0273","recordNo":"104","name":"KHAN SAMEER RAJU KISMATUL","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0274","recordNo":"105","name":"MANSOORI RUKHSANA MOHD ILYAS KISMAT JAHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0275","recordNo":"106","name":"QURESHI RUMESHA MOHAMMED SALIM YASMEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0276","recordNo":"107","name":"QURESHI ZOFISHAN SAJID SHAHIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0277","recordNo":"108","name":"RAIE NAAZ AKHLAQ AHMAD ZUBEDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0278","recordNo":"109","name":"SALMANI SABRIN KHATUN MD HANIF SABIYA KHATUN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0279","recordNo":"110","name":"SHAIKH ADIBA ABDUL MUSADDIQUE SHAHEDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0280","recordNo":"111","name":"SHAIKH AFIFA HASHIM RAZA FARZANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0281","recordNo":"112","name":"SHAIKH AFIYA HASAN ALI SABIRA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0282","recordNo":"113","name":"SHAIKH AMREEN BANO TAHIR ALI MOMINA BANU","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0283","recordNo":"114","name":"SHAIKH GULAFSHA MUKHTAR ALAM GULCHEHRA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0284","recordNo":"115","name":"SHAIKH MEHJABEEN LAL  MOHAMMAD REHMATI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0285","recordNo":"116","name":"SHAIKH MOHAMMAD RAGIB RUMANA BANU","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0286","recordNo":"117","name":"SHAIKH MUNIRA MUNEER FARIDA BIBI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0287","recordNo":"118","name":"SHAIKH NAZMA MOHD ASIF BADRUNNISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0288","recordNo":"119","name":"SHAIKH SHAKIR HUSAIN MOHD MUSHTAQ HUSNA KHATOON","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0289","recordNo":"120","name":"SHAIKH SHOMAILA MAHBOOB AHMAD RUKHSANA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0290","recordNo":"121","name":"SHAIKH TAUFEEQUE MD SHAFIQUE RANI BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0291","recordNo":"122","name":"SIDDIQUI MOHAMMED YAQOOB WALIUR RAHMAN HASSANA BEGUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0292","recordNo":"123","name":"BEARY NAFEESASUHA HUSSAIN SAMEENA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0293","recordNo":"124","name":"CHAVAN OMKAR SAHEBRAO SUNITA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0294","recordNo":"125","name":"GHANEKAR NIDHI NARENDRA NEHA GHANEKAR","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0295","recordNo":"126","name":"IDRISI MOD SAMEER MOD RAHIS ALIMUNISHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0296","recordNo":"1","name":". MILONEE DEVENDRAN SUJATA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0297","recordNo":"2","name":"ANSARI AZEEM AHAMD SALEEM AHMAD ZAHIDA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0298","recordNo":"3","name":"BAHADURE KRISH ANKUSH SHALINI ANKUSH BAHADURE","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0299","recordNo":"4","name":"CHAVAN AMRUTA SUNIL URMILA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0300","recordNo":"5","name":"CHINDARKAR SHRINIKET RAKESH SONAL","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0301","recordNo":"6","name":"DHOLI SUSHIL LALBAHADUR NIRMALADEVI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0302","recordNo":"7","name":"KHAN FARDEEN FIROZ AMRIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0303","recordNo":"8","name":"KHAN MOHAMMED HAADI ASIYA SHAHZEB KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0304","recordNo":"9","name":"KHAN NIZAR AHMED BHAKTIYAR SHAHEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0305","recordNo":"10","name":"KHAN REHAN MOHAMMED SABIR SABIRA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0306","recordNo":"11","name":"KHAN RUMAN MERAJ AYESHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0307","recordNo":"12","name":"KHAN ZAID ZUBAIR ZEENAT KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0308","recordNo":"13","name":"KHAN ZAKIR ZAHEER RASHIDA KHAN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0309","recordNo":"14","name":"KUMAR ARYAN ANAND SHWETA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0310","recordNo":"15","name":"MERCHANT MAAZ SAEED NARGIS","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0311","recordNo":"16","name":"MEWATI KAIF ZULFEKAR NARGIS","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0312","recordNo":"17","name":"QUADRI FARHAAN MOHD AFZAL SHAHEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0313","recordNo":"18","name":"QUADRI LUKMAAN MOHD AFZAL SHAHEEN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0314","recordNo":"19","name":"QURESHI MOHAMMED DANISH MOHAMMED ASHFAQ ASHIA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0315","recordNo":"20","name":"RAJPUT YOGESHSINGH ANILSINGH RAJKUMARI DEVI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0316","recordNo":"21","name":"RANGREJ MOHAMMAD SHAHID RAZA SHAHNAJ BANO RANGREJ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0317","recordNo":"22","name":"SAWANT SWARA SANTOSH POOJA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0318","recordNo":"23","name":"SAYYED PARVEZ IDRIS MASRAT","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0319","recordNo":"24","name":"SHAIKH AAYAN AKIL SALMA SHAIKH","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0320","recordNo":"25","name":"SHAIKH ABDUL MAAJID IMRAN MUMTAZ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0321","recordNo":"26","name":"SHAIKH AYAN NAFEES AHMED SAMEERA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0322","recordNo":"27","name":"SHAIKH AZHAR ISMAIL SHARMIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0323","recordNo":"28","name":"SHAIKH FAIZ IMRAN SEEMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0324","recordNo":"29","name":"SHAIKH LUBNA HAMID SHEHNAZ","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0325","recordNo":"30","name":"SHAIKH MEENAZ CHAND ANEESA SHAIKH","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0326","recordNo":"31","name":"SHAIKH MOHAMMED ESHAAN MOHAMMED FARID NORINDA FAMERO SHAIKH","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0327","recordNo":"32","name":"SHAIKH MOHAMMED HAZIQ HANIF NAFISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0328","recordNo":"33","name":"SHAIKH MOHD FADIL MOHD ASIF AFSANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0329","recordNo":"34","name":"SHAIKH SOHEL FAKRUDDIN RAMIZA BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0330","recordNo":"35","name":"SHUKLA KISHAN PRAMOD SATYABHAMA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0331","recordNo":"36","name":"SIDDIQUI ZOYA JAMIL KHATEEJA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0332","recordNo":"37","name":"TALWADIA MAHESHVARI BHIMJI NIRMALA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0333","recordNo":"38","name":"USMANI MOHD ZIYAUDDIN JALAL TARANNUM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0334","recordNo":"39","name":"YADAV GULSHAN RAJESH SUNITA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0335","recordNo":"40","name":"YADAV SATISH MUTHUKRISHNAN SUNDARI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0336","recordNo":"41","name":"YADAV VIKAS MANISH SAMLA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0337","recordNo":"42","name":"ANSARI MOHD MURSHID MD ZAINUDDIN NAIMUNNISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0338","recordNo":"43","name":"ANSARI TAIBA AHMAD SAFIYA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0339","recordNo":"44","name":"DHANU KABIR SIDHYESH SHRADDHA SIDHYESH DHANU","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0340","recordNo":"45","name":"FAROOQUI MOHD MEEZAN GULNAZ BANO","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0341","recordNo":"46","name":"KAWALE VIDWAN MARUTI VAISHALI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0342","recordNo":"47","name":"KHAN SHOAIB ALI SHADAB FARHANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0343","recordNo":"48","name":"KHORATE VARAD AJIT MANISHA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0344","recordNo":"49","name":"MAHADIK VEDANT SADANAND SONALI SADANAND MAHADIK","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0345","recordNo":"50","name":"PRASAD ROBIN NARAYAN GUNJARI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0346","recordNo":"51","name":"SARDAR SARIFUL AJIJUL SABEENA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0347","recordNo":"52","name":"SAYYED ELSAA FEROZ FAZILA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0348","recordNo":"53","name":"SHAH MOHD NAJMUL HASAN ADIL NAHID","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0349","recordNo":"54","name":"SHAIKH ALFAIZE HUSSAIN JAVED SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0350","recordNo":"55","name":"SHAIKH MOHD REHAN MOHD KAYAMUDDIN TARANUM BEGAM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0351","recordNo":"56","name":"SHAIKH OVESH RIYAZ SHERUNNISA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0352","recordNo":"57","name":"SHAIKH OWAIS PARVEZ NIKHAT","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0353","recordNo":"58","name":"SHAIKH OWAISH ZAHEER MOHAMMAD SHABANA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0354","recordNo":"59","name":"SHAIKH SALONI SHAHABUDDIN NAGEENA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0355","recordNo":"60","name":"SHAIKH UZAIR SADIQUE JABIN","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0356","recordNo":"61","name":"SHAKH MOHAMMAD WASIF KAYUM ANUYARA","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0357","recordNo":"62","name":"VICHARE OMKAR TUSHAR TRUPTI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0358","recordNo":"63","name":"WAINDESHKAR ESHWAR MANOJ MAMTA M WAINDESHKAR","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0359","recordNo":"64","name":"WARIS ALI KASIM ALI SHEEBA ALI","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0360","recordNo":"65","name":"YADAV PARTH SANTOSH NILAM","std":"SYJC (12th)","stream":"Science","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0361","recordNo":"1","name":"AGRAHARI SEJAL BANARSILAL KALPANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0362","recordNo":"2","name":"AHMED AHANA NAZEER RUKSHANA NAZEER WAGU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0363","recordNo":"3","name":"ALI KHIZRA SHABBIR SALMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0364","recordNo":"4","name":"ANSARI AAMAN KALIM JAHARA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0365","recordNo":"5","name":"ANSARI ALIYA IMTIYAZ PARVEEN BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0366","recordNo":"6","name":"ANSARI FARHAN AFTAB JAINAB","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0367","recordNo":"7","name":"ANSARI HEENARA AHSAN ZEENAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0368","recordNo":"8","name":"ANSARI ISHRA MD AZEEZ AHMED SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0369","recordNo":"9","name":"ANSARI MAHAJABEE RAJEE AHMAD YASMEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0370","recordNo":"10","name":"ANSARI MASOOK IMTIYA NURESHA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0371","recordNo":"11","name":"ANSARI MD MAQSOOD MD MUSLIM SAMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0372","recordNo":"12","name":"ANSARI MEHAR BANO MOHD SHAMSHAD MUBINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0373","recordNo":"13","name":"ANSARI MO EHASANRAJA HAFEEJ AJIMUN NISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0374","recordNo":"14","name":"ANSARI MOHAMMAD GULZAR MOHAMMAD NAZIR TAJU KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0375","recordNo":"15","name":"ANSARI MOHAMMAD SHARIQUE AZIZ AHMED SABIHA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0376","recordNo":"16","name":"ANSARI MOHAMMED GAEHAAN TABASSUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0377","recordNo":"17","name":"ANSARI MOHAMMED RIHAN PARVEZ NASEEM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0378","recordNo":"18","name":"ANSARI MOHD SAIF ALI AFZAL KAUSAR JAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0379","recordNo":"19","name":"ANSARI MOUSIM IMTIYAZ GAZALA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0380","recordNo":"20","name":"ANSARI MUSKAN TAYAB ANWARI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0381","recordNo":"21","name":"ANSARI NAFISA KHATOON MUHAMMED AASHIQUE FEROZA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0382","recordNo":"22","name":"ANSARI SAHIL RAZA SAMIRUDDIN RAHISA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0383","recordNo":"23","name":"ANSARI SHAHID SHAMSHAD HUSAIN MAHJABI BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0384","recordNo":"24","name":"ANSARI SHOAIB SAFIK REHANA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0385","recordNo":"25","name":"ANSARI ZAID ALTAF FIROZA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0386","recordNo":"26","name":"ANWAR MDUMARFARUK KAMAL TARANNUMPARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0387","recordNo":"27","name":"BAGSARIA TALHA ELYAS ASMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0388","recordNo":"28","name":"BAIG MAVIYA MUSAIB GAZALA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0389","recordNo":"29","name":"BAIG MAZHAR ALI SAMINA BAGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0390","recordNo":"30","name":"BAIG WAQAR ATIQ NILOFAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0391","recordNo":"31","name":"BARIYA DHRUV BHUPENDRA DAKSHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0392","recordNo":"32","name":"BHATI KHUSHBU FULCHAND GEETA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0393","recordNo":"33","name":"BILAKHIA MOHD ABUZAR SAMEER GULSHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0394","recordNo":"34","name":"CHAUDHARY ADIL AHMED ALI FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0395","recordNo":"35","name":"CHAUDHARY ARFAAT ALAM ISHRAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0396","recordNo":"36","name":"CHAUDHARY SHAMIM SAI MOHAMMAD MAHIDUNNISHA CHAUDHARY","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0397","recordNo":"37","name":"CHAUHAN YASH RAJVEER VINITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0398","recordNo":"38","name":"CHAVAN RAHUL RAJU KAVITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0399","recordNo":"39","name":"CHIMBAIKAR YASH RAJAN JYOTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0400","recordNo":"40","name":"CHINDALIYA RIYA SIKANDAR MINI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0401","recordNo":"41","name":"CHOUDHARY MOHAMAD SAMI MOHAMMAD AFTAB SULTANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0402","recordNo":"42","name":"CONTRACTOR HASANRAZA HAIDARALI JAHANARA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0403","recordNo":"43","name":"DAFEDAR FAZILA ABDULAZIZ PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0404","recordNo":"44","name":"DANDES FELCY FRANCIS LUIZA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0405","recordNo":"45","name":"DAYATAR MANTASHA HUSSAIN SHABINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0406","recordNo":"46","name":"DHANJI HASSAN HANIF NASREEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0407","recordNo":"47","name":"DHOTRE ARYAN ARUN ANUSHKA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0408","recordNo":"48","name":"DMELLO SIMRAN RAJAN JOVITA RAJAN DMELLO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0409","recordNo":"49","name":"EDIRISI SUFIYAN IRFAN HEENA KAUSAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0410","recordNo":"50","name":"FAROOQ ALI SAYED MIFRA SAYED WASEEMA ALI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0411","recordNo":"51","name":"FAROOQUI MOHAMMED SAQIF NIZAMULLAH SALAT BANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0412","recordNo":"52","name":"FAROOQUI MOHD AHMED RAZA MOHD HALIM PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0413","recordNo":"53","name":"FAROOQUI MOHD HAMID SANJEEDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0414","recordNo":"54","name":"FAROOQUI SAQUIB SHAREEF AFROZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0415","recordNo":"55","name":"GAUTAM AMAYRAJ RAJ SITADEVI GAUTAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0416","recordNo":"56","name":"GESAWAT SAJID BURHAN AHMED GESAWAT KUBRA BANO GESAWAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0417","recordNo":"57","name":"GHOLAP SAUD SAJID RUMANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0418","recordNo":"58","name":"GOGDA ABDUL SAMAD SHAFIK SHAMIM SHAFIK GOGDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0419","recordNo":"59","name":"GUPTA ABHAY SANJAY RAMBHADEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0420","recordNo":"60","name":"GUPTA ADITYA BIHULAL PUPSHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0421","recordNo":"61","name":"GUPTA ANKUSH RAJESH PUSHPA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0422","recordNo":"62","name":"GUPTA JACKIECHAN RAMJI GEETADEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0423","recordNo":"63","name":"GUPTA SHUBHAM HIRALAL SUNITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0424","recordNo":"64","name":"GUPTA SHUBHAM VIJAY MAMTA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0425","recordNo":"65","name":"HADDADI RUBA NADEEM RAZMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0426","recordNo":"66","name":"HASHMI FARHAN ASLAM SHAHEEN ASLAM HASHMI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0427","recordNo":"67","name":"HASHMI UZAIR BARKAT ALI ZAIBUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0428","recordNo":"68","name":"IDRISHI FAIZAN ALI PEER MOHD SHANNOBEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0429","recordNo":"69","name":"IDRISHI MOHAMMAD ALI AHMED ALI SAMEEMBANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0430","recordNo":"70","name":"IDRISHI RAHMAN IQBAL SITARA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0431","recordNo":"71","name":"IDRISI GULAM MOHIUDDIN RIZWANA KHATUN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0432","recordNo":"72","name":"IDRISI MAHEVISH AZIM RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0433","recordNo":"73","name":"IDRISI SAMEER MOHAMMED BARRUNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0434","recordNo":"74","name":"JADAV AFTAB ANIS FARIDA JADAV","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0435","recordNo":"75","name":"JADHAV DHRUV SUBHASH SAMIKSHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0436","recordNo":"76","name":"JAISWAL HRISHIKESH MANOJ SUNITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0437","recordNo":"77","name":"JAISWAL NISHA MAHADEV SHEELA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0438","recordNo":"78","name":"JAISWAR GANESH BRIJESH SANGEETA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0439","recordNo":"79","name":"JAMIR NASIR KHAN ASAGREE BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0440","recordNo":"80","name":"JHA KANCHAN DWARKANATH RUBY","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0441","recordNo":"81","name":"JHA NEERAJ KUMAR KAILASH MUNNA DEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0442","recordNo":"82","name":"KADAM SOHAN VIJAY VAIJAYANTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0443","recordNo":"83","name":"KANCHWALA MURTUZA SHABBIR BUSENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0444","recordNo":"84","name":"KANOJIYA HARSH SURESH MAYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0445","recordNo":"85","name":"KANOJIYA RAMAN RAMRAJ SHESWATI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0446","recordNo":"86","name":"KANOJIYA SHIVANI SATISH RANIDEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0447","recordNo":"87","name":"KAZI MUZNA REHAN NAZIA REHAN KAZI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0448","recordNo":"88","name":"KAZI ZOYA REHAN NAZIA KAZI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0449","recordNo":"89","name":"KHAN AABID HIMAYUN SHERBANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0450","recordNo":"90","name":"KHAN AADIL RIYASAT SHABNOORSULTANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0451","recordNo":"91","name":"KHAN ABAAN ASLAM SAJIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0452","recordNo":"92","name":"KHAN ABBAS AMJAD KANIZ FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0453","recordNo":"93","name":"KHAN ABUL HASIM ABUL QASIM SHAHBUNNISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0454","recordNo":"94","name":"KHAN AHMED RAZA ASHFAQUE AHMED SHAHANA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0455","recordNo":"95","name":"KHAN ALI SARJEEL NOORJAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0456","recordNo":"96","name":"KHAN ALIYA AFZAL MOHD SHABNAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0457","recordNo":"97","name":"KHAN AMAN VAKIL AHMED WAHIDA BEE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0458","recordNo":"98","name":"KHAN AMMAN SAJID SABA PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0459","recordNo":"99","name":"KHAN ARHAN DILSHAD TABASSUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0460","recordNo":"100","name":"KHAN ARIBA NAUSHAD TEHMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0461","recordNo":"101","name":"KHAN ASFAK AKRAM RAJIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0462","recordNo":"102","name":"KHAN ASHRAF MOHD ASIF SHANAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0463","recordNo":"103","name":"KHAN AYAAN ASIF SANA ASIF KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0464","recordNo":"104","name":"KHAN AYAN RAUF SHAKINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0465","recordNo":"105","name":"KHAN FAIZ IMRAN ZAINAB KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0466","recordNo":"106","name":"KHAN FAKEHA ANIS FARIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0467","recordNo":"107","name":"KHAN HAMAS MANSOOR ASMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0468","recordNo":"108","name":"KHAN HAYATT SIRAJ NAWAB BANO KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0469","recordNo":"109","name":"KHAN IMRAN KHAN NASIR SHABISTA PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0470","recordNo":"110","name":"KHAN JAHID FIROJ KHAIRUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0471","recordNo":"111","name":"KHAN KAIF HAFEEZ SARVARI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0472","recordNo":"112","name":"KHAN KAINAT ISMAIL GHAZALA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0473","recordNo":"113","name":"KHAN KANEEZ FATIMA BI MEHBOOB AYESHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0474","recordNo":"114","name":"KHAN MADIHA ZAHIR RASHIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0475","recordNo":"115","name":"KHAN MD ANAS MOHAZZAB MD SHAKEEL MAHEJABIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0476","recordNo":"116","name":"KHAN MEHREEN AYUB NASREEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0477","recordNo":"117","name":"KHAN MOHAMMAD SHOAIB MERAJ HAKIKUL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0478","recordNo":"118","name":"KHAN MOHAMMED ASIF MOHAMMED RAIS SHABNAM BEGAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0479","recordNo":"119","name":"KHAN MOHAMMED DANISH MUNAWER ALI MARIYAM KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0480","recordNo":"1","name":"KHAN MOHAMMED FARHAN MOHD IRFAN SAMREEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0481","recordNo":"2","name":"KHAN MOHAMMED HANJLA MO MERAJ UMERA KHATUN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0482","recordNo":"3","name":"KHAN MOHD ALFAN MOHD AMIR  SABINA KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0483","recordNo":"4","name":"KHAN MOHD HASAN MOHD IBRAHIM SHABINA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0484","recordNo":"5","name":"KHAN MOHD MAJID RASHID AHMED GUDIYA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0485","recordNo":"6","name":"KHAN MOHD REHAN FAIZ SHABANA KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0486","recordNo":"7","name":"KHAN MOHD SAIFUL ISLAM SHANAJ JAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0487","recordNo":"8","name":"KHAN SHIFA WAIS RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0488","recordNo":"9","name":"KHAN MOHD SHAHID SHAJIDALI AYESHAKHATUN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0489","recordNo":"10","name":"KHAN MOHD UBAIDALAM MUZAMMIL ANJUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0490","recordNo":"11","name":"KHAN MOHD ZAID SANA AFREEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0491","recordNo":"12","name":"KHAN NASREEN SARWAR NILOFAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0492","recordNo":"13","name":"KHAN NIMRA FARUKH RUKSANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0493","recordNo":"14","name":"KHAN PARVEZ NOOR MOHAMMAD MUNNI BEGAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0494","recordNo":"15","name":"KHAN RAHIL RAUF WAHEEDA KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0495","recordNo":"16","name":"KHAN RASHID RAUF WAHEEDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0496","recordNo":"17","name":"KHAN REHAN KARAMALI NAZMA KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0497","recordNo":"18","name":"KHAN SAHIL SAFIQ FARZANA KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0498","recordNo":"19","name":"KHAN SALMAN WARIS CHANDA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0499","recordNo":"20","name":"KHAN SANIYA MOHD MAKSOOD SHAHNAZ BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0500","recordNo":"21","name":"KHAN SANOBER ATHAR  SABRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0501","recordNo":"22","name":"KHAN SHAHID SIRAJ SABIYAM KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0502","recordNo":"23","name":"KHAN SHAMA NARUL AFSARI BEGAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0503","recordNo":"24","name":"KHAN SHIFA FATIMA MOHAMMED ZABI NAFEESA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0504","recordNo":"25","name":"KHAN SHIYAN SABIR TEHSIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0505","recordNo":"26","name":"KHAN SHOHEB ABDUL REHMAN RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0506","recordNo":"27","name":"KHAN SIDRA RIYAZ SHAHIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0507","recordNo":"28","name":"KHAN TANVIR MASKOOR BABY BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0508","recordNo":"29","name":"KHAN URUJ ANIS SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0509","recordNo":"30","name":"KHAN YASIR SHABBU NOOR BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0510","recordNo":"31","name":"KHAN YUSUF AHMED SAGIR AHMED YASMIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0511","recordNo":"32","name":"KHAN ZEESHAN RUKSHAR MOBINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0512","recordNo":"33","name":"KHATIK RAJ SHANKAR SHEETAL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0513","recordNo":"34","name":"KHATOON MEHMOODA JAMIL AHMED KESAR JAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0514","recordNo":"35","name":"KHILJI MOHAMMAD ARHAM TAUFIQUE FARZANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0515","recordNo":"36","name":"KHIMANI ZOHEB ASIF YASMIN ASIF KHIMANI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0516","recordNo":"37","name":"KORGAONKAR AVANI AMIT ANANYA A KORGAONKAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0517","recordNo":"38","name":"KUDEKAR KUNAL DILIP YOGITA KUDEKAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0518","recordNo":"39","name":"MANDAL AJIT KUMAR JAGESHWAR ANITA DEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0519","recordNo":"40","name":"MANSURI MEARAJALI SHAKIL NAZIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0520","recordNo":"41","name":"MEMON MAHVESH SHAIJAD MUMTAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0521","recordNo":"42","name":"MERCHANT SIDDIQA ZULFICAR FATEMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0522","recordNo":"43","name":"MHATRE PARTH MANOJ HEMANGI MANOJ MHATRE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0523","recordNo":"44","name":"MIRZA AMAAN MOHD AMIN BARKATUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0524","recordNo":"45","name":"MISHRA SAHIL SANJAY MEERA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0525","recordNo":"46","name":"MITHA ANAMTA ISHAQUE FARHAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0526","recordNo":"47","name":"MOHAMMAD REHAN SARIF SAKINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0527","recordNo":"48","name":"MOHAMMED FAIZ SHAIKH AFZAL NUSRAT JAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0528","recordNo":"49","name":"MOHAMMED MAROOF ASLAM RABIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0529","recordNo":"50","name":"MOMIN IMRAN MOHD AYAZ SHAMSHAD","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0530","recordNo":"51","name":"MOMIN SHIFA MOHD YUSUF SHEHNAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0531","recordNo":"52","name":"NA R. PRAHALAD V.R.MEENAKSHI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0532","recordNo":"53","name":"NATH ASHMITH VIKRAM LAXMI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0533","recordNo":"54","name":"NISHAD ARUNKUMAR PAWAN SUSHEELA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0534","recordNo":"55","name":"PANDEY HARSH RAKESH SUNITA PANDEY","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0535","recordNo":"56","name":"PANDEY YASH RAJESH KANCHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0536","recordNo":"57","name":"PARLEKAR DAKSH SANDEEP BHARTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0537","recordNo":"58","name":"PASI KRISHNA RAMSHANKAR BHOLIDEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0538","recordNo":"59","name":"PATEL HUZAIF ABDUL HAMID SHAMIM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0539","recordNo":"60","name":"PATEL VED DEVENDRA PRATIBHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0540","recordNo":"61","name":"PATHAK NILESH KUMAR RAVIKANT RENU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0541","recordNo":"62","name":"PATIL VEDIKA RAKESH GEETA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0542","recordNo":"63","name":"PAWAR BHUMIKA SANJAY VANITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0543","recordNo":"64","name":"PENKAR MOHAMMED INAAM YASMEEN PENKAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0544","recordNo":"65","name":"PINDHARE LAAIBA ABDUL SAMAD SHAHARAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0545","recordNo":"66","name":"POOJARI GURUCHARAN GANGADHARA SUGANDI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0546","recordNo":"67","name":"PRAJAPATI ABHISHEK RAMESH GEETA PRAJAPATI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0547","recordNo":"68","name":"PRAJAPATI KHUSHI RAJKUMAR SUNITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0548","recordNo":"69","name":"PRAJAPATI NANDINI SUNIL RANJU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0549","recordNo":"70","name":"PRASAD NITTISH MANISH SHWETA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0550","recordNo":"71","name":"PRASAD SURAJ KUMAR PRADEEP MALTI DEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0551","recordNo":"72","name":"QAZI ZOEB SHAKIL NUSRAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0552","recordNo":"73","name":"QURESHI AAFEYA RAEES SHAZIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0553","recordNo":"74","name":"QURESHI ADEEB AHMAD AFTAB AHMAD NIKHAT PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0554","recordNo":"75","name":"QURESHI AISHA TABREZ MAQBOOL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0555","recordNo":"76","name":"QURESHI AMAN MUNAWAR NISHAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0556","recordNo":"77","name":"QURESHI AMEESH ISLAM TARANNUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0557","recordNo":"78","name":"QURESHI ANJUM MEHMOOD ZARINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0558","recordNo":"79","name":"QURESHI ASIYAKHATOON ABDUL RAHIM NASREEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0559","recordNo":"80","name":"QURESHI ATIF SAGIR SAMEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0560","recordNo":"81","name":"QURESHI FAUZIYA FAHIM AHMED TASLIM BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0561","recordNo":"82","name":"QURESHI MOHAMMED HUZAIFA SHABBIR RASHIDA BANO QURESHI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0562","recordNo":"83","name":"QURESHI MOHD AAMAIR JAVED RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0563","recordNo":"84","name":"QURESHI MOHD ATIF ABDUL JABBAR BILKIS","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0564","recordNo":"85","name":"QURESHI MOHD MAAHI MOHD FAHIM MUNAWWAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0565","recordNo":"86","name":"QURESHI NAVED AHMED ZUBER RUBINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0566","recordNo":"87","name":"QURESHI REHAN ALLAHBAKSH PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0567","recordNo":"88","name":"QURESHI SAAD MOHD MURSALEEN AASEEFA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0568","recordNo":"89","name":"QURESHI SANIA SALIM SHAHIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0569","recordNo":"90","name":"QURESHI SHOHAIL AZIMULLAH GAUSIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0570","recordNo":"91","name":"QURESHI TAIBA IBRAHIM QURESHI SALIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0571","recordNo":"92","name":"QURESHI UZAID SHAHID NAZNIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0572","recordNo":"93","name":"QURESHI ZAINAB SABIR NASIM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0573","recordNo":"94","name":"RAI SANJANA SHAMBHU SHOBHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0574","recordNo":"95","name":"RANDER MOHD WAJID FARIDA RANDER","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0575","recordNo":"96","name":"RAWAT SAHIL SURENDER SANGEETA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0576","recordNo":"97","name":"RIZVI MUSAYYAB ABBAS HASAN MOHAMMED ZAHEEN FATIMA RIZVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0577","recordNo":"98","name":"SAHA SALMAN FIROJ SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0578","recordNo":"99","name":"SAHU NIKHIL MAHESH MADHURI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0579","recordNo":"100","name":"SAIFI SUMAILA ALLANOOR RUBINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0580","recordNo":"101","name":"SALMANI MD HAMZA NAFISULLA BANO SALMANI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0581","recordNo":"102","name":"SANGHAVI RISHIN DILIP NEHAL SANGHAVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0582","recordNo":"103","name":"SAROJ KRISHNA RAJESH GYANMATI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0583","recordNo":"104","name":"SAW AMIT SANU ASHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0584","recordNo":"105","name":"SAYED ABDUL SAMAD DILSHAD ALI REHANA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0585","recordNo":"106","name":"SAYED ALISHA JAFAR SHAHISTA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0586","recordNo":"107","name":"SAYED AQMAR HAIDAR MUNTAZREEN FATMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0587","recordNo":"108","name":"SAYED ARHAAN IMRAN RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0588","recordNo":"109","name":"SAYED ARMAN AMAN MEHTABUNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0589","recordNo":"110","name":"SAYED MASUMA AMIR ALI KAINAT FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0590","recordNo":"111","name":"SAYED MOHAMMED HAMZA WAZID ALI FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0591","recordNo":"112","name":"SAYED MOHAMMED SAAD NIZAM CHANDBEE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0592","recordNo":"113","name":"SAYED REHAAN RAISA RAISA SAYYED","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0593","recordNo":"114","name":"SAYED REHAN ASIF HUMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0594","recordNo":"115","name":"SAYYED ALI SALIM YASMIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0595","recordNo":"116","name":"SAYYED ALINA MOHD SALIM SHAMSHAD","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0596","recordNo":"117","name":"SAYYED AMREEN MOHMMED KADIR GULSHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0597","recordNo":"118","name":"SAYYED AREEBA MEHMOOD SHAMIM MEHMOOD SAYED","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0598","recordNo":"119","name":"SAYYED AYAN ASHRAF FARZANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0599","recordNo":"120","name":"SAYYED AZHAR MASHUDUL HASAN KULSUM BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0600","recordNo":"1","name":"SAYYED ERAM QURBANALI TAHIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0601","recordNo":"2","name":"SAYYED KAYNATH AMJAD MUNIRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0602","recordNo":"3","name":"SAYYED MAHER SULTAN HAJI SAYYED","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0603","recordNo":"4","name":"SAYYED MANTASHA ZEHRA AKBAR MEHDI ROSE FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0604","recordNo":"5","name":"SAYYED MD REHAN MOHAMMED ISLAM LUBNA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0605","recordNo":"6","name":"SAYYED MOHAMMAD ZAYED TAJUDDIN TASNEEM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0606","recordNo":"7","name":"SAYYED MOHAMMED ALI BILAL SAYYED ZAINAB BILAL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0607","recordNo":"8","name":"SAYYED MOHD AEZAM AFROZ FATMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0608","recordNo":"9","name":"SAYYED MOHD QAEM SHAJER ALAM SHANE ZEHRA SAYYED","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0609","recordNo":"10","name":"SAYYED MUNTAZIR ABBAS NAUSHAD HUSAIN RAZIA FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0610","recordNo":"11","name":"SAYYED PARVEEN BANU ALIF AHMED MADINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0611","recordNo":"12","name":"SAYYED SADIQUEEN RIYAZUDDIN SAULIHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0612","recordNo":"13","name":"SAYYED ZAMIN MUNTAZIR REHANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0613","recordNo":"14","name":"SAYYED ZOYANAZ ZAMEER SHABNAM SAYYED","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0614","recordNo":"15","name":"SHAH ARSHAN HUSSAIN NILOFER HUSSAIN SHAH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0615","recordNo":"16","name":"SHAH AYUB HAZARATALI SAIRAKHATUN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0616","recordNo":"17","name":"SHAH MANAV VARDHAVAN RINKU SHAH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0617","recordNo":"18","name":"SHAH REHAN MOHAMMED NAIEEM SHABEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0618","recordNo":"19","name":"SHAH SAMEER BACCHAN SAIRABANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0619","recordNo":"20","name":"SHAH SUFIYAN SALIM MOMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0620","recordNo":"21","name":"SHAIKH AAKIB MOHAMMED SHAMSHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0621","recordNo":"22","name":"SHAIKH ABDUL RAZZAK ABDUL RASHID SHAKIRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0622","recordNo":"23","name":"SHAIKH ABDUL SAMAD SHABNAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0623","recordNo":"24","name":"SHAIKH ABDUL WAHAB IQBAL SHAHANA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0624","recordNo":"25","name":"SHAIKH ADIL INTEKHAB SHABINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0625","recordNo":"26","name":"SHAIKH ADNAN NAZIR ERAM SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0626","recordNo":"27","name":"SHAIKH ADNAN PHIROZ BISHMILLAH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0627","recordNo":"28","name":"SHAIKH AFSHAN RAFIQUE SHAIKH ZAHIDA RAFIQUE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0628","recordNo":"29","name":"SHAIKH AFTAB ASGAR ALI SHAMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0629","recordNo":"30","name":"SHAIKH AHAD MOHD NISAM KHATIJA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0630","recordNo":"31","name":"SHAIKH AHMED RAZAQ MAQSOOD SAIRABANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0631","recordNo":"32","name":"SHAIKH AISHA SHAFI RAZIABANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0632","recordNo":"33","name":"SHAIKH ALFIYA MEHBOOB ZAIBUNNISSA MEHBOOB SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0633","recordNo":"34","name":"SHAIKH ALFIYA MOHD SHAFIQ FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0634","recordNo":"35","name":"SHAIKH ALI HAIDER ABBAS HAIDER ISHRAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0635","recordNo":"36","name":"SHAIKH ALI HASAN MOHAMAD YASEEN RUBINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0636","recordNo":"37","name":"SHAIKH ALISHA ABDUL RAHIM BILKIS","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0637","recordNo":"38","name":"SHAIKH AMANULLAH ISMAIL RESHMA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0638","recordNo":"39","name":"SHAIKH AMEENA SHARFODDIN NAAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0639","recordNo":"40","name":"SHAIKH AMMAR SHAMIM SHAIKH SHAHIN SHAMIM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0640","recordNo":"41","name":"SHAIKH ARFAD ARIF SHAHIDA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0641","recordNo":"42","name":"SHAIKH ARIF SARWAR ALI NAJMA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0642","recordNo":"43","name":"SHAIKH ARSALAN EJAZ ALMAS","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0643","recordNo":"44","name":"SHAIKH ASHAPAK NISAR AFASANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0644","recordNo":"45","name":"SHAIKH ASIM ABID ALI RIZWANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0645","recordNo":"46","name":"SHAIKH ASIYA BANO MD AKIL HASINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0646","recordNo":"47","name":"SHAIKH AYAAN IMRAN SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0647","recordNo":"48","name":"SHAIKH AYYAN ASIF AMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0648","recordNo":"49","name":"SHAIKH AZAZ ALI RAZZAK ALI FIROZA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0649","recordNo":"50","name":"SHAIKH BADRUDDIN MOHAMMAD SHABIB RAITUN KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0650","recordNo":"51","name":"SHAIKH DILSHAN SALIM SAIRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0651","recordNo":"52","name":"SHAIKH ENAYAT IBRAHIM ZARINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0652","recordNo":"53","name":"SHAIKH FAIZ RAIS AHMED SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0653","recordNo":"54","name":"SHAIKH FARDEEN FIROZ FEHMIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0654","recordNo":"55","name":"SHAIKH FARDIN MUNWAR HUSSAIN NAMAJ BEE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0655","recordNo":"56","name":"SHAIKH FARIHA M D ATIQ FARZANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0656","recordNo":"57","name":"SHAIKH FATIMA VAKIL SHABINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0657","recordNo":"58","name":"SHAIKH FAZAL MUSHTAQUE SHEHNAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0658","recordNo":"59","name":"SHAIKH FIZA NIZAM SHIFA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0659","recordNo":"60","name":"SHAIKH GANI SABBIR NILOFER","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0660","recordNo":"61","name":"SHAIKH GUFRAAN MANNAN SHAIKH SHAHEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0661","recordNo":"62","name":"SHAIKH HAMJA NIHALUDDIN FIROZ BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0662","recordNo":"63","name":"SHAIKH HASEENBABU LIYAKAT ALI JAMEELA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0663","recordNo":"64","name":"SHAIKH MOHAMMAD ALTAB IQBAL MOHAMMAD ZAHARULNISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0664","recordNo":"65","name":"SHAIKH HASHIR MUSTAK MUMTAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0665","recordNo":"66","name":"SHAIKH HASNAIN MOHD SAIM SAIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0666","recordNo":"67","name":"SHAIKH IMRAN FIROZ PARVEEN  BEE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0667","recordNo":"68","name":"SHAIKH JUNED MAJAHAR SHAKILA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0668","recordNo":"69","name":"SHAIKH KAFIL AHMED VAKIL RUBINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0669","recordNo":"70","name":"SHAIKH KAIF MUSLIM SABNOOR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0670","recordNo":"71","name":"SHAIKH MAHEK NIGAR SHAMIM PARVEEN SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0671","recordNo":"72","name":"SHAIKH MAHEK QAMAR SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0672","recordNo":"73","name":"SHAIKH MISHBA BANOO JAVED AHMED KAMARJAHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0673","recordNo":"74","name":"SHAIKH MOHAMMAD ABDUL NOORJAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0674","recordNo":"75","name":"SHAIKH MOHAMMAD AMAAN RAEES AHMAD SAJIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0675","recordNo":"76","name":"SHAIKH MOHAMMAD ARSHAN SAMED PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0676","recordNo":"77","name":"SHAIKH MOHAMMAD ASAD MOHAMMED NASIR SABIHA PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0677","recordNo":"78","name":"SHAIKH MOHAMMAD FAIZAN SALAUDDIN JAHERA BANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0678","recordNo":"79","name":"SHAIKH MOHAMMAD RAFIQUE MOHAMMAD ABID NADRA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0679","recordNo":"80","name":"SHAIKH MOHAMMAD UMAIR SAJID AHMED SAMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0680","recordNo":"81","name":"SHAIKH MOHAMMED ANAS MOHD ANWAR NAZRANA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0681","recordNo":"82","name":"SHAIKH MOHAMMED AYYAN ABDUL RAHIM SHABNAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0682","recordNo":"83","name":"SHAIKH MOHAMMED FAKRUDDIN RAMEEZA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0683","recordNo":"84","name":"SHAIKH MOHAMMED MANSOOR MOHD KASIM JAKIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0684","recordNo":"85","name":"SHAIKH MOHAMMED SAIF MOHAMMED RAFIQ FATIMUN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0685","recordNo":"86","name":"SHAIKH MOHAMMED TAHA PARVEZ FAUZIA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0686","recordNo":"87","name":"SHAIKH MOHAMMED UMAR MOHD WASIM RAZIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0687","recordNo":"88","name":"SHAIKH MOHAMMED ZAYAAN MOHAMMED ZAKARIA SHAMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0688","recordNo":"89","name":"SHAIKH MOHD ARMAN MOHD AYYUB AMENA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0689","recordNo":"90","name":"SHAIKH MOHD EHRAM MOHD ALLAM ANGOURI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0690","recordNo":"91","name":"SHAIKH MOHD FARZAN FIROZ YASMIN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0691","recordNo":"92","name":"SHAIKH MOHD HAASIR JAVED SABIHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0692","recordNo":"93","name":"SHAIKH MOHD HANIF RAFIQ SHAMIM SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0693","recordNo":"94","name":"SHAIKH MOHD HASAN JAVED ANISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0694","recordNo":"95","name":"SHAIKH MOHD HASNAIN MOHD ISLAM PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0695","recordNo":"96","name":"SHAIKH MOHD HUSSAIN MOHIN AMEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0696","recordNo":"97","name":"SHAIKH MOHD KAIF NASEEM SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0697","recordNo":"98","name":"SHAIKH MOHD MEHTAB MERAJ ASMA BANU SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0698","recordNo":"99","name":"SHAIKH MOHD MUJEER MOHD SHARIF HASEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0699","recordNo":"100","name":"SHAIKH MOHD REHAN ABDUL KARIM NAZIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0700","recordNo":"101","name":"SHAIKH MOHD REHAN MOHD IMTIYAZ RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0701","recordNo":"102","name":"SHAIKH MOHD SADIQUE NIKHAT PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0702","recordNo":"103","name":"SHAIKH MOHD SAIF MOHD FAROOQ ASIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0703","recordNo":"104","name":"SHAIKH MOHD SOHAIL JABIR FARZANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0704","recordNo":"105","name":"SHAIKH MOHD TAUFIQ RAZA ASFAQ RUBINA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0705","recordNo":"106","name":"SHAIKH MOHD TAUHID RAUF AFSANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0706","recordNo":"107","name":"SHAIKH MOHD ZAID AFREEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0707","recordNo":"108","name":"SHAIKH MUBASSHIR HAMIDUDDIN BILQUIS","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0708","recordNo":"109","name":"SHAIKH MUDDASSIR AHMED SAIRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0709","recordNo":"110","name":"SHAIKH MUHAMMED HUZAIFA MOHAMMED YASIN SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0710","recordNo":"111","name":"SHAIKH MUSTAQEEM MOHAMMMED GAUS SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0711","recordNo":"112","name":"SHAIKH MUZAMIL NADEEM GULZAR SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0712","recordNo":"113","name":"SHAIKH NAQIALI WAHIDALI KANEEZ FATEHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0713","recordNo":"114","name":"SHAIKH NIDA NISAR ALI SAMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0714","recordNo":"115","name":"SHAIKH OVAISH SABIR MEHJABEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0715","recordNo":"116","name":"SHAIKH RAIHAAN JULKARNAYAN SAKIRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0716","recordNo":"117","name":"SHAIKH RASHID SADIQUE YASMEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0717","recordNo":"118","name":"SHAIKH REEHAN SONU SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0718","recordNo":"119","name":"SHAIKH REHAAN SHAKEEL SHABINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0719","recordNo":"120","name":"SHAIKH REHAN FARID FARHEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0720","recordNo":"121","name":"SHAIKH REHAN JAMIL RUBINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0721","recordNo":"1","name":"SAUDAGAR UMAIR AHMED ZUBAIR AHMED AASMA ANJUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0722","recordNo":"2","name":"SHAIKH REHAN ZAINULABEDIN FATIMA BI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0723","recordNo":"3","name":"SHAIKH ROSHANAARA MOHAMMAD JAVED FATIMABI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0724","recordNo":"4","name":"SHAIKH SABA YAKUB SHAMSHAD SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0725","recordNo":"5","name":"SHAIKH SABRINA SABBIR NAZMA SHABBIR SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0726","recordNo":"6","name":"SHAIKH SAHIL SADIQ SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0727","recordNo":"7","name":"SHAIKH SAHIL ZIABUR RAHMAN SAHINA BIBI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0728","recordNo":"8","name":"SHAIKH SAIMA WASI AHMED SHABINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0729","recordNo":"9","name":"SHAIKH SALIK RAZA KHURSHEED SHEHNAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0730","recordNo":"10","name":"SHAIKH SAMEER AKRAM KAMRUNISSA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0731","recordNo":"11","name":"SHAIKH SAMINA JAVED ALI SHAMSHAD","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0732","recordNo":"12","name":"SHAIKH SAMRIN ASLAM ANJUMAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0733","recordNo":"13","name":"SHAIKH SANA SHARIF ALIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0734","recordNo":"14","name":"SHAIKH SANI SAJID SHEHNAZ KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0735","recordNo":"15","name":"SHAIKH SANIA YUSUF JAMILA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0736","recordNo":"16","name":"SHAIKH SANIYA ABDUL SALIM SUTANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0737","recordNo":"17","name":"SHAIKH SANIYA KHAIRUL NILOFAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0738","recordNo":"18","name":"SHAIKH SANIYA KHATOON NAZRUL ZAHEDA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0739","recordNo":"19","name":"SHAIKH SANIYA MOHAMED HANIF KHURSHIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0740","recordNo":"20","name":"SHAIKH SANOBAR NADEEM AHMED SHAHIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0741","recordNo":"21","name":"SHAIKH SAYEEDA SHAKUR TASLEEM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0742","recordNo":"22","name":"SHAIKH SHABANA MOHAMMAD SAFIULLAH ASMATARA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0743","recordNo":"23","name":"SHAIKH SHIFA JAVED NASIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0744","recordNo":"24","name":"SHAIKH SHIFA KASIM SALMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0745","recordNo":"25","name":"SHAIKH SHOAIB NASIR NILOFAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0746","recordNo":"26","name":"SHAIKH SHOAIF MUBARAK GULZAR BI SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0747","recordNo":"27","name":"SHAIKH SOFIYA SHAH MOHAMMED SHEHNAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0748","recordNo":"28","name":"SHAIKH SOLIHA SIRAJ SHAHEEN SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0749","recordNo":"29","name":"SHAIKH SUBHAN MOHD SHARIF SHAGUFTA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0750","recordNo":"30","name":"SHAIKH TAUKIR SALIM RUKSANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0751","recordNo":"31","name":"SHAIKH TEHRAN MOHD YASIN SHAHIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0752","recordNo":"32","name":"SHAIKH TEHREEN MOHD YASEEN SHAKEELA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0753","recordNo":"33","name":"SHAIKH TUBA MOHD SAJID AFSARI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0754","recordNo":"34","name":"SHAIKH UMERA MOHAMMED SALMA BEE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0755","recordNo":"35","name":"SHAIKH ZAHID DIN MOHAMMED KHADIJA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0756","recordNo":"36","name":"SHAIKH ZAHID MOHAMMED USAMA HASMATI KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0757","recordNo":"37","name":"SHAIKH ZAHUR RAFIQUE JAHAANAARA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0758","recordNo":"38","name":"SHAIKH ZAID JAVED SHAHEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0759","recordNo":"39","name":"SHAIKH ZARA SAJID ZARINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0760","recordNo":"40","name":"SHAIKH ZARA SALIM SABINA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0761","recordNo":"41","name":"SHAIKH ZIDAN RAUF BILKIS","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0762","recordNo":"42","name":"SHARIF AYAAN ASIF ASMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0763","recordNo":"43","name":"SHARMA AMRITA ANIL KUMAR BINDU DEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0764","recordNo":"44","name":"SHARMA NAKUL RAMAVADH MINU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0765","recordNo":"45","name":"SHARMA RAKHI RAMBABU NIRMALA DEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0766","recordNo":"46","name":"SHEIKH MOHAMMAD NADEEM ISMAIL YASMEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0767","recordNo":"47","name":"SHIAKH SANIYA BANO RASUL AHMED HASINA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0768","recordNo":"48","name":"SIDDIQUE ALISHA FIROZ FIRDOSBEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0769","recordNo":"49","name":"SIDDIQUI AFTAB AHMAD SIDDIQUE AHMAD FAMIDA KHATUN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0770","recordNo":"50","name":"SIDDIQUI AMAN HUSSAIN RUKSAR SIDDIQUI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0771","recordNo":"51","name":"SIDDIQUI AYAAN AKHTAR SHADAB AKHTAR FARZANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0772","recordNo":"52","name":"SIDDIQUI FAISAL JAVED AHMED SHAHEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0773","recordNo":"53","name":"SIDDIQUI IMAAD BARKATULLAH FARZANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0774","recordNo":"54","name":"SIDDIQUI MOHAMMED AYAAN ASLAM AFROZ BANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0775","recordNo":"55","name":"SINGH ANIKET JEETENDRA PRATAP SEEMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0776","recordNo":"56","name":"SINGH ANKIT KUMAR DAULI DEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0777","recordNo":"57","name":"SINGH EKLAVYA UMESH ARTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0778","recordNo":"58","name":"SINGH VIKAS CHANDRIKA KISNAVATI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0779","recordNo":"59","name":"SOLANKI DIVYA GOVIND KANCHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0780","recordNo":"60","name":"SONDE MOHAMMED TAHA TANWEER MOHSINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0781","recordNo":"61","name":"SORATHIA AHMEDRAZA ANWARHUSSAIN AFSANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0782","recordNo":"62","name":"SYED MOHAMMAD SAIF HUSSAIN ABBAS NOOR FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0783","recordNo":"63","name":"THAKKAR KARTIK JUGNU JAGRUTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0784","recordNo":"64","name":"THAKUR DIPAK NARAYAN BABY DEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0785","recordNo":"65","name":"TOKLA YASHWANT NARSAIAH MALLESWARI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0786","recordNo":"66","name":"TURK MOHAMMAD AVAAN ABDUL SUBHAN ASIMUNISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0787","recordNo":"67","name":"WADARALE JAIRAJ SURESH SHOBHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0788","recordNo":"68","name":"YADAV AKASH SHIVSHANKAR ASHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0789","recordNo":"69","name":"YADAV MRINAL RAO RITENDER KUMAR PINKI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0790","recordNo":"70","name":"YUNUS HADIYA MOHAMED HASINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0791","recordNo":"71","name":"ZARIWALA MOHAMMED OWAIS ASIF MASOODA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0792","recordNo":"72","name":"THAKUR DEEPAK SHRIRAM VIRAL THAKUR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0793","recordNo":"1","name":"ANSARI HISHAM ASLAM RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0794","recordNo":"2","name":"ANSARI MASIRA ATIQURREHMAN FIROZA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0795","recordNo":"3","name":"ANSARI MD ALTAF NAZEER ANSARI SAMINA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0796","recordNo":"4","name":"ANSARI MOHAMMAD ANAS HAIDER ALI FATIMA BEE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0797","recordNo":"5","name":"ANSARI MOHAMMED ASHRAF NIZAMUDDIN NAZIYA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0798","recordNo":"6","name":"ANSARI MOHD SAHIL MOHD SAQUIB ISHRAT","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0799","recordNo":"7","name":"AZIZI ASIYA UMAR KHAIRUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0800","recordNo":"8","name":"FAROOQUI MOHAMMED UMAR MOHAMMED AHMED GULNAAZ BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0801","recordNo":"9","name":"HASHMI SHEHBAZ QAMRUDDIN RAZIA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0802","recordNo":"10","name":"IDRISI HINA KAUSAR MOHAMMED NAUSHAD GANNI KHATOOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0803","recordNo":"11","name":"IDRISI MD INTEKHAB MD SHEHZAD AFSANA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0804","recordNo":"12","name":"IDRISI MD KAIF SHARIF AHMED SHABINA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0805","recordNo":"13","name":"IDRISI ZAINAB AKBAR WAKEELUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0806","recordNo":"14","name":"KHAN AAFIYA IMRAN SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0807","recordNo":"15","name":"KHAN ABU SALIM ISRAR SEEMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0808","recordNo":"16","name":"KHAN AISHAH RIYAZ AHMED SHABISTA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0809","recordNo":"17","name":"KHAN ARFIYA MOHAMMAD SHABNAM BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0810","recordNo":"18","name":"KHAN FAZAL BILAL RAEESA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0811","recordNo":"19","name":"KHAN HASNAIN ALI TAJUB ALI MOMINA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0812","recordNo":"20","name":"KHAN KISMAT ALI ASHFAQUE AHMED NOORJAHAN BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0813","recordNo":"21","name":"KHAN MD REHAN RAJEEDA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0814","recordNo":"22","name":"KHAN MOHAMMED ALISHAN NASIM RAFIYA AKHTARI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0815","recordNo":"23","name":"KHAN MOHD SOHAIL ASLAM SHAKIRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0816","recordNo":"24","name":"KHAN NAUSHEEN MUNEER SHABINA KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0817","recordNo":"25","name":"KHAN SHIFA YUSUF SAIRA BANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0818","recordNo":"26","name":"KHAN ZEBA MANNAN RIZWANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0819","recordNo":"27","name":"QURESHI IQRA RIYAZ MINHAJ BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0820","recordNo":"28","name":"SHAH AFTAB OBAIDUR REHMAN NOORJAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0821","recordNo":"29","name":"SHAH MAHFOOJ AHMAD WASEEM AHMAD SALIMUNNISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0822","recordNo":"30","name":"SHAIIKH ARIFA IRSHAD SABIHA SHAIKH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0823","recordNo":"31","name":"SHAIKH ABDUL GAFFAR ABDUL MAJEED FAHMIDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0824","recordNo":"32","name":"SHAIKH ALFIYA USMAN SULTANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0825","recordNo":"33","name":"SHAIKH ALIZA PARVEEN KHUSHNUMA BEGUM KHUSHNUMA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0826","recordNo":"34","name":"SHAIKH AYESHA SUFIYAN RIZWANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0827","recordNo":"35","name":"SHAIKH FAHD OBAIDULLA ZEBA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0828","recordNo":"36","name":"SHAIKH HUSAIN AHMED MOHAMMED KAUSAIN TAJIM FATIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0829","recordNo":"37","name":"SHAIKH IQRA MUBEEN SEHRUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0830","recordNo":"38","name":"SHAIKH IQRAR M DANSAR REHANA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0831","recordNo":"39","name":"QURESHI NAFAIL AZAM RAISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0832","recordNo":"40","name":"SHAIKH ISHRA EHSANULLAH SHANNO PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0833","recordNo":"41","name":"SHAIKH KEHKASHAN NIZAMUDDIN WAHEEDA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0834","recordNo":"42","name":"SHAIKH MD FAHIM ZULFIQAR ROSHAN NISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0835","recordNo":"43","name":"SHAIKH MOHAMMAD ARMAN MUSTAQ ALI RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0836","recordNo":"44","name":"SHAIKH MOHAMMAD ATIQUE MOHAMMAD RAFIQUE SHAKIRA BANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0837","recordNo":"45","name":"SHAIKH MOHAMMAD JAMAL MOHAMMAD KHURSHEED SHAHNAZ BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0838","recordNo":"46","name":"SHAIKH MOHAMMED KAIF ALI ANSAR AHMED QUDRATUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0839","recordNo":"47","name":"SHAIKH MOHD MINHAJ AFSANA PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0840","recordNo":"48","name":"SHAIKH MUSTUFA MOHD RAFIQ NAJMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0841","recordNo":"49","name":"SHAIKH NAUSHAD ZAHID ALI SHAHJAHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0842","recordNo":"50","name":"SHAIKH NAZIYA MOHAMMED RAEES ASMA BEE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0843","recordNo":"51","name":"SHAIKH NAZRIN WASIM SAHIDUNISSA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0844","recordNo":"52","name":"SHAIKH OWAIS AHMED QAMRUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0845","recordNo":"53","name":"SHAIKH RAFAT FATEMA MD WASIF RAFAT FATEMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0846","recordNo":"54","name":"SHAIKH SHAHEEL YUNUS ALI IMTIYAZ BE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0847","recordNo":"55","name":"SHAIKH SHAHID RAZA PEER MOHAMMED SONI BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0848","recordNo":"56","name":"SHAIKH SHAIZAN HISAMUDDIN MEHJABEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0849","recordNo":"57","name":"SHAIKH ZULEKHA SHAUKAT AMINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0850","recordNo":"58","name":"SIDDIQUI SAMREEN MUHAMMED ZUBER RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0851","recordNo":"59","name":"ACHARE SIDDHARTH DEEPAK MEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0852","recordNo":"60","name":"BAKALKAR GAYATRI MAHESH SHRUTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0853","recordNo":"61","name":"BALWARI SHADAB SAFIQUL RIZWANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0854","recordNo":"62","name":"BATAWALE DIKSHA CHANDRAKANT PRAJAKTA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0855","recordNo":"63","name":"BATAWALE RIDDHESH BHARAT MANISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0856","recordNo":"64","name":"BOMBLE SAMARTH VITTHAL ANJALI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0857","recordNo":"65","name":"DHUMAK RUCHI SURYAKANT SUJATA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0858","recordNo":"66","name":"DUTTA DIPALI AJAY ANITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0859","recordNo":"67","name":"GAIKWAD PRATIMA DINESH JYOTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0860","recordNo":"68","name":"GAWADE SHUBHAM SHANTARAM AARTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0861","recordNo":"69","name":"GAWDE SAMRUDDHI PANDURANG MANISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0862","recordNo":"70","name":"GOGE LAKSHU ASHOK ANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0863","recordNo":"71","name":"GULEKAR ARYAN MAHENDRA MANSI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0864","recordNo":"72","name":"JAVUL VAISHNAVI DILIP SUNITA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0865","recordNo":"73","name":"KADAM GURUDUTT DYANESHWAR VEENA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0866","recordNo":"74","name":"KADAM PRUTHVIRAJ RAJESH PRIYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0867","recordNo":"75","name":"KADAM SOHAM SANTOSH SUMAN KADAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0868","recordNo":"76","name":"KADU RITESH PANDURANG DHANSHREE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0869","recordNo":"77","name":"KAMBLE SAYLI RAJESH SHOBHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0870","recordNo":"78","name":"KATKE RAJ DAYANAND MEGHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0871","recordNo":"79","name":"KHAMBE NIKHIL VIKRANT JAYSHREE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0872","recordNo":"80","name":"KOLI NITESH BASWARAJ RAJMMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0873","recordNo":"81","name":"KUDTARKAR SWARALI SANJAY VEDANTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0874","recordNo":"82","name":"KULAYE MAYURESH GANESH JAYANTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0875","recordNo":"83","name":"LAD SAYALI SANTOSH NAMRATA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0876","recordNo":"84","name":"MAHADIK NAKUL PRASHANT PRERNA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0877","recordNo":"85","name":"MAHARANA ADITYA ARUN KANAK","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0878","recordNo":"86","name":"MANE RIYA VISHAL VAISHNAVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0879","recordNo":"87","name":"MASAYE NISHANT SHRIKRISHNA VAISHALI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0880","recordNo":"88","name":"MOHITE RUTUJA RAVI USHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0881","recordNo":"89","name":"MORE HARSH DILIP POOJA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0882","recordNo":"90","name":"NAGAM PRAJAKTA GANESH POOJA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0883","recordNo":"91","name":"NAIDU TANVI RAVI JYOTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0884","recordNo":"92","name":"PADRI DHANASHREE SUNIL JYOTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0885","recordNo":"93","name":"PANCHAL VRRINDA KETAN SUNITA PANCHAL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0886","recordNo":"94","name":"PATEL NIDHI SANJAY VAIJANTI SANJAY PATEL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0887","recordNo":"95","name":"PATNEKAR RUTUJA RAJU PRADNYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0888","recordNo":"96","name":"SHAIKH ALIZA AKRAM SALAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0889","recordNo":"97","name":"PEDAMKAR KARTIKI SANDESH SHAKSHI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0890","recordNo":"98","name":"PELU CHAITANYA SURESH BHARATI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0891","recordNo":"99","name":"PELU HARSHALI VILAS PRAGATI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0892","recordNo":"100","name":"RANANAVARE VARAD RAMESH MADHURI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0893","recordNo":"101","name":"RUKE PRAYAG PRAVIN PRANALI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0894","recordNo":"102","name":"SANGARE MANSVI ANANT SHITAL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0895","recordNo":"103","name":"SAWANT VEDANT MANGESH NILAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0896","recordNo":"104","name":"SHEWALE ANUSHKA ANAND JYOTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0897","recordNo":"105","name":"SHINDE DIGVIJAY SANTOSH SEEMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0898","recordNo":"106","name":"SHINDE SIYAG SANJAY SHILPA SHINDE","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0899","recordNo":"107","name":"SHINDE VIKSHITA KIRAN SHEETAL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0900","recordNo":"108","name":"SINGH ANAND SONU ANJALI SINGH","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0901","recordNo":"109","name":"SONAR YUKTA SANTOSH SHWETA SANTOSH SONAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0902","recordNo":"110","name":"SOWALE SHREYA AVINASH SANGEETA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0903","recordNo":"111","name":"TAPORI BHOOMI NITIN HEMLATA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0904","recordNo":"112","name":"TEMKAR SAYLI VASANT VEDIKA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0905","recordNo":"113","name":"WAYDANDE RUSHIKESH SHARAD JYOTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0906","recordNo":"1","name":"ANSARI MOHD HASNAIN RAZA MOHD SHAKIL AFSANA KHTOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0907","recordNo":"2","name":"ANSARI MOHD SAAD SALIM ASMA BANU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0908","recordNo":"3","name":"ANSARI MOHD THOISIF REHANA KHATUN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0909","recordNo":"4","name":"BADALA JAIN NIHAL RAJKUMAR SHARMILA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0910","recordNo":"5","name":"BHATKAR AFROJ MERAJ RIYANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0911","recordNo":"6","name":"CHAWAN KAKSH DINESH PREETI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0912","recordNo":"7","name":"DALAL RAKIB MANNAN MINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0913","recordNo":"8","name":"DHANGAR POOJA VENKATESH PADMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0914","recordNo":"9","name":"GUPTA NEHA RAMU KAUSHALYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0915","recordNo":"10","name":"HUSSAIN ZAINAB AZIZ KAMRUNISSA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0916","recordNo":"11","name":"JAFRI MOHAMMAD ALI MOHSINA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0917","recordNo":"12","name":"JHA ABHISHEK KUMAR GOVIND SHAILDEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0918","recordNo":"13","name":"KADRI MOHD IBRAHIM MOHD HADISULLAH NASIBUNNISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0919","recordNo":"14","name":"KANCHAN AKSHATHA RAMESH SAVITHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0920","recordNo":"15","name":"KHAN ALFIYA TABSSUM SAMIR MEHARUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0921","recordNo":"16","name":"KHAN AMIRUL HAQ NAJMA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0922","recordNo":"17","name":"KHAN ANVARUL HASAN KASIM MAJIDA BIBI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0923","recordNo":"18","name":"KHAN IRFAN FIROZ KAUSAR KHAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0924","recordNo":"19","name":"KHAN OZAIR MASUK RIZWANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0925","recordNo":"20","name":"KHAN SAMEER RAEES RESHMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0926","recordNo":"21","name":"LOGDE SIMRAN SAJID SAFINA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0927","recordNo":"22","name":"MANSOORI ZAFAR ALI ASHRAF ALI AFSANA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0928","recordNo":"23","name":"MAURYA MANSI RAMJEET POOJA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0929","recordNo":"24","name":"MISHRA ARYAN SANJAY NIRMALADEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0930","recordNo":"25","name":"MOHAMMAD ISHTIYAQ MOHAMMAD IMTIYAZ SANNO KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0931","recordNo":"26","name":"MORE TANISHKA MAHESH SARIKA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0932","recordNo":"27","name":"NADAF MD RAKIV MD ADNAN NURI PARWEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0933","recordNo":"28","name":"NAGORI MOHD KAIF ALLAHBUX SHAMIM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0934","recordNo":"29","name":"NARLA SANIKA RAMESH LAXMI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0935","recordNo":"30","name":"NIGAM UJALA SHIVKUMAR GEETADEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0936","recordNo":"31","name":"PALAI MRUTUNJAY JAIRAM URMILA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0937","recordNo":"32","name":"PASI RONIT RAJAN KUVARA PASI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0938","recordNo":"33","name":"PODDAR SOURAV MITHILESH BABY","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0939","recordNo":"34","name":"QAZI NASHRAH FATIMA TAUSEEF AHMED RUKHSANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0940","recordNo":"35","name":"RAJPUT IRTIKA MOUZZAM ALI SHEEBA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0941","recordNo":"36","name":"RANGREJ AHAMAD RAZA SABIR MOHAMMAD SHAHNAJ BANO RANGREJ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0942","recordNo":"37","name":"RAWAT VIVEKSINGH VIKRAMSINGH SUNITADEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0943","recordNo":"38","name":"SALMANI MOHD KAISH ALAM SADRE ALAM SHABNAM PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0944","recordNo":"39","name":"SALMANI MOHD SAIF ALAM SADRE ALAM SHABNAM PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0945","recordNo":"40","name":"SAMRIYA DIPSHIKA MAHESH MANISHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0946","recordNo":"41","name":"SATRA AKASH NARAYAN ASIMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0947","recordNo":"42","name":"SAV AARTI BHOLA RANJU","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0948","recordNo":"43","name":"SAYYED MD KAISER KASIM MUNISA BEGUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0949","recordNo":"44","name":"SHAIKH ARMAN ABBAS SAMAD AFREEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0950","recordNo":"45","name":"SHAIKH GHANIA AHMED ALI ANJUM AARA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0951","recordNo":"46","name":"SHAIKH MAHIRA RAFAT SHAHINA PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0952","recordNo":"47","name":"SHAIKH MOHAMMAD ABDULLAH KAUSER","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0953","recordNo":"48","name":"SHAIKH MOHAMMED FARHAN ZULQADAR SHEHNAZ PARVEEN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0954","recordNo":"49","name":"SHAIKH MOHD GOUS NOOR RUKHSANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0955","recordNo":"50","name":"SHAIKH MOHD IBRAHIM FAHIM SUMEERA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0956","recordNo":"51","name":"SHAIKH REHAAN IRFAN MALEKHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0957","recordNo":"52","name":"SHAIKH REHAN MUJIBUR REHMAN NILOFER","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0958","recordNo":"53","name":"SHAIKH RIZWAAN MUSTAFA SABIRA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0959","recordNo":"54","name":"SHAIKH RIZWAN ILYAS REHANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0960","recordNo":"55","name":"SHAIKH SAHIR MOHAMMAD NAZDA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0961","recordNo":"56","name":"SHAIKH TALIB ALI TAHIR JAIBUNNISA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0962","recordNo":"57","name":"SHAIKH YASEEN MOHAMMED RAUF SHAISTA ZAM ZAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0963","recordNo":"58","name":"SHAIKH ZAHID ABDUL HUSSAIN SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0964","recordNo":"59","name":"SHIKALGAR MOHAMMAD ANAS ZAHID HUSAIN ARSHIYANAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0965","recordNo":"60","name":"SHUKLA SANDEEP KALIKA PRASAD VIDHYADEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0966","recordNo":"61","name":"SINGH CHIRANJIV SHIVRAJ PRITI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0967","recordNo":"62","name":"SINGH SURYANSH DHARAM NEELAM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0968","recordNo":"63","name":"SYED MOHAMMAD HASNAIN WAJIHUL SHABANA KHATOON","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0969","recordNo":"64","name":"TADE AYAN ANSAR TABASSUM","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0970","recordNo":"65","name":"TIWARI LAKSHYA SACHIN MANISHA TIWARI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0971","recordNo":"66","name":"VISHWAKARMA AKANSHA RAKESH RAKSHA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0972","recordNo":"67","name":"WAGHDHARE SHRUTI SUNIL SUMAN","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0973","recordNo":"68","name":"YADAV SANJANA JAGDISHPRASAD RITADEVI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0974","recordNo":"69","name":"ANSARI SIREEN ASIM SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0975","recordNo":"70","name":"RANGREZ MAHEK SALIM BABU NAZMA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0976","recordNo":"71","name":"SHAIKH AMRINNISA SIKANDAR ALI SHAKILA BANO","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0977","recordNo":"72","name":"SHAIKH AYAAN SUFIYAN SHEHNAZ","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0978","recordNo":"73","name":"BHANDGE SHARVARI VILAS SANGEETA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0979","recordNo":"74","name":"CHAVAN RIYA RATNAKAR RUPAL","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0980","recordNo":"75","name":"CHAVAN YASH SANJAY ADITI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0981","recordNo":"76","name":"CHINCHAVALKAR BHUMIKA GANESH DIVYA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0982","recordNo":"77","name":"FANASKAR MO KAIF FAIRUDDIN SHABANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0983","recordNo":"78","name":"GALAV BHAVESH RAMESH NIRMALA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0984","recordNo":"79","name":"GAWAS MANSI DEVIDAS DIPTI DEVIDAS GAWAS","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0985","recordNo":"80","name":"GHANEKAR AKSHAY SANJAY ARTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0986","recordNo":"81","name":"KALAMKAR KUNAL JAYENDRA JANVI KALAMKAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0987","recordNo":"82","name":"KALIYA RUPALI PRASHANT SHARMILA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0988","recordNo":"83","name":"KAMBLI YOGITA VISHWAS VISHWASINI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0989","recordNo":"84","name":"MESTRY PRIYA SURYAKANT SHALINI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0990","recordNo":"85","name":"MORE PARTH VINAYAK SHRUTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0991","recordNo":"86","name":"NAGVEKAR SHRAVAN ASHOK RACHANA ASHOK NAGVEKAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0992","recordNo":"87","name":"PALAV AVANEESH MAHESH MANISHA MAHESH PALAV","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0993","recordNo":"88","name":"PANDIRKAR VEER SUNIL ARCHANA","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0994","recordNo":"89","name":"RAJBHAR PRIYANKA RAMASARE RATNAWALI RAJBHAR","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0995","recordNo":"90","name":"SAGVEKAR YASHVARDHAN KISHOR ADITI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0996","recordNo":"91","name":"SAWANT RIYA KALPESH DIPTI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0997","recordNo":"92","name":"THAKUR ASMI MANISH RAJESHWARI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0998","recordNo":"93","name":"THAKUR SOHAM SANDESH SWATI","std":"SYJC (12th)","stream":"Commerce","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-0999","recordNo":"1","name":"KHAN ABRAR ASLAM","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1000","recordNo":"2","name":"KHAN HAMZA ZAFAR","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1001","recordNo":"3","name":"KHAN MOHD. ARFAAT IFTIKAR","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1002","recordNo":"4","name":"KHAN SHIFA SARWAR","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1003","recordNo":"5","name":"MANSURI ANAS ASLAM","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1004","recordNo":"6","name":"MISHRA AKANKSHA AMARJEET","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1005","recordNo":"7","name":"MOHAMMED JAVED MOHAMMED","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1006","recordNo":"8","name":"QURESHI USAMA MOHD ALI","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1007","recordNo":"9","name":"SALMANI SHARIM SALIM","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1008","recordNo":"10","name":"SAYYED ALIUDDIN ARSHAD","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1009","recordNo":"11","name":"SHAIKH ALTAMASH ALLAUDDIN","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1010","recordNo":"12","name":"SHAIKH AZIZA FARID","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1011","recordNo":"13","name":"SHAIKH FAUZIYA YUSUF","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1012","recordNo":"14","name":"SHAIKH MOHAMMAD MAROOF MOHAMMAD KALIM","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1013","recordNo":"15","name":"SHAIKH MOHAMMED NAZIR","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1014","recordNo":"16","name":"SHAIKH MOHD ANAS MUMTAZ AHMED","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1015","recordNo":"17","name":"SHAIKH SUMAIYYA MANSOOR","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1016","recordNo":"18","name":"KHAN AFAN MUSHTAQU","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"},{"id":"GC-ROLL-1017","recordNo":"19","name":"SHAIKH MOHMED AQUIB","std":"SYJC (12th)","stream":"H.S.V.C.","phoneOnFile":true,"isDummy":false,"registrationStatus":"rollcall"}];
        const GC_EXISTING_REGISTERED_STUDENTS = Array.isArray(studentDirectoryList)
            ? studentDirectoryList.filter(s => s && s.isDummy === false && s.registrationStatus === 'registered')
            : [];
        studentDirectoryList = [...GC_EXISTING_REGISTERED_STUDENTS, ...GC_EXCEL_STUDENTS];
        currentStudentPage = 1;
        const GC_STUDENTS_PER_PAGE = 6;

        function gcEscape(value) {
            if (typeof escapeHtml === 'function') return escapeHtml(String(value ?? ''));
            return String(value ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
        }
        function gcInitials(name) {
            return String(name || 'Student').trim().split(/\s+/).slice(0,2).map(x => x[0] || '').join('').toUpperCase() || 'ST';
        }
        function gcStreamLabel(stream) {
            const x=String(stream||'').trim();
            return x || 'Junior College';
        }
        function gcClassLabel(std) { return String(std||'Junior College Student'); }

        function renderStudentDirectory() {
            const container = document.getElementById('studentGridContainer');
            if (!container) return;
            const totalPages = Math.max(1, Math.ceil(studentDirectoryList.length / GC_STUDENTS_PER_PAGE));
            currentStudentPage = Math.min(Math.max(1,currentStudentPage),totalPages);
            const start=(currentStudentPage-1)*GC_STUDENTS_PER_PAGE;
            const pageItems=studentDirectoryList.slice(start,start+GC_STUDENTS_PER_PAGE);
            container.innerHTML='';
            pageItems.forEach(stu => {
                const id=gcEscape(stu.id || 'GC-STU');
                const name=gcEscape(stu.name || 'Student');
                const cls=gcEscape(gcClassLabel(stu.std));
                const stream=gcEscape(gcStreamLabel(stu.stream));
                const rec=gcEscape(stu.recordNo || '—');
                const initials=gcEscape(gcInitials(stu.name));
                const photo=stu.photo || stu.image || stu.avatar || stu.profileImage || '';
                const photoMarkup=photo
                    ? `<img src="${photo}" alt="${name}" class="gc-new-avatar" onerror="this.style.display=&apos;none&apos;;this.nextElementSibling.style.display=&apos;flex&apos;">`
                    : '';
                const fallback=`<span class="gc-new-avatar-fallback" style="display:${photo ? 'none':'flex'}">${initials}</span>`;
                const phoneState=stu.phoneOnFile ? 'Protected' : 'Not provided';
                const academic=stream === 'Junior College' ? cls : `${cls} • ${stream}`;
                container.insertAdjacentHTML('beforeend',`
                <article class="gc-profile-card gc-new-student-card">
                    <div class="gc-card-dots"></div><div class="gc-card-orbit gc-orbit-a"></div><div class="gc-card-orbit gc-orbit-b"></div>
                    <div class="gc-new-card-top">
                        <span class="gc-new-role"><span class="gc-new-role-icon"><i class="fa-solid fa-user-graduate"></i></span>STUDENT</span>
                        <span class="gc-new-card-code">GC CARD</span>
                    </div>
                    <div class="gc-new-chip-row"><span class="gc-new-chip"></span><i class="fa-solid fa-wifi gc-new-contactless"></i></div>
                    <div class="gc-new-student-identity">
                        <div class="gc-new-photo-wrap">${photoMarkup}${fallback}</div>
                        <div class="gc-new-name-block"><h3>${name}</h3><div class="gc-new-student-sub"><i class="fa-solid fa-graduation-cap"></i>${academic}</div></div>
                    </div>
                    <div class="gc-new-info-grid">
                        <div class="gc-new-info-box"><span class="gc-new-info-icon"><i class="fa-solid fa-layer-group"></i></span><div><small>CLASS / STREAM</small><strong>${stream === 'Junior College' ? cls : stream}</strong></div></div>
                        <div class="gc-new-info-box"><span class="gc-new-info-icon"><i class="fa-solid fa-id-card"></i></span><div><small>RECORD NO.</small><strong>${rec}</strong></div></div>
                        <div class="gc-new-info-box"><span class="gc-new-info-icon"><i class="fa-solid fa-location-dot"></i></span><div><small>COLLEGE</small><strong>Rizvi College</strong></div></div>
                        <div class="gc-new-info-box gc-phone-box" onclick="handleStudentPhoneClick('${id}')"><span class="gc-new-info-icon"><i class="fa-solid fa-shield-halved"></i></span><div><small>MOBILE</small><strong>${gcEscape(phoneState)}</strong></div></div>
                    </div>
                    <div class="gc-new-status-strip">
                        <div><i class="fa-solid fa-clipboard-check"></i><div><small>DATA SOURCE</small><strong>ROLL CALL 2023–24</strong></div></div>
                        <b></b>
                        <div><i class="fa-solid fa-user-lock"></i><div><small>CONTACT</small><strong>PROTECTED</strong></div></div>
                    </div>
                    <div class="gc-new-subject-box"><div><i class="fa-solid fa-book-open"></i> ACADEMIC PROFILE</div><strong>Student profile • ${stream}</strong></div>
                    <div class="gc-new-action-row">
                        <button class="gc-new-view-btn" onclick="openStudentProfile('${id}')">VIEW PROFILE</button>
                        <button class="gc-new-connect-btn" onclick="connectWithStudent('${id}')">CONNECT</button>
                    </div>
                </article>`);
            });
            renderPaginationNumbers();
        }

        function renderPaginationNumbers() {
            const box=document.getElementById('paginationNumbers'); if(!box) return;
            const totalPages=Math.max(1,Math.ceil(studentDirectoryList.length/GC_STUDENTS_PER_PAGE));
            box.innerHTML='';
            const maxButtons=5;
            let first=Math.max(1,currentStudentPage-2), last=Math.min(totalPages,first+maxButtons-1);
            first=Math.max(1,last-maxButtons+1);
            for(let i=first;i<=last;i++) {
                const btn=document.createElement('button'); btn.textContent=i;
                btn.className=`w-8 h-8 rounded-lg text-xs font-bold transition ${i===currentStudentPage?'bg-brand-blue text-white shadow':'bg-slate-100 text-slate-600 hover:bg-slate-200'}`;
                btn.onclick=()=>{currentStudentPage=i;renderStudentDirectory();}; box.appendChild(btn);
            }
        }
        function changePage(direction) {
            const totalPages=Math.max(1,Math.ceil(studentDirectoryList.length/GC_STUDENTS_PER_PAGE));
            currentStudentPage=Math.min(totalPages,Math.max(1,currentStudentPage+Number(direction||0))); renderStudentDirectory();
        }
        function jumpToPageInput(val) {
            const p=parseInt(val,10), totalPages=Math.max(1,Math.ceil(studentDirectoryList.length/GC_STUDENTS_PER_PAGE));
            if(Number.isFinite(p)&&p>=1&&p<=totalPages) {currentStudentPage=p;renderStudentDirectory();}
        }

        /* Tutor cards: same premium bank-card visual language as the supplied sample. */
        function renderTutorDirectory() {
            const container=document.getElementById('tutorGrid'); if(!container) return;
            const start=(currentTutorPage-1)*tutorsPerPage, pageItems=tutorDirectoryList.slice(start,start+tutorsPerPage);
            container.innerHTML='';
            pageItems.forEach(t=>{
                const verified=!!t.verified, id=gcEscape(t.id||''), name=gcEscape(t.name||'Tutor'), stream=gcEscape(t.stream||'Junior College'), subject=gcEscape(t.subject||'Not specified');
                const exp=gcEscape(t.experience||'—'), rate=gcEscape(t.price||t.rate||'—'), loc=gcEscape(t.location||'Maharashtra'), since=gcEscape(t.memberSince||'Registered');
                const rating=gcEscape(t.rating||'—'), reviews=Number(t.reviewCount||t.reviewsCount||0), students=gcEscape(t.students||'—');
                const photo=t.photo||t.image||t.avatar||t.profileImage||t.photoData||'';
                const photoMarkup=photo ? `<img src="${photo}" alt="${name}" class="gc-new-avatar" onerror="this.style.display=&apos;none&apos;;this.nextElementSibling.style.display=&apos;flex&apos;">` : '';
                const fallback=`<span class="gc-new-avatar-fallback" style="display:${photo?'none':'flex'}">${gcEscape(gcInitials(t.name))}</span>`;
                container.insertAdjacentHTML('beforeend',`
                <article class="gc-profile-card gc-new-tutor-card">
                    <div class="gc-card-dots"></div><div class="gc-card-orbit gc-orbit-a"></div><div class="gc-card-orbit gc-orbit-b"></div>
                    <div class="gc-new-card-top"><span class="gc-new-role"><span class="gc-new-role-icon"><i class="fa-solid fa-user-tie"></i></span>${verified?'VERIFIED TUTOR':'TUTOR'}</span><span class="gc-new-card-code">GC CARD</span></div>
                    <div class="gc-new-chip-row"><span class="gc-new-chip"></span><i class="fa-solid fa-wifi gc-new-contactless"></i></div>
                    <div class="gc-new-student-identity"><div class="gc-new-photo-wrap">${photoMarkup}${fallback}</div><div class="gc-new-name-block"><h3>${name} ${verified?'<span class="gc-new-verified">✓</span>':''}</h3><div class="gc-new-student-sub"><i class="fa-solid fa-graduation-cap"></i>Junior College Faculty</div></div></div>
                    <div class="gc-new-info-grid">
                        <div class="gc-new-info-box"><span class="gc-new-info-icon"><i class="fa-solid fa-briefcase"></i></span><div><small>EXPERIENCE</small><strong>${exp}</strong></div></div>
                        <div class="gc-new-info-box"><span class="gc-new-info-icon"><i class="fa-solid fa-indian-rupee-sign"></i></span><div><small>RATE</small><strong>${rate}</strong></div></div>
                        <div class="gc-new-info-box"><span class="gc-new-info-icon"><i class="fa-solid fa-location-dot"></i></span><div><small>LOCATION</small><strong>${loc}</strong></div></div>
                        <div class="gc-new-info-box"><span class="gc-new-info-icon"><i class="fa-solid fa-calendar-days"></i></span><div><small>MEMBER SINCE</small><strong>${since}</strong></div></div>
                    </div>
                    <div class="gc-new-status-strip"><div><i class="fa-solid fa-star"></i><div><small>RATING</small><strong>${rating} <em>${reviews ? `(${reviews} reviews)` : ''}</em></strong></div></div><b></b><div><i class="fa-solid fa-users"></i><div><small>STUDENTS</small><strong>${students}</strong></div></div></div>
                    <div class="gc-new-subject-box"><div><i class="fa-solid fa-book-open"></i> SUBJECTS</div><strong>${subject} • ${stream}</strong></div>
                    <div class="gc-new-action-row"><button class="gc-new-view-btn" onclick="openTutorProfile('${id}')">VIEW PROFILE</button><button class="gc-new-connect-btn" onclick="connectWithTutor('${id}')">CONNECT</button></div>
                </article>`);
            });
        }
        
        /* Visual CSS — intentionally overrides the old compact 6cm x 4cm rules. */
        const gcCardCss = document.createElement('style'); gcCardCss.id='gc-sample-card-final'; gcCardCss.textContent=`
        .gc-profile-card.gc-new-student-card,.gc-profile-card.gc-new-tutor-card{width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:hidden!important;box-sizing:border-box!important;padding:16px!important;border-radius:26px!important;border:1px solid rgba(255,255,255,.28)!important;display:flex!important;flex-direction:column!important;gap:0!important;position:relative!important;box-shadow:0 18px 40px rgba(15,23,42,.25)!important;color:#fff!important;text-align:left!important}
        .gc-profile-card.gc-new-student-card{background:linear-gradient(145deg,#ff7a00 0%,#f45100 52%,#dc3d00 100%)!important}
        .gc-profile-card.gc-new-tutor-card{background:linear-gradient(145deg,#2455d6 0%,#1649c8 52%,#0d369e 100%)!important}
        .gc-new-card-top{display:flex;align-items:center;justify-content:space-between;gap:10px;position:relative;z-index:3;margin-bottom:8px}
        .gc-new-role{display:inline-flex;align-items:center;gap:8px;background:#fff;border-radius:999px;padding:7px 14px 7px 8px;font-size:13px;font-weight:900;line-height:1;box-shadow:0 5px 14px rgba(0,0,0,.12);color:#f45100;white-space:nowrap}
        .gc-new-tutor-card .gc-new-role{color:#1550c7}
        .gc-new-role-icon{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;background:#fff}
        .gc-new-card-code{font-size:14px;font-weight:900;letter-spacing:.02em;white-space:nowrap}
        .gc-new-chip-row{height:54px;display:flex;align-items:center;justify-content:space-between;position:relative;z-index:3}
        .gc-new-chip{width:70px;height:43px;border-radius:8px;background:linear-gradient(135deg,#fff3a4,#d9aa32 38%,#ffe785 60%,#c98f17);border:1px solid #e0b22f;box-shadow:0 5px 12px rgba(0,0,0,.16);position:relative;overflow:hidden}
        .gc-new-chip:before,.gc-new-chip:after{content:"";position:absolute;inset:9px 0;border-top:1px solid rgba(105,72,0,.4);border-bottom:1px solid rgba(105,72,0,.4)}
        .gc-new-chip:after{inset:0 23px;border-left:1px solid rgba(105,72,0,.4);border-right:1px solid rgba(105,72,0,.4)}
        .gc-new-contactless{font-size:36px;transform:rotate(90deg);margin-right:4px}
        .gc-new-student-identity{display:flex;align-items:center;justify-content:center;gap:14px;position:relative;z-index:4;margin:0 auto 14px;width:100%;max-width:100%}
        .gc-new-photo-wrap{width:116px;height:116px;flex:0 0 116px;border-radius:50%;background:#fff;padding:6px;box-shadow:0 5px 18px rgba(0,0,0,.2);overflow:hidden;display:flex;align-items:center;justify-content:center}
        .gc-new-avatar,.gc-new-avatar-fallback{width:100%;height:100%;border-radius:50%;object-fit:cover;display:flex;align-items:center;justify-content:center}
        .gc-new-avatar-fallback{background:linear-gradient(135deg,#e2e8f0,#fff);color:#334155;font-size:30px;font-weight:900}
        .gc-new-name-block{min-width:0;max-width:calc(100% - 130px)}
        .gc-new-name-block h3{margin:0;background:#fff;color:#14265f;border-radius:12px;padding:8px 12px;font-size:26px;line-height:1.08;font-weight:900;overflow-wrap:anywhere;word-break:normal;box-shadow:0 4px 12px rgba(0,0,0,.13)}
        .gc-new-student-sub{display:flex;align-items:center;justify-content:center;gap:7px;color:#ffe000;font-size:15px;font-weight:900;margin-top:8px;white-space:normal}
        .gc-new-verified{display:inline-flex;width:24px;height:24px;border-radius:50%;align-items:center;justify-content:center;background:#2563eb;color:#fff;font-size:15px;vertical-align:middle;margin-left:4px}
        .gc-new-info-grid{display:grid!important;grid-template-columns:1fr 1fr!important;gap:9px!important;position:relative;z-index:3;margin-bottom:12px!important}
        .gc-new-info-box{min-height:88px;border:1px solid rgba(255,255,255,.28);border-radius:16px;background:rgba(255,255,255,.07);display:flex;align-items:center;gap:11px;padding:12px!important;min-width:0;box-sizing:border-box;cursor:default}
        .gc-new-info-box.gc-phone-box{cursor:pointer}
        .gc-new-info-box.gc-phone-box:hover{background:rgba(255,255,255,.13)}
        .gc-new-info-icon{width:52px;height:52px;flex:0 0 52px;border-radius:50%;background:#fff;color:#1f3d91;display:flex;align-items:center;justify-content:center;font-size:22px}
        .gc-new-info-box>div{min-width:0;flex:1}
        .gc-new-info-box small,.gc-new-status-strip small{display:block;font-size:12px;font-weight:900;letter-spacing:.03em;color:rgba(255,255,255,.78);line-height:1.05}
        .gc-new-info-box strong{display:block;font-size:18px;line-height:1.12;font-weight:900;margin-top:7px;color:#fff;overflow-wrap:anywhere}
        .gc-new-status-strip{display:grid;grid-template-columns:1fr 1px 1fr;align-items:center;background:#f4f7fc;color:#17316e;border-radius:15px;min-height:82px;position:relative;z-index:3;margin-bottom:12px;overflow:hidden}
        .gc-new-status-strip>div{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px;min-width:0;text-align:center}
        .gc-new-status-strip>div>i{font-size:34px;color:#ffd000;flex:none}
        .gc-new-tutor-card .gc-new-status-strip>div:nth-child(3)>i{color:#173b91;font-size:29px}
        .gc-new-status-strip>div>div{min-width:0}
        .gc-new-status-strip small{color:#17316e;font-size:12px}
        .gc-new-status-strip strong{display:block;font-size:18px;line-height:1.08;margin-top:6px;white-space:normal}
        .gc-new-status-strip em{font-style:normal;font-size:11px;color:#586681;font-weight:700}
        .gc-new-status-strip>b{height:52px;width:1px;background:#53699e}
        .gc-new-subject-box{position:relative;z-index:3;background:rgba(18,25,92,.28);border:1px solid rgba(255,255,255,.2);border-radius:14px;min-height:72px;text-align:center;padding:11px 13px;margin-bottom:12px;box-sizing:border-box}
        .gc-new-subject-box div{display:flex;align-items:center;justify-content:center;gap:8px;color:rgba(255,255,255,.8);font-size:13px;font-weight:900}
        .gc-new-subject-box div i{font-size:21px;color:#fff}
        .gc-new-subject-box>strong{display:block;font-size:18px;line-height:1.1;margin-top:5px;font-weight:900;overflow-wrap:anywhere}
        .gc-new-action-row{display:grid!important;grid-template-columns:1fr 1fr!important;gap:9px!important;position:relative;z-index:3;margin-top:auto!important}
        .gc-new-view-btn,.gc-new-connect-btn{min-height:50px;border-radius:12px;padding:11px 10px;border:1px solid rgba(255,255,255,.4);font:inherit;font-size:14px;font-weight:900;cursor:pointer;transition:.15s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .gc-new-view-btn{background:rgba(255,255,255,.14);color:#fff}
        .gc-new-connect-btn{background:#fff;color:#1951c8;box-shadow:0 5px 12px rgba(0,0,0,.13)}
        .gc-new-student-card .gc-new-connect-btn{color:#ed4f00}
        .gc-new-view-btn:hover,.gc-new-connect-btn:hover{transform:translateY(-1px)}
        @media(max-width:900px){.gc-new-photo-wrap{width:92px;height:92px;flex-basis:92px}.gc-new-name-block{max-width:calc(100% - 106px)}.gc-new-name-block h3{font-size:21px}.gc-new-info-box{min-height:78px}}
        @media(max-width:640px){.gc-profile-card.gc-new-student-card,.gc-profile-card.gc-new-tutor-card{padding:11px!important;border-radius:20px!important}.gc-new-role{font-size:10px;padding:5px 9px 5px 6px;gap:5px}.gc-new-role-icon{width:22px;height:22px;font-size:12px}.gc-new-card-code{font-size:10px}.gc-new-chip-row{height:38px}.gc-new-chip{width:50px;height:31px}.gc-new-contactless{font-size:27px}.gc-new-student-identity{gap:9px;margin-bottom:9px}.gc-new-photo-wrap{width:70px;height:70px;flex-basis:70px;padding:4px}.gc-new-name-block{max-width:calc(100% - 79px)}.gc-new-name-block h3{font-size:16px;padding:6px 8px;border-radius:8px}.gc-new-student-sub{font-size:10px;margin-top:5px}.gc-new-info-grid{gap:5px!important;margin-bottom:7px!important}.gc-new-info-box{min-height:62px;padding:7px!important;border-radius:11px;gap:6px}.gc-new-info-icon{width:36px;height:36px;flex-basis:36px;font-size:15px}.gc-new-info-box small{font-size:8px}.gc-new-info-box strong{font-size:12px;margin-top:4px}.gc-new-status-strip{min-height:61px;border-radius:11px;margin-bottom:7px}.gc-new-status-strip>div{gap:6px;padding:7px}.gc-new-status-strip>div>i{font-size:25px}.gc-new-status-strip>div:nth-child(3)>i{font-size:21px!important}.gc-new-status-strip small{font-size:8px}.gc-new-status-strip strong{font-size:11px;margin-top:3px}.gc-new-status-strip em{font-size:7px}.gc-new-status-strip>b{height:40px}.gc-new-subject-box{min-height:52px;padding:7px 8px;margin-bottom:7px;border-radius:10px}.gc-new-subject-box div{font-size:8px}.gc-new-subject-box div i{font-size:14px}.gc-new-subject-box>strong{font-size:11px;margin-top:3px}.gc-new-action-row{gap:5px!important}.gc-new-view-btn,.gc-new-connect-btn{min-height:40px;padding:8px 6px;font-size:10px;border-radius:9px}}
        `; document.head.appendChild(gcCardCss);
