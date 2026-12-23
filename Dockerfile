# ---- 1) build the C++ machine-learning engine ----
FROM gcc:13 AS engine
WORKDIR /src
COPY engine ./engine
RUN g++ -std=c++17 -O2 -pthread -Iengine/src -Iengine/third_party engine/src/main.cpp -o engine/fasalfiesta

# ---- 2) Node.js app + engine in one image ----
FROM node:20-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev
COPY server ./server
COPY public ./public
COPY --from=engine /src/engine ./engine
ENV NODE_ENV=production
CMD ["node", "server/server.js"]
