
// Interview Practice Simulator - JavaScript Implementation
class InterviewPracticeSimulator {
    constructor() {
        this.questions = [];
        this.responses = [];
        this.currentQuestion = null;
        this.currentSession = null;
        this.timer = null;
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.currentPhase = 'thinking'; // thinking, responding, review
        this.settings = {
            thinkingTime: 30,
            responseTime: 180,
            category: '',
            difficulty: ''
        };
        this.stats = {
            totalQuestions: 0,
            totalTime: 0,
            averageScore: 0
        };
        this.charts = {};
        this.theme = localStorage.getItem('theme') || 'light';
        
        this.init();
    }

    init() {
        this.loadData();
        this.applyTheme();
        this.initAnimations();
        this.bindEvents();
        this.loadSampleQuestions();
        this.updateStats();
        this.setDefaultQuestion();
        this.showLoadingOverlay(false);
    }

    // Theme Management
    applyTheme() {
        document.body.setAttribute('data-theme', this.theme);
    }

    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', this.theme);
        this.applyTheme();
        
        const icon = document.querySelector('#themeToggle i');
        icon.className = this.theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    }

    // Animations
    initAnimations() {
        // Animate header
        gsap.from('.header', {
            duration: 0.8,
            y: -100,
            ease: 'power2.out'
        });

        // Animate sidebar sections
        gsap.from('.sidebar > *', {
            duration: 1,
            x: -50,
            opacity: 0,
            stagger: 0.2,
            ease: 'power2.out',
            delay: 0.3
        });

        // Animate main content
        gsap.from('.main-content > *', {
            duration: 0.8,
            y: 50,
            opacity: 0,
            stagger: 0.1,
            ease: 'power2.out',
            delay: 0.5
        });
    }

    // Event Binding
    bindEvents() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchSection(link.dataset.section);
            });
        });

        // Practice controls
        document.getElementById('startPractice').addEventListener('click', () => this.startPractice());
        document.getElementById('pausePractice').addEventListener('click', () => this.pausePractice());
        document.getElementById('endPractice').addEventListener('click', () => this.endPractice());
        document.getElementById('nextQuestion').addEventListener('click', () => this.nextQuestion());
        document.getElementById('skipQuestion').addEventListener('click', () => this.skipQuestion());
        document.getElementById('favoriteQuestion').addEventListener('click', () => this.toggleFavorite());

        // Settings
        document.getElementById('thinkingTime').addEventListener('input', (e) => this.updateSetting('thinkingTime', e.target.value));
        document.getElementById('responseTime').addEventListener('input', (e) => this.updateSetting('responseTime', e.target.value));
        document.getElementById('categoryFilter').addEventListener('change', (e) => this.updateSetting('category', e.target.value));
        document.getElementById('difficultyFilter').addEventListener('change', (e) => this.updateSetting('difficulty', e.target.value));

        // Response tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });

        // Text response
        document.getElementById('textResponse').addEventListener('input', () => this.updateWordCount());
        document.getElementById('clearText').addEventListener('click', () => this.clearTextResponse());

        // Audio recording
        document.getElementById('startRecording').addEventListener('click', () => this.startRecording());
        document.getElementById('stopRecording').addEventListener('click', () => this.stopRecording());
        document.getElementById('playRecording').addEventListener('click', () => this.playRecording());

        // Response actions
        document.getElementById('saveResponse').addEventListener('click', () => this.saveResponse());
        document.getElementById('submitForReview').addEventListener('click', () => this.submitForReview());

        // Question management
        document.getElementById('addQuestion').addEventListener('click', () => this.openQuestionModal());
        document.getElementById('closeQuestionModal').addEventListener('click', () => this.closeQuestionModal());
        document.getElementById('cancelQuestion').addEventListener('click', () => this.closeQuestionModal());
        document.getElementById('questionForm').addEventListener('submit', (e) => this.handleQuestionSubmit(e));

        // Search and filters
        document.getElementById('questionSearch').addEventListener('input', (e) => this.filterQuestions(e.target.value));
        document.getElementById('bankCategoryFilter').addEventListener('change', () => this.renderQuestions());
        document.getElementById('bankDifficultyFilter').addEventListener('change', () => this.renderQuestions());

        // History filters
        document.getElementById('dateFrom').addEventListener('change', () => this.renderHistory());
        document.getElementById('dateTo').addEventListener('change', () => this.renderHistory());
        document.getElementById('historyCategoryFilter').addEventListener('change', () => this.renderHistory());

        // Export/Import
        document.getElementById('exportHistory').addEventListener('click', () => this.exportHistory());
        document.getElementById('clearHistory').addEventListener('click', () => this.clearHistory());
        document.getElementById('importQuestions').addEventListener('click', () => this.importQuestions());

        // ATS Resume
        document.getElementById('resumeUpload').addEventListener('click', () => document.getElementById('resumeFile').click());
        document.getElementById('resumeFile').addEventListener('change', (e) => this.handleResumeUpload(e));

        // Modal overlay click
        document.getElementById('questionModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('questionModal')) {
                this.closeQuestionModal();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeQuestionModal();
            }
            if (e.ctrlKey && e.key === 'n') {
                e.preventDefault();
                this.openQuestionModal();
            }
            if (e.key === ' ' && this.currentSession && this.currentPhase === 'responding') {
                e.preventDefault();
                if (this.isRecording) {
                    this.stopRecording();
                } else {
                    this.startRecording();
                }
            }
        });

        // Help button
        document.getElementById('helpBtn').addEventListener('click', () => this.showHelp());
    }

    // Data Management
    loadData() {
        try {
            this.questions = JSON.parse(localStorage.getItem('interview_questions') || '[]');
            this.responses = JSON.parse(localStorage.getItem('interview_responses') || '[]');
            this.stats = JSON.parse(localStorage.getItem('interview_stats') || JSON.stringify(this.stats));
            this.settings = { ...this.settings, ...JSON.parse(localStorage.getItem('interview_settings') || '{}') };
        } catch (error) {
            console.error('Error loading data:', error);
            this.showToast('error', 'Load Error', 'Failed to load saved data');
        }
    }

    saveData() {
        try {
            localStorage.setItem('interview_questions', JSON.stringify(this.questions));
            localStorage.setItem('interview_responses', JSON.stringify(this.responses));
            localStorage.setItem('interview_stats', JSON.stringify(this.stats));
            localStorage.setItem('interview_settings', JSON.stringify(this.settings));
        } catch (error) {
            console.error('Error saving data:', error);
            this.showToast('error', 'Save Error', 'Failed to save data');
        }
    }

    loadSampleQuestions() {
        if (this.questions.length === 0) {
            const sampleQuestions = [
                {
                    id: 'q1',
                    text: 'Tell me about yourself and your professional background.',
                    category: 'general',
                    difficulty: 'beginner',
                    tips: [
                        'Keep it professional and relevant to the job',
                        'Structure your answer: present, past, future',
                        'Highlight key achievements and skills',
                        'Keep it concise (2-3 minutes maximum)'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q2',
                    text: 'Describe a challenging situation you faced at work and how you handled it.',
                    category: 'behavioral',
                    difficulty: 'intermediate',
                    tips: [
                        'Use the STAR method (Situation, Task, Action, Result)',
                        'Choose a real professional challenge',
                        'Focus on your actions and decision-making process',
                        'Highlight the positive outcome and lessons learned'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q3',
                    text: 'Where do you see yourself in 5 years?',
                    category: 'general',
                    difficulty: 'beginner',
                    tips: [
                        'Show ambition but be realistic',
                        'Align your goals with the company\'s growth',
                        'Focus on skill development and contribution',
                        'Avoid mentioning other companies or unrelated goals'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q4',
                    text: 'How do you handle working under pressure and tight deadlines?',
                    category: 'situational',
                    difficulty: 'intermediate',
                    tips: [
                        'Provide specific examples from your experience',
                        'Mention prioritization and time management skills',
                        'Show how you maintain quality under pressure',
                        'Discuss stress management techniques you use'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q5',
                    text: 'Describe your leadership style and give an example of when you led a team.',
                    category: 'leadership',
                    difficulty: 'advanced',
                    tips: [
                        'Define your leadership philosophy clearly',
                        'Use a specific example with measurable results',
                        'Show adaptability in your leadership approach',
                        'Highlight team development and empowerment'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q6',
                    text: 'What is your greatest weakness?',
                    category: 'behavioral',
                    difficulty: 'intermediate',
                    tips: [
                        'Choose a real weakness, not a disguised strength',
                        'Show self-awareness and honesty',
                        'Explain the steps you\'re taking to improve',
                        'Demonstrate growth mindset and learning ability'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q7',
                    text: 'Why are you interested in this position and our company?',
                    category: 'general',
                    difficulty: 'beginner',
                    tips: [
                        'Research the company thoroughly beforehand',
                        'Connect your skills to the job requirements',
                        'Show genuine enthusiasm for the role',
                        'Mention specific company values or projects that attract you'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q8',
                    text: 'How do you stay updated with industry trends and technologies?',
                    category: 'technical',
                    difficulty: 'intermediate',
                    tips: [
                        'Mention specific resources you use regularly',
                        'Show continuous learning commitment',
                        'Discuss how you apply new knowledge',
                        'Highlight any certifications or courses you\'ve taken'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q9',
                    text: 'Tell me about a time you had to work with a difficult colleague.',
                    category: 'behavioral',
                    difficulty: 'advanced',
                    tips: [
                        'Focus on communication and problem-solving skills',
                        'Show emotional intelligence and professionalism',
                        'Avoid speaking negatively about the colleague',
                        'Highlight the positive resolution and relationship improvement'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'q10',
                    text: 'What questions do you have for me about the role or company?',
                    category: 'general',
                    difficulty: 'beginner',
                    tips: [
                        'Always have thoughtful questions prepared',
                        'Ask about growth opportunities and company culture',
                        'Inquire about team dynamics and expectations',
                        'Avoid questions about salary or benefits in first interview'
                    ],
                    favorite: false,
                    createdAt: new Date().toISOString()
                }
            ];

            this.questions = sampleQuestions;
            this.saveData();
            this.showToast('success', 'Sample Questions Loaded', 'Added sample interview questions to get you started!');
        }
    }

    // Section Management
    switchSection(section) {
        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`.nav-link[data-section="${section}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.content-section').forEach(sec => {
            sec.classList.remove('active');
        });
        document.getElementById(`${section}Section`).classList.add('active');

        // Load section-specific content
        switch (section) {
            case 'questions':
                this.renderQuestions();
                break;
            case 'history':
                this.renderHistory();
                break;
            case 'analytics':
                this.renderAnalytics();
                break;
            case 'ats':
                this.renderATS();
                break;
        }
    }

    // Practice Session Management
    startPractice() {
        if (!this.currentQuestion) {
            this.loadRandomQuestion();
        }

        this.currentSession = {
            startTime: new Date(),
            question: this.currentQuestion,
            phase: 'thinking',
            thinkingTime: this.settings.thinkingTime,
            responseTime: this.settings.responseTime
        };

        this.currentPhase = 'thinking';
        this.updatePhaseIndicator();
        this.startTimer();
        this.showResponseSection(false);
        
        // Update UI
        document.getElementById('startPractice').style.display = 'none';
        document.getElementById('pausePractice').style.display = 'inline-flex';
        document.getElementById('endPractice').style.display = 'inline-flex';

        this.showToast('info', 'Practice Started', 'Take your time to think about the question');
    }

    pausePractice() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }

        if (this.isRecording) {
            this.stopRecording();
        }

        document.getElementById('pausePractice').textContent = this.timer ? 'Resume' : 'Pause';
        this.showToast('info', 'Practice Paused', 'Click Resume when you\'re ready to continue');
    }

    endPractice() {
        this.stopTimer();
        
        if (this.isRecording) {
            this.stopRecording();
        }

        if (this.currentSession) {
            this.currentSession.endTime = new Date();
            this.currentSession.duration = this.currentSession.endTime - this.currentSession.startTime;
        }

        this.currentPhase = 'review';
        this.updatePhaseIndicator();
        this.showResponseSection(false);
        
        // Update UI
        document.getElementById('startPractice').style.display = 'inline-flex';
        document.getElementById('pausePractice').style.display = 'none';
        document.getElementById('endPractice').style.display = 'none';
        document.getElementById('nextQuestion').style.display = 'inline-flex';

        this.showToast('success', 'Practice Ended', 'Great job! Review your response and move to the next question');
    }

    nextQuestion() {
        this.loadRandomQuestion();
        this.currentSession = null;
        this.currentPhase = 'thinking';
        this.updatePhaseIndicator();
        this.clearResponses();
        
        document.getElementById('nextQuestion').style.display = 'none';
        
        this.showToast('info', 'New Question Loaded', 'Ready for your next practice session');
    }

    skipQuestion() {
        this.nextQuestion();
    }

    toggleFavorite() {
        if (this.currentQuestion) {
            this.currentQuestion.favorite = !this.currentQuestion.favorite;
            const question = this.questions.find(q => q.id === this.currentQuestion.id);
            if (question) {
                question.favorite = this.currentQuestion.favorite;
                this.saveData();
            }
            
            const icon = document.querySelector('#favoriteQuestion i');
            icon.className = this.currentQuestion.favorite ? 'fas fa-heart' : 'far fa-heart';
            
            this.showToast('success', 
                this.currentQuestion.favorite ? 'Added to Favorites' : 'Removed from Favorites',
                this.currentQuestion.favorite ? 'Question saved to your favorites' : 'Question removed from favorites'
            );
        }
    }

    // Timer Management
    startTimer() {
        const duration = this.currentPhase === 'thinking' ? this.settings.thinkingTime : this.settings.responseTime;
        let timeLeft = duration;
        
        this.updateTimerDisplay(timeLeft, duration);
        
        this.timer = setInterval(() => {
            timeLeft--;
            this.updateTimerDisplay(timeLeft, duration);
            
            if (timeLeft <= 0) {
                this.stopTimer();
                this.handlePhaseComplete();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    updateTimerDisplay(timeLeft, totalTime) {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        document.getElementById('timerDisplay').textContent = display;
        
        // Update progress circle
        const progress = ((totalTime - timeLeft) / totalTime) * 283;
        document.getElementById('timerProgress').style.strokeDashoffset = 283 - progress;
        
        // Change color based on time remaining
        const progressElement = document.getElementById('timerProgress');
        if (timeLeft <= 10) {
            progressElement.style.stroke = 'var(--danger)';
        } else if (timeLeft <= 30) {
            progressElement.style.stroke = 'var(--warning)';
        } else {
            progressElement.style.stroke = 'var(--primary)';
        }
    }

    handlePhaseComplete() {
        if (this.currentPhase === 'thinking') {
            this.currentPhase = 'responding';
            this.updatePhaseIndicator();
            this.showResponseSection(true);
            this.startTimer();
            this.showToast('info', 'Time to Respond', 'Now provide your answer to the question');
        } else if (this.currentPhase === 'responding') {
            this.endPractice();
            this.showToast('warning', 'Time\'s Up!', 'Don\'t worry, you can continue practicing');
        }
    }

    updatePhaseIndicator() {
        document.querySelectorAll('.phase-step').forEach(step => {
            step.classList.remove('active');
        });
        document.querySelector(`.phase-step[data-phase="${this.currentPhase}"]`).classList.add('active');
        
        document.getElementById('timerLabel').textContent = 
            this.currentPhase === 'thinking' ? 'Thinking' : 
            this.currentPhase === 'responding' ? 'Responding' : 'Review';
    }

    // Question Management
    loadRandomQuestion() {
        let filteredQuestions = this.questions.filter(q => {
            if (this.settings.category && q.category !== this.settings.category) return false;
            if (this.settings.difficulty && q.difficulty !== this.settings.difficulty) return false;
            return true;
        });

        if (filteredQuestions.length === 0) {
            filteredQuestions = this.questions;
        }

        if (filteredQuestions.length > 0) {
            const randomIndex = Math.floor(Math.random() * filteredQuestions.length);
            this.currentQuestion = { ...filteredQuestions[randomIndex] };
            this.displayCurrentQuestion();
        }
    }

    displayCurrentQuestion() {
        if (this.currentQuestion) {
            document.getElementById('currentQuestion').textContent = this.currentQuestion.text;
            document.getElementById('currentCategory').textContent = 
                this.currentQuestion.category.charAt(0).toUpperCase() + this.currentQuestion.category.slice(1);
            document.getElementById('currentDifficulty').textContent = 
                this.currentQuestion.difficulty.charAt(0).toUpperCase() + this.currentQuestion.difficulty.slice(1);
            
            // Update tips
            const tipsList = document.getElementById('tipsList');
            tipsList.innerHTML = '';
            if (this.currentQuestion.tips) {
                this.currentQuestion.tips.forEach(tip => {
                    const li = document.createElement('li');
                    li.textContent = tip;
                    tipsList.appendChild(li);
                });
            }
            
            // Update favorite button
            const icon = document.querySelector('#favoriteQuestion i');
            icon.className = this.currentQuestion.favorite ? 'fas fa-heart' : 'far fa-heart';
            
            // Update question number
            const currentIndex = this.questions.findIndex(q => q.id === this.currentQuestion.id);
            document.getElementById('questionNumber').textContent = 
                `Question ${currentIndex + 1} of ${this.questions.length}`;
        }
    }

    setDefaultQuestion() {
        if (this.questions.length > 0 && !this.currentQuestion) {
            this.loadRandomQuestion();
        }
    }

    // Response Management
    showResponseSection(show) {
        document.getElementById('responseSection').style.display = show ? 'block' : 'none';
    }

    switchTab(tab) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`.tab-btn[data-tab="${tab}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tab}Tab`).classList.add('active');
    }

    updateWordCount() {
        const text = document.getElementById('textResponse').value;
        const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
        document.getElementById('wordCount').textContent = wordCount;
    }

    clearTextResponse() {
        document.getElementById('textResponse').value = '';
        this.updateWordCount();
    }

    clearResponses() {
        this.clearTextResponse();
        this.clearAudioResponse();
    }

    clearAudioResponse() {
        document.getElementById('audioPlayback').style.display = 'none';
        document.getElementById('playRecording').style.display = 'none';
        this.audioChunks = [];
    }

    // Audio Recording
    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                this.audioChunks.push(event.data);
            };

            this.mediaRecorder.onstop = () => {
                const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
                const audioUrl = URL.createObjectURL(audioBlob);
                const audioElement = document.getElementById('audioPlayback');
                audioElement.src = audioUrl;
                audioElement.style.display = 'block';
                document.getElementById('playRecording').style.display = 'inline-flex';
            };

            this.mediaRecorder.start();
            this.isRecording = true;
            
            document.getElementById('startRecording').style.display = 'none';
            document.getElementById('stopRecording').style.display = 'inline-flex';
            
            // Animate audio visualization
            document.querySelectorAll('.audio-wave span').forEach(span => {
                span.style.animation = 'wave 1.5s ease-in-out infinite';
            });
            
            this.showToast('success', 'Recording Started', 'Speak clearly and at a normal pace');
        } catch (error) {
            console.error('Error starting recording:', error);
            this.showToast('error', 'Recording Error', 'Unable to access microphone');
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
            this.isRecording = false;
            
            document.getElementById('startRecording').style.display = 'inline-flex';
            document.getElementById('stopRecording').style.display = 'none';
            
            // Stop audio visualization
            document.querySelectorAll('.audio-wave span').forEach(span => {
                span.style.animation = 'none';
                span.style.height = '10px';
                span.style.background = 'var(--text-muted)';
            });
            
            this.showToast('success', 'Recording Stopped', 'Your response has been recorded');
        }
    }

    playRecording() {
        const audioElement = document.getElementById('audioPlayback');
        if (audioElement.src) {
            audioElement.play();
        }
    }

    // Response Saving
    saveResponse() {
        const textResponse = document.getElementById('textResponse').value.trim();
        const hasAudio = document.getElementById('audioPlayback').src !== '';
        
        if (!textResponse && !hasAudio) {
            this.showToast('warning', 'No Response', 'Please provide a text or audio response');
            return;
        }

        const response = {
            id: Date.now().toString(),
            questionId: this.currentQuestion.id,
            question: this.currentQuestion.text,
            category: this.currentQuestion.category,
            difficulty: this.currentQuestion.difficulty,
            textResponse: textResponse,
            hasAudio: hasAudio,
            timestamp: new Date().toISOString(),
            thinkingTime: this.settings.thinkingTime,
            responseTime: this.settings.responseTime,
            sessionDuration: this.currentSession ? this.currentSession.duration : 0
        };

        this.responses.unshift(response);
        this.saveData();
        this.updateStats();
        
        this.showToast('success', 'Response Saved', 'Your answer has been saved to history');
    }

    submitForReview() {
        this.saveResponse();
        // Here you could implement AI review or scoring functionality
        this.showToast('info', 'Submitted for Review', 'Your response will be analyzed for feedback');
    }

    // Settings Management
    updateSetting(key, value) {
        this.settings[key] = parseInt(value) || value;
        this.saveData();
        
        // Update display for range inputs
        if (key === 'thinkingTime' || key === 'responseTime') {
            const rangeElement = document.getElementById(key);
            const valueElement = rangeElement.nextElementSibling;
            valueElement.textContent = key === 'thinkingTime' ? `${value}s` : `${value}m`;
        }
    }

    // Question Management UI
    renderQuestions() {
        const container = document.getElementById('questionsGrid');
        const searchTerm = document.getElementById('questionSearch').value.toLowerCase();
        const categoryFilter = document.getElementById('bankCategoryFilter').value;
        const difficultyFilter = document.getElementById('bankDifficultyFilter').value;
        
        let filteredQuestions = this.questions.filter(question => {
            const matchesSearch = question.text.toLowerCase().includes(searchTerm);
            const matchesCategory = !categoryFilter || question.category === categoryFilter;
            const matchesDifficulty = !difficultyFilter || question.difficulty === difficultyFilter;
            return matchesSearch && matchesCategory && matchesDifficulty;
        });

        if (filteredQuestions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>No Questions Found</h3>
                    <p>Try adjusting your filters or add new questions</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredQuestions.map(question => `
            <div class="question-item" data-id="${question.id}">
                <div class="question-item-header">
                    <div class="question-item-meta">
                        <span class="question-category">${question.category}</span>
                        <span class="question-difficulty">${question.difficulty}</span>
                        ${question.favorite ? '<span class="favorite-indicator"><i class="fas fa-heart"></i></span>' : ''}
                    </div>
                </div>
                <h3>${question.text}</h3>
                <div class="question-item-actions">
                    <button class="btn btn-sm btn-outline" onclick="simulator.practiceQuestion('${question.id}')">
                        <i class="fas fa-play"></i> Practice
                    </button>
                    <button class="btn btn-sm btn-outline" onclick="simulator.editQuestion('${question.id}')">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="simulator.deleteQuestion('${question.id}')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');
    }

    filterQuestions(searchTerm) {
        this.renderQuestions();
    }

    practiceQuestion(questionId) {
        const question = this.questions.find(q => q.id === questionId);
        if (question) {
            this.currentQuestion = { ...question };
            this.displayCurrentQuestion();
            this.switchSection('practice');
            this.showToast('info', 'Question Loaded', 'Ready to practice this specific question');
        }
    }

    editQuestion(questionId) {
        const question = this.questions.find(q => q.id === questionId);
        if (question) {
            this.openQuestionModal(question);
        }
    }

    deleteQuestion(questionId) {
        this.showConfirmDialog(
            'Delete Question',
            'Are you sure you want to delete this question? This action cannot be undone.',
            () => {
                this.questions = this.questions.filter(q => q.id !== questionId);
                this.saveData();
                this.renderQuestions();
                this.showToast('success', 'Question Deleted', 'Question has been removed from your bank');
            }
        );
    }

    // Question Modal
    openQuestionModal(question = null) {
        const modal = document.getElementById('questionModal');
        const form = document.getElementById('questionForm');
        const title = document.getElementById('modalTitle');
        
        if (question) {
            title.textContent = 'Edit Question';
            document.getElementById('questionText').value = question.text;
            document.getElementById('questionCategory').value = question.category;
            document.getElementById('questionDifficulty').value = question.difficulty;
            document.getElementById('questionTipsInput').value = question.tips ? question.tips.join('\n') : '';
            form.dataset.editId = question.id;
        } else {
            title.textContent = 'Add Custom Question';
            form.reset();
            delete form.dataset.editId;
        }
        
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Animate modal
        gsap.from('.modal', {
            duration: 0.3,
            scale: 0.8,
            opacity: 0,
            ease: 'power2.out'
        });
        
        setTimeout(() => {
            document.getElementById('questionText').focus();
        }, 100);
    }

    closeQuestionModal() {
        const modal = document.getElementById('questionModal');
        
        gsap.to('.modal', {
            duration: 0.2,
            scale: 0.8,
            opacity: 0,
            ease: 'power2.in',
            onComplete: () => {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        });
    }

    handleQuestionSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const questionData = {
            text: formData.get('questionText').trim(),
            category: formData.get('questionCategory'),
            difficulty: formData.get('questionDifficulty'),
            tips: formData.get('questionTipsInput').split('\n').filter(tip => tip.trim()).map(tip => tip.trim()),
            favorite: false
        };
        
        if (!questionData.text) {
            this.showToast('error', 'Validation Error', 'Question text is required');
            return;
        }
        
        const editId = e.target.dataset.editId;
        if (editId) {
            const question = this.questions.find(q => q.id === editId);
            Object.assign(question, questionData);
            this.showToast('success', 'Question Updated', 'Question has been updated successfully');
        } else {
            questionData.id = Date.now().toString();
            questionData.createdAt = new Date().toISOString();
            this.questions.unshift(questionData);
            this.showToast('success', 'Question Added', 'New question has been added to your bank');
        }
        
        this.saveData();
        this.renderQuestions();
        this.closeQuestionModal();
    }

    // History Management
    renderHistory() {
        const container = document.getElementById('historyList');
        const dateFrom = document.getElementById('dateFrom').value;
        const dateTo = document.getElementById('dateTo').value;
        const categoryFilter = document.getElementById('historyCategoryFilter').value;
        
        let filteredResponses = this.responses.filter(response => {
            const responseDate = new Date(response.timestamp).toISOString().split('T')[0];
            const matchesDateRange = (!dateFrom || responseDate >= dateFrom) && (!dateTo || responseDate <= dateTo);
            const matchesCategory = !categoryFilter || response.category === categoryFilter;
            return matchesDateRange && matchesCategory;
        });

        if (filteredResponses.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h3>No Response History</h3>
                    <p>Start practicing to build your response history</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredResponses.map(response => {
            const date = new Date(response.timestamp);
            const formattedDate = date.toLocaleDateString();
            const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            return `
                <div class="history-item">
                    <div class="history-item-header">
                        <div>
                            <h3>${response.question}</h3>
                            <div class="history-meta">
                                <span><i class="fas fa-calendar"></i> ${formattedDate} at ${formattedTime}</span>
                                <span><i class="fas fa-tag"></i> ${response.category}</span>
                                <span><i class="fas fa-signal"></i> ${response.difficulty}</span>
                                ${response.hasAudio ? '<span><i class="fas fa-microphone"></i> Audio Response</span>' : ''}
                            </div>
                        </div>
                        <div class="history-item-actions">
                            <button class="btn btn-sm btn-outline" onclick="simulator.reviewResponse('${response.id}')">
                                <i class="fas fa-eye"></i> Review
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="simulator.deleteResponse('${response.id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                    ${response.textResponse ? `
                        <div class="history-response">
                            ${response.textResponse}
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');
    }

    reviewResponse(responseId) {
        const response = this.responses.find(r => r.id === responseId);
        if (response) {
            // Switch to practice section and load the question
            const question = this.questions.find(q => q.id === response.questionId);
            if (question) {
                this.currentQuestion = { ...question };
                this.displayCurrentQuestion();
                this.switchSection('practice');
                
                // Populate the response
                if (response.textResponse) {
                    document.getElementById('textResponse').value = response.textResponse;
                    this.updateWordCount();
                }
                
                this.showResponseSection(true);
                this.showToast('info', 'Response Loaded', 'Review your previous response to this question');
            }
        }
    }

    deleteResponse(responseId) {
        this.showConfirmDialog(
            'Delete Response',
            'Are you sure you want to delete this response? This action cannot be undone.',
            () => {
                this.responses = this.responses.filter(r => r.id !== responseId);
                this.saveData();
                this.renderHistory();
                this.updateStats();
                this.showToast('success', 'Response Deleted', 'Response has been removed from history');
            }
        );
    }

    exportHistory() {
        try {
            const data = {
                responses: this.responses,
                questions: this.questions,
                stats: this.stats,
                exportDate: new Date().toISOString()
            };
            
            const dataStr = JSON.stringify(data, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `interview-practice-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            URL.revokeObjectURL(url);
            this.showToast('success', 'Data Exported', 'Your practice data has been exported successfully');
        } catch (error) {
            console.error('Export error:', error);
            this.showToast('error', 'Export Failed', 'Failed to export data. Please try again.');
        }
    }

    clearHistory() {
        this.showConfirmDialog(
            'Clear All History',
            'Are you sure you want to delete all response history? This action cannot be undone.',
            () => {
                this.responses = [];
                this.saveData();
                this.renderHistory();
                this.updateStats();
                this.showToast('success', 'History Cleared', 'All response history has been deleted');
            }
        );
    }

    importQuestions() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const data = JSON.parse(e.target.result);
                        let importedQuestions = [];
                        
                        if (Array.isArray(data)) {
                            importedQuestions = data;
                        } else if (data.questions && Array.isArray(data.questions)) {
                            importedQuestions = data.questions;
                        } else {
                            throw new Error('Invalid file format');
                        }
                        
                        // Validate and import questions
                        const validQuestions = importedQuestions.filter(q => 
                            q.text && q.category && q.difficulty
                        );
                        
                        if (validQuestions.length > 0) {
                            validQuestions.forEach(q => {
                                q.id = Date.now().toString() + Math.random().toString(36).substr(2);
                                q.createdAt = new Date().toISOString();
                            });
                            
                            this.questions = [...this.questions, ...validQuestions];
                            this.saveData();
                            this.renderQuestions();
                            this.showToast('success', 'Questions Imported', `${validQuestions.length} questions imported successfully`);
                        } else {
                            this.showToast('error', 'Import Failed', 'No valid questions found in the file');
                        }
                    } catch (error) {
                        console.error('Import error:', error);
                        this.showToast('error', 'Import Failed', 'Invalid file format. Please check the file and try again.');
                    }
                };
                reader.readAsText(file);
            }
        };
        input.click();
    }

    // ATS Resume Analysis
    renderATS() {
        // ATS section is already rendered in HTML
        // This method can be extended to show saved analysis results
    }

    handleResumeUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)) {
            this.showToast('error', 'Invalid File Type', 'Please upload a PDF, DOC, or DOCX file');
            return;
        }

        this.showLoadingOverlay(true);

        // Simulate ATS analysis (in a real app, you'd send this to a backend service)
        setTimeout(() => {
            this.performATSAnalysis(file);
            this.showLoadingOverlay(false);
        }, 2000);
    }

    performATSAnalysis(file) {
        // Simulate ATS analysis results
        const sampleKeywords = [
            'JavaScript', 'React', 'Node.js', 'Python', 'SQL', 'Git',
            'Project Management', 'Team Leadership', 'Problem Solving',
            'Communication', 'Agile', 'Scrum', 'API Development'
        ];

        const sampleSuggestions = [
            {
                title: 'Highlight Technical Skills',
                description: 'Emphasize your programming languages and frameworks prominently'
            },
            {
                title: 'Quantify Achievements',
                description: 'Add specific numbers and metrics to your accomplishments'
            },
            {
                title: 'Include Soft Skills',
                description: 'Mention leadership and communication skills with examples'
            },
            {
                title: 'Customize for Role',
                description: 'Tailor your resume keywords to match the job description'
            }
        ];

        const sampleQuestions = [
            'Can you walk me through your experience with React development?',
            'Tell me about a challenging project you led and how you managed the team.',
            'How do you stay current with new technologies in your field?',
            'Describe your experience with Agile development methodologies.'
        ];

        // Populate keywords
        const keywordsContainer = document.getElementById('keywordsCloud');
        keywordsContainer.innerHTML = sampleKeywords.map(keyword => 
            `<span class="keyword-tag">${keyword}</span>`
        ).join('');

        // Populate suggestions
        const suggestionsContainer = document.getElementById('suggestionsList');
        suggestionsContainer.innerHTML = sampleSuggestions.map(suggestion => `
            <div class="suggestion-item">
                <h4>${suggestion.title}</h4>
                <p>${suggestion.description}</p>
            </div>
        `).join('');

        // Populate related questions
        const questionsContainer = document.getElementById('relatedQuestionsList');
        questionsContainer.innerHTML = sampleQuestions.map(question => `
            <div class="related-question-item">
                <p>${question}</p>
                <button class="btn btn-sm btn-primary" onclick="simulator.addQuestionFromATS('${question}')">
                    <i class="fas fa-plus"></i> Add to Practice
                </button>
            </div>
        `).join('');

        // Show analysis section
        document.getElementById('atsAnalysis').style.display = 'block';
        
        this.showToast('success', 'Resume Analyzed', 'ATS analysis completed! Check the results below.');
    }

    addQuestionFromATS(questionText) {
        const newQuestion = {
            id: Date.now().toString(),
            text: questionText,
            category: 'technical',
            difficulty: 'intermediate',
            tips: [
                'Use the STAR method for structured responses',
                'Provide specific examples from your experience',
                'Connect your answer to the job requirements',
                'Keep your response concise and focused'
            ],
            favorite: false,
            createdAt: new Date().toISOString()
        };

        this.questions.unshift(newQuestion);
        this.saveData();
        this.showToast('success', 'Question Added', 'ATS-suggested question added to your practice bank');
    }

    // Analytics
    renderAnalytics() {
        this.initCharts();
    }

    initCharts() {
        // Practice Session Trends
        this.renderSessionChart();
        
        // Category Performance
        this.renderCategoryChart();
        
        // Response Time Analysis
        this.renderTimeChart();
        
        // Improvement Over Time
        this.renderImprovementChart();
    }

    renderSessionChart() {
        const ctx = document.getElementById('sessionChart').getContext('2d');
        
        // Generate sample data for the last 30 days
        const last30Days = Array.from({ length: 30 }, (_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - (29 - i));
            return date.toISOString().split('T')[0];
        });

        const sessionData = last30Days.map(() => Math.floor(Math.random() * 10));

        if (this.charts.sessionChart) {
            this.charts.sessionChart.destroy();
        }

        this.charts.sessionChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last30Days.map(date => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
                datasets: [{
                    label: 'Practice Sessions',
                    data: sessionData,
                    borderColor: 'hsl(240, 100%, 60%)',
                    backgroundColor: 'hsla(240, 100%, 60%, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }

    renderCategoryChart() {
        const ctx = document.getElementById('categoryChart').getContext('2d');
        
        const categoryData = {
            behavioral: Math.floor(Math.random() * 50) + 10,
            technical: Math.floor(Math.random() * 40) + 5,
            situational: Math.floor(Math.random() * 30) + 5,
            leadership: Math.floor(Math.random() * 25) + 5,
            general: Math.floor(Math.random() * 35) + 10
        };

        if (this.charts.categoryChart) {
            this.charts.categoryChart.destroy();
        }

        this.charts.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(categoryData).map(cat => cat.charAt(0).toUpperCase() + cat.slice(1)),
                datasets: [{
                    data: Object.values(categoryData),
                    backgroundColor: [
                        'hsl(240, 100%, 60%)',
                        'hsl(260, 60%, 65%)',
                        'hsl(120, 60%, 50%)',
                        'hsl(40, 100%, 50%)',
                        'hsl(0, 70%, 55%)'
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    renderTimeChart() {
        const ctx = document.getElementById('timeChart').getContext('2d');
        
        const timeData = {
            labels: ['Thinking Time', 'Response Time'],
            datasets: [{
                label: 'Average Time (seconds)',
                data: [
                    this.settings.thinkingTime,
                    this.settings.responseTime * 60
                ],
                backgroundColor: [
                    'hsla(200, 80%, 55%, 0.8)',
                    'hsla(260, 60%, 65%, 0.8)'
                ],
                borderColor: [
                    'hsl(200, 80%, 55%)',
                    'hsl(260, 60%, 65%)'
                ],
                borderWidth: 2
            }]
        };

        if (this.charts.timeChart) {
            this.charts.timeChart.destroy();
        }

        this.charts.timeChart = new Chart(ctx, {
            type: 'bar',
            data: timeData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return value > 60 ? `${Math.floor(value / 60)}m ${value % 60}s` : `${value}s`;
                            }
                        }
                    }
                }
            }
        });
    }

    renderImprovementChart() {
        const ctx = document.getElementById('improvementChart').getContext('2d');
        
        // Generate sample improvement data
        const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];
        const improvementData = [65, 72, 78, 82, 87, 91];

        if (this.charts.improvementChart) {
            this.charts.improvementChart.destroy();
        }

        this.charts.improvementChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: weeks,
                datasets: [{
                    label: 'Performance Score (%)',
                    data: improvementData,
                    borderColor: 'hsl(120, 60%, 50%)',
                    backgroundColor: 'hsla(120, 60%, 50%, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    }
                }
            }
        });
    }

    // Statistics
    updateStats() {
        this.stats.totalQuestions = this.responses.length;
        this.stats.totalTime = this.responses.reduce((total, response) => {
            return total + (response.sessionDuration || 0);
        }, 0);
        
        // Calculate average performance score (simulated)
        this.stats.averageScore = this.responses.length > 0 ? 
            Math.floor(70 + (this.responses.length * 2)) : 0;
        
        // Update UI
        document.getElementById('totalQuestions').textContent = this.stats.totalQuestions;
        document.getElementById('totalTime').textContent = this.formatDuration(this.stats.totalTime);
        document.getElementById('averageScore').textContent = Math.min(this.stats.averageScore, 100) + '%';
        
        this.saveData();
    }

    formatDuration(milliseconds) {
        const minutes = Math.floor(milliseconds / 60000);
        const hours = Math.floor(minutes / 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        }
        return `${minutes}m`;
    }

    // UI Helpers
    showLoadingOverlay(show) {
        document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
    }

    showConfirmDialog(title, message, onConfirm) {
        // Create custom confirm dialog
        const dialog = document.createElement('div');
        dialog.className = 'modal-overlay';
        dialog.innerHTML = `
            <div class="modal" style="max-width: 400px;">
                <div class="modal-header">
                    <h2>${title}</h2>
                </div>
                <div class="modal-content">
                    <p style="margin-bottom: 1.5rem;">${message}</p>
                    <div style="display: flex; justify-content: flex-end; gap: 1rem;">
                        <button class="btn btn-outline" id="confirmCancel">Cancel</button>
                        <button class="btn btn-danger" id="confirmOk">Confirm</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(dialog);
        document.body.style.overflow = 'hidden';

        const handleClose = () => {
            document.body.removeChild(dialog);
            document.body.style.overflow = 'auto';
        };

        dialog.querySelector('#confirmCancel').addEventListener('click', handleClose);
        dialog.querySelector('#confirmOk').addEventListener('click', () => {
            onConfirm();
            handleClose();
        });

        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) handleClose();
        });

        // Animate
        gsap.from(dialog.querySelector('.modal'), {
            duration: 0.3,
            scale: 0.8,
            opacity: 0,
            ease: 'power2.out'
        });
    }

    showToast(type, title, message) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        
        toast.innerHTML = `
            <i class="${icons[type]}"></i>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        const container = document.getElementById('toastContainer');
        container.appendChild(toast);

        // Animate in
        gsap.from(toast, {
            duration: 0.3,
            x: 100,
            opacity: 0,
            ease: 'power2.out'
        });
        
        // Close button functionality
        toast.querySelector('.toast-close').addEventListener('click', () => {
            this.removeToast(toast);
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                this.removeToast(toast);
            }
        }, 5000);
    }

    removeToast(toast) {
        gsap.to(toast, {
            duration: 0.3,
            x: 100,
            opacity: 0,
            ease: 'power2.in',
            onComplete: () => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }
        });
    }

    showHelp() {
        this.showToast('info', 'Keyboard Shortcuts', 
            'Ctrl+N: Add Question, Space: Start/Stop Recording, Esc: Close Modal');
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.simulator = new InterviewPracticeSimulator();
});

// Service worker for offline functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
