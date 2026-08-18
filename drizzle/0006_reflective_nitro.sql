CREATE TABLE `document_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`module` enum('students','classes','teachers','rpm','academic','tahfidz','ledger','reports') NOT NULL,
	`title` varchar(180) NOT NULL,
	`fileName` varchar(200) NOT NULL,
	`fileUrl` varchar(500) NOT NULL,
	`contentType` varchar(160) NOT NULL,
	`fileSize` int NOT NULL,
	`uploadedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `document_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `document_attachments` ADD CONSTRAINT `document_attachments_uploadedByUserId_users_id_fk` FOREIGN KEY (`uploadedByUserId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `document_attachments_module_idx` ON `document_attachments` (`module`,`createdAt`);