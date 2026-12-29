FROM python:3.12-slim

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend application & trained ML models
COPY app ./app
COPY ml/model_artifacts ./ml/model_artifacts

# Reassemble split text ML model artifact if parts are present
RUN if [ ! -f /app/ml/model_artifacts/model.joblib ] && ls /app/ml/model_artifacts/model.joblib.part* >/dev/null 2>&1; then \
      cat /app/ml/model_artifacts/model.joblib.part* > /app/ml/model_artifacts/model.joblib && \
      rm -f /app/ml/model_artifacts/model.joblib.part*; \
    fi

ENV PYTHONUNBUFFERED=1
ENV MODEL_DIR=/app/ml/model_artifacts

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
