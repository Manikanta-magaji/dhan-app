FROM python:3.11-slim

ARG BUILD_DATE
ARG VCS_REF
ARG VERSION

LABEL build_date=$BUILD_DATE
LABEL vcs_ref=$VCS_REF
LABEL version=$VERSION

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
