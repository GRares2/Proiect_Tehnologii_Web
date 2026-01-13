const API_BASE_URL = 'http://localhost:5000/api';

class APIService {
   
    static async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }
    
    
    static async createQuiz(quizData) {
        return await this.request('/quizzes', {
            method: 'POST',
            body: JSON.stringify(quizData)
        });
    }
  
    static async getAllQuizzes() {
        return await this.request('/quizzes');
    }
   
    static async getQuiz(quizId) {
        return await this.request(`/quizzes/${quizId}`);
    }
    
    
    static async updateQuiz(quizId, quizData) {
        return await this.request(`/quizzes/${quizId}`, {
            method: 'PUT',
            body: JSON.stringify(quizData)
        });
    }
    
    
    static async deleteQuiz(quizId) {
        return await this.request(`/quizzes/${quizId}`, {
            method: 'DELETE'
        });
    }
    
   
    static async createOrGetStudent(studentData) {
        return await this.request('/students', {
            method: 'POST',
            body: JSON.stringify(studentData)
        });
    }
    
   
    static async submitQuizAttempt(attemptData) {
        return await this.request('/attempts', {
            method: 'POST',
            body: JSON.stringify(attemptData)
        });
    }
    
   
    static async getAllAttempts(filters = {}) {
        const params = new URLSearchParams(filters);
        return await this.request(`/attempts?${params}`);
    }
    
  
    static async getAttempt(attemptId) {
        return await this.request(`/attempts/${attemptId}`);
    }
    
    
    static async getGeneralStatistics() {
        return await this.request('/statistics');
    }
    
    
    static async getQuizStatistics(quizId) {
        return await this.request(`/statistics/quiz/${quizId}`);
    }
    
    
    static async getTopStudents(limit = 10) {
        return await this.request(`/statistics/top-students?limit=${limit}`);
    }
    
    
    
   
    static async exportToCSV(quizId = null) {
        const params = quizId ? `?quiz_id=${quizId}` : '';
        return await this.request(`/export/csv${params}`);
    }
}

// Export pentru utilizare în alte module
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIService;
}