// --- User Storage ---
function getUsers() {
    return JSON.parse(localStorage.getItem("resumeVaultUsers")) || [];
}

function saveUsers(users) {
    localStorage.setItem("resumeVaultUsers", JSON.stringify(users));
}
const firstVisit = localStorage.getItem("firstVisitDone");

if (!firstVisit) {
    // 🔥 FIRST TIME ONLY
    localStorage.removeItem("resumeVaultAuth");
    localStorage.setItem("firstVisitDone", "true");
}

document.addEventListener("DOMContentLoaded", () => {
    // --- Theme Toggler Logic (Dark/Light Mode) ---
    const themeToggleBtn = document.getElementById("themeToggle");
    const htmlRoot = document.documentElement;
    
    // Check initial user preference, map to OS if possible, defaulting to dark
    if (localStorage.theme === 'light' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: light)').matches)) {
        htmlRoot.classList.remove('dark');
    } else {
        htmlRoot.classList.add('dark');
    }
  
    themeToggleBtn.addEventListener("click", () => {
        if (htmlRoot.classList.contains("dark")) {
            htmlRoot.classList.remove("dark");
            localStorage.setItem("theme", "light");
        } else {
            htmlRoot.classList.add("dark");
            localStorage.setItem("theme", "dark");
        }
    });

    // --- Hard Reset Button Logic ---
    const hardResetBtn = document.getElementById("hardResetBtn");

if (hardResetBtn) {
    hardResetBtn.addEventListener("click", () => {

        const confirmReset = confirm("Are you sure? This will delete all data!");

        if (!confirmReset) return;

        // 🔥 Clear everything
        localStorage.clear();

        showToast("All data reset successfully!", "success");

        // 🔄 Reload page
        setTimeout(() => {
            location.reload();
        }, 1000);
    });
}

    // --- Sign in password eye toggle (always visible + highlighted on focus/type) ---
    const signInPasswordInput = document.getElementById("signInPasswordInput");
    const toggleSignInPassword = document.getElementById("toggleSignInPassword");
    const signInEyeIcon = document.getElementById("signInEyeIcon");

    function refreshPasswordEyeState() {
        if (!signInPasswordInput || !toggleSignInPassword) return;
        const hasFocus = document.activeElement === signInPasswordInput;
        const hasValue = signInPasswordInput.value.length > 0;
        if (hasFocus || hasValue) {
            toggleSignInPassword.classList.add("eye-active");
        } else {
            toggleSignInPassword.classList.remove("eye-active");
        }
    }

    if (toggleSignInPassword && signInPasswordInput && signInEyeIcon) {
        toggleSignInPassword.addEventListener("click", () => {
            const isPassword = signInPasswordInput.type === "password";
            signInPasswordInput.type = isPassword ? "text" : "password";
            signInEyeIcon.className = isPassword ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
            signInPasswordInput.focus();
            refreshPasswordEyeState();
        });

        signInPasswordInput.addEventListener("focus", refreshPasswordEyeState);
        signInPasswordInput.addEventListener("blur", refreshPasswordEyeState);
        signInPasswordInput.addEventListener("input", refreshPasswordEyeState);
        refreshPasswordEyeState();
    }
  
    // --- Authentication Flip Logic ---
    window.flipTo = function(view) {
        const flipper = document.getElementById("authFlipper");
        const signUpView = document.getElementById("signUpView");
        const forgotView = document.getElementById("forgotView");

        // Reset base classes to clear states
        flipper.className = "relative w-full transition-transform duration-[800ms] transform-style-3d h-[min(480px,calc(100vh-3rem))] sm:h-[480px]"; 
        
        if (view === 'signup') {
            forgotView.classList.add("hidden");
            signUpView.classList.remove("hidden");
            flipper.classList.add("flip-signup"); // Rotate Y -180
        } else if (view === 'forgot') {
            signUpView.classList.add("hidden");
            forgotView.classList.remove("hidden");
            flipper.classList.add("flip-forgot"); // Rotate Y -180
        } else {
            // default is 'signin', just uses base class to reset back to 0deg
            // We optionally delay hiding to prevent seeing it disappear mid-flip
            setTimeout(() => {
                signUpView.classList.add("hidden");
                forgotView.classList.add("hidden");
            }, 800);
        }

        // Reset OTP state safely if flipping away from forgot
        if(view !== 'forgot') {
            setTimeout(() => {
                const stepOtpPhase = document.getElementById("stepOtpPhase");
                const stepEmailPhase = document.getElementById("stepEmailPhase");
                if(stepOtpPhase && !stepOtpPhase.classList.contains("hidden")) {
                    stepOtpPhase.classList.add("hidden");
                    stepEmailPhase.classList.remove("hidden");
                    document.getElementById("recoveryEmailInput").value = '';
                    document.querySelectorAll(".otp-box").forEach(b => b.value='');
                    const btnSendRec = document.getElementById("btnSendRecovery");
                    if(btnSendRec) {
                        btnSendRec.innerText = "Send Recovery Link";
                        btnSendRec.disabled = false;
                    }
                }
            }, 600);
        }
    };
  
    // --- Base Elements & Portal Routing ---
    window.flipToPortal = function(portal, shouldPushState = true) {
        if(shouldPushState) {
            history.pushState({ portal: portal }, "", location.href);
        }
        
        const authPortal = document.getElementById("authPortal");
        const dashboardPortal = document.getElementById("dashboardPortal");
        const atsPortal = document.getElementById("atsPortal");
        const uploadsPortal = document.getElementById("uploadsPortal");
        const appHeader = document.getElementById("appHeader");
        
        // Hide all
        authPortal.style.opacity = "0";
        authPortal.style.pointerEvents = "none";
        dashboardPortal.classList.remove("dashboard-enter");
        atsPortal.classList.add("hidden");
        atsPortal.classList.remove("dashboard-enter");
        uploadsPortal.classList.add("hidden");
        uploadsPortal.classList.remove("dashboard-enter");
        
        if(portal === 'auth') {
            appHeader.classList.add("hidden");
            authPortal.style.display = "flex";
            setTimeout(() => {
                authPortal.style.opacity = "1";
                authPortal.style.pointerEvents = "auto";
            }, 50);
        } else {
            authPortal.style.display = "none";
            appHeader.classList.remove("hidden");
            
            if(portal === 'dashboard') {
                dashboardPortal.classList.add("dashboard-enter");
                document.getElementById("uploadForm").style.display = "flex"; // Ensure form visible
            } else if (portal === 'ats') {
                atsPortal.classList.remove("hidden");
                setTimeout(() => atsPortal.classList.add("dashboard-enter"), 50);
            } else if (portal === 'uploads') {
                uploadsPortal.classList.remove("hidden");
                setTimeout(() => uploadsPortal.classList.add("dashboard-enter"), 50);
                if(window.renderMyUploads) window.renderMyUploads();
            }
        }
    };

    window.renderMyUploads = function() {
        const userSession = localStorage.getItem("resumeVaultAuth");
        if (!userSession) return;
        const email = userSession; // It's just a raw email string
        const historyKey = "resumeVaultUploads_" + email;
        const uploads = JSON.parse(localStorage.getItem(historyKey)) || [];
        
        const grid = document.getElementById("uploadsGrid");
        const noUploadsMsg = document.getElementById("noUploadsMsg");
        grid.innerHTML = "";
        
        if(uploads.length === 0) {
            noUploadsMsg.classList.remove("hidden");
            noUploadsMsg.classList.add("flex");
        } else {
            noUploadsMsg.classList.add("hidden");
            noUploadsMsg.classList.remove("flex");
            
            uploads.reverse().forEach(file => {
                 const iconClass = file.type === "pdf" ? "fa-file-pdf text-brand-500" : "fa-file-word text-blue-500";
                 const iconBg = file.type === "pdf" ? "bg-brand-50 dark:bg-brand-900/20" : "bg-blue-50 dark:bg-blue-900/20";
                 grid.innerHTML += `
                  <div class="bg-gray-50 dark:bg-[#1a1a1a] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 hover:border-brand-500 transition-colors shadow-sm flex flex-col justify-between group">
                      <div class="flex items-start justify-between mb-4">
                          <div class="w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center group-hover:scale-110 transition-transform">
                              <i class="fa-solid ${iconClass} text-2xl"></i>
                          </div>
                      </div>
                      <div class="mb-5">
                          <h4 class="font-bold text-gray-900 dark:text-white truncate" title="${file.name}">${file.name}</h4>
                          <p class="text-[11px] text-gray-500 font-medium mt-1 uppercase tracking-wider">${new Date(file.date).toLocaleDateString()}</p>
                      </div>
                      <div class="flex flex-wrap items-center gap-2 mt-auto">
                          <button onclick="runAtsFromVault('${file.key}', '${file.name}', '${file.url}', '${file.type}')" class="flex-1 py-2 px-1 text-xs font-bold bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-400 rounded-lg hover:bg-brand-100 dark:hover:bg-brand-900/40 transition-colors border border-brand-200 dark:border-brand-900/20">
                              <i class="fa-solid fa-robot mr-1"></i> ATS
                          </button>
                          <button onclick="window.open('https://docs.google.com/viewer?url=' + encodeURIComponent('${file.url}'), '_blank')" class="flex-1 py-2 px-1 text-xs font-bold bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors border border-purple-200 dark:border-purple-900/20" title="Preview">
                              <i class="fa-solid fa-eye mr-1"></i> Preview
                          </button>
                          <button onclick="window.open('${file.url}', '_blank')" class="flex-1 py-2 px-1 text-xs font-bold bg-gray-200 dark:bg-[#2a2a2a] text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-[#333] transition-colors border border-gray-300 dark:border-gray-700" title="Download">
                              <i class="fa-solid fa-cloud-arrow-down"></i>
                          </button>
                          <button onclick="deleteFromVault('${file.key}')" class="px-3 py-2 text-xs font-bold bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors border border-red-200 dark:border-red-900/20" title="Delete">
                              <i class="fa-solid fa-trash"></i>
                          </button>
                      </div>
                  </div>
                 `;
            });
        }
    };

    window.customConfirm = function(title, message, actionText) {
        return new Promise((resolve) => {
            const modal = document.getElementById("customConfirmModal");
            const box = document.getElementById("customConfirmBox");
            document.getElementById("customConfirmTitle").innerText = title;
            document.getElementById("customConfirmMessage").innerText = message;
            document.getElementById("customConfirmAction").innerText = actionText;
            
            modal.classList.remove("hidden");
            // slight delay to allow display:block to apply before animating opacity
            setTimeout(() => {
                modal.classList.remove("opacity-0");
                box.classList.remove("scale-95");
                box.classList.add("scale-100");
            }, 10);

            const cleanup = (result) => {
                modal.classList.add("opacity-0");
                box.classList.remove("scale-100");
                box.classList.add("scale-95");
                setTimeout(() => {
                    modal.classList.add("hidden");
                    resolve(result);
                }, 300);
            };

            document.getElementById("customConfirmCancel").onclick = () => cleanup(false);
            document.getElementById("customConfirmAction").onclick = () => cleanup(true);
        });
    };

    window.deleteFromVault = async function(fileKey) {
        const isConfirmed = await customConfirm(
            "Delete Document",
            "Are you sure you want to permanently delete this resume from your secure cloud vault?",
            "Delete"
        );
        if(!isConfirmed) return;

        showToast("Deleting...", "success");
        
        try {
            const res = await fetch("/api/delete-s3", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fileKey: fileKey })
            });
            const data = await res.json();
            
            if (res.ok && data.status === "success") {
                const email = localStorage.getItem("resumeVaultAuth");
                if (email) {
                    const historyKey = "resumeVaultUploads_" + email;
                    let uploads = JSON.parse(localStorage.getItem(historyKey)) || [];
                    uploads = uploads.filter(file => file.key !== fileKey);
                    localStorage.setItem(historyKey, JSON.stringify(uploads));
                }
                showToast("Document deleted successfully!", "success");
                renderMyUploads();
            } else {
                showToast(data.message || "Failed to delete.", "error");
            }
        } catch(err) {
            showToast("Network error during deletion.", "error");
        }
    };

    window.currentResumeAnalysisContext = "";
    const aiLoadingMessages = [
        "Waking up Elite AI...",
        "Reading resume text...",
        "Calculating impact metrics...",
        "Evaluating formatting...",
        "Cross-referencing recruiter data...",
        "Generating actionable feedback...",
        "Finalizing intelligence report..."
    ];

    window.runAtsFromVault = async function(fileKey, fileName, fileUrl, fileType) {
        showToast("Initiating AI Analysis...", "success");
        flipToPortal("ats");

        // Set Dashboard Header properties
        document.getElementById("fileName").innerText = fileName;
        document.getElementById("downloadBtn").onclick = () => window.open(fileUrl, "_blank");
        
        const fileTypeIconWrapper = document.getElementById("fileTypeIconWrapper");
        const fileTypeIcon = document.getElementById("fileTypeIcon");
        if(fileType === "pdf") {
            fileTypeIcon.className = "fa-solid fa-file-pdf text-3xl text-brand-500";
            fileTypeIconWrapper.className = "w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center";
        } else {
            fileTypeIcon.className = "fa-solid fa-file-word text-3xl text-blue-500";
            fileTypeIconWrapper.className = "w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center";
        }

        // Default Reset Counters
        document.getElementById("atsScoreOverall").innerText = "0";
        document.getElementById("scoreRingOverall").style.strokeDashoffset = "289";
        document.getElementById("atsScoreImpact").innerText = "0";
        document.getElementById("scoreRingImpact").style.strokeDashoffset = "213";
        document.getElementById("atsScoreRead").innerText = "0";
        document.getElementById("scoreRingRead").style.strokeDashoffset = "213";
        document.getElementById("atsScoreComp").innerText = "0";
        document.getElementById("scoreRingComp").style.strokeDashoffset = "213";
        
        const overlay = document.getElementById("atsLoadingOverlay");
        const loadingText = document.getElementById("atsLoadingText");
        overlay.classList.remove("hidden");
        overlay.classList.add("flex");
        
        let msgIndex = 0;
        loadingText.innerText = aiLoadingMessages[msgIndex];
        const msgInterval = setInterval(() => {
            msgIndex = (msgIndex + 1) % aiLoadingMessages.length;
            loadingText.innerText = aiLoadingMessages[msgIndex];
        }, 3000);
        
        try {
            const analyzeRes = await fetch("/api/analyze-s3", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fileKey: fileKey })
            });

            const analyzeData = await analyzeRes.json();
            
            clearInterval(msgInterval);
            overlay.classList.remove("flex");
            overlay.classList.add("hidden");
            
            if (analyzeRes.ok && analyzeData.status === "success") {
                const analysis = analyzeData.analysis;
                window.currentResumeAnalysisContext = JSON.stringify(analysis);
                
                const km = document.getElementById('keywordsMatched');
                km.innerHTML = analysis.found_skills.length ? analysis.found_skills.map(s => `<span class="px-2 py-1 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-md text-xs font-bold uppercase border border-brand-500/20 shadow-sm">${s}</span>`).join('') : '<span class="text-xs text-gray-400 italic">None detected</span>';

                const sm = document.getElementById('sectionsMissing');
                sm.innerHTML = analysis.missing_sections.length ? analysis.missing_sections.map(s => `<span class="px-2 py-1 bg-red-500/10 text-red-600 dark:text-red-400 rounded-md text-xs font-bold uppercase border border-red-500/20 shadow-sm">${s}</span>`).join('') : '<span class="text-xs text-gray-400 italic">All critical sections present!</span>';

                const suggs = document.getElementById('atsSuggestions');
                suggs.innerHTML = analysis.suggestions.length ? analysis.suggestions.map(s => `<li>${s}</li>`).join('') : '<li>Astounding! Your resume matches expert standards perfectly!</li>';

                // Helper function to update progress bar colors dynamically
                function updateDynamicColors(element, score, isText = false) {
                    element.classList.remove('bg-red-500', 'bg-yellow-500', 'bg-green-500', 'bg-blue-500', 'bg-purple-500', 'text-red-500', 'text-yellow-500', 'text-green-500', 'text-gray-900', 'dark:text-white');
                    
                    let colorClass = score >= 75 ? 'green-500' : (score >= 40 ? 'yellow-500' : 'red-500');
                    if (isText) {
                        element.classList.add(`text-${colorClass}`);
                    } else {
                        element.classList.add(`bg-${colorClass}`);
                    }
                }

                // Map New Fields
                const strengthEl = document.getElementById("atsStrength");
                strengthEl.innerText = analysis.strength_rating || "N/A";
                updateDynamicColors(strengthEl, analysis.score || 0, true);
                
                const expScore = analysis.experience_score || 0;
                document.getElementById("atsExperience").innerText = expScore;
                const expBar = document.getElementById("experienceBar");
                updateDynamicColors(expBar, expScore);
                setTimeout(() => expBar.style.width = expScore + "%", 500);
                
                const fmtScore = analysis.formatting_score || 0;
                document.getElementById("atsFormatting").innerText = fmtScore;
                const fmtBar = document.getElementById("formattingBar");
                updateDynamicColors(fmtBar, fmtScore);
                setTimeout(() => fmtBar.style.width = fmtScore + "%", 500);
                
                document.getElementById("atsGrammar").innerText = analysis.grammar_review || "Skipped";
                
                const impressionEl = document.getElementById("atsImpression");
                impressionEl.innerText = `"${analysis.recruiter_impression || "No comment."}"`;
                updateDynamicColors(impressionEl, analysis.score || 0, true);

                function animateScore(ringId, textId, targetScore, maxOffset) {
                    const scoreText = document.getElementById(textId);
                    const ring = document.getElementById(ringId);
                    let currentScore = 0;
                    if(targetScore === 0) {
                        scoreText.innerText = "0";
                        return;
                    }
                    const scoreInterval = setInterval(() => {
                        if (currentScore >= targetScore) {
                            clearInterval(scoreInterval);
                        } else {
                            currentScore++;
                            scoreText.innerText = currentScore;
                            const offset = maxOffset - (maxOffset * currentScore) / 100;
                            ring.style.strokeDashoffset = offset;
                        }
                    }, 15);
                }
                
                animateScore('scoreRingOverall', 'atsScoreOverall', analysis.score, 289);
                animateScore('scoreRingImpact', 'atsScoreImpact', analysis.impact_score, 213);
                animateScore('scoreRingRead', 'atsScoreRead', analysis.readability_score, 213);
                animateScore('scoreRingComp', 'atsScoreComp', analysis.completeness_score, 213);
                
            } else {
                showToast("Cloud ATS Analysis failed to process.", "error");
            }
         } catch(err) {
             clearInterval(msgInterval);
             overlay.classList.remove("flex");
             overlay.classList.add("hidden");
             console.log("Analysis error", err);
             showToast("Cloud Analysis connection error.", "error");
         }
    };

    // --- LocalStorage Session Logic ---
    const userSession = localStorage.getItem("resumeVaultAuth");
    if (userSession) {
        history.replaceState({ portal: "dashboard" }, "", location.href);
        flipToPortal("dashboard", false);
    } else {
        history.replaceState({ portal: "auth" }, "", location.href);
        flipToPortal("auth", false);
    }

    window.addEventListener("popstate", (event) => {
        if (event.state && event.state.portal) {
            flipToPortal(event.state.portal, false);
        }
    });

    // --- Elite AI Chatbot Logic ---
    window.toggleEliteChat = function() {
        const panel = document.getElementById("eliteChatPanel");
        
        if (panel.classList.contains("opacity-0")) {
            panel.classList.remove("opacity-0", "pointer-events-none", "translate-y-10");
            panel.classList.add("opacity-100", "pointer-events-auto", "translate-y-0");
            loadEliteChatHistory();
            setTimeout(() => document.getElementById("eliteChatInput").focus(), 300);
        } else {
            panel.classList.add("opacity-0", "pointer-events-none", "translate-y-10");
            panel.classList.remove("opacity-100", "pointer-events-auto", "translate-y-0");
        }
    };

    window.clearEliteChat = async function() {
        const isConfirmed = await customConfirm(
            "Clear Chat",
            "Are you sure you want to clear your conversation with Elite AI?",
            "Clear"
        );
        if (!isConfirmed) return;
        
        const email = localStorage.getItem("resumeVaultAuth");
        if(email) {
            localStorage.removeItem("eliteChatHistory_" + email);
        }
        
        loadEliteChatHistory();
    };

    function loadEliteChatHistory() {
        const email = localStorage.getItem("resumeVaultAuth");
        if(!email) return;
        const historyContainer = document.getElementById("eliteChatHistory");
        const history = JSON.parse(localStorage.getItem("eliteChatHistory_" + email)) || [];
        
        if (history.length === 0) {
            historyContainer.innerHTML = `
                <div class="flex flex-col gap-1 items-start">
                     <div class="bg-gray-100 dark:bg-[#222] text-gray-800 dark:text-gray-200 px-4 py-2.5 rounded-2xl rounded-tl-sm text-[13px] shadow-sm whitespace-pre-wrap max-w-[85%]">Hello! I'm Elite AI, your personal resume mentor. I've analyzed your resume and I'm ready to help you optimize it. Ask me anything!</div>
                </div>
            `;
            return;
        }

        historyContainer.innerHTML = history.map(msg => {
            if (msg.role === 'user') {
                return `
                <div class="flex flex-col gap-1 items-end">
                     <div class="bg-brand-500 text-white px-4 py-2.5 rounded-2xl rounded-tr-sm text-[13px] shadow-sm whitespace-pre-wrap max-w-[85%]">${msg.content}</div>
                </div>`;
            } else {
                return `
                <div class="flex flex-col gap-1 items-start">
                     <div class="bg-gray-100 dark:bg-[#222] text-gray-800 dark:text-gray-200 px-4 py-2.5 rounded-2xl rounded-tl-sm text-[13px] shadow-sm whitespace-pre-wrap max-w-[85%]">${msg.content}</div>
                </div>`;
            }
        }).join('');
        historyContainer.scrollTop = historyContainer.scrollHeight;
    }

    const eliteChatForm = document.getElementById("eliteChatForm");
    if(eliteChatForm) {
        eliteChatForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const inputField = document.getElementById("eliteChatInput");
            const message = inputField.value.trim();
            if(!message) return;
            
            const email = localStorage.getItem("resumeVaultAuth");
            let history = JSON.parse(localStorage.getItem("eliteChatHistory_" + email)) || [];
            history.push({ role: 'user', content: message });
            localStorage.setItem("eliteChatHistory_" + email, JSON.stringify(history));
            
            inputField.value = "";
            loadEliteChatHistory();
            
            const historyContainer = document.getElementById("eliteChatHistory");
            const loadingBubbleId = "loading-" + Date.now();
            historyContainer.innerHTML += `
               <div id="${loadingBubbleId}" class="flex flex-col gap-1 items-start">
                     <div class="bg-gray-100 dark:bg-[#222] text-gray-800 dark:text-gray-200 px-4 py-2.5 rounded-2xl rounded-tl-sm text-[13px] shadow-sm w-16 h-10 flex items-center justify-center gap-1">
                         <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                         <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.1s"></div>
                         <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></div>
                     </div>
               </div>
            `;
            historyContainer.scrollTop = historyContainer.scrollHeight;

            try {
                const res = await fetch("/api/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ 
                        message: message, 
                        context_text: window.currentResumeAnalysisContext 
                    })
                });
                const data = await res.json();
                
                document.getElementById(loadingBubbleId).remove();
                
                if(data.status === "success") {
                    history.push({ role: 'assistant', content: data.reply });
                    localStorage.setItem("eliteChatHistory_" + email, JSON.stringify(history));
                } else {
                    history.push({ role: 'assistant', content: "Sorry, I'm experiencing some interference. Make sure my core is online." });
                    localStorage.setItem("eliteChatHistory_" + email, JSON.stringify(history));
                }
            } catch(e) {
                document.getElementById(loadingBubbleId).remove();
                history.push({ role: 'assistant', content: "Network error connecting to AI mainframe." });
                localStorage.setItem("eliteChatHistory_" + email, JSON.stringify(history));
            }
            loadEliteChatHistory();
        });
    }

    // Monitor for logged-in user to show FAB
    setInterval(() => {
        const fab = document.getElementById("eliteFab");
        const isAuth = localStorage.getItem("resumeVaultAuth");
        if (fab) {
            if (isAuth) {
                fab.classList.remove("hidden");
            } else {
                fab.classList.add("hidden");
            }
        }
    }, 1000);

    // --- Logout Logic ---
    const btnLogoutProfile = document.getElementById("btnLogoutProfile");
    if (btnLogoutProfile) {
        btnLogoutProfile.addEventListener("click", async () => {
            const isConfirmed = await customConfirm(
                "Leaving Workspace?",
                "Are you sure you want to log out of your session?",
                "Log Out"
            );
            if(!isConfirmed) return;
            localStorage.removeItem("resumeVaultAuth");
            flipToPortal("auth");
        });
    }

    // --- Premium center solid fade + rocket transition ---
    function triggerRocketEntry() {
        authPortal.style.pointerEvents = "none";
        authPortal.style.transition = "opacity 1.2s ease";
        authPortal.style.opacity = "0";

        // Trigger dashboard entry
        setTimeout(() => {
            authPortal.style.display = "none";
            flipToPortal("dashboard");
        }, 300);

        // Rocket node + smoke trail
        const rocket = document.createElement("div");
        rocket.className = "rocket-node animate-pulse";
        rocket.style.left = "-60px";
        rocket.style.top = `${window.innerHeight - 80}px`;
        rocket.style.transition = "transform 1.5s cubic-bezier(0.22, 1, 0.36, 1)";
        document.body.appendChild(rocket);

        const exhaustInterval = setInterval(() => {
            const rect = rocket.getBoundingClientRect();
            if (rect.right < 0 || rect.top > window.innerHeight + 20) return;

            const smoke = document.createElement("div");
            smoke.className = "exhaust-puff animate-ping";
            const puffSize = Math.random() * 18 + 10;
            smoke.style.width = `${puffSize}px`;
            smoke.style.height = `${puffSize}px`;
            smoke.style.left = `${rect.left + 6}px`;
            smoke.style.top = `${rect.top + 16}px`;
            smoke.style.opacity = "0.9";
            document.body.appendChild(smoke);

            requestAnimationFrame(() => {
                smoke.style.transform = `translate(${Math.random() * 30 - 15}px, ${Math.random() * 28 + 8}px) scale(${Math.random() * 1.8 + 1.8})`;
                smoke.style.opacity = "0";
            });
            setTimeout(() => smoke.remove(), 900);
        }, 30);

        // Fly rocket through viewport
        requestAnimationFrame(() => {
            rocket.style.transform = `translate(${window.innerWidth + 160}px, -${window.innerHeight + 120}px) rotate(-38deg)`;
        });

        setTimeout(() => {
            clearInterval(exhaustInterval);
            rocket.remove();
        }, 1650);
    }
    function shakeInput(element) {
    element.classList.add("shake");
    setTimeout(() => {
        element.classList.remove("shake");
    }, 400);
}
  
    // --- Sign In Logic ---
const btnSignIn = document.getElementById("btnSignIn");

if (btnSignIn) {
  btnSignIn.addEventListener("click", () => {
    const inputs = document.getElementById('signInView').querySelectorAll('input');

    const email = inputs[0].value.trim();
    const password = inputs[1].value.trim();

   // Email format check
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailRegex.test(email)) {
    showToast("Enter a valid email format (example@gmail.com)", "error");
    shakeInput(inputs[0]);
    return;
}

if (!password) {
    showToast("Please enter password", "error");
    shakeInput(inputs[1]);
    return;
}

    const users = getUsers();

// 🚨 NEW CHECK (IMPORTANT)
if (users.length === 0) {
    showToast("No account found. Please sign up first.", "error");
    shakeInput(inputs[0]);
     setTimeout(() => flipTo('signup'), 1200);
    return;
}

// Validate user
const validUser = users.find(u => u.email === email && u.password === password);

if (!validUser) {
    showToast("Invalid email or password. Please try again.", "error");
    shakeInput(inputs[1]);
    return;
}

    localStorage.setItem("resumeVaultAuth", email);
    showToast("Login successful!", "success");

    setTimeout(() => triggerRocketEntry(), 500);
  });
}

    // --- Sign Up Feedback Logic ---
const btnSignUp = document.getElementById("btnSignUp");

if (btnSignUp) {
  btnSignUp.addEventListener("click", () => {
    const inputs = document.getElementById('signUpView').querySelectorAll('input');
    const name = inputs[0].value.trim();
    const email = inputs[1].value.trim();
    const password = inputs[2].value.trim();

    if (!name || !email || !password) {
        showToast("Please fill all fields", "error");
        return;
    }

    let users = getUsers();

    const exists = users.find(u => u.email === email);
    if (exists) {
        showToast("User already exists. Please sign in.", "error");
        return;
    }

    users.push({ name, email, password });
    saveUsers(users);
    fetch("/send-welcome-email", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({ email })
});

    showToast("Account created successfully!", "success");

    inputs.forEach(i => i.value = '');

    setTimeout(() => flipTo('signin'), 800);
  });
}
let resendInterval;

function startResendTimer() {
    let timeLeft = 30;
    const resendTimer = document.getElementById("resendTimer");
    const resendRing = document.getElementById("resendRing");
    const resendStatusText = document.getElementById("resendStatusText");
    const resendWrapper = document.getElementById("resendWrapper");
    
    resendTimer.innerText = timeLeft;
    resendRing.style.strokeDashoffset = "0";
    
    // Disable resend
    resendWrapper.onclick = null;
    resendWrapper.classList.remove("cursor-pointer", "opacity-80", "hover:opacity-100");
    resendStatusText.innerText = "Resend code in";
    resendTimer.style.display = "flex";
    resendRing.style.display = "block";

    clearInterval(resendInterval);

    resendInterval = setInterval(() => {
        timeLeft--;
        resendTimer.innerText = timeLeft;
        resendRing.style.strokeDashoffset = `${87.9 - (timeLeft / 30) * 87.9}`;
        
        if (timeLeft <= 0) {
            clearInterval(resendInterval);

            resendStatusText.innerText = "Resend OTP";
            resendTimer.style.display = "none";
            resendRing.style.display = "none";
            
            resendWrapper.classList.add("cursor-pointer", "opacity-80", "hover:opacity-100");
            resendWrapper.onclick = resendOTP;
        }
    }, 1000);
}
async function resendOTP() {
    const email = recoveryEmailInput.value;

    showToast("Resending OTP...", "success");

    try {
        const res = await fetch("http://localhost:5000/send-otp", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email })
        });

        const data = await res.json();

        if (data.status === "success") {
            showToast("New OTP sent!", "success");
            startResendTimer(); // restart timer
        } else {
            showToast("Failed to resend OTP", "error");
        }

    } catch (err) {
        showToast("Error resending OTP", "error");
    }
}
  
    // --- OTP Flow Logic ---
    let otpInterval;
    const btnSendRecovery = document.getElementById("btnSendRecovery");
    const stepEmailPhase = document.getElementById("stepEmailPhase");
    const stepOtpPhase = document.getElementById("stepOtpPhase");
    const recoveryEmailInput = document.getElementById("recoveryEmailInput");
    const displayRecoveryEmail = document.getElementById("displayRecoveryEmail");
    const btnVerifyOtp = document.getElementById("btnVerifyOtp");
    const resendTimer = document.getElementById("resendTimer");
    
    // Auto-advance OTP boxes logic
    const otpBoxes = document.querySelectorAll(".otp-box");
    otpBoxes.forEach((box, index) => {
        box.addEventListener("input", (e) => {
            // Numbers only mask
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
            if(e.target.value.length === 1 && index < otpBoxes.length - 1) {
                otpBoxes[index + 1].focus();
            }
        });
        box.addEventListener("keydown", (e) => {
            if(e.key === "Backspace" && e.target.value === "" && index > 0) {
                otpBoxes[index - 1].focus();
            }
        });
    });

    if(btnSendRecovery && recoveryEmailInput) {
      btnSendRecovery.addEventListener("click", async () => {

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const email = recoveryEmailInput.value;
if (!emailRegex.test(email)) {
    showToast("Enter valid email format", "error");
    return;
}

    // 👉 UI switch immediately
    displayRecoveryEmail.innerText = email;
    stepEmailPhase.classList.add("hidden");
    stepOtpPhase.classList.remove("hidden");

    // 👉 Loading state
    btnSendRecovery.innerText = "Sending...";
    btnSendRecovery.disabled = true;

    startResendTimer(); // 👈 start timer

    try {
        const res = await fetch("/send-otp", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email })
        });

        const data = await res.json();

        if (data.status === "success") {
            showToast("OTP sent successfully!", "success");
        } else {
            showToast("Failed to send OTP", "error");
        }

    } catch (err) {
        showToast("Server error!", "error");
    }
});
    }

    if(btnVerifyOtp) {
btnVerifyOtp.addEventListener("click", async () => {

    const otp = Array.from(otpBoxes).map(b => b.value).join('');
    const email = recoveryEmailInput.value;

    const res = await fetch("/verify-otp", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, otp })
    });

    const data = await res.json();
    if (data.status === "success") {
        showToast("OTP Verified!", "success");

        // 👉 Show new password fields
        stepOtpPhase.innerHTML = `
  <div class="relative mb-3">
    <input id="newPass" type="password" placeholder="New Password" class="peer w-full pl-12 pr-12 py-3.5 bg-white/60 dark:bg-black/40 border border-gray-300 dark:border-white/10 rounded-xl focus:border-brand-500 dark:focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 dark:focus:ring-brand-500/20 outline-none transition-all dark:text-white text-gray-900 backdrop-blur-md shadow-sm" required />
    <i class="fa-solid fa-fingerprint absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 peer-focus:text-brand-500 peer-focus:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] peer-[:not(:placeholder-shown)]:text-brand-500 peer-[:not(:placeholder-shown)]:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] transition-all"></i>
    <button onclick="togglePassword('newPass', this)" type="button" class="password-eye-btn absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-300 hover:text-brand-500 transition-all cursor-pointer">
      <i class="fa-regular fa-eye"></i>
    </button>
  </div>

  <div class="relative mb-3">
    <input id="confirmPass" type="password" placeholder="Confirm Password" class="peer w-full pl-12 pr-12 py-3.5 bg-white/60 dark:bg-black/40 border border-gray-300 dark:border-white/10 rounded-xl focus:border-brand-500 dark:focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 dark:focus:ring-brand-500/20 outline-none transition-all dark:text-white text-gray-900 backdrop-blur-md shadow-sm" required />
    <i class="fa-solid fa-fingerprint absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 peer-focus:text-brand-500 peer-focus:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] peer-[:not(:placeholder-shown)]:text-brand-500 peer-[:not(:placeholder-shown)]:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] transition-all"></i>
    <button onclick="togglePassword('confirmPass', this)" type="button" class="password-eye-btn absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-300 hover:text-brand-500 transition-all cursor-pointer">
      <i class="fa-regular fa-eye"></i>
    </button>
  </div>

  <button id="resetPassBtn" class="w-full py-3.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all mt-6 cursor-pointer">
    Reset Password
  </button>
`;


        document.getElementById("resetPassBtn").addEventListener("click", () => {
            const newPass = document.getElementById("newPass").value;
            const confirmPass = document.getElementById("confirmPass").value;

            if (newPass !== confirmPass) {
                showToast("Passwords do not match", "error");
                return;
            }

            const email = recoveryEmailInput.value;
            let users = getUsers();

            users = users.map(user => {
                if (user.email === email) {
                    user.password = newPass;
                }
                return user;
            });

            saveUsers(users);

            showToast("Password updated!", "success");

            setTimeout(() => flipTo('signin'), 1200);
        });

    } else {
        showToast("Invalid OTP", "error");
    }
});
    }
        function togglePassword(id, btn) {
    const input = document.getElementById(id);
    const icon = btn.querySelector('i');

    if (input.type === "password") {
        input.type = "text";
        if (icon) icon.className = "fa-regular fa-eye-slash";
    } else {
        input.type = "password";
        if (icon) icon.className = "fa-regular fa-eye";
    }
}

    // --- Flat, Smooth File Upload Logic ---
    const fileInput = document.getElementById("resume");
    const fileText = document.getElementById("fileText");
    const fileSubtext = document.getElementById("fileSubtext");
    const uploadBox = document.getElementById("uploadBox");
    const uploadIcon = document.getElementById("uploadIcon");
    const uploadForm = document.getElementById("uploadForm");
    const submitBtn = document.getElementById("submitBtn");
    const errorMessage = document.getElementById("errorMessage");
  
    const progressWrapper = document.getElementById("progressWrapper");
    const progressBar = document.getElementById("progressBar");
  
    // Toast Notification Logic
    const toastBox = document.getElementById("toastBox");
    const toastIcon = document.getElementById("toastIcon");
    const toastMessage = document.getElementById("toastMessage");
  
const showToast = (message, type = "success") => {
  toastMessage.innerText = message;

  if (type === "success") {
    toastIcon.innerHTML = `<i class="fa-solid fa-check text-white"></i>`;
    toastIcon.classList.add("bg-brand-500");
    toastIcon.classList.remove("bg-red-500");
  } else {
    toastIcon.innerHTML = `<i class="fa-solid fa-xmark text-white"></i>`;
    toastIcon.classList.add("bg-red-500");
    toastIcon.classList.remove("bg-brand-500");
  }

  // FORCE SHOW
  toastBox.style.opacity = "1";
  toastBox.style.transform = "translateY(0)";

  setTimeout(() => {
    toastBox.style.opacity = "0";
    toastBox.style.transform = "translateY(20px)";
  }, 3000);
};
  
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
  
    const handleFile = (file) => {
      if (!file) return;
  
      if (allowedTypes.includes(file.type) || file.name.match(/\.(pdf|doc|docx)$/i)) {
        errorMessage.classList.add("hidden");
        fileText.innerText = file.name;
        const sizeKB = (file.size / 1024).toFixed(1);
        fileSubtext.innerText = sizeKB + " KB";
        
        // Stable CSS state class instead of runtime Tailwind utility strings
        uploadBox.classList.add("upload-active");
  
        uploadIcon.classList.remove("fa-cloud-arrow-up", "icon-pdf", "icon-word");
        if (file.name.match(/\.pdf$/i) || file.type === "application/pdf") {
          uploadIcon.className = "fa-solid fa-file-pdf icon-pdf transition-colors";
        } else {
          uploadIcon.className = "fa-solid fa-file-word icon-word transition-colors";
        }
      } else {
        fileInput.value = "";
        errorMessage.classList.remove("hidden");
        fileText.innerText = "Click to browse or drag your file here";
        fileSubtext.innerText = "PDF, DOC, DOCX up to 10MB limit";
        uploadBox.classList.remove("upload-active", "upload-dragover");
        uploadIcon.className = "fa-solid fa-cloud-arrow-up text-3xl text-gray-400 dark:text-gray-500 transition-colors";
      }
    };
  
    fileInput.addEventListener("change", function () {
      handleFile(fileInput.files[0]);
    });
  
    // Pure Drag Drop Events without bounce
    ["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
      uploadBox.addEventListener(eventName, preventDefaults, false);
    });
  
    function preventDefaults(e) {
      e.preventDefault();
      e.stopPropagation();
    }
  
    ["dragenter", "dragover"].forEach((eventName) => {
      uploadBox.addEventListener(eventName, () => {
        uploadBox.classList.add("upload-dragover");
      }, false);
    });
  
    ["dragleave", "drop"].forEach((eventName) => {
      uploadBox.addEventListener(eventName, () => {
        if(fileInput.files.length === 0) {
            uploadBox.classList.remove("upload-dragover");
        }
      }, false);
    });
  
    uploadBox.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length > 0) {
        fileInput.files = files;
        handleFile(files[0]);
      }
    }, false);
  
    // Submit flat logic
    uploadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (fileInput.files.length === 0) {
        errorMessage.classList.remove("hidden");
        return;
      }
  
      errorMessage.classList.add("hidden");
      
      // Loading State (Flat)
      submitBtn.disabled = true;
      submitBtn.querySelector('.spinner').classList.remove('hidden');
      
      // Hide the arrow icon
      const icons = submitBtn.querySelectorAll('.btn-text');
      icons.forEach(el => el.classList.add('opacity-50'));
  
      // Progress Bar
      progressWrapper.classList.remove("hidden");
      progressBar.style.width = "0%";
      progressBar.classList.remove("bg-red-500");
  
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 90) progress = 90;
        progressBar.style.width = `${progress}%`;
      }, 200);
  
      const formData = new FormData();
      formData.append("file", fileInput.files[0]);
  
      try {
        const response = await fetch("/upload", {
          method: "POST",
          body: formData,
        });
  
        const data = await response.json();
  
        if (response.ok && data.status === "success") {
          clearInterval(progressInterval);
          progressBar.style.width = "100%";
  
          setTimeout(async () => {
             showToast("Analyzing Resume via Advanced ATS AI...", "success");
             
             // Save to My Uploads tracker
             const sess = localStorage.getItem("resumeVaultAuth");
             let isPdf = fileInput.files[0].type === "application/pdf" || fileInput.files[0].name.toLowerCase().endsWith(".pdf");
             
             if(sess) {
                 const email = sess; // Raw string
                 const historyKey = "resumeVaultUploads_" + email;
                 const uploads = JSON.parse(localStorage.getItem(historyKey)) || [];
                 uploads.push({
                     name: fileInput.files[0].name,
                     url: data.url,
                     key: data.fileKey,
                     type: isPdf ? "pdf" : "doc",
                     date: new Date().toISOString()
                 });
                 localStorage.setItem(historyKey, JSON.stringify(uploads));
             }

             // Populate File Card in ATS Portal
             const fileName = document.getElementById("fileName");
             const downloadBtn = document.getElementById("downloadBtn");
             const fileTypeIconWrapper = document.getElementById("fileTypeIconWrapper");
             const fileTypeIcon = document.getElementById("fileTypeIcon");

             fileName.innerText = fileInput.files[0].name;
             downloadBtn.onclick = () => window.open(data.url, "_blank");

             if(isPdf) {
                fileTypeIcon.className = "fa-solid fa-file-pdf text-3xl text-brand-500";
                fileTypeIconWrapper.className = "w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center";
             } else {
                fileTypeIcon.className = "fa-solid fa-file-word text-3xl text-blue-500";
                fileTypeIconWrapper.className = "w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center";
             }

             // Transition to ATS Dashboard immediately while evaluating
             flipToPortal('ats');
             
             try {
                const analyzeRes = await fetch("/api/analyze", {
                  method: "POST",
                  body: formData 
                });
                const analyzeData = await analyzeRes.json();
                
                if (analyzeRes.ok && analyzeData.status === "success") {
                    const analysis = analyzeData.analysis;
                    
                    const km = document.getElementById('keywordsMatched');
                    km.innerHTML = analysis.found_skills.length ? analysis.found_skills.map(s => `<span class="px-2 py-1 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-md text-xs font-bold uppercase border border-brand-500/20 shadow-sm">${s}</span>`).join('') : '<span class="text-xs text-gray-400 italic">None detected</span>';

                    const sm = document.getElementById('sectionsMissing');
                    sm.innerHTML = analysis.missing_sections.length ? analysis.missing_sections.map(s => `<span class="px-2 py-1 bg-red-500/10 text-red-600 dark:text-red-400 rounded-md text-xs font-bold uppercase border border-red-500/20 shadow-sm">${s}</span>`).join('') : '<span class="text-xs text-gray-400 italic">All critical sections present!</span>';

                    const suggs = document.getElementById('atsSuggestions');
                    suggs.innerHTML = analysis.suggestions.length ? analysis.suggestions.map(s => `<li>${s}</li>`).join('') : '<li>Astounding! Your resume matches expert standards perfectly!</li>';

                    // Helper function to update progress bar colors dynamically
                    function updateDynamicColors(element, score, isText = false) {
                        element.classList.remove('bg-red-500', 'bg-yellow-500', 'bg-green-500', 'bg-blue-500', 'bg-purple-500', 'text-red-500', 'text-yellow-500', 'text-green-500', 'text-gray-900', 'dark:text-white');
                        let colorClass = score >= 75 ? 'green-500' : (score >= 40 ? 'yellow-500' : 'red-500');
                        if (isText) {
                            element.classList.add(`text-${colorClass}`);
                        } else {
                            element.classList.add(`bg-${colorClass}`);
                        }
                    }

                    // Map New Fields
                    const strengthEl = document.getElementById("atsStrength");
                    strengthEl.innerText = analysis.strength_rating || "N/A";
                    updateDynamicColors(strengthEl, analysis.score || 0, true);
                    
                    const expScore = analysis.experience_score || 0;
                    document.getElementById("atsExperience").innerText = expScore;
                    const expBar = document.getElementById("experienceBar");
                    updateDynamicColors(expBar, expScore);
                    setTimeout(() => expBar.style.width = expScore + "%", 500);
                    
                    const fmtScore = analysis.formatting_score || 0;
                    document.getElementById("atsFormatting").innerText = fmtScore;
                    const fmtBar = document.getElementById("formattingBar");
                    updateDynamicColors(fmtBar, fmtScore);
                    setTimeout(() => fmtBar.style.width = fmtScore + "%", 500);
                    
                    document.getElementById("atsGrammar").innerText = analysis.grammar_review || "Skipped";
                    
                    const impressionEl = document.getElementById("atsImpression");
                    impressionEl.innerText = `"${analysis.recruiter_impression || "No comment."}"`;
                    updateDynamicColors(impressionEl, analysis.score || 0, true);

                    // Multi Score Animator helper
                    function animateScore(ringId, textId, targetScore, maxOffset) {
                        const scoreText = document.getElementById(textId);
                        const ring = document.getElementById(ringId);
                        let currentScore = 0;
                        if(targetScore === 0) {
                            scoreText.innerText = "0";
                            return;
                        }
                        const scoreInterval = setInterval(() => {
                            if (currentScore >= targetScore) {
                                clearInterval(scoreInterval);
                            } else {
                                currentScore++;
                                scoreText.innerText = currentScore;
                                const offset = maxOffset - (maxOffset * currentScore) / 100;
                                ring.style.strokeDashoffset = offset;
                            }
                        }, 15);
                    }
                    
                    animateScore('scoreRingOverall', 'atsScoreOverall', analysis.score, 289);
                    animateScore('scoreRingImpact', 'atsScoreImpact', analysis.impact_score, 213);
                    animateScore('scoreRingRead', 'atsScoreRead', analysis.readability_score, 213);
                    animateScore('scoreRingComp', 'atsScoreComp', analysis.completeness_score, 213);
                    
                } else {
                    showToast("ATS Analysis failed to process.", "error");
                }
             } catch(err) {
                 console.log("Analysis error", err);
                 showToast("Analysis connection error.", "error");
             }
             
            // Cleanup Upload Form safely in background
            fileInput.value = "";
            fileText.innerText = "Click to browse or drag your file here";
            fileSubtext.innerText = "PDF, DOC, DOCX up to 10MB limit";
            uploadBox.classList.remove("upload-active", "upload-dragover");
            uploadIcon.className = "fa-solid fa-cloud-arrow-up text-3xl text-gray-400 dark:text-gray-500 transition-colors";
            
            if(submitBtn) {
                submitBtn.querySelector('.spinner').classList.add('hidden');
                submitBtn.querySelectorAll('.btn-text').forEach(el => el.classList.remove('opacity-50'));
            }
  
            setTimeout(() => {
              progressWrapper.classList.add("hidden");
              progressBar.style.width = "0%";
            }, 600);
          }, 400);
        } else {
          clearInterval(progressInterval);
          progressBar.style.width = "100%";
          progressBar.classList.add("bg-red-500");
  
          setTimeout(() => {
            showToast(data.message || "Upload failed", "error");
            setTimeout(() => progressWrapper.classList.add("hidden"), 600);
          }, 300);
        }
      } catch (error) {
        console.error("Upload error:", error);
        clearInterval(progressInterval);
        showToast("Network error. Please try again.", "error");
        progressWrapper.classList.add("hidden");
      } finally {
        submitBtn.disabled = false;
        submitBtn.querySelector('.spinner').classList.add('hidden');
        icons.forEach(el => el.classList.remove('opacity-50'));
      }
    });
  });
