-- Ejecutar UNA vez en MySQL Workbench (conectado como root).
-- Crea un usuario solo para BeautySpot, con acceso solo desde este PC.
CREATE DATABASE IF NOT EXISTS beautyspot_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'beautyspot'@'localhost' IDENTIFIED BY 'beautyspot123';
GRANT ALL PRIVILEGES ON beautyspot_db.* TO 'beautyspot'@'localhost';
FLUSH PRIVILEGES;
