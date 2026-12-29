FROM python:3.12-slim

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend application & trained ML models (model.joblib + audio_model.joblib)
COPY app ./app
COPY ml/model_artifacts ./ml/model_artifacts

ENV PYTHONUNBUFFERED=1
ENV MODEL_DIR=/app/ml/model_artifacts

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
