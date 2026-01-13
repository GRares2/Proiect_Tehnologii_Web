let questionCount = 0;

// Add question to form
function addQuestion() {
    questionCount++;
    const container = document.getElementById('questionsContainer');
    
    const questionCard = document.createElement('div');
    questionCard.className = 'question-card';
    questionCard.id = `question-${questionCount}`;
    
    questionCard.innerHTML = `
        <div class="question-header">
            <span class="question-number">Question ${questionCount}</span>
            <button type="button" class="btn-remove" onclick="removeQuestion(${questionCount})">Delete</button>
        </div>
        
        <div class="form-group">
            <label>Question Type</label>
            <select id="type-${questionCount}" onchange="updateQuestionType(${questionCount})">
                <option value="multiple">Multiple Choice (one correct answer)</option>
                <option value="multiple_select">Multiple Select (multiple correct answers)</option>
                <option value="true_false">True/False</option>
                <option value="short">Short Answer</option>
            </select>
        </div>
        
        <div class="form-group">
            <label>Question Text *</label>
            <input type="text" id="question-text-${questionCount}" required placeholder="Enter the question...">
        </div>
        
        <div class="form-group">
            <label>Points</label>
            <input type="number" id="points-${questionCount}" min="1" value="1">
        </div>
        
        <div id="answers-${questionCount}" class="answers-container">
            <label>Answers (select the correct answer)</label>
            <div class="answer-item">
                <input type="radio" name="correct-${questionCount}" value="0" checked title="Mark as correct answer">
                <input type="text" placeholder="Answer 1" id="answer-${questionCount}-0">
                <button type="button" class="btn-remove" onclick="removeAnswer(${questionCount}, 0)">✕</button>
            </div>
            <div class="answer-item">
                <input type="radio" name="correct-${questionCount}" value="1" title="Mark as correct answer">
                <input type="text" placeholder="Answer 2" id="answer-${questionCount}-1">
                <button type="button" class="btn-remove" onclick="removeAnswer(${questionCount}, 1)">✕</button>
            </div>
        </div>
        
        <button type="button" class="btn-add-answer" onclick="addAnswer(${questionCount})">+ Add Answer</button>
    `;
    
    container.appendChild(questionCard);
}

// Remove question
function removeQuestion(questionId) {
    const question = document.getElementById(`question-${questionId}`);
    if (question) {
        question.remove();
    }
}

// Update question type
function updateQuestionType(questionId) {
    const type = document.getElementById(`type-${questionId}`).value;
    const answersContainer = document.getElementById(`answers-${questionId}`);
    
    if (type === 'true_false') {
        answersContainer.innerHTML = `
            <label>Answers (select the correct answer)</label>
            <div class="answer-item">
                <input type="radio" name="correct-${questionId}" value="0" checked title="Mark as correct answer">
                <input type="text" value="True" readonly>
            </div>
            <div class="answer-item">
                <input type="radio" name="correct-${questionId}" value="1" title="Mark as correct answer">
                <input type="text" value="False" readonly>
            </div>
        `;
    } else if (type === 'short') {
        answersContainer.innerHTML = `
            <label>Correct Answer</label>
            <input type="text" id="short-answer-${questionId}" placeholder="The correct answer...">
        `;
    } else if (type === 'multiple_select') {
        answersContainer.innerHTML = `
            <label>Answers (check all correct answers - multiple selections allowed)</label>
            <div class="answer-item">
                <input type="checkbox" name="correct-${questionId}" value="0" title="Check if this answer is correct">
                <input type="text" placeholder="Answer 1" id="answer-${questionId}-0">
                <button type="button" class="btn-remove" onclick="removeAnswer(${questionId}, 0)">✕</button>
            </div>
            <div class="answer-item">
                <input type="checkbox" name="correct-${questionId}" value="1" title="Check if this answer is correct">
                <input type="text" placeholder="Answer 2" id="answer-${questionId}-1">
                <button type="button" class="btn-remove" onclick="removeAnswer(${questionId}, 1)">✕</button>
            </div>
        `;
    } else {
        answersContainer.innerHTML = `
            <label>Answers (select ONE correct answer)</label>
            <div class="answer-item">
                <input type="radio" name="correct-${questionId}" value="0" checked title="Mark as correct answer">
                <input type="text" placeholder="Answer 1" id="answer-${questionId}-0">
                <button type="button" class="btn-remove" onclick="removeAnswer(${questionId}, 0)">✕</button>
            </div>
            <div class="answer-item">
                <input type="radio" name="correct-${questionId}" value="1" title="Mark as correct answer">
                <input type="text" placeholder="Answer 2" id="answer-${questionId}-1">
                <button type="button" class="btn-remove" onclick="removeAnswer(${questionId}, 1)">✕</button>
            </div>
        `;
    }
}

// Add answer to question
function addAnswer(questionId) {
    const container = document.getElementById(`answers-${questionId}`);
    const answerCount = container.querySelectorAll('.answer-item').length;
    const questionType = document.getElementById(`type-${questionId}`).value;
    
    const answerItem = document.createElement('div');
    answerItem.className = 'answer-item';
    
    const inputType = questionType === 'multiple_select' ? 'checkbox' : 'radio';
    const inputName = questionType === 'multiple_select' ? `correct-${questionId}[]` : `correct-${questionId}`;
    
    answerItem.innerHTML = `
        <input type="${inputType}" name="${inputName}" value="${answerCount}" ${questionType === 'multiple_select' ? '' : ''}>
        <input type="text" placeholder="Answer ${answerCount + 1}" id="answer-${questionId}-${answerCount}">
        <button type="button" class="btn-remove" onclick="removeAnswer(${questionId}, ${answerCount})">✕</button>
    `;
    
    container.appendChild(answerItem);
}

// Remove answer
function removeAnswer(questionId, answerId) {
    const container = document.getElementById(`answers-${questionId}`);
    const answers = container.querySelectorAll('.answer-item');
    
    if (answers.length > 2) {
        answers[answerId].remove();
    } else {
        alert('There must be at least 2 answers!');
    }
}

// Copy link to clipboard
function copyLink() {
    const linkInput = document.getElementById('uniqueLink');
    linkInput.select();
    document.execCommand('copy');
    alert('Link copied to clipboard!');
}

// Form submission - UPDATED TO USE API
document.getElementById('quizForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Collect form data
    const quizData = {
        title: document.getElementById('quizTitle').value,
        description: document.getElementById('quizDescription').value,
        timeLimit: parseInt(document.getElementById('timeLimit').value) || null,
        passingScore: parseInt(document.getElementById('passingScore').value) || 60,
        questions: []
    };
    
    // Collect questions
    for (let i = 1; i <= questionCount; i++) {
        const questionCard = document.getElementById(`question-${i}`);
        if (!questionCard) continue;
        
        const questionText = document.getElementById(`question-text-${i}`).value;
        const questionType = document.getElementById(`type-${i}`).value;
        const points = document.getElementById(`points-${i}`).value;
        
        const question = {
            text: questionText,
            type: questionType,
            points: parseInt(points),
            answers: []
        };
        
        // Collect answers based on type
        if (questionType === 'short') {
            const shortAnswer = document.getElementById(`short-answer-${i}`).value;
            question.correctAnswer = shortAnswer;
        } else if (questionType === 'multiple_select') {
            const answersContainer = document.getElementById(`answers-${i}`);
            const answerItems = answersContainer.querySelectorAll('.answer-item');
            
            answerItems.forEach((item, index) => {
                const input = item.querySelector('input[type="text"]');
                const checkbox = item.querySelector('input[type="checkbox"]');
                
                if (input && input.value.trim()) {
                    question.answers.push({
                        text: input.value,
                        isCorrect: checkbox.checked
                    });
                }
            });
        } else {
            const answersContainer = document.getElementById(`answers-${i}`);
            const answerItems = answersContainer.querySelectorAll('.answer-item');
            
            answerItems.forEach((item, index) => {
                const input = item.querySelector('input[type="text"]');
                const radio = item.querySelector('input[type="radio"]');
                
                if (input && input.value.trim()) {
                    question.answers.push({
                        text: input.value,
                        isCorrect: radio.checked
                    });
                }
            });
        }
        
        quizData.questions.push(question);
    }
    
    try {
        // Save to database via API
        const response = await APIService.createQuiz(quizData);
        
        if (response.success) {
            const quizId = response.quiz.id;
            
            console.log('Quiz saved with ID:', quizId);
            console.log('Quiz data:', response.quiz);
            
            // Generate and display unique link
            const baseUrl = window.location.href.replace('quiz_create.html', 'quiz_take.html');
            const uniqueLink = `${baseUrl}?id=${quizId}`;
            
            console.log('Generated link:', uniqueLink);
            
            document.getElementById('uniqueLink').value = uniqueLink;
            document.getElementById('linkSection').style.display = 'block';
            
            // Scroll to link section
            document.getElementById('linkSection').scrollIntoView({ behavior: 'smooth' });
            
            alert('Quiz saved successfully to database!');
        }
    } catch (error) {
        console.error('Error saving quiz:', error);
        alert('Error saving quiz: ' + error.message);
    }
});

// Add first question on page load
window.addEventListener('DOMContentLoaded', function() {
    addQuestion();
    
    // Add event listener to the add question button
    document.getElementById('addQuestionBtn').addEventListener('click', addQuestion);
});