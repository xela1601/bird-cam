FROM node:20-alpine

# tiny layer with FFmpeg CLI for capture/encode
RUN apk add --no-cache ffmpeg curl

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev   # installs express + ws

COPY . .
EXPOSE 8080
CMD ["node", "server.js"]

