# ---------- Etapa 1: compilar React ----------
FROM node:22-alpine AS build
WORKDIR /app
# Se copia SOLO package.json (sin package-lock) para que npm instale los binarios de Linux
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

# ---------- Etapa 2: servir con nginx ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
