FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Train the model at build time if it isn't already present, so the image
# is immediately usable. Mount a real Loan_default.csv into ./data before
# building to train on real data instead of the synthetic fallback.
RUN if [ ! -f models/loan_model.pkl ]; then python train_model.py; fi

EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
