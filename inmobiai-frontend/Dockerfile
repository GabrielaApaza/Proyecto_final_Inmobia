FROM node:20-alpine AS build
WORKDIR /build
# Vite "bakes" env vars into the static bundle at build time, so it must
# arrive as a build ARG (not a runtime `environment:` on the container).
ARG VITE_AI_SERVICE_URL=
ARG VITE_BACKEND_URL=
ENV VITE_AI_SERVICE_URL=${VITE_AI_SERVICE_URL}
ENV VITE_BACKEND_URL=${VITE_BACKEND_URL}
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /build/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
