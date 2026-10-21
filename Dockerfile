FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY content ./content
COPY src ./src
COPY scripts ./scripts
COPY server ./server
COPY api ./api
COPY public ./public
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -q -O /dev/null http://127.0.0.1:${PORT}/ || exit 1
CMD ["npm", "start"]
