from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import json

app = Flask(__name__)
CORS(app)  # Permite cereri din frontend

# Configurare bază de date SQLite
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///quiz_management.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)



class Quiz(db.Model):
    """Model pentru quiz-uri create de profesori"""
    __tablename__ = 'quizzes'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    time_limit = db.Column(db.Integer)  # minute
    passing_score = db.Column(db.Integer, default=60)  # procent
    questions = db.Column(db.Text, nullable=False)  # JSON string
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relație cu încercările
    attempts = db.relationship('QuizAttempt', backref='quiz', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'timeLimit': self.time_limit,
            'passingScore': self.passing_score,
            'questions': json.loads(self.questions),
            'createdAt': self.created_at.isoformat()
        }


class Student(db.Model):
    """Model pentru studenți"""
    __tablename__ = 'students'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relație cu încercările
    attempts = db.relationship('QuizAttempt', backref='student', lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'createdAt': self.created_at.isoformat()
        }


class QuizAttempt(db.Model):
    """Model pentru încercările studenților la quiz-uri"""
    __tablename__ = 'quiz_attempts'
    
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id'), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    
    # Detalii rezultat
    score_percentage = db.Column(db.Float, nullable=False)
    earned_points = db.Column(db.Integer, nullable=False)
    total_points = db.Column(db.Integer, nullable=False)
    
    # Răspunsuri detaliate (JSON)
    answers = db.Column(db.Text, nullable=False)  # JSON cu răspunsurile
    detailed_results = db.Column(db.Text)  # JSON cu rezultate detaliate
    
    # Timestamps
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'quizId': self.quiz_id,
            'quizTitle': self.quiz.title,
            'studentId': self.student_id,
            'studentName': self.student.name,
            'studentEmail': self.student.email,
            'scorePercentage': self.score_percentage,
            'earnedPoints': self.earned_points,
            'totalPoints': self.total_points,
            'answers': json.loads(self.answers) if self.answers else [],
            'detailedResults': json.loads(self.detailed_results) if self.detailed_results else [],
            'startedAt': self.started_at.isoformat(),
            'completedAt': self.completed_at.isoformat()
        }




@app.route('/api/quizzes', methods=['POST'])
def create_quiz():
    """Creează un quiz nou"""
    try:
        data = request.json
        
        quiz = Quiz(
            title=data['title'],
            description=data.get('description', ''),
            time_limit=data.get('timeLimit'),
            passing_score=data.get('passingScore', 60),
            questions=json.dumps(data['questions'])
        )
        
        db.session.add(quiz)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Quiz creat cu succes!',
            'quiz': quiz.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/quizzes', methods=['GET'])
def get_all_quizzes():
    """Obține toate quiz-urile"""
    try:
        quizzes = Quiz.query.order_by(Quiz.created_at.desc()).all()
        return jsonify({
            'success': True,
            'quizzes': [quiz.to_dict() for quiz in quizzes]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/quizzes/<int:quiz_id>', methods=['GET'])
def get_quiz(quiz_id):
    """Obține un quiz specific"""
    try:
        quiz = Quiz.query.get_or_404(quiz_id)
        return jsonify({
            'success': True,
            'quiz': quiz.to_dict()
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 404


@app.route('/api/quizzes/<int:quiz_id>', methods=['PUT'])
def update_quiz(quiz_id):
    """Actualizează un quiz"""
    try:
        quiz = Quiz.query.get_or_404(quiz_id)
        data = request.json
        
        quiz.title = data.get('title', quiz.title)
        quiz.description = data.get('description', quiz.description)
        quiz.time_limit = data.get('timeLimit', quiz.time_limit)
        quiz.passing_score = data.get('passingScore', quiz.passing_score)
        
        if 'questions' in data:
            quiz.questions = json.dumps(data['questions'])
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Quiz actualizat cu succes!',
            'quiz': quiz.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/quizzes/<int:quiz_id>', methods=['DELETE'])
def delete_quiz(quiz_id):
    """Șterge un quiz"""
    try:
        quiz = Quiz.query.get_or_404(quiz_id)
        db.session.delete(quiz)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Quiz șters cu succes!'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400



@app.route('/api/students', methods=['POST'])
def create_or_get_student():
    """Creează un student nou sau returnează unul existent"""
    try:
        data = request.json
        email = data['email'].lower()
        
        # Caută student existent
        student = Student.query.filter_by(email=email).first()
        
        if not student:
            student = Student(
                name=data['name'],
                email=email
            )
            db.session.add(student)
            db.session.commit()
        
        return jsonify({
            'success': True,
            'student': student.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/attempts', methods=['POST'])
def submit_quiz_attempt():
    """Salvează o încercare de quiz"""
    try:
        data = request.json
        
        # Creează sau obține studentul
        email = data['studentEmail'].lower()
        student = Student.query.filter_by(email=email).first()
        
        if not student:
            student = Student(
                name=data['studentName'],
                email=email
            )
            db.session.add(student)
            db.session.flush()  # Pentru a obține ID-ul
        
        # Creează încercarea
        attempt = QuizAttempt(
            quiz_id=data['quizId'],
            student_id=student.id,
            score_percentage=data['scorePercentage'],
            earned_points=data['earnedPoints'],
            total_points=data['totalPoints'],
            answers=json.dumps(data.get('answers', [])),
            detailed_results=json.dumps(data.get('detailedResults', []))
        )
        
        db.session.add(attempt)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Rezultat salvat cu succes!',
            'attempt': attempt.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/attempts', methods=['GET'])
def get_all_attempts():
    """Obține toate încercările"""
    try:
        quiz_id = request.args.get('quiz_id', type=int)
        student_id = request.args.get('student_id', type=int)
        
        query = QuizAttempt.query
        
        if quiz_id:
            query = query.filter_by(quiz_id=quiz_id)
        if student_id:
            query = query.filter_by(student_id=student_id)
        
        attempts = query.order_by(QuizAttempt.completed_at.desc()).all()
        
        return jsonify({
            'success': True,
            'attempts': [attempt.to_dict() for attempt in attempts]
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/attempts/<int:attempt_id>', methods=['GET'])
def get_attempt(attempt_id):
    """Obține o încercare specifică"""
    try:
        attempt = QuizAttempt.query.get_or_404(attempt_id)
        return jsonify({
            'success': True,
            'attempt': attempt.to_dict()
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 404



@app.route('/api/statistics', methods=['GET'])
def get_statistics():
    """Obține statistici generale"""
    try:
        total_quizzes = Quiz.query.count()
        total_attempts = QuizAttempt.query.count()
        total_students = Student.query.count()
        
        # Scor mediu
        attempts = QuizAttempt.query.all()
        avg_score = sum(a.score_percentage for a in attempts) / len(attempts) if attempts else 0
        
        # Rată promovabilitate (>= 60%)
        passing_attempts = [a for a in attempts if a.score_percentage >= 60]
        pass_rate = (len(passing_attempts) / len(attempts) * 100) if attempts else 0
        
        return jsonify({
            'success': True,
            'statistics': {
                'totalQuizzes': total_quizzes,
                'totalAttempts': total_attempts,
                'totalStudents': total_students,
                'averageScore': round(avg_score, 2),
                'passRate': round(pass_rate, 2)
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/statistics/quiz/<int:quiz_id>', methods=['GET'])
def get_quiz_statistics(quiz_id):
    """Obține statistici pentru un quiz specific"""
    try:
        quiz = Quiz.query.get_or_404(quiz_id)
        attempts = QuizAttempt.query.filter_by(quiz_id=quiz_id).all()
        
        if not attempts:
            return jsonify({
                'success': True,
                'statistics': {
                    'quizTitle': quiz.title,
                    'totalAttempts': 0,
                    'averageScore': 0,
                    'passRate': 0,
                    'highestScore': 0,
                    'lowestScore': 0
                }
            })
        
        scores = [a.score_percentage for a in attempts]
        passing = [s for s in scores if s >= quiz.passing_score]
        
        return jsonify({
            'success': True,
            'statistics': {
                'quizTitle': quiz.title,
                'totalAttempts': len(attempts),
                'averageScore': round(sum(scores) / len(scores), 2),
                'passRate': round(len(passing) / len(scores) * 100, 2),
                'highestScore': max(scores),
                'lowestScore': min(scores)
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


@app.route('/api/statistics/top-students', methods=['GET'])
def get_top_students():
    """Obține top 10 studenți după scor mediu"""
    try:
        limit = request.args.get('limit', 10, type=int)
        
        # Calculează scorurile medii pentru fiecare student
        students = Student.query.all()
        student_stats = []
        
        for student in students:
            attempts = QuizAttempt.query.filter_by(student_id=student.id).all()
            if attempts:
                avg_score = sum(a.score_percentage for a in attempts) / len(attempts)
                student_stats.append({
                    'studentId': student.id,
                    'studentName': student.name,
                    'studentEmail': student.email,
                    'totalAttempts': len(attempts),
                    'averageScore': round(avg_score, 2)
                })
        
        # Sortează după scor mediu descrescător
        student_stats.sort(key=lambda x: x['averageScore'], reverse=True)
        
        return jsonify({
            'success': True,
            'topStudents': student_stats[:limit]
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400



@app.route('/api/export/csv', methods=['GET'])
def export_csv():
    """Exportă rezultatele în format CSV"""
    try:
        quiz_id = request.args.get('quiz_id', type=int)
        
        query = QuizAttempt.query
        if quiz_id:
            query = query.filter_by(quiz_id=quiz_id)
        
        attempts = query.all()
        
        # Generează CSV
        csv_lines = ['Student,Email,Quiz,Data,Scor(%),Puncte,Status\n']
        
        for attempt in attempts:
            status = 'Promovat' if attempt.score_percentage >= 60 else 'Nepromovat'
            line = f'"{attempt.student.name}","{attempt.student.email}","{attempt.quiz.title}",'
            line += f'"{attempt.completed_at.strftime("%Y-%m-%d %H:%M")}","{attempt.score_percentage}",'
            line += f'"{attempt.earned_points}/{attempt.total_points}","{status}"\n'
            csv_lines.append(line)
        
        return jsonify({
            'success': True,
            'csv': ''.join(csv_lines)
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400




@app.before_request
def create_tables():
    """Creează tabelele în baza de date la primul request"""
    db.create_all()



if __name__ == '__main__':
    with app.app_context():
        db.create_all()  # Creează tabelele
    app.run(debug=True, host='0.0.0.0', port=5000)