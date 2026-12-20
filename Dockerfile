FROM node:22-alpine AS ui
WORKDIR /ui
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY src src
RUN npm run build
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --from=ui /ui/static static
COPY static/index.html static/
COPY main.py .
USER 10001
CMD ["uvicorn","main:app","--host","0.0.0.0","--port","8000"]
