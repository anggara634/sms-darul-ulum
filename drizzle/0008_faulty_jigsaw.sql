ALTER TABLE `students` ADD `nisn` varchar(40);--> statement-breakpoint
ALTER TABLE `students` ADD `photoUrl` varchar(500);--> statement-breakpoint
ALTER TABLE `students` ADD CONSTRAINT `students_nisn_unique` UNIQUE(`nisn`);--> statement-breakpoint
CREATE INDEX `students_nisn_idx` ON `students` (`nisn`);