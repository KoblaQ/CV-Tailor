FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm ci

COPY shared ./shared
COPY client ./client

EXPOSE 5173
CMD ["npm", "run", "dev", "-w", "@cv-tailor/client"]