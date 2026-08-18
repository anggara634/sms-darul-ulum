CREATE TABLE `homeroom_teacher_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`classId` int NOT NULL,
	`previousTeacherId` int,
	`nextTeacherId` int,
	`academicYearId` int NOT NULL,
	`changedByUserId` int,
	`changedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `homeroom_teacher_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `homeroom_teacher_history` ADD CONSTRAINT `homeroom_teacher_history_classId_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `homeroom_teacher_history` ADD CONSTRAINT `homeroom_teacher_history_previousTeacherId_teachers_id_fk` FOREIGN KEY (`previousTeacherId`) REFERENCES `teachers`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `homeroom_teacher_history` ADD CONSTRAINT `homeroom_teacher_history_nextTeacherId_teachers_id_fk` FOREIGN KEY (`nextTeacherId`) REFERENCES `teachers`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `homeroom_teacher_history` ADD CONSTRAINT `homeroom_teacher_history_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `homeroom_teacher_history` ADD CONSTRAINT `homeroom_teacher_history_changedByUserId_users_id_fk` FOREIGN KEY (`changedByUserId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `homeroom_history_class_idx` ON `homeroom_teacher_history` (`classId`,`changedAt`);