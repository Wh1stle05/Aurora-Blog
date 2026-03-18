FROM node:24-slim

ARG http_proxy
ARG https_proxy
ARG all_proxy
ARG no_proxy

ENV http_proxy=${http_proxy}
ENV https_proxy=${https_proxy}
ENV all_proxy=${all_proxy}
ENV no_proxy=${no_proxy}

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

EXPOSE 5174
CMD ["npm", "run", "dev", "--", "--host", "--port", "5174"]
