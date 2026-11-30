CREATE TABLE `result` (
	`user_id` text NOT NULL,
	`day` integer NOT NULL,
	`attempts` integer NOT NULL,
	`solved` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `result_user_day` ON `result` (`user_id`,`day`);