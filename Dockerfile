FROM nginx:alpine
COPY index.html style.css game.js /usr/share/nginx/html/
COPY icons /usr/share/nginx/html/icons
