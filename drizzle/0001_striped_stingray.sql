CREATE TABLE `academic_grades` (
	`id` int AUTO_INCREMENT NOT NULL,
	`studentId` int NOT NULL,
	`classId` int NOT NULL,
	`teacherId` int NOT NULL,
	`subjectId` int NOT NULL,
	`academicYearId` int NOT NULL,
	`semester` enum('ganjil','genap') NOT NULL,
	`assessmentType` enum('tugas','ulangan','uts','uas','proyek','praktik','lainnya') NOT NULL,
	`componentName` varchar(120) NOT NULL,
	`score` decimal(5,2) NOT NULL,
	`assessmentDate` date NOT NULL,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `academic_grades_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `academic_years` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(20) NOT NULL,
	`startDate` date NOT NULL,
	`endDate` date NOT NULL,
	`isActive` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `academic_years_id` PRIMARY KEY(`id`),
	CONSTRAINT `academic_years_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `activity_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actorUserId` int,
	`module` varchar(50) NOT NULL,
	`action` varchar(80) NOT NULL,
	`description` varchar(300) NOT NULL,
	`entityId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activity_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `classes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(80) NOT NULL,
	`gradeLevel` int NOT NULL,
	`academicYearId` int NOT NULL,
	`homeroomTeacherId` int,
	`capacity` int NOT NULL DEFAULT 30,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `classes_id` PRIMARY KEY(`id`),
	CONSTRAINT `classes_name_year_unique` UNIQUE(`name`,`academicYearId`)
);
--> statement-breakpoint
CREATE TABLE `grade_ledgers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`studentId` int NOT NULL,
	`classId` int NOT NULL,
	`subjectId` int NOT NULL,
	`academicYearId` int NOT NULL,
	`semester` enum('ganjil','genap') NOT NULL,
	`finalScore` decimal(5,2) NOT NULL,
	`predicate` varchar(4),
	`description` text,
	`calculatedAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `grade_ledgers_id` PRIMARY KEY(`id`),
	CONSTRAINT `grade_ledgers_student_subject_semester_unique` UNIQUE(`studentId`,`subjectId`,`classId`,`academicYearId`,`semester`)
);
--> statement-breakpoint
CREATE TABLE `lesson_plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(220) NOT NULL,
	`teacherId` int NOT NULL,
	`subjectId` int NOT NULL,
	`classId` int NOT NULL,
	`academicYearId` int NOT NULL,
	`semester` enum('ganjil','genap') NOT NULL,
	`learningObjectives` text NOT NULL,
	`content` text,
	`documentUrl` varchar(500),
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lesson_plans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `students` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nis` varchar(40) NOT NULL,
	`fullName` varchar(180) NOT NULL,
	`gender` enum('male','female') NOT NULL,
	`placeOfBirth` varchar(100),
	`dateOfBirth` date NOT NULL,
	`classId` int,
	`guardianName` varchar(180) NOT NULL,
	`guardianRelation` varchar(60),
	`guardianPhone` varchar(30),
	`guardianAddress` text,
	`enrollmentStatus` enum('active','pending','graduated','transferred','inactive') NOT NULL DEFAULT 'active',
	`enrollmentDate` date NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `students_id` PRIMARY KEY(`id`),
	CONSTRAINT `students_nis_unique` UNIQUE(`nis`)
);
--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(20) NOT NULL,
	`name` varchar(120) NOT NULL,
	`category` enum('general','islamic','tahfidz') NOT NULL DEFAULT 'general',
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subjects_id` PRIMARY KEY(`id`),
	CONSTRAINT `subjects_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `tahfidz_evaluations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`studentId` int NOT NULL,
	`classId` int NOT NULL,
	`teacherId` int NOT NULL,
	`academicYearId` int NOT NULL,
	`semester` enum('ganjil','genap') NOT NULL,
	`surah` varchar(120) NOT NULL,
	`ayatRange` varchar(80) NOT NULL,
	`juz` int NOT NULL,
	`kelancaran` decimal(5,2) NOT NULL,
	`notes` text,
	`evaluatedAt` date NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tahfidz_evaluations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `teacher_class_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`teacherId` int NOT NULL,
	`classId` int NOT NULL,
	`subjectId` int NOT NULL,
	`academicYearId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `teacher_class_assignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `teacher_class_subject_year_unique` UNIQUE(`teacherId`,`classId`,`subjectId`,`academicYearId`)
);
--> statement-breakpoint
CREATE TABLE `teacher_subject_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`teacherId` int NOT NULL,
	`subjectId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `teacher_subject_assignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `teacher_subject_unique` UNIQUE(`teacherId`,`subjectId`)
);
--> statement-breakpoint
CREATE TABLE `teachers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`nip` varchar(40) NOT NULL,
	`fullName` varchar(180) NOT NULL,
	`email` varchar(320),
	`phone` varchar(30),
	`address` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `teachers_id` PRIMARY KEY(`id`),
	CONSTRAINT `teachers_userId_unique` UNIQUE(`userId`),
	CONSTRAINT `teachers_nip_unique` UNIQUE(`nip`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('teacher','admin') NOT NULL DEFAULT 'teacher';--> statement-breakpoint
ALTER TABLE `academic_grades` ADD CONSTRAINT `academic_grades_studentId_students_id_fk` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `academic_grades` ADD CONSTRAINT `academic_grades_classId_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `academic_grades` ADD CONSTRAINT `academic_grades_teacherId_teachers_id_fk` FOREIGN KEY (`teacherId`) REFERENCES `teachers`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `academic_grades` ADD CONSTRAINT `academic_grades_subjectId_subjects_id_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `academic_grades` ADD CONSTRAINT `academic_grades_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activity_logs` ADD CONSTRAINT `activity_logs_actorUserId_users_id_fk` FOREIGN KEY (`actorUserId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `classes` ADD CONSTRAINT `classes_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `classes` ADD CONSTRAINT `classes_homeroomTeacherId_teachers_id_fk` FOREIGN KEY (`homeroomTeacherId`) REFERENCES `teachers`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `grade_ledgers` ADD CONSTRAINT `grade_ledgers_studentId_students_id_fk` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `grade_ledgers` ADD CONSTRAINT `grade_ledgers_classId_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `grade_ledgers` ADD CONSTRAINT `grade_ledgers_subjectId_subjects_id_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `grade_ledgers` ADD CONSTRAINT `grade_ledgers_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lesson_plans` ADD CONSTRAINT `lesson_plans_teacherId_teachers_id_fk` FOREIGN KEY (`teacherId`) REFERENCES `teachers`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lesson_plans` ADD CONSTRAINT `lesson_plans_subjectId_subjects_id_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lesson_plans` ADD CONSTRAINT `lesson_plans_classId_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lesson_plans` ADD CONSTRAINT `lesson_plans_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `students` ADD CONSTRAINT `students_classId_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tahfidz_evaluations` ADD CONSTRAINT `tahfidz_evaluations_studentId_students_id_fk` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tahfidz_evaluations` ADD CONSTRAINT `tahfidz_evaluations_classId_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tahfidz_evaluations` ADD CONSTRAINT `tahfidz_evaluations_teacherId_teachers_id_fk` FOREIGN KEY (`teacherId`) REFERENCES `teachers`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tahfidz_evaluations` ADD CONSTRAINT `tahfidz_evaluations_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `teacher_class_assignments` ADD CONSTRAINT `teacher_class_assignments_teacherId_teachers_id_fk` FOREIGN KEY (`teacherId`) REFERENCES `teachers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `teacher_class_assignments` ADD CONSTRAINT `teacher_class_assignments_classId_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `teacher_class_assignments` ADD CONSTRAINT `teacher_class_assignments_subjectId_subjects_id_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `teacher_class_assignments` ADD CONSTRAINT `teacher_class_assignments_academicYearId_academic_years_id_fk` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `teacher_subject_assignments` ADD CONSTRAINT `teacher_subject_assignments_teacherId_teachers_id_fk` FOREIGN KEY (`teacherId`) REFERENCES `teachers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `teacher_subject_assignments` ADD CONSTRAINT `teacher_subject_assignments_subjectId_subjects_id_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `teachers` ADD CONSTRAINT `teachers_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `academic_grades_student_idx` ON `academic_grades` (`studentId`);--> statement-breakpoint
CREATE INDEX `academic_grades_class_semester_idx` ON `academic_grades` (`classId`,`academicYearId`,`semester`);--> statement-breakpoint
CREATE INDEX `activity_logs_created_idx` ON `activity_logs` (`createdAt`);--> statement-breakpoint
CREATE INDEX `classes_homeroom_idx` ON `classes` (`homeroomTeacherId`);--> statement-breakpoint
CREATE INDEX `grade_ledgers_class_semester_idx` ON `grade_ledgers` (`classId`,`academicYearId`,`semester`);--> statement-breakpoint
CREATE INDEX `lesson_plans_teacher_class_idx` ON `lesson_plans` (`teacherId`,`classId`);--> statement-breakpoint
CREATE INDEX `students_class_idx` ON `students` (`classId`);--> statement-breakpoint
CREATE INDEX `students_status_idx` ON `students` (`enrollmentStatus`);--> statement-breakpoint
CREATE INDEX `tahfidz_student_idx` ON `tahfidz_evaluations` (`studentId`);--> statement-breakpoint
CREATE INDEX `tahfidz_class_semester_idx` ON `tahfidz_evaluations` (`classId`,`academicYearId`,`semester`);--> statement-breakpoint
CREATE INDEX `teacher_class_assignments_teacher_idx` ON `teacher_class_assignments` (`teacherId`);--> statement-breakpoint
CREATE INDEX `teachers_user_idx` ON `teachers` (`userId`);