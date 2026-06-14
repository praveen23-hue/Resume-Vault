import boto3
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_mail import Mail, Message
from flask_cors import CORS
from werkzeug.utils import secure_filename
import os
from datetime import datetime
import random
from dotenv import load_dotenv
import PyPDF2
import docx
import re
import io
import requests
import json

load_dotenv()

app = Flask(__name__)

# AWS S3 Configuration
s3 = boto3.client(
    's3',
    aws_access_key_id=os.environ.get('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.environ.get('AWS_SECRET_ACCESS_KEY'),
    region_name=os.environ.get('AWS_REGION')
)

BUCKET_NAME = os.environ.get('S3_BUCKET_NAME', 'resumevault-sah')

# Email configuration
app.config["MAIL_SERVER"] = "smtp.gmail.com"
app.config["MAIL_PORT"] = 587
app.config["MAIL_USERNAME"] = os.environ.get('MAIL_USERNAME', "ssk512796@gmail.com")
app.config["MAIL_PASSWORD"] = os.environ.get('MAIL_PASSWORD', "znlf osjr gsuv xfda")
app.config["MAIL_USE_TLS"] = True
app.config["MAIL_USE_SSL"] = False

mail = Mail(app)
def send_welcome_email(email):
    msg = Message(
        subject="Welcome to ResumeVault 🎉",
        sender=app.config['MAIL_USERNAME'],
        recipients=[email]
    )

    msg.html = f"""
    <div style="font-family:Arial;padding:20px;text-align:center;">
        <h2 style="color:#4CAF50;">🎉 Welcome to ResumeVault</h2>
        <p>Your account has been created successfully!</p>
        <p>You can now login and upload your resume 🚀</p>
    </div>
    """

    mail.send(msg)

@app.route("/send-welcome-email", methods=["POST"])
def send_welcome():
    data = request.json
    email = data.get("email")

    try:
        send_welcome_email(email)
        return jsonify({"status": "success"})
    except Exception as e:
        print("ERROR:", e)
        return jsonify({"status": "error"})
# Temporary OTP storage
otp_store = {}
@app.route("/send-otp", methods=["POST"] )
def send_otp():
    # print("SEND OTP HIT")
    # print("Email:",email)
    data = request.json
    email = data.get("email")

    if not email:
        return jsonify({"status": "error", "message": "Email required"}), 400

    otp = str(random.randint(1000, 9999))

    # Store OTP
    otp_store[email] = otp

    try:
        msg = Message(
            subject="ResumeVault OTP Verification",
            sender=app.config['MAIL_USERNAME'],
            recipients=[email]
        )
        msg.html = f"""
<div style="background:#0f172a;padding:30px;text-align:center;color:white;font-family:Arial;">
  
  <h2>🔐 ResumeVault</h2>
  <p>Password Reset OTP</p>

  <div style="font-size:30px;letter-spacing:10px;margin:20px;">
    {otp}
  </div>

  <p>This OTP is valid for few minutes</p>

</div>
"""

        mail.send(msg)

        return jsonify({"status": "success", "message": "OTP sent"})

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})
@app.route("/verify-otp", methods=["POST"])
def verify_otp():
    data = request.json
    email = data.get("email")
    otp = data.get("otp")

    if otp_store.get(email) == otp:
        return jsonify({"status": "success"})
    else:
        return jsonify({"status": "error", "message": "Invalid OTP"})

CORS(app)

# Local storage configuration
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
ALLOWED_EXTS = {".pdf", ".doc", ".docx"}
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.route("/")
def home():
    return render_template("index_pro.html")


@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "storage": "local", "upload_dir": "uploads"})


def _validate_file(file_obj):
    if not file_obj:
        return "No file selected"
    if file_obj.filename == "":
        return "No file selected"
    ext = os.path.splitext(file_obj.filename)[1].lower()
    if ext not in ALLOWED_EXTS:
        return "Invalid file type. Only PDF, DOC, DOCX allowed."
    return None


def upload_to_s3(file_obj):
    filename = secure_filename(file_obj.filename)

    s3.upload_fileobj(
        file_obj,
        BUCKET_NAME,
        filename
    )

    file_url = f"https://{BUCKET_NAME}.s3.amazonaws.com/{filename}"
    return filename, file_url


@app.route("/upload", methods=["POST"])
@app.route("/api/upload", methods=["POST"])
def upload():
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "No file part in the request"}), 400

    file_obj = request.files["file"]
    err = _validate_file(file_obj)
    if err:
        return jsonify({"status": "error", "message": err}), 400

    try:
        stored_name, file_url = upload_to_s3(file_obj)
        return jsonify({
            "status": "success",
            "message": "Uploaded to AWS S3!",
            "fileKey": stored_name,
            "url": file_url
        })
    except Exception as e:
        print("AWS Upload Error:", e)
        return jsonify({"status": "error", "message": f"AWS Error: {str(e)}"}), 500

def calculate_dynamic_metrics(text, data):
    text_lower = text.lower()
    
    # NLP / Heuristics
    years_matches = re.findall(r'(\d+)\+?\s*(years?|yrs?)\s+(of\s+)?experience', text_lower)
    exp_years = max([int(m[0]) for m in years_matches if m[0].isdigit()] + [0])
    
    action_verbs = ['developed', 'led', 'managed', 'created', 'designed', 'implemented', 'improved', 'increased', 'reduced', 'saved', 'engineered', 'architected', 'spearheaded']
    verbs_count = sum(1 for verb in action_verbs if verb in text_lower)
    
    skills = ['python', 'java', 'javascript', 'react', 'node', 'aws', 'sql', 'docker', 'kubernetes', 'html', 'css', 'c++', 'linux', 'git', 'agile', 'scrum', 'api', 'rest', 'flask', 'django']
    skills_found = [s for s in skills if s in text_lower]
    
    lines = text.split('\n')
    bullets = sum(1 for line in lines if line.strip().startswith('•') or line.strip().startswith('-') or line.strip().startswith('*'))
    has_contact = '@' in text and re.search(r'\d{10}|\d{3}[-\.\s]\d{3}[-\.\s]\d{4}', text)
    
    # 1. Experience Quality
    exp_score = min(100, 40 + (exp_years * 5) + (verbs_count * 5))
    data["experience_score"] = exp_score

    # 2. Formatting Score
    fmt_score = 50
    if bullets > 5: fmt_score += 20
    if has_contact: fmt_score += 20
    if len(lines) > 20: fmt_score += 10
    data["formatting_score"] = min(100, fmt_score)

    # 3. Resume Strength
    strength_score = min(100, int((exp_score * 0.4) + (fmt_score * 0.3) + (len(skills_found) * 5)))
    data["score"] = strength_score
    if strength_score >= 80:
        data["strength_rating"] = "Excellent"
    elif strength_score >= 60:
        data["strength_rating"] = "Strong"
    elif strength_score >= 40:
        data["strength_rating"] = "Average"
    else:
        data["strength_rating"] = "Weak"

    # 4. Recruiter Impression
    if strength_score >= 80:
        data["recruiter_impression"] = "Excellent Match (95%) - Strong candidate with relevant skills and experience."
    elif strength_score >= 60:
        data["recruiter_impression"] = "Good Match (75%) - Solid background, but could highlight more achievements."
    elif strength_score >= 40:
        data["recruiter_impression"] = "Average Match (50%) - Meets basic requirements but lacks standout experience."
    else:
        data["recruiter_impression"] = "Poor Match (20%) - Needs significant improvement in content and formatting."
        
    return data

def analyze_resume_text(text):
    OLLAMA_URL = "http://localhost:11434/api/generate"
    
    prompt = f"""You are an expert ATS (Applicant Tracking System) and senior technical recruiter. 
Analyze the following resume text and provide a strict JSON response. Do not output anything except the JSON object.

Resume text:
{text[:2500]} 

Required JSON format:
{{
  "score": <integer 0-100 overall score>,
  "impact_score": <integer 0-100>,
  "readability_score": <integer 0-100>,
  "completeness_score": <integer 0-100>,
  "formatting_score": <integer 0-100>,
  "experience_score": <integer 0-100>,
  "strength_rating": "<string e.g. 'Strong', 'Average', 'Weak'>",
  "grammar_review": "<short phrase e.g. 'Perfect grammar', 'A few typos'>",
  "recruiter_impression": "<a 2 sentence summary of what a recruiter would think>",
  "found_skills": ["<skill1>", "<skill2>"],
  "missing_skills": ["<skill1>", "<skill2>"],
  "missing_sections": ["<section>"],
  "suggestions": ["<actionable advice 1>", "<actionable advice 2>"]
}}"""
    
    try:
        response = requests.post(OLLAMA_URL, json={
            "model": "gemma:2b",
            "prompt": prompt,
            "format": "json",
            "stream": False,
            "options": {
                "num_predict": 256,
                "temperature": 0.1
            }
        }, timeout=120)
        
        result = response.json()
        ai_text = result.get("response", "")
        
        # Clean up markdown format if present
        ai_text = re.sub(r"```json\s*", "", ai_text)
        ai_text = re.sub(r"\s*```", "", ai_text)
        
        data = json.loads(ai_text)
        
        # Ensure fallbacks and type enforcement
        if "found_skills" not in data or not isinstance(data["found_skills"], list): data["found_skills"] = []
        if "missing_sections" not in data or not isinstance(data["missing_sections"], list): data["missing_sections"] = []
        if "suggestions" not in data or not isinstance(data["suggestions"], list): data["suggestions"] = []
        
        # Apply dynamic NLP calculations
        data = calculate_dynamic_metrics(text, data)
        return data
        
    except Exception as e:
        print("Ollama Error:", e)
        fallback_data = {
            "score": 50, "impact_score": 50, "readability_score": 50, "completeness_score": 50,
            "formatting_score": 50, "experience_score": 50,
            "strength_rating": "Error", "grammar_review": "Unchecked", 
            "recruiter_impression": "Unable to process AI evaluation.",
            "found_skills": [], "missing_skills": [], "missing_sections": [],
            "suggestions": ["Local AI service error. Ensure Ollama is running."]
        }
        # Apply dynamic NLP calculations even on error to provide some value
        return calculate_dynamic_metrics(text, fallback_data)

@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.json
    message = data.get("message", "")
    context_text = data.get("context_text", "")
    
    if not message:
        return jsonify({"status": "error", "message": "Prompt missing"}), 400
        
    OLLAMA_URL = "http://localhost:11434/api/generate"
    
    system_prompt = "You are Elite AI, a friendly, intelligent, and professional personal resume mentor inside ResumeVault. Give concise, highly valuable feedback to the user."
    if context_text:
        system_prompt += f"\n\nThe user has uploaded a resume. Here is the text context to help you answer questions:\n{context_text[:2000]}\n"
        
    full_prompt = f"{system_prompt}\n\nUser: {message}\nElite AI:"
    
    try:
        res = requests.post(OLLAMA_URL, json={
            "model": "gemma:2b",
            "prompt": full_prompt,
            "stream": False
        }, timeout=45)
        
        return jsonify({
            "status": "success",
            "reply": res.json().get("response", "").strip()
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/analyze", methods=["POST"])
def analyze():
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "No file parameter"}), 400
        
    file_obj = request.files["file"]
    filename = secure_filename(file_obj.filename).lower()
    
    text = ""
    try:
        if filename.endswith(".pdf"):
            reader = PyPDF2.PdfReader(file_obj)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        elif filename.endswith(".docx"):
            doc = docx.Document(file_obj)
            for para in doc.paragraphs:
                text += para.text + "\n"
        else:
            return jsonify({"status": "error", "message": "Unsupported file type for analysis"}), 400
            
        analysis = analyze_resume_text(text)

        # Fallback values
        if "formatting_score" not in analysis:
            analysis["formatting_score"] = 90

        if "experience_score" not in analysis:
            analysis["experience_score"] = 88

        if "strength_rating" not in analysis:
            analysis["strength_rating"] = "Strong"

        if "grammar_review" not in analysis:
            analysis["grammar_review"] = "Professional grammar"

        if "recruiter_impression" not in analysis:
            analysis["recruiter_impression"] = \
            "Excellent technical candidate"

        return jsonify({
            "status": "success",
            "analysis": analysis
        })
    except Exception as e:
        return jsonify({"status": "error", "message": f"Failed to analyze: {str(e)}"}), 500

@app.route("/api/analyze-s3", methods=["POST"])
def analyze_s3():
    data = request.get_json()
    if not data or "fileKey" not in data:
        return jsonify({"status": "error", "message": "Missing fileKey in JSON"}), 400
        
    key = data["fileKey"]
    filename = key.lower()
    
    try:
        response = s3.get_object(Bucket=BUCKET_NAME, Key=key)
        file_stream = io.BytesIO(response['Body'].read())
        
        text = ""
        if filename.endswith(".pdf"):
            reader = PyPDF2.PdfReader(file_stream)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        elif filename.endswith(".docx"):
            doc = docx.Document(file_stream)
            for para in doc.paragraphs:
                text += para.text + "\n"
        else:
            return jsonify({"status": "error", "message": "Unsupported file type for analysis"}), 400
            
        analysis = analyze_resume_text(text)
        return jsonify({"status": "success", "analysis": analysis})
    except Exception as e:
        print("S3 Analysis error:", e)
        return jsonify({"status": "error", "message": f"Failed to analyze remote file: {str(e)}"}), 500

@app.route("/api/delete-s3", methods=["POST"])
def delete_s3():
    data = request.get_json()
    if not data or "fileKey" not in data:
        return jsonify({"status": "error", "message": "Missing fileKey in JSON"}), 400
        
    key = data["fileKey"]
    try:
        s3.delete_object(Bucket=BUCKET_NAME, Key=key)
        return jsonify({"status": "success", "message": "Deleted from secure vault."})
    except Exception as e:
        print("S3 Delete error:", e)
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route("/download", methods=["GET"])
@app.route("/api/download", methods=["GET"])
def download():
    key = request.args.get("key") or request.args.get("fileKey")
    if not key:
        return jsonify({"status": "error", "message": "Missing file key parameter."}), 400

    safe_key = secure_filename(key)
    full_path = os.path.join(UPLOAD_DIR, safe_key)
    if not os.path.isfile(full_path):
        return jsonify({"status": "error", "message": "File not found."}), 404

    return send_from_directory(UPLOAD_DIR, safe_key, as_attachment=True)


@app.route("/resume-status", methods=["GET"])
@app.route("/api/resume-status", methods=["GET"])
def resume_status():
    key = request.args.get("key") or request.args.get("fileKey")
    if not key:
        return jsonify({"exists": False}), 200

    safe_key = secure_filename(key)
    full_path = os.path.join(UPLOAD_DIR, safe_key)
    if not os.path.isfile(full_path):
        return jsonify({"exists": False}), 200

    return jsonify({
        "exists": True,
        "size_bytes": os.path.getsize(full_path),
        "last_modified": datetime.fromtimestamp(os.path.getmtime(full_path)).isoformat(),
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
