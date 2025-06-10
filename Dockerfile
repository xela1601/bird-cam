FROM node:20-alpine

# tiny layer with FFmpeg CLI for capture/encode
RUN apk add --no-cache ffmpeg \
            x264-libs x264-dev \
            fdk-aac-dev  # or use built-in AAC encoder (OK for OSS)

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev   # installs express + ws

COPY . .
EXPOSE 8080
CMD ["node", "server.js"]

