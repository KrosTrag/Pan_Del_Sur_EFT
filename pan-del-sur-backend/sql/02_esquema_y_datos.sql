-- MySQL dump 10.13  Distrib 8.4.13, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: pan_del_sur
-- ------------------------------------------------------
-- Server version	8.4.13

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `boleta`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `boleta` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `fecha_emision` datetime(6) NOT NULL,
  `total` decimal(18,0) NOT NULL,
  `usuario_id` bigint NOT NULL,
  `cliente_nombre` varchar(120) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK62vn7tni2jyc0y0xv0ewyb6sj` (`usuario_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `categoria`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categoria` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `nombre` varchar(80) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK35t4wyxqrevf09uwx9e9p6o75` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `detalle_boleta`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `detalle_boleta` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `cantidad` int NOT NULL,
  `precio_unitario` decimal(12,0) NOT NULL,
  `boleta_id` bigint NOT NULL,
  `producto_id` bigint NOT NULL,
  `cantidad_devuelta` int DEFAULT NULL,
  `fecha_devolucion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK6ao8lmippvqnncrgwnfjjch18` (`boleta_id`),
  KEY `FKht1rfy8yukwexahhcscksj5ri` (`producto_id`),
  CONSTRAINT `FK6ao8lmippvqnncrgwnfjjch18` FOREIGN KEY (`boleta_id`) REFERENCES `boleta` (`id`),
  CONSTRAINT `FKht1rfy8yukwexahhcscksj5ri` FOREIGN KEY (`producto_id`) REFERENCES `producto` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `producto`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `producto` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `codigo` varchar(20) NOT NULL,
  `nombre` varchar(120) NOT NULL,
  `precio` decimal(12,0) NOT NULL,
  `stock` int NOT NULL,
  `tiempo_produccion_minutos` int NOT NULL,
  `categoria_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKkxdt4u9c4w6vveo7ylph4pd09` (`codigo`),
  KEY `FKodqr7965ok9rwquj1utiamt0m` (`categoria_id`),
  CONSTRAINT `FKodqr7965ok9rwquj1utiamt0m` FOREIGN KEY (`categoria_id`) REFERENCES `categoria` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sesion_renovacion`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sesion_renovacion` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `token_hash` varchar(64) NOT NULL,
  `vence_en` datetime(6) NOT NULL,
  `usuario_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKboj8lxh8s5sdviharpedp6i0f` (`token_hash`),
  KEY `FKmul69o9kgowfb6kogclgw229y` (`usuario_id`),
  CONSTRAINT `FKmul69o9kgowfb6kogclgw229y` FOREIGN KEY (`usuario_id`) REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `usuario`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuario` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `contrasena_hash` varchar(60) NOT NULL,
  `correo` varchar(150) NOT NULL,
  `nombre` varchar(120) NOT NULL,
  `rol` enum('ADMINISTRADOR','CLIENTE','VENDEDOR') NOT NULL,
  `run` varchar(9) DEFAULT NULL,
  `apellidos` varchar(100) DEFAULT NULL,
  `direccion` varchar(300) DEFAULT NULL,
  `region` varchar(100) DEFAULT NULL,
  `comuna` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK2mlfr087gb1ce55f2j87o74t` (`correo`),
  UNIQUE KEY `uq_usuario_run` (`run`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-06 23:46:55

-- Datos de demostración para una instalación nueva.
START TRANSACTION;

INSERT INTO `categoria` (`id`, `nombre`) VALUES
    (1, 'Pan'),
    (2, 'Pastelería');

INSERT INTO `producto`
    (`codigo`, `nombre`, `precio`, `stock`, `tiempo_produccion_minutos`, `categoria_id`)
VALUES
    ('PR001', 'Pan amasado',       1500, 2500, 60, 1),
    ('PR002', 'Pan de molde',      2200, 1800, 45, 1),
    ('PR003', 'Marraqueta',        1200, 3000, 40, 1),
    ('PR004', 'Hallulla',          1000, 2800, 35, 1),
    ('PR005', 'Pastel de manzana', 6500,  400, 90, 2),
    ('PR006', 'Queque de vainilla',5500,  350, 75, 2);

INSERT INTO `usuario` (`correo`, `nombre`, `contrasena_hash`, `rol`) VALUES
    ('pandelsur.admin.demo@duoc.cl', 'Administrador demo',
     '$2a$10$FFjLzeUtrLjFBJcntdM.8eWyUXpiCXIKJU.Ti3bOEBgXIE4o02YN2', 'ADMINISTRADOR'),
    ('pandelsur.vendedor.demo@profesor.duoc.cl', 'Vendedor demo',
     '$2a$10$lS08R0NBCg85Q66hHpWHs.Gbvgsvd.MNzPMpTU4nQDq4OcK1TLc0C', 'VENDEDOR'),
    ('pandelsur.cliente.demo@gmail.com', 'Cliente empresa demo',
     '$2a$10$dR8QBUHWyYOWaWXuh8TBKOvhCaQ1DoKcyrl7/QDLeXUswOcHz0c86', 'CLIENTE');

COMMIT;