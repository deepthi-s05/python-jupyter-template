# Simple PHP dev server for the backend
FROM php:8.2-cli-alpine
WORKDIR /var/www
COPY public /var/www/html
# storage mounted as volume by compose
EXPOSE 8000
CMD ["php", "-S", "0.0.0.0:8000", "-t", "/var/www/html"]