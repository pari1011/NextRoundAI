FROM node:20-alpine AS builder

WORKDIR /workspace

COPY package.json ./

RUN npm install

COPY . .

# Build the Next.js application
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /workspace

COPY --from=builder /workspace/package.json ./
COPY --from=builder /workspace/node_modules ./node_modules
COPY --from=builder /workspace/.next ./.next
COPY --from=builder /workspace/public ./public
COPY --from=builder /workspace/src ./src
COPY --from=builder /workspace/tailwind.config.js ./
COPY --from=builder /workspace/postcss.config.js ./

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["npm", "run", "start"]
