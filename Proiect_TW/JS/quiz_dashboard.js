let allQuizzes = [];
let allAttempts = [];
let currentFilter = '';

// Load all data on page load
window.addEventListener('DOMContentLoaded', async function() {
    await loadDashboardData();
});

async function loadDashboardData() {
    try {
        // Load statistics
        await loadStatistics();
        
        // Load quizzes
        await loadQuizzes();
        
        // Load attempts
        await loadAttempts();
        
        // Load analytics
        loadAnalytics();
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
        alert('Eroare la încărcarea dashboard-ului: ' + error.message);
    }
}

async function loadStatistics() {
    try {
        const response = await APIService.getGeneralStatistics();
        
        if (response.success) {
            const stats = response.statistics;
            
            document.getElementById('totalQuizzes').textContent = stats.totalQuizzes;
            document.getElementById('totalAttempts').textContent = stats.totalAttempts;
            document.getElementById('averageScore').textContent = stats.averageScore.toFixed(1) + '%';
            document.getElementById('passRate').textContent = stats.passRate.toFixed(1) + '%';
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

async function loadQuizzes() {
    try {
        const response = await APIService.getAllQuizzes();
        
        if (response.success) {
            allQuizzes = response.quizzes;
            displayQuizzes();
            populateQuizFilter();
        }
    } catch (error) {
        console.error('Error loading quizzes:', error);
    }
}

function displayQuizzes() {
    const container = document.getElementById('quizzesList');
    container.innerHTML = '';
    
    if (allQuizzes.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666;">Nu există quiz-uri create încă.</p>';
        return;
    }
    
    allQuizzes.forEach(quiz => {
        const quizCard = document.createElement('div');
        quizCard.className = 'quiz-card';
        
        const createdDate = new Date(quiz.createdAt).toLocaleDateString('ro-RO');
        
        quizCard.innerHTML = `
            <div class="quiz-info">
                <h3>${quiz.title}</h3>
                <p><strong>Descriere:</strong> ${quiz.description || 'Fără descriere'}</p>
                <p><strong>Întrebări:</strong> ${quiz.questions.length} | 
                   <strong>Timp:</strong> ${quiz.timeLimit ? quiz.timeLimit + ' min' : 'Nelimitat'} | 
                   <strong>Creat:</strong> ${createdDate}</p>
            </div>
            <div class="quiz-actions">
                <button class="btn btn-small btn-primary" onclick="viewQuiz(${quiz.id})">Vezi</button>
                <button class="btn btn-small btn-secondary" onclick="editQuiz(${quiz.id})">Editează</button>
                <button class="btn btn-small btn-danger" onclick="deleteQuiz(${quiz.id})">Șterge</button>
            </div>
        `;
        
        container.appendChild(quizCard);
    });
}

function populateQuizFilter() {
    const select = document.getElementById('quizFilter');
    select.innerHTML = '<option value="">Toate Quiz-urile</option>';
    
    allQuizzes.forEach(quiz => {
        const option = document.createElement('option');
        option.value = quiz.id;
        option.textContent = quiz.title;
        select.appendChild(option);
    });
}

async function loadAttempts() {
    try {
        const response = await APIService.getAllAttempts();
        
        if (response.success) {
            allAttempts = response.attempts;
            displayAttempts();
        }
    } catch (error) {
        console.error('Error loading attempts:', error);
    }
}

function displayAttempts() {
    const tbody = document.getElementById('resultsTableBody');
    tbody.innerHTML = '';
    
    let filteredAttempts = allAttempts;
    
    if (currentFilter) {
        filteredAttempts = allAttempts.filter(a => a.quizId == currentFilter);
    }
    
    if (filteredAttempts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #666;">Nu există rezultate disponibile.</td></tr>';
        return;
    }
    
    filteredAttempts.forEach(attempt => {
        const row = document.createElement('tr');
        
        const date = new Date(attempt.completedAt).toLocaleString('ro-RO');
        const status = attempt.scorePercentage >= 60 ? 'pass' : 'fail';
        const statusText = status === 'pass' ? 'Promovat' : 'Nepromovat';
        
        row.innerHTML = `
            <td>${attempt.studentName}</td>
            <td>${attempt.studentEmail}</td>
            <td>${attempt.quizTitle}</td>
            <td>${date}</td>
            <td>${attempt.scorePercentage.toFixed(1)}%</td>
            <td>${attempt.earnedPoints}/${attempt.totalPoints}</td>
            <td><span class="status-badge status-${status}">${statusText}</span></td>
        `;
        
        tbody.appendChild(row);
    });
}

function filterResults() {
    currentFilter = document.getElementById('quizFilter').value;
    displayAttempts();
}

// Tab switching
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName + 'Tab').classList.add('active');
    
    // Add active class to clicked button
    event.target.classList.add('active');
}

// Quiz actions
function viewQuiz(quizId) {
    const quiz = allQuizzes.find(q => q.id === quizId);
    if (!quiz) return;
    
    const baseUrl = window.location.href.replace('quiz_dashboard.html', 'quiz_take.html');
    const quizUrl = `${baseUrl}?id=${quizId}`;
    
    window.open(quizUrl, '_blank');
}

function editQuiz(quizId) {
    alert('Funcționalitatea de editare va fi adăugată în curând!');
    // TODO: Implement edit functionality
}

async function deleteQuiz(quizId) {
    if (!confirm('Ești sigur că vrei să ștergi acest quiz? Toate încercările asociate vor fi șterse!')) {
        return;
    }
    
    try {
        const response = await APIService.deleteQuiz(quizId);
        
        if (response.success) {
            alert('Quiz șters cu succes!');
            await loadDashboardData();
        }
    } catch (error) {
        console.error('Error deleting quiz:', error);
        alert('Eroare la ștergerea quiz-ului: ' + error.message);
    }
}

// Analytics
function loadAnalytics() {
    loadScoreDistribution();
    loadTopStudents();
    loadQuizPerformance();
}

function loadScoreDistribution() {
    const container = document.getElementById('scoreChart');
    container.innerHTML = '';
    
    if (allAttempts.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666;">Nu există date disponibile.</p>';
        return;
    }
    
    // Group scores into ranges
    const ranges = {
        '0-20%': 0,
        '21-40%': 0,
        '41-60%': 0,
        '61-80%': 0,
        '81-100%': 0
    };
    
    allAttempts.forEach(attempt => {
        const score = attempt.scorePercentage;
        if (score <= 20) ranges['0-20%']++;
        else if (score <= 40) ranges['21-40%']++;
        else if (score <= 60) ranges['41-60%']++;
        else if (score <= 80) ranges['61-80%']++;
        else ranges['81-100%']++;
    });
    
    const maxCount = Math.max(...Object.values(ranges));
    
    Object.entries(ranges).forEach(([range, count]) => {
        const bar = document.createElement('div');
        bar.className = 'bar';
        const height = maxCount > 0 ? (count / maxCount) * 200 : 0;
        bar.style.height = height + 'px';
        bar.innerHTML = `
            ${count}
            <div class="bar-label">${range}</div>
        `;
        container.appendChild(bar);
    });
}

async function loadTopStudents() {
    try {
        const response = await APIService.getTopStudents(5);
        
        if (response.success) {
            const container = document.getElementById('topStudents');
            container.innerHTML = '';
            
            if (response.topStudents.length === 0) {
                container.innerHTML = '<p style="text-align: center; color: #666;">Nu există date disponibile.</p>';
                return;
            }
            
            response.topStudents.forEach((student, index) => {
                const item = document.createElement('div');
                item.className = 'top-item';
                item.innerHTML = `
                    <span class="top-rank">${index + 1}</span>
                    <span class="top-name">${student.studentName}</span>
                    <span class="top-score">${student.averageScore.toFixed(1)}%</span>
                `;
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading top students:', error);
    }
}

function loadQuizPerformance() {
    const container = document.getElementById('quizPerformance');
    container.innerHTML = '';
    
    if (allQuizzes.length === 0 || allAttempts.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666;">Nu există date disponibile.</p>';
        return;
    }
    
    // Calculate average score per quiz
    const quizStats = {};
    
    allQuizzes.forEach(quiz => {
        const attempts = allAttempts.filter(a => a.quizId === quiz.id);
        if (attempts.length > 0) {
            const avgScore = attempts.reduce((sum, a) => sum + a.scorePercentage, 0) / attempts.length;
            quizStats[quiz.title] = {
                avgScore: avgScore.toFixed(1),
                attempts: attempts.length
            };
        }
    });
    
    const table = document.createElement('table');
    table.style.width = '100%';
    table.innerHTML = `
        <thead style="background: #667eea; color: white;">
            <tr>
                <th style="padding: 10px; text-align: left;">Quiz</th>
                <th style="padding: 10px; text-align: center;">Încercări</th>
                <th style="padding: 10px; text-align: center;">Scor Mediu</th>
            </tr>
        </thead>
        <tbody>
            ${Object.entries(quizStats).map(([title, stats]) => `
                <tr style="border-bottom: 1px solid #e0e0e0;">
                    <td style="padding: 10px;">${title}</td>
                    <td style="padding: 10px; text-align: center;">${stats.attempts}</td>
                    <td style="padding: 10px; text-align: center;"><strong>${stats.avgScore}%</strong></td>
                </tr>
            `).join('')}
        </tbody>
    `;
    
    container.appendChild(table);
}

// Export functions
async function exportToCSV() {
    try {
        const quizId = document.getElementById('quizFilter').value || null;
        const response = await APIService.exportToCSV(quizId);
        
        if (response.success) {
            const blob = new Blob([response.csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'quiz_results.csv';
            a.click();
            window.URL.revokeObjectURL(url);
        }
    } catch (error) {
        console.error('Error exporting CSV:', error);
        alert('Eroare la exportarea CSV: ' + error.message);
    }
}

function exportToPDF() {
    alert('Funcționalitatea de export PDF va fi adăugată în curând!');
}