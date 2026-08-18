CREATE TABLE `grade_weight_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`academicYearId` int NOT NULL,
	`semester` enum('ganjil','genap') NOT NULL,
	`taskWeight` decimal(5,2) NOT NULL DEFAULT '33.33',
	`utsWeight` decimal(5,2) NOT NULL DEFAULT '33.33',
	`uasWeight` decimal(5,2) NOT NULL DEFAULT '33.34',
	`updatedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `grade_weight_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `grade_weight_year_semester_unique` UNIQUE(`academicYearId`,`semester`)
);
--> statement-breakpoint
CREATE TABLE `report_settings` (
	`id` int NOT NULL,
	`principalName` varchar(180),
	`principalNip` varchar(40),
	`principalSignatureUrl` varchar(500),
	`updatedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `report_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `teachers` ADD `signatureUrl` varchar(500);--> statement-breakpoint
ALTER TABLE `grade_weight_settings` ADD CONSTRAINT `grade_weight_settings_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `grade_weight_settings` ADD CONSTRAINT `grade_weight_settings_updatedByUserId_users_id_fk` FOREIGN KEY (`updatedByUserId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `report_settings` ADD CONSTRAINT `report_settings_updatedByUserId_users_id_fk` FOREIGN KEY (`updatedByUserId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;