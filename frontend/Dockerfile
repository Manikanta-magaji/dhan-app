FROM node:20-slim AS build

ARG BUILD_DATE
ARG VCS_REF
ARG VERSION
ARG REACT_APP_BACKEND_API_BASE_URL=/api

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ENV REACT_APP_BACKEND_API_BASE_URL=$REACT_APP_BACKEND_API_BASE_URL
RUN npm run build

FROM nginx:alpine

LABEL build_date=$BUILD_DATE
LABEL vcs_ref=$VCS_REF
LABEL version=$VERSION

COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
