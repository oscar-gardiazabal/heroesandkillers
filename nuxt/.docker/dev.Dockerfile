FROM php:7.2-apache

# INSTALL

# https://github.com/GoogleChrome/puppeteer/issues/3443 (PUPPETEER)
# php7.2-gmp \
RUN apt-get update && apt-get install -y \
    ssh \
    nano \
    zip \
    unzip \
    git \
    npm \
    wget \
    nodejs \
    awscli \
    jq \
    gconf-service \
    libasound2 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libc6 libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgcc1 \
    libgconf-2-4 \
    libgdk-pixbuf2.0-0 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    ca-certificates \
    fonts-liberation \
    libappindicator1 \
    libnss3 \
    lsb-release \
    xdg-utils

################################################################################
RUN docker-php-ext-install pdo_mysql
RUN docker-php-ext-install sockets

# https://itqna.net/questions/77540/how-can-i-automatically-execute-script-when-creating-contain
RUN cp /usr/local/etc/php/php.ini-development /usr/local/etc/php/php.ini
RUN sed -i 's/upload_max_filesize = 2M/upload_max_filesize = 999M/' /usr/local/etc/php/php.ini
RUN sed -i 's/post_max_size = 8M/post_max_size = 999M/' /usr/local/etc/php/php.ini
RUN sed -i 's/memory_limit = 128M/memory_limit = -1/' /usr/local/etc/php/php.ini

# INSTALL PHP-GMP
RUN apt-get install -y libgmp-dev re2c libmhash-dev libmcrypt-dev file \
    && ln -s /usr/include/x86_64-linux-gnu/gmp.h /usr/local/include/
RUN docker-php-ext-configure gmp \
    && docker-php-ext-install gmp

# COMPOSER
# https://github.com/akeneo/Dockerfiles/blob/master/php/7.1/Dockerfile
RUN curl -sSL https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
RUN chmod +x /usr/local/bin/composer

# FOR ASYNC COMPOSER INSTALL
RUN composer global require hirak/prestissimo

# ################################################################################
# APACHE

RUN printf "\
  DocumentRoot /var/www/html \n\
  <Directory /var/www/html> \n\
    Options Indexes FollowSymLinks \n\
    AllowOverride All \n\
    Require all granted \n\
  </Directory> \n\
" > /etc/apache2/sites-enabled/000-default.conf

RUN a2enmod rewrite expires mime filter deflate headers
RUN a2enmod proxy_http
RUN a2enmod headers
RUN a2enmod php7
RUN a2enmod ssl

RUN chown -R www-data:www-data /var/www/html
RUN chmod -R 777 /var/www/html
RUN chmod -R g+rw /var/www/html