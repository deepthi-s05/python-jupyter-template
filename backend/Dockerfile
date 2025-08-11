# PHP backend with PDO MySQL
FROM php:8.2-cli

# Install PDO MySQL extension
RUN docker-php-ext-install pdo pdo_mysql

WORKDIR /var/www

# Copy backend source
COPY . /var/www

EXPOSE 8000

# Serve the public directory with the built-in server
CMD ["php", "-S", "0.0.0.0:8000", "-t", "/var/www/public"]