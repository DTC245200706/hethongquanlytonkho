FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
ARG VITE_INVENTORY_API_URL=http://localhost:5001
ARG VITE_ORDER_API_URL=http://localhost:5002
ENV VITE_INVENTORY_API_URL=$VITE_INVENTORY_API_URL
ENV VITE_ORDER_API_URL=$VITE_ORDER_API_URL
RUN npm run build

FROM nginx:alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
