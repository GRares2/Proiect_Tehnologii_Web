let currentQuiz = null;
let timerInterval = null;
let timeRemaining = 0;
let studentInfo = {};

// Load quiz on page load
window.addEventListener('DOMContentLoaded', function() {
    loadQuiz();
});

async function loadQuiz() {
    const urlParams = new URLSearchParams(window.location.search);
    const quizId = urlParams.get('id');
    
    console.log('Quiz ID from URL:', quizId);
    
    if (!quizId) {
        document.getElementById('quizTitle').textContent = 'Quiz ID not provided';
        return;
    }
    
    try {
        const response = await APIService.getQuiz(quizId);
        
        console.log('API Response:', response);
        
        if (response.success) {
            currentQuiz = response.quiz;
            document.getElementById('quizTitle').textContent = currentQuiz.title;
            
            if (currentQuiz.timeLimit) {
                timeRemaining = currentQuiz.timeLimit * 60;
            } else {
                document.querySelector('.timer-container').style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Error loading quiz:', error);
        document.getElementById('quizTitle').textContent = 'Error loading quiz: ' + error.message;
    }
}

function startQuiz() {
    const name = document.getElementById('studentName').value.trim();
    const email = document.getElementById('studentEmail').value.trim();
    
    if (!name || !email) {
        alert('Te rugăm să completezi toate câmpurile!');
        return;
    }
    
    if (!currentQuiz) {
        alert('Quiz-ul nu a fost încărcat!');
        return;
    }
    
    studentInfo = { name, email };
    
    document.getElementById('studentForm').style.display = 'none';
    document.getElementById('quizTakeForm').style.display = 'block';
    
    displayQuestions();
    
    if (timeRemaining > 0) {
        startTimer();
    }
}

function displayQuestions() {
    const container = document.getElementById('questionsDisplay');
    container.innerHTML = '';
    
    currentQuiz.questions.forEach((question, index) => {
        const questionBlock = document.createElement('div');
        questionBlock.className = 'question-block';
        
        let answersHTML = '';
        
        if (question.type === 'multiple' || question.type === 'true_false') {
            answersHTML = question.answers.map((answer, ansIndex) => `
                <div class="answer-option">
                    <input type="radio" name="question-${index}" id="q${index}-a${ansIndex}" value="${ansIndex}">
                    <label for="q${index}-a${ansIndex}">${answer.text}</label>
                </div>
            `).join('');
        } else if (question.type === 'multiple_select') {
            answersHTML = question.answers.map((answer, ansIndex) => `
                <div class="answer-option">
                    <input type="checkbox" name="question-${index}" id="q${index}-a${ansIndex}" value="${ansIndex}">
                    <label for="q${index}-a${ansIndex}">${answer.text}</label>
                </div>
            `).join('');
        } else if (question.type === 'short') {
            answersHTML = `
                <input type="text" class="short-answer-input" name="question-${index}" placeholder="Introduceți răspunsul...">
            `;
        }
        
        questionBlock.innerHTML = `
            <div class="question-header">
                <span class="question-number">Întrebarea ${index + 1}</span>
                <span class="question-points">${question.points} puncte</span>
            </div>
            <div class="question-text">${question.text}</div>
            <div class="answers-container">
                ${answersHTML}
            </div>
        `;
        
        container.appendChild(questionBlock);
    });
}

function startTimer() {
    const timerDisplay = document.getElementById('timer');
    
    timerInterval = setInterval(() => {
        timeRemaining--;
        
        const minutes = Math.floor(timeRemaining / 60);
        const seconds = timeRemaining % 60;
        
        timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            submitQuiz();
        }
    }, 1000);
}

async function submitQuiz() {
    if (timerInterval) {
        clearInterval(timerInterval);
    }
    
    const answers = [];
    
    currentQuiz.questions.forEach((question, index) => {
        let userAnswer = null;
        
        if (question.type === 'short') {
            const input = document.querySelector(`input[name="question-${index}"]`);
            userAnswer = input ? input.value.trim() : '';
        } else if (question.type === 'multiple_select') {
            const checked = document.querySelectorAll(`input[name="question-${index}"]:checked`);
            userAnswer = Array.from(checked).map(cb => parseInt(cb.value));
        } else {
            const selected = document.querySelector(`input[name="question-${index}"]:checked`);
            userAnswer = selected ? parseInt(selected.value) : null;
        }
        
        answers.push(userAnswer);
    });
    
    const results = calculateScore(answers);
    
    await saveAttempt(results);
    
    displayResults(results);
}

function calculateScore(answers) {
    let correctCount = 0;
    let totalPoints = 0;
    let earnedPoints = 0;
    
    const detailedResults = currentQuiz.questions.map((question, index) => {
        totalPoints += parseInt(question.points);
        
        let isCorrect = false;
        let correctAnswer = null;
        let userAnswerText = '';
        
        if (question.type === 'short') {
            correctAnswer = question.correctAnswer;
            userAnswerText = answers[index] || 'Nu a răspuns';
            isCorrect = answers[index] && answers[index].toLowerCase() === correctAnswer.toLowerCase();
        } else if (question.type === 'multiple_select') {
            const correctIndices = question.answers
                .map((a, i) => a.isCorrect ? i : -1)
                .filter(i => i !== -1)
                .sort();
            const userIndices = (answers[index] || []).sort();
            
            isCorrect = JSON.stringify(correctIndices) === JSON.stringify(userIndices);
            correctAnswer = question.answers.filter(a => a.isCorrect).map(a => a.text).join(', ');
            userAnswerText = userIndices.length > 0 
                ? userIndices.map(i => question.answers[i]?.text).join(', ')
                : 'Nu a răspuns';
        } else {
            const correctIndex = question.answers.findIndex(a => a.isCorrect);
            correctAnswer = question.answers[correctIndex]?.text;
            isCorrect = answers[index] === correctIndex;
            userAnswerText = answers[index] !== null ? question.answers[answers[index]]?.text : 'Nu a răspuns';
        }
        
        if (isCorrect) {
            correctCount++;
            earnedPoints += parseInt(question.points);
        }
        
        return {
            question: question.text,
            userAnswer: userAnswerText,
            correctAnswer: correctAnswer,
            isCorrect: isCorrect
        };
    });
    
    const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    
    return {
        correctCount,
        totalQuestions: currentQuiz.questions.length,
        earnedPoints,
        totalPoints,
        percentage,
        detailedResults
    };
}

async function saveAttempt(results) {
    try {
        const attemptData = {
            quizId: currentQuiz.id,
            studentName: studentInfo.name,
            studentEmail: studentInfo.email,
            scorePercentage: results.percentage,
            earnedPoints: results.earnedPoints,
            totalPoints: results.totalPoints,
            answers: results.detailedResults.map(r => r.userAnswer),
            detailedResults: results.detailedResults
        };
        
        console.log('Saving attempt:', attemptData);
        
        await APIService.submitQuizAttempt(attemptData);
        
        console.log('Attempt saved successfully!');
    } catch (error) {
        console.error('Error saving attempt:', error);
    }
}

function displayResults(results) {
    document.getElementById('quizTakeForm').style.display = 'none';
    
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.style.display = 'block';
    
    document.getElementById('scorePercent').textContent = `${results.percentage}%`;
    document.getElementById('scoreText').textContent = `Scor: ${results.earnedPoints}/${results.totalPoints} puncte`;
    
    const reviewContainer = document.getElementById('answersReview');
    reviewContainer.innerHTML = '';
    
    results.detailedResults.forEach((result, index) => {
        const reviewDiv = document.createElement('div');
        reviewDiv.className = `answer-review ${result.isCorrect ? 'correct' : 'incorrect'}`;
        
        reviewDiv.innerHTML = `
            <div class="review-question">
                <strong>Întrebarea ${index + 1}:</strong> ${result.question}
            </div>
            <div class="review-answer your-answer">
                <strong>Răspunsul tău:</strong> ${result.userAnswer}
            </div>
            ${!result.isCorrect ? `
                <div class="review-answer correct-answer">
                    <strong>Răspuns corect:</strong> ${result.correctAnswer}
                </div>
            ` : ''}
            <div style="margin-top: 10px;">
                ${result.isCorrect ? '✅ Corect' : '❌ Greșit'}
            </div>
        `;
        
        reviewContainer.appendChild(reviewDiv);
    });
    
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}

// Form submission handler
document.getElementById('quizTakeForm').addEventListener('submit', function(e) {
    e.preventDefault();
    submitQuiz();
});