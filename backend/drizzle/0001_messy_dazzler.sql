ALTER TABLE `usuarios` MODIFY COLUMN `tipo_negocio` varchar(100) DEFAULT 'general';--> statement-breakpoint
ALTER TABLE `productos` ADD `categoria_personalizada` varchar(100);--> statement-breakpoint
ALTER TABLE `productos` ADD `tipo_item` varchar(80) DEFAULT 'producto' NOT NULL;--> statement-breakpoint
ALTER TABLE `productos` ADD `maneja_stock` tinyint DEFAULT 1 NOT NULL;