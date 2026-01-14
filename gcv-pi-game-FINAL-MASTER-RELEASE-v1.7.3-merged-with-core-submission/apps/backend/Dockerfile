FROM node:20-alpine
WORKDIR /app
COPY package.json /app/package.json
RUN npm i
COPY tsconfig.json /app/tsconfig.json
COPY src /app/src
COPY ../../config /app/config
RUN npm run build
EXPOSE 3000
CMD ["npm","run","start"]
