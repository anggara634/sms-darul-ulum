ALTER TABLE `students` ADD `nik` varchar(32);--> statement-breakpoint
ALTER TABLE `students` ADD CONSTRAINT `students_nik_unique` UNIQUE(`nik`);--> statement-breakpoint
CREATE INDEX `students_nik_idx` ON `students` (`nik`);