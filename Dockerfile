FROM node:22 AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Metadados da imagem recebidos do pipeline
ARG APP_VERSION
ARG APP_COMMIT
ARG APP_BUILD_TIME

# Validação dos argumentos
RUN test -n "$APP_VERSION" && \
    test -n "$APP_COMMIT" && \
    test -n "$APP_BUILD_TIME"

# Compilação com os metadados da release
RUN npm run build -- \
    --define "APP_VERSION='$APP_VERSION'" \
    --define "APP_COMMIT='$APP_COMMIT'" \
    --define "APP_BUILD_TIME='$APP_BUILD_TIME'"

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend-angular/browser /usr/share/nginx/html
