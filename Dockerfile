FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY shared ./shared
COPY server ./server
COPY public ./public
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server/index.mjs"]
